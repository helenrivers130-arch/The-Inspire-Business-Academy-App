/// <reference types="@cloudflare/workers-types" />

export interface Env {
  ASSETS: Fetcher;
  PRIVATE_BUCKET: R2Bucket;
  PUBLIC_BUCKET: R2Bucket;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  ACADEMY_TIMEZONE?: string;
}

const MAX_DIARY_IMAGE_BYTES = 1.5 * 1024 * 1024;
const MAX_PORTFOLIO_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

function jsonResponse(data: unknown, status = 200, correlationId = crypto.randomUUID()) {
  return new Response(JSON.stringify({ ok: status < 400, correlationId, data }), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Correlation-Id': correlationId,
      'Cache-Control': 'no-store',
    },
  });
}

function errorResponse(code: string, message: string, status = 400, correlationId = crypto.randomUUID()) {
  return new Response(JSON.stringify({ ok: false, correlationId, error: { code, message } }), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Correlation-Id': correlationId,
      'Cache-Control': 'no-store',
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const correlationId = request.headers.get('X-Correlation-Id') || crypto.randomUUID();

    if (url.pathname === '/api/v1/health') {
      return jsonResponse({ status: 'healthy', timezone: env.ACADEMY_TIMEZONE || 'Asia/Karachi' }, 200, correlationId);
    }

    if (url.pathname.startsWith('/api/v1/')) {
      const authHeader = request.headers.get('Authorization');
      const isPublicEndpoint = url.pathname === '/api/v1/admissions/inquiries';

      if (!isPublicEndpoint && (!authHeader || !authHeader.startsWith('Bearer '))) {
        return errorResponse('UNAUTHORIZED', 'Valid Bearer access token required.', 401, correlationId);
      }

      if (url.pathname === '/api/v1/media/upload-intents' && request.method === 'POST') {
        const body = (await request.json().catch(() => null)) as {
          purpose?: 'diary' | 'portfolio' | 'receipt';
          mimeType?: string;
          byteSize?: number;
        } | null;

        if (!body || !body.mimeType || typeof body.byteSize !== 'number') {
          return errorResponse('INVALID_PAYLOAD', 'Missing mimeType or byteSize.', 400, correlationId);
        }
        if (!ALLOWED_IMAGE_MIME.has(body.mimeType)) {
          return errorResponse('UNSUPPORTED_MEDIA_TYPE', 'Only JPEG, PNG, and WebP images are permitted.', 415, correlationId);
        }
        const maxBytes = body.purpose === 'diary' ? MAX_DIARY_IMAGE_BYTES : MAX_PORTFOLIO_IMAGE_BYTES;
        if (body.byteSize <= 0 || body.byteSize > maxBytes) {
          return errorResponse('FILE_TOO_LARGE', `File exceeds ${Math.round(maxBytes / 1024)} KB limit.`, 413, correlationId);
        }

        const objectKey = `${body.purpose || 'uploads'}/${crypto.randomUUID()}`;
        return jsonResponse({ objectKey, bucket: 'inspire-academy-private', maxBytes }, 200, correlationId);
      }

      if (url.pathname === '/api/v1/admissions/inquiries' && request.method === 'POST') {
        const body = (await request.json().catch(() => null)) as { fullName?: string; phone?: string } | null;
        if (!body?.fullName || !body?.phone) {
          return errorResponse('VALIDATION_ERROR', 'Full name and phone number are required.', 422, correlationId);
        }
        const referenceCode = `IBA-INQ-${Math.floor(100000 + Math.random() * 900000)}`;
        return jsonResponse({ referenceCode, receivedAt: new Date().toISOString() }, 201, correlationId);
      }

      return jsonResponse({ message: 'API boundary verified. Connect Supabase service role in Worker secrets.' }, 200, correlationId);
    }

    return env.ASSETS.fetch(request);
  },
};
