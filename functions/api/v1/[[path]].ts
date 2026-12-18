interface R2ObjectLike {
  body: ReadableStream;
  httpMetadata?: { contentType?: string };
}

interface R2BucketLike {
  put(
    key: string,
    value: ArrayBuffer,
    options?: {
      httpMetadata?: { contentType?: string };
      customMetadata?: Record<string, string>;
    },
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectLike | null>;
  delete(key: string): Promise<void>;
}

interface Env {
  PRIVATE_BUCKET: R2BucketLike;
  PUBLIC_BUCKET: R2BucketLike;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  ACADEMY_TIMEZONE?: string;
  ADMISSIONS_SIGNING_PRIVATE_JWK?: string;
}

interface RequestContext {
  request: Request;
  env: Env;
}

interface AuthContext {
  id: string;
  email?: string;
  roles: string[];
  token: string;
}

interface MediaRow {
  id: string;
  bucket: string;
  object_key: string;
  owner_student_id: string | null;
  mime_type: string;
  byte_size: number;
  visibility: string;
  deleted_at: string | null;
}

const PRIVATE_BUCKET_NAME = 'inspire-academy-private';
const PUBLIC_BUCKET_NAME = 'inspire-academy-public';
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function hasValidImageSignature(buffer: ArrayBuffer, mimeType: string): boolean {
  const bytes = new Uint8Array(buffer);
  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  }
  if (mimeType === 'image/webp') {
    return bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
  }
  return false;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function fail(code: string, message: string, status: number): Response {
  return json({ ok: false, error: { code, message } }, status);
}

function supabaseHeaders(env: Env, token?: string): HeadersInit {
  return {
    apikey: env.SUPABASE_ANON_KEY,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function authenticate(request: Request, env: Env): Promise<AuthContext | null> {
  const authorization = request.headers.get('Authorization') || '';
  if (!authorization.startsWith('Bearer ')) return null;
  const token = authorization.slice(7).trim();
  if (!token) return null;

  const userResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: supabaseHeaders(env, token),
  });
  if (!userResponse.ok) return null;
  const user = await userResponse.json() as { id?: string; email?: string };
  if (!user.id) return null;

  const rolesResponse = await fetch(
    `${env.SUPABASE_URL}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(user.id)}&select=role`,
    { headers: supabaseHeaders(env, token) },
  );
  if (!rolesResponse.ok) return null;
  const roleRows = await rolesResponse.json() as Array<{ role: string }>;
  const roles = roleRows.map((row) => row.role);
  if (!roles.some((role) => ['super_admin', 'batch_admin', 'student'].includes(role))) return null;

  return { id: user.id, email: user.email, roles, token };
}

async function getStudentScope(auth: AuthContext, env: Env): Promise<{ id: string; batch_id: string } | null> {
  const response = await fetch(
    `${env.SUPABASE_URL}/rest/v1/students?user_id=eq.${encodeURIComponent(auth.id)}&select=id,batch_id,status&limit=1`,
    { headers: supabaseHeaders(env, auth.token) },
  );
  if (!response.ok) return null;
  const rows = await response.json() as Array<{ id: string; batch_id: string; status: string }>;
  const student = rows[0];
  return student?.status === 'active' ? { id: student.id, batch_id: student.batch_id } : null;
}

async function getBatchAdminScope(auth: AuthContext, env: Env): Promise<string | null> {
  const response = await fetch(
    `${env.SUPABASE_URL}/rest/v1/batch_admin_assignments?admin_user_id=eq.${encodeURIComponent(auth.id)}&revoked_at=is.null&select=batch_id&limit=1`,
    { headers: supabaseHeaders(env, auth.token) },
  );
  if (!response.ok) return null;
  const rows = await response.json() as Array<{ batch_id: string }>;
  return rows[0]?.batch_id ?? null;
}

async function getMediaRow(id: string, env: Env, token?: string): Promise<MediaRow | null> {
  const response = await fetch(
    `${env.SUPABASE_URL}/rest/v1/media_objects?id=eq.${encodeURIComponent(id)}&deleted_at=is.null&select=id,bucket,object_key,owner_student_id,mime_type,byte_size,visibility,deleted_at&limit=1`,
    { headers: supabaseHeaders(env, token) },
  );
  if (!response.ok) return null;
  const rows = await response.json() as MediaRow[];
  return rows[0] ?? null;
}

function bucketFor(row: MediaRow, env: Env): R2BucketLike | null {
  if (row.bucket === PRIVATE_BUCKET_NAME) return env.PRIVATE_BUCKET;
  if (row.bucket === PUBLIC_BUCKET_NAME) return env.PUBLIC_BUCKET;
  return null;
}

function encodeBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/g, '');
}

