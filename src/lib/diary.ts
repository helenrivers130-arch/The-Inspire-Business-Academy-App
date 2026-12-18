import type { DiaryAttachment, DiaryEntry, DiarySelfRating, StudentRecord } from '../types/academy';

export const DIARY_SELF_RATING_LABELS: Record<DiarySelfRating, { label: string; romanUrdu: string }> = {
  need_help: { label: 'Needs Guidance', romanUrdu: 'Madad Chahiye' },
  practicing: { label: 'Practicing', romanUrdu: 'Mashq Jari Hai' },
  confident: { label: 'Confident', romanUrdu: 'Achay Se Samajh Aya' },
  mastered: { label: 'Mastered', romanUrdu: 'Mukammal Tayar' },
};

export const DIARY_MODULE_OPTIONS: string[] = [
  'Computer Basics & Internet',
  'MS Word (Documents & Formatting)',
  'MS Excel (Formulas & Sheets)',
  'MS PowerPoint (Presentations)',
  'Graphic Design (Canva / Corel / PS)',
  'Video Editing & Reels',
  'Web Development (HTML / CSS / JS)',
  'AI Websites & Automation',
  'Android App Development',
  'YouTube & Social Media Growth',
  'Bilingual Typing (EN & UR)',
];

export const getDiaryAttachments = (entry: Pick<DiaryEntry, 'id' | 'imageUrl' | 'images' | 'date'>): DiaryAttachment[] => {
  const list: DiaryAttachment[] = [];
  const seenUrls = new Set<string>();

  if (Array.isArray(entry.images)) {
    entry.images.forEach((img, index) => {
      if (img?.url && !seenUrls.has(img.url)) {
        seenUrls.add(img.url);
        list.push({
          id: img.id || `${entry.id}-img-${index + 1}`,
          url: img.url,
          fileName: img.fileName || `Diary Photo ${index + 1}`,
          fileSizeBytes: img.fileSizeBytes,
          uploadedAt: img.uploadedAt || entry.date,
          caption: img.caption,
        });
      }
    });
  }

  if (entry.imageUrl && !seenUrls.has(entry.imageUrl)) {
    list.unshift({
      id: `${entry.id}-primary`,
      url: entry.imageUrl,
      fileName: 'Primary Diary Photo',
      uploadedAt: entry.date,
    });
  }

  return list;
};

export const formatAttachmentSize = (bytes?: number): string => {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
};

export interface DiarySummaryStats {
  total: number;
  reviewed: number;
  pending: number;
  draft: number;
  withPhotos: number;
  totalPhotos: number;
  totalPracticeMinutes: number;
}

export const computeDiarySummaryStats = (entries: DiaryEntry[]): DiarySummaryStats => {
  let reviewed = 0;
  let pending = 0;
  let draft = 0;
  let withPhotos = 0;
  let totalPhotos = 0;
  let totalPracticeMinutes = 0;

  for (const entry of entries) {
    if (entry.status === 'reviewed') reviewed += 1;
    else if (entry.status === 'pending') pending += 1;
    else draft += 1;

    const attachments = getDiaryAttachments(entry);
    if (attachments.length > 0) {
      withPhotos += 1;
      totalPhotos += attachments.length;
    }

    if (typeof entry.practiceMinutes === 'number' && entry.practiceMinutes > 0) {
      totalPracticeMinutes += entry.practiceMinutes;
    }
  }

  return {
    total: entries.length,
    reviewed,
    pending,
    draft,
    withPhotos,
    totalPhotos,
    totalPracticeMinutes,
  };
};

export interface DiaryFilterOptions {
  search?: string;
  status?: 'all' | DiaryEntry['status'];
  moduleName?: string;
  batchId?: string;
  photosOnly?: boolean;
}

export const filterDiaryEntries = (
  entries: DiaryEntry[],
  filters: DiaryFilterOptions,
  studentMap?: Map<string, StudentRecord>
): DiaryEntry[] => {
  const q = (filters.search ?? '').trim().toLowerCase();
  const statusFilter = filters.status ?? 'all';
  const moduleFilter = filters.moduleName ?? 'all';
  const batchFilter = filters.batchId ?? 'all';
  const photosOnly = Boolean(filters.photosOnly);

  return entries
    .filter((entry) => {
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      if (moduleFilter !== 'all' && (entry.moduleName ?? '') !== moduleFilter) return false;
      if (batchFilter !== 'all' && entry.batchId !== batchFilter) return false;
      if (photosOnly && getDiaryAttachments(entry).length === 0) return false;

      if (q) {
        const student = studentMap?.get(entry.studentId);
        const haystack = [
          entry.topic,
          entry.summary,
          entry.moduleName ?? '',
          entry.questionForInstructor ?? '',
          ...(entry.keyTakeaways ?? []),
          entry.date,
          student?.fullName ?? '',
          student?.studentCode ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
};
