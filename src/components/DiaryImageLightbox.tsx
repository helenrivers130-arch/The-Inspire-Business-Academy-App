import React, { useEffect } from 'react';
import { formatAttachmentSize } from '../lib/diary';
import type { DiaryAttachment } from '../types/academy';

interface DiaryImageLightboxProps {
  attachments: DiaryAttachment[];
  activeIndex: number;
  title: string;
  subtitle?: string;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}

export const DiaryImageLightbox: React.FC<DiaryImageLightboxProps> = ({
  attachments,
  activeIndex,
  title,
  subtitle,
  onChangeIndex,
  onClose,
}) => {
  const safeIndex = Math.max(0, Math.min(activeIndex, attachments.length - 1));
  const current = attachments[safeIndex];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && attachments.length > 1) {
        onChangeIndex((safeIndex + 1) % attachments.length);
      }
      if (e.key === 'ArrowLeft' && attachments.length > 1) {
        onChangeIndex((safeIndex - 1 + attachments.length) % attachments.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [attachments.length, onChangeIndex, onClose, safeIndex]);

  if (!current) return null;

  const sizeLabel = formatAttachmentSize(current.fileSizeBytes);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Diary photo preview: ${current.fileName}`}
      className="fixed inset-0 z-50 bg-[#0B1633]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="bg-light-surface border border-light-outline-variant rounded-xl max-w-4xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-light-outline-variant bg-mist">
          <div className="min-w-0">
            <h3 className="font-headline text-title-md text-midnight-navy truncate">{title}</h3>
            {subtitle && (
              <p className="font-label text-[12px] text-light-on-surface-variant truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo preview"
            className="min-w-[40px] min-h-[40px] rounded-lg bg-light-surface border border-light-outline-variant text-midnight-navy inline-flex items-center justify-center hover:bg-soft-cream shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>

        <div className="relative bg-[#0B1633] flex items-center justify-center p-3 sm:p-5 flex-1 min-h-[280px] overflow-auto">
          <img
            src={current.url}
            alt={current.caption || current.fileName}
            referrerPolicy="no-referrer"
            className="max-h-[64vh] w-auto max-w-full object-contain rounded-lg shadow-lg"
          />

          {attachments.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  onChangeIndex((safeIndex - 1 + attachments.length) % attachments.length)
                }
                aria-label="Previous diary photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-midnight-navy/85 text-pure-white border border-white/20 inline-flex items-center justify-center hover:bg-midnight-navy"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((safeIndex + 1) % attachments.length)}
                aria-label="Next diary photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-midnight-navy/85 text-pure-white border border-white/20 inline-flex items-center justify-center hover:bg-midnight-navy"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
              </button>
            </>
          )}
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-light-outline-variant bg-light-surface flex flex-wrap items-center justify-between gap-2 text-[12px] text-light-on-surface-variant">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-label font-semibold text-midnight-navy truncate max-w-[260px]">
              {current.fileName}
            </span>
            {sizeLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{sizeLabel}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{current.uploadedAt}</span>
          </div>
          <div className="flex items-center gap-3">
            {attachments.length > 1 && (
              <span className="font-label font-bold text-midnight-navy tabular-nums">
                Photo {safeIndex + 1} of {attachments.length}
              </span>
            )}
            <a
              href={current.url}
              download={current.fileName || 'diary-attachment'}
              className="min-h-[34px] px-3 rounded border border-light-outline-variant font-label text-[12px] font-semibold text-midnight-navy inline-flex items-center gap-1.5 hover:bg-mist"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>
              <span>Download Photo</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