function makeInquiryReference(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return `IBA-INQ-${Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')}`;
}

async function handleAdmissionSubmit(request: Request, env: Env): Promise<Response> {
  const privateJwkText = env.ADMISSIONS_SIGNING_PRIVATE_JWK;
  if (!privateJwkText) return fail('ADMISSIONS_UNAVAILABLE', 'Admission submissions are temporarily unavailable.', 503);

  const clientIp = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim();
  if (!clientIp) return fail('REQUEST_CONTEXT_MISSING', 'Submission could not be verified.', 400);

  const payload = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!payload) return fail('INVALID_BODY', 'A valid inquiry form is required.', 400);
  const bodySize = JSON.stringify(payload).length;
  if (bodySize > 8192) return fail('PAYLOAD_TOO_LARGE', 'Inquiry form is too large.', 413);

  try {
    const ipDigest = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(`${clientIp}:${privateJwkText}`),
    );
    const ipHash = Array.from(new Uint8Array(ipDigest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const signedPayload = {
      p_ip_hash: ipHash,
      p_reference_code: makeInquiryReference(),
      p_full_name: payload.fullName,
      p_father_name: payload.fatherName,
      p_phone: payload.phone,
      p_father_phone: payload.fatherPhone,
      p_email: payload.email || null,
      p_gender: payload.gender,
      p_preferred_batch_number: payload.preferredBatch,
      p_course_track: payload.courseTrack,
      p_qualification: payload.qualification || null,
      p_message: payload.message || null,
      website: payload.website || '',
    };
    const body = JSON.stringify(signedPayload);
    const timestamp = String(Date.now());
    const jwk = JSON.parse(privateJwkText) as JsonWebKey;
    const signingKey = await crypto.subtle.importKey(
      'jwk',
      { ...jwk, ext: true, key_ops: ['sign'] },
      { name: 'Ed25519' },
      false,
      ['sign'],
    );
    const signature = await crypto.subtle.sign(
      'Ed25519',
      signingKey,
      new TextEncoder().encode(`${timestamp}.${body}`),
    );
    const response = await fetch(`${env.SUPABASE_URL}/functions/v1/submit-admission`, {
      method: 'POST',
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
        'X-IBA-Timestamp': timestamp,
        'X-IBA-Signature': encodeBase64Url(signature),
      },
      body,
    });
    return new Response(response.body, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return fail('ADMISSIONS_UNAVAILABLE', 'Admission submission could not be processed.', 503);
  }
}

