import { API_BASE_URL, supabase } from './supabase';

export type AcademyMediaPurpose = 'diary' | 'portfolio' | 'receipt' | 'public_asset';

export interface UploadedAcademyFile {
  mediaId: string;
  fileName: string;
  byteSize: number;
  uploadedAt: string;
}

export interface UploadedAcademyImage {
  mediaId: string;
  fileName: string;
  byteSize: number;
  originalSize: number;
  uploadedAt: string;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_ORIGINAL_BYTES = 20 * 1024 * 1024;

const MEDIA_LIMITS: Record<AcademyMediaPurpose, { maxBytes: number; maxDimension: number }> = {
  diary: { maxBytes: 1.5 * 1024 * 1024, maxDimension: 1600 },
  portfolio: { maxBytes: 5 * 1024 * 1024, maxDimension: 1920 },
  receipt: { maxBytes: 5 * 1024 * 1024, maxDimension: 2000 },
  public_asset: { maxBytes: 10 * 1024 * 1024, maxDimension: 2560 },
};

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  dispose: () => void;
};

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      dispose: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Image file could not be decoded.'));
      element.src = objectUrl;
    });
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      dispose: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Browser image compression failed.'));
    }, type, quality);
  });
}

export async function compressAcademyImage(
  original: File,
  purpose: AcademyMediaPurpose,
): Promise<File> {
  if (!ALLOWED_IMAGE_TYPES.has(original.type)) {
    throw new Error('Sirf JPG, PNG ya WebP image upload karein.');
  }
  if (original.size <= 0 || original.size > MAX_ORIGINAL_BYTES) {
    throw new Error('Original image 20 MB se chhoti honi chahiye.');
  }

  const limits = MEDIA_LIMITS[purpose];
  const decoded = await decodeImage(original);
  try {
    if (!decoded.width || !decoded.height) throw new Error('Image dimensions valid nahi hain.');
    if (original.size <= limits.maxBytes && Math.max(decoded.width, decoded.height) <= limits.maxDimension) {
      return original;
    }

    const initialScale = Math.min(1, limits.maxDimension / Math.max(decoded.width, decoded.height));
    const scaleSteps = [1, 0.9, 0.8, 0.7, 0.6];
    const qualities = [0.86, 0.8, 0.74, 0.68, 0.62];

    for (const reduction of scaleSteps) {
      const scale = initialScale * reduction;
      const width = Math.max(1, Math.round(decoded.width * scale));
      const height = Math.max(1, Math.round(decoded.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Image processing canvas is unavailable.');
      context.drawImage(decoded.source, 0, 0, width, height);

      for (const quality of qualities) {
        const blob = await canvasBlob(canvas, 'image/webp', quality);
        const outputType = blob.type === 'image/webp' ? 'image/webp' : blob.type;
        if (
          ALLOWED_IMAGE_TYPES.has(outputType) &&
          blob.size < original.size &&
          blob.size <= limits.maxBytes
        ) {
          const extension = outputType === 'image/png' ? 'png' : outputType === 'image/jpeg' ? 'jpg' : 'webp';
          const baseName = original.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'academy-image';
          return new File([blob], `${baseName}.${extension}`, {
            type: outputType,
            lastModified: Date.now(),
          });
        }
      }
    }
  } finally {
    decoded.dispose();
  }

  throw new Error('Tasveer compress karne ke baad bhi chhoti nahi hui. Chhoti ya lower-resolution image select karein.');
}

async function getAccessToken(): Promise<string> {
  if (!supabase) throw new Error('Secure sign-in is not available.');
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) throw new Error('Please sign in again before uploading media.');
  return data.session.access_token;
}

export async function uploadAcademyImage(
  original: File,
  purpose: AcademyMediaPurpose,
  studentId?: string,
): Promise<UploadedAcademyImage> {
  const optimized = await compressAcademyImage(original, purpose);
  const token = await getAccessToken();
  const form = new FormData();
  form.append('file', optimized, optimized.name);
  form.append('purpose', purpose);
  form.append('originalFilename', original.name);
  if (studentId) form.append('studentId', studentId);

  const response = await fetch(`${API_BASE_URL}/media`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Original-Size': String(original.size),
    },
    body: form,
  });
  const result = await response.json().catch(() => null) as {
    ok?: boolean;
    mediaId?: string;
    error?: { message?: string };
  } | null;

  if (!response.ok || !result?.ok || !result.mediaId) {
    throw new Error(result?.error?.message || 'Image upload nahi ho saki. Dobara koshish karein.');
  }

  return {
    mediaId: result.mediaId,
    fileName: original.name,
    byteSize: optimized.size,
    originalSize: original.size,
    uploadedAt: new Date().toISOString(),
  };
}

const ALLOWED_ACADEMY_FILE_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'video/mp4',
  'video/webm',
]);

export async function uploadAcademyFile(
  file: File,
  batchNumber?: number,
): Promise<UploadedAcademyFile> {
  if (!ALLOWED_ACADEMY_FILE_TYPES.has(file.type)) {
    throw new Error('Resource file PDF, DOCX, XLSX, PPTX, MP4 ya WebM hona chahiye.');
  }
  if (file.size <= 0 || file.size > 25 * 1024 * 1024) {
    throw new Error('Resource file 25 MB se chhoti honi chahiye.');
  }
  const token = await getAccessToken();
  const form = new FormData();
  form.append('file', file, file.name);
  form.append('purpose', 'resource');
  form.append('originalFilename', file.name);
  if (batchNumber) form.append('batchNumber', String(batchNumber));

  const response = await fetch(`${API_BASE_URL}/media`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Original-Size': String(file.size),
    },
    body: form,
  });
  const result = await response.json().catch(() => null) as {
    ok?: boolean;
    mediaId?: string;
    error?: { message?: string };
  } | null;
  if (!response.ok || !result?.ok || !result.mediaId) {
    throw new Error(result?.error?.message || 'Resource file R2 mein upload nahi ho saki.');
  }
  return {
    mediaId: result.mediaId,
    fileName: file.name,
    byteSize: file.size,
    uploadedAt: new Date().toISOString(),
  };
}

export async function fetchPrivateMediaObjectUrl(mediaId: string): Promise<string> {
  const token = await getAccessToken();
  const response = await fetch(`${API_BASE_URL}/media/${encodeURIComponent(mediaId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('Private media file load nahi ho saki.');
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

export async function deleteAcademyMedia(mediaId: string): Promise<void> {
  const token = await getAccessToken();
  const response = await fetch(`${API_BASE_URL}/media/${encodeURIComponent(mediaId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error('Media file delete nahi ho saki.');
}
