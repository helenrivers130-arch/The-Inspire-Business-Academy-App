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

async function handleAdmissionSubmit(request: Request, env: Env): Promise<Response> {
  const body = await request.text();
  if (body.length > 8192) return fail('PAYLOAD_TOO_LARGE', 'Inquiry form is too large.', 413);
  try {
    JSON.parse(body);
  } catch {
    return fail('INVALID_BODY', 'A valid inquiry form is required.', 400);
  }
  const response = await fetch(`${env.SUPABASE_URL}/functions/v1/submit-admission`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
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
  if (!Number.isFinite(originalSize) || originalSize < file.size || originalSize > 20 * 1024 * 1024) {
    return fail('IMAGE_NOT_OPTIMIZED', 'Image must be resized and compressed before upload (original max 20 MB).', 422);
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
        purpose,
        original_filename: String(form.get('originalFilename') || file.name).slice(0, 255),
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
    return handleAdmissionSubmit(request, env);
  }

  if (request.method === 'POST' && path === '/api/v1/students') {
    const auth = await authenticate(request, env);
    if (!auth) return fail('UNAUTHORIZED', 'Valid Supabase access token required.', 401);
    if (!auth.roles.includes('super_admin') && !auth.roles.includes('batch_admin')) {
      return fail('FORBIDDEN', 'Admin permission required.', 403);
    }
    const bodyText = await request.text();
    if (bodyText.length > 32 * 1024) return fail('PAYLOAD_TOO_LARGE', 'Student enrollment payload is too large.', 413);
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(bodyText) as Record<string, unknown>;
    } catch {
      return fail('INVALID_JSON', 'Student enrollment payload must be valid JSON.', 400);
    }
    const totalFee = Number(payload.totalFee);
    const admissionFee = Number(payload.admissionFee);
    const durationMonths = Number(payload.durationMonths);
    const feeIncludesAdmission = payload.feeIncludesAdmission === true;
    if (!Number.isFinite(totalFee) || totalFee < 0 || !Number.isFinite(admissionFee) || admissionFee < 0 ||
        !Number.isInteger(durationMonths) || durationMonths < 1 || durationMonths > 60 ||
        (feeIncludesAdmission && admissionFee > totalFee)) {
      return fail('INVALID_FEE_PLAN', 'Fee totals, admission fee or course duration are invalid.', 422);
    }
    const tuitionTotal = feeIncludesAdmission ? totalFee - admissionFee : totalFee;
    payload.monthlyInstallment = Math.round((tuitionTotal / durationMonths) * 100) / 100;

    const batchNumber = Number(payload.batchNumber);
    const gender = String(payload.gender || '').toLowerCase();
    if (!Number.isInteger(batchNumber) || batchNumber < 1 || batchNumber > 4) {
      return fail('INVALID_BATCH', 'A valid batch must be selected.', 422);
    }
    const batchResponse = await fetch(
      `${env.SUPABASE_URL}/rest/v1/batches?batch_number=eq.${encodeURIComponent(String(batchNumber))}&select=id,group_type`,
      { headers: supabaseHeaders(env, auth.token) },
    );
    if (!batchResponse.ok) return fail('BATCH_LOOKUP_FAILED', 'Selected batch could not be verified.', 502);
    const batchRows = await batchResponse.json() as Array<{ id: string; group_type: string }>;
    const selectedBatch = batchRows[0];
    if (!selectedBatch) return fail('INVALID_BATCH', 'Selected batch was not found.', 422);
    if ((gender === 'female' && selectedBatch.group_type !== 'girls') ||
        (gender === 'male' && selectedBatch.group_type !== 'boys')) {
      return fail('BATCH_GENDER_MISMATCH', 'Selected batch does not match the student gender.', 422);
    }

    const response = await fetch(`${env.SUPABASE_URL}/functions/v1/create-student`, {
      method: 'POST',
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${auth.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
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