async function handleUpload(request: Request, env: Env, auth: AuthContext): Promise<Response> {
  const form = await request.formData().catch(() => null);
  if (!form) return fail('INVALID_MULTIPART', 'A valid multipart image upload is required.', 400);

  const file = form.get('file');
  const purpose = String(form.get('purpose') || '');
  const requestedStudentId = String(form.get('studentId') || '');
  const originalSize = Number(request.headers.get('X-Original-Size') || form.get('originalSize') || 0);

  if (!(file instanceof File)) return fail('FILE_REQUIRED', 'Image file is required.', 422);
  if (!['diary', 'portfolio', 'receipt', 'public_asset'].includes(purpose)) {
    return fail('INVALID_PURPOSE', 'Unsupported media purpose.', 422);
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return fail('UNSUPPORTED_MEDIA_TYPE', 'Only JPEG, PNG and WebP images are accepted.', 415);
  }
  const maxBytes = purpose === 'diary' ? 1.5 * 1024 * 1024 : purpose === 'public_asset' ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size <= 0 || file.size > maxBytes) {
    return fail('FILE_TOO_LARGE', `Processed image must be no larger than ${Math.round(maxBytes / 1024)} KB.`, 413);
  }
  if (!Number.isFinite(originalSize) || originalSize <= file.size) {
    return fail('IMAGE_NOT_OPTIMIZED', 'Image must be resized and compressed before upload.', 422);
  }

  const isSuperAdmin = auth.roles.includes('super_admin');
  const isBatchAdmin = auth.roles.includes('batch_admin');
  const isStudent = auth.roles.includes('student');
  let ownerStudentId: string | null = null;
  let assignedBatchId: string | null = null;

  if (isStudent && !isSuperAdmin && !isBatchAdmin) {
    if (!['diary', 'portfolio'].includes(purpose)) return fail('FORBIDDEN_PURPOSE', 'Students may upload diary or portfolio images only.', 403);
    const student = await getStudentScope(auth, env);
    if (!student) return fail('STUDENT_SCOPE_REQUIRED', 'An active student record is required.', 403);
    ownerStudentId = student.id;
    assignedBatchId = student.batch_id;
  } else if (isBatchAdmin && !isSuperAdmin) {
    if (purpose === 'public_asset' || !requestedStudentId) return fail('FORBIDDEN_PURPOSE', 'Batch Admins may upload private media for a student in their assigned batch only.', 403);
    const batchId = await getBatchAdminScope(auth, env);
    if (!batchId) return fail('BATCH_SCOPE_REQUIRED', 'No active batch assignment was found.', 403);
    const studentResponse = await fetch(
      `${env.SUPABASE_URL}/rest/v1/students?id=eq.${encodeURIComponent(requestedStudentId)}&select=id,batch_id&limit=1`,
      { headers: supabaseHeaders(env, auth.token) },
    );
    if (!studentResponse.ok) return fail('STUDENT_LOOKUP_FAILED', 'Student scope could not be verified.', 403);
    const students = await studentResponse.json() as Array<{ id: string; batch_id: string }>;
    if (!students[0] || students[0].batch_id !== batchId) return fail('FORBIDDEN_STUDENT', 'Student is outside your assigned batch.', 403);
    ownerStudentId = students[0].id;
    assignedBatchId = batchId;
  } else if (isSuperAdmin) {
    if (purpose === 'public_asset') {
      ownerStudentId = null;
    } else if (requestedStudentId) {
      const studentResponse = await fetch(
        `${env.SUPABASE_URL}/rest/v1/students?id=eq.${encodeURIComponent(requestedStudentId)}&select=id,batch_id&limit=1`,
        { headers: supabaseHeaders(env, auth.token) },
      );
      if (!studentResponse.ok) return fail('STUDENT_LOOKUP_FAILED', 'Student scope could not be verified.', 403);
      const students = await studentResponse.json() as Array<{ id: string; batch_id: string }>;
      ownerStudentId = students[0]?.id ?? null;
      assignedBatchId = students[0]?.batch_id ?? null;
      if (!ownerStudentId) return fail('STUDENT_NOT_FOUND', 'Student record was not found.', 404);
    }
  } else {
    return fail('FORBIDDEN', 'Your account is not allowed to upload media.', 403);
  }

  const isPublic = purpose === 'public_asset';
  const bucketName = isPublic ? PUBLIC_BUCKET_NAME : PRIVATE_BUCKET_NAME;
  const bucket = isPublic ? env.PUBLIC_BUCKET : env.PRIVATE_BUCKET;
  const extension = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp';
  const objectKey = `${purpose}/${auth.id}/${crypto.randomUUID()}.${extension}`;
  const bytes = await file.arrayBuffer();
  if (!hasValidImageSignature(bytes, file.type)) {
    return fail('INVALID_IMAGE_CONTENT', 'Image content does not match the declared file type.', 415);
  }

  try {
    await bucket.put(objectKey, bytes, {
      httpMetadata: { contentType: file.type },
      customMetadata: {
        uploadedBy: auth.id,
        ownerStudentId: ownerStudentId || '',
        batchId: assignedBatchId || '',
        purpose,
        visibility: isPublic ? 'public' : 'private',
      },
    });

    const insertResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/media_objects`, {
      method: 'POST',
      headers: {
        ...supabaseHeaders(env, auth.token),
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        bucket: bucketName,
        object_key: objectKey,
        owner_student_id: ownerStudentId,
        mime_type: file.type,
        byte_size: file.size,
        visibility: isPublic ? 'public' : 'private',
        uploaded_by: auth.id,
      }),
    });

    if (!insertResponse.ok) {
      await bucket.delete(objectKey);
      return fail('MEDIA_METADATA_FAILED', 'Media could not be registered securely. Upload was rolled back.', 500);
    }
    const rows = await insertResponse.json() as Array<{ id: string }>;
    return json({ ok: true, mediaId: rows[0]?.id, objectKey, bucket: bucketName, visibility: isPublic ? 'public' : 'private' }, 201);
  } catch {
    await bucket.delete(objectKey).catch(() => undefined);
    return fail('UPLOAD_FAILED', 'Media upload failed. Please retry.', 500);
  }
}

async function handleAdmissionSubmission(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (!origin) return fail('ORIGIN_REQUIRED', 'Admission requests must come from the academy website.', 403);
  try {
    const originUrl = new URL(origin);
    const allowedOrigin = originUrl.hostname === 'the-inspire-business-academy-app.pages.dev' ||
      originUrl.hostname.endsWith('.the-inspire-business-academy-app.pages.dev') ||
      originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1';
    if (!allowedOrigin || !['https:', 'http:'].includes(originUrl.protocol)) {
      return fail('ORIGIN_NOT_ALLOWED', 'This website is not allowed to submit admissions.', 403);
    }
  } catch {
    return fail('INVALID_ORIGIN', 'Request origin is invalid.', 403);
  }

  const raw = await request.text();
  if (raw.length > 8 * 1024) return fail('PAYLOAD_TOO_LARGE', 'Admission form is too large.', 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return fail('INVALID_JSON', 'Admission form data is invalid.', 400);
  }

  // Quiet honeypot: bots receive a plausible reference without creating a record.
  if (typeof body.website === 'string' && body.website.trim()) {
    return json({ ok: true, inquiry: { reference_code: `IBA-INQ-${crypto.randomUUID().slice(0, 6).toUpperCase()}`, created_at: new Date().toISOString() } }, 201);
  }

  const textField = (key: string, max: number): string | null => {
    const value = body[key];
    if (value === undefined || value === null) return null;
    if (typeof value !== 'string' || value.length > max) return null;
    return value.trim();
  };
  const fullName = textField('fullName', 120);
  const fatherName = textField('fatherName', 120);
  const phone = textField('phone', 40);
  const fatherPhone = textField('fatherPhone', 40);
  const email = textField('email', 254);
  const gender = textField('gender', 10);
  const courseTrack = textField('courseTrack', 120);
  const qualification = textField('qualification', 120);
  const message = textField('message', 1200);
  const preferredBatch = Number(body.preferredBatch);

  if (!fullName || fullName.length < 3 || !fatherName || fatherName.length < 3 ||
      !phone || phone.replace(/\D/g, '').length < 10 ||
      !fatherPhone || fatherPhone.replace(/\D/g, '').length < 10 ||
      !courseTrack || courseTrack.length < 2 ||
      !Number.isInteger(preferredBatch) || preferredBatch < 1 || preferredBatch > 4 ||
      !['female', 'male'].includes(gender || '') ||
      (gender === 'female' && ![1, 3].includes(preferredBatch)) ||
      (gender === 'male' && ![2, 4].includes(preferredBatch)) ||
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return fail('VALIDATION_FAILED', 'Please check the required admission details and selected batch.', 422);
  }

  const clientIp = request.headers.get('CF-Connecting-IP');
  if (!clientIp) return fail('REQUEST_CONTEXT_MISSING', 'Admission submission could not be verified. Please retry.', 503);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`iba-admission-v1:${clientIp}`));
  const ipHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const referenceCode = `IBA-INQ-${crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()}`;

  const rpcResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/submit_admission_inquiry`, {
    method: 'POST',
    headers: { ...supabaseHeaders(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      p_ip_hash: ipHash,
      p_reference_code: referenceCode,
      p_full_name: fullName,
      p_father_name: fatherName,
      p_phone: phone,
      p_father_phone: fatherPhone,
      p_email: email,
      p_gender: gender,
      p_preferred_batch_number: preferredBatch,
      p_course_track: courseTrack,
      p_qualification: qualification,
      p_message: message,
    }),
  });
  const rpcBody = await rpcResponse.json().catch(() => null) as Array<{ id: string; reference_code: string; created_at: string }> | { message?: string } | null;
  if (!rpcResponse.ok) {
    const messageText = !Array.isArray(rpcBody) ? (rpcBody?.message || '') : '';
    if (messageText.toLowerCase().includes('too many admission submissions')) {
      return fail('RATE_LIMITED', 'Aap ne haal hi mein kai inquiries bheji hain. Barah-e-karam baad mein dobara koshish karein.', 429);
    }
    return fail('SUBMISSION_REJECTED', 'Admission inquiry save nahi ho saki. Details check karke dobara koshish karein.', 422);
  }
  const saved = Array.isArray(rpcBody) ? rpcBody[0] : null;
  if (!saved?.id || !saved.reference_code) return fail('SUBMISSION_FAILED', 'Inquiry confirmation was not received. Please contact the academy.', 502);
  return json({ ok: true, inquiry: saved }, 201);
}

async function handleMediaRead(id: string, env: Env, auth?: AuthContext): Promise<Response> {
  const row = await getMediaRow(id, env, auth?.token);
  if (!row) return fail('NOT_FOUND', 'Media was not found or is not accessible.', 404);
  const bucket = bucketFor(row, env);
  if (!bucket) return fail('INVALID_BUCKET', 'Media storage configuration is invalid.', 500);
  const object = await bucket.get(row.object_key);
  if (!object) return fail('OBJECT_NOT_FOUND', 'Stored media object is missing.', 404);
  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType || row.mime_type,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': row.visibility === 'public' ? 'public, max-age=3600' : 'private, no-store',
    },
  });
}

async function handleMediaDelete(id: string, env: Env, auth: AuthContext): Promise<Response> {
  const row = await getMediaRow(id, env, auth.token);
  if (!row) return fail('NOT_FOUND', 'Media was not found or is not accessible.', 404);
  const updateResponse = await fetch(
    `${env.SUPABASE_URL}/rest/v1/media_objects?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        ...supabaseHeaders(env, auth.token),
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ deleted_at: new Date().toISOString() }),
    },
  );
  if (!updateResponse.ok) return fail('DELETE_METADATA_FAILED', 'Media could not be marked as deleted.', 500);
  const bucket = bucketFor(row, env);
  if (bucket) await bucket.delete(row.object_key).catch(() => undefined);
  return json({ ok: true, deleted: true });
}

export const onRequest = async ({ request, env }: RequestContext): Promise<Response> => {
  const url = new URL(request.url);
  const path = url.pathname;

  if (request.method === 'GET' && path === '/api/v1/health') {
    return json({ ok: true, status: 'healthy', timezone: env.ACADEMY_TIMEZONE || 'Asia/Karachi' });
  }

  if (request.method === 'POST' && path === '/api/v1/admissions') {
    return handleAdmissionSubmission(request, env);
  }

  if (request.method === 'POST' && path === '/api/v1/admissions') {
    return handleAdmissionSubmit(request, env);
  }

  if (request.method === 'POST' && path === '/api/v1/students') {
    const auth = await authenticate(request, env);
    if (!auth) return fail('UNAUTHORIZED', 'Valid Supabase access token required.', 401);
    if (!auth.roles.includes('super_admin') && !auth.roles.includes('batch_admin')) {
      return fail('FORBIDDEN', 'Admin permission required.', 403);
    }
    const body = await request.text();
    if (body.length > 32 * 1024) return fail('PAYLOAD_TOO_LARGE', 'Student enrollment payload is too large.', 413);
    const response = await fetch(`${env.SUPABASE_URL}/functions/v1/create-student`, {
      method: 'POST',
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${auth.token}`,
        'Content-Type': 'application/json',
      },
      body,
    });
    return new Response(response.body, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  if (request.method === 'POST' && path === '/api/v1/media') {
    const auth = await authenticate(request, env);
    if (!auth) return fail('UNAUTHORIZED', 'Valid Supabase access token required.', 401);
    return handleUpload(request, env, auth);
  }

  if (path.startsWith('/api/v1/public-media/') && request.method === 'GET') {
    const id = path.slice('/api/v1/public-media/'.length);
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('INVALID_MEDIA_ID', 'Media id is invalid.', 400);
    return handleMediaRead(id, env);
  }

  if (path.startsWith('/api/v1/media/') && request.method === 'GET') {
    const auth = await authenticate(request, env);
    if (!auth) return fail('UNAUTHORIZED', 'Valid Supabase access token required.', 401);
    const id = path.slice('/api/v1/media/'.length);
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('INVALID_MEDIA_ID', 'Media id is invalid.', 400);
    return handleMediaRead(id, env, auth);
  }

  if (path.startsWith('/api/v1/media/') && request.method === 'DELETE') {
    const auth = await authenticate(request, env);
    if (!auth) return fail('UNAUTHORIZED', 'Valid Supabase access token required.', 401);
    const id = path.slice('/api/v1/media/'.length);
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('INVALID_MEDIA_ID', 'Media id is invalid.', 400);
    return handleMediaDelete(id, env, auth);
  }

  return fail('NOT_FOUND', 'API route not found.', 404);
};
