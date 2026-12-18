import React, { useState } from 'react';
import {
  DIARY_SELF_RATING_LABELS,
  formatAttachmentSize,
  getDiaryAttachments,
} from '../lib/diary';
import { BATCHES } from '../lib/domain';
import type { DiaryAttachment, DiaryEntry, StudentRecord } from '../types/academy';

interface AdminDiaryCardProps {
  entry: DiaryEntry;
  student?: StudentRecord;
  feedbackValue: string;
  onFeedbackChange: (value: string) => void;
  onSubmitReview: (feedback: string) => void;
  moderationReasonValue?: string;
  onModerationReasonChange?: (value: string) => void;
  onModerateDelete?: (reason: string) => void;
  onInspectAttachments: (attachments: DiaryAttachment[], index: number) => void;
  showStudentHeader?: boolean;
}

const QUICK_FEEDBACK_PRESETS = [
  'Shabash! Bohat umda aur saaf kaam hai.',
  'Achay steps follow kiye hain, mazeed practice jari rakhein.',
  'Notebook / file class mein Ustad ko verify karwayein.',
];

export const AdminDiaryCard: React.FC<AdminDiaryCardProps> = ({
  entry,
  student,
  feedbackValue,
  onFeedbackChange,
  onSubmitReview,
  moderationReasonValue = '',
  onModerationReasonChange,
  onModerateDelete,
  onInspectAttachments,
  showStudentHeader = true,
}) => {
  const [editingReview, setEditingReview] = useState(entry.status !== 'reviewed');
  const [showModeration, setShowModeration] = useState(false);

  const attachments = getDiaryAttachments(entry);
  const batchObj = BATCHES.find((b) => b.id === entry.batchId || b.batchNumber === student?.batchNumber);
  const ratingInfo = entry.selfRating ? DIARY_SELF_RATING_LABELS[entry.selfRating] : null;
  const statusLabel =
    entry.status === 'reviewed'
      ? 'Reviewed'
      : entry.status === 'pending'
        ? 'Pending Review'
        : 'Draft (Student Saved)';
  const statusColor =
    entry.status === 'reviewed'
      ? 'text-[#0F766E]'
      : entry.status === 'pending'
        ? 'text-[#B45309]'
        : 'text-light-on-surface-variant';
  const statusIcon =
    entry.status === 'reviewed'
      ? 'verified'
      : entry.status === 'pending'
        ? 'schedule'
        : 'edit_note';

  return (
    <article className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden shadow-sm flex flex-col">
      <div
        className={`h-1 w-full ${
          entry.status === 'reviewed'
            ? 'bg-gradient-to-r from-[#0F766E] to-[#14B8A6]'
            : entry.status === 'pending'
              ? 'bg-gradient-to-r from-[#D97706] to-[#F59E0B]'
              : 'bg-light-outline-variant'
        }`}
      />

      <div className="p-4 sm:p-5 flex flex-col gap-3.5">
        {/* Top Header: Student Identity + Status */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-3 min-w-0">
            {showStudentHeader && (
              <div className="w-11 h-11 rounded-lg bg-midnight-navy text-warm-amber font-headline font-bold flex items-center justify-center shrink-0 overflow-hidden border border-light-outline-variant">
                {student?.photoUrl && student.gender !== 'male' ? (
                  <img
                    src={student.photoUrl}
                    alt={student.fullName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>
                    {(student?.fullName || 'ST')
                      .replace(/\([^)]*\)/g, '')
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0])
                      .join('')
                      .toUpperCase()}
                  </span>
                )}
              </div>
            )}

            <div className="min-w-0">
              {showStudentHeader && (
                <div className="font-headline text-[16px] font-bold text-midnight-navy truncate">
                  {student?.fullName ?? entry.studentId}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-light-on-surface-variant font-label">
                {student?.studentCode && (
                  <>
                    <span className="font-semibold text-midnight-navy ltr-isolate">
                      {student.studentCode}
                    </span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{batchObj?.label ?? entry.batchId}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-semibold text-midnight-navy">{entry.date}</span>
                {entry.submittedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Uploaded: {entry.submittedAt}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className={`inline-flex items-center gap-1 font-label text-[12px] font-bold ${statusColor}`}>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {statusIcon}
              </span>
              <span>{statusLabel}</span>
            </span>
          </div>
        </div>

        {/* Unboxed Metadata Row */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-light-on-surface-variant font-label">
          <span className="font-semibold text-midnight-navy">
            {entry.moduleName || 'General Lab Practice'}
          </span>
          {typeof entry.practiceMinutes === 'number' && entry.practiceMinutes > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{entry.practiceMinutes} mins practice</span>
            </>
          )}
          {ratingInfo && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Confidence: <strong className="text-midnight-navy">{ratingInfo.romanUrdu}</strong>
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="tabular-nums font-semibold text-light-primary">
            {attachments.length} {attachments.length === 1 ? 'Photo' : 'Photos'} Attached
          </span>
        </div>

        {/* Main Topic & Written Work */}
        <div className="flex flex-col gap-2">
          <h3 className="font-headline text-[17px] font-bold text-midnight-navy leading-snug">
            {entry.topic}
          </h3>
          <p className="font-body text-[13.5px] text-midnight-navy/90 leading-relaxed whitespace-pre-line">
            {entry.summary}
          </p>

          {entry.keyTakeaways && entry.keyTakeaways.length > 0 && (
            <div className="pt-1 flex flex-col gap-1">
              <div className="font-label text-[11.5px] font-bold text-light-on-surface-variant">
                Key Takeaways / Commands:
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[12.5px] font-body text-midnight-navy">
                {entry.keyTakeaways.map((point, idx) => (
                  <li key={`${entry.id}-tk-${idx}`} className="flex items-start gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-inspire-teal shrink-0 mt-0.5" aria-hidden="true">
                      check_small
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {entry.questionForInstructor && (
            <div className="mt-1 p-3 rounded-lg bg-[#FFFBEB] border border-amber-300/70 text-[13px] text-midnight-navy flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] text-[#B45309] shrink-0 mt-0.5" aria-hidden="true">
                help
              </span>
              <div>
                <span className="font-label text-[11.5px] font-bold text-[#92400E] block">
                  Student ka Sawal / Mushkil:
                </span>
                <span className="font-body">{entry.questionForInstructor}</span>
              </div>
            </div>
          )}
        </div>

        {/* Uploaded Images Inspection Gallery */}
        <div className="pt-2 border-t border-light-outline-variant">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-label text-[12px] font-bold text-midnight-navy">
              Student Uploaded Diary Images ({attachments.length})
            </span>
            {attachments.length > 0 && (
              <span className="font-body text-[11.5px] text-light-on-surface-variant">
                Full size dekhne ke liye tasweer par click karein
              </span>
            )}
          </div>

          {attachments.length === 0 ? (
            <div className="p-3 rounded-lg bg-mist border border-light-outline-variant text-[12.5px] text-light-on-surface-variant font-body">
              Is diary entry ke sath student ne koi tasweer attach nahi ki.
            </div>
          ) : (
            <div
              className={`grid gap-3 ${
                attachments.length === 1
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : attachments.length === 2
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {attachments.map((att, index) => {
                const sizeText = formatAttachmentSize(att.fileSizeBytes);
                return (
                  <div
                    key={att.id}
                    className="rounded-lg border border-light-outline-variant bg-mist overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => onInspectAttachments(attachments, index)}
                      aria-label={`Inspect diary photo ${index + 1}: ${att.fileName}`}
                      className="relative group block w-full h-44 bg-soft-cream overflow-hidden text-left"
                    >
                      <img
                        src={att.url}
                        alt={att.caption || `${entry.topic} — Photo ${index + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                      <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-[#0B1633]/80 text-pure-white font-label text-[11px] font-semibold inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          zoom_in
                        </span>
                        <span>Inspect Full Photo</span>
                      </span>
                    </button>
                    <div className="px-3 py-2 flex items-center justify-between gap-2 text-[11.5px] text-light-on-surface-variant border-t border-light-outline-variant bg-light-surface">
                      <span className="font-label font-semibold text-midnight-navy truncate">
                        {att.fileName}
                      </span>
                      <span className="tabular-nums shrink-0">
                        {sizeText || `Photo ${index + 1}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Instructor Review & Moderation Controls */}
        <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-2.5">
          {entry.status === 'reviewed' && entry.feedback && !editingReview ? (
            <div className="p-3.5 rounded-lg bg-[#F0FDFA] border border-[#0F766E]/25 flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                <div className="font-label text-[12px] font-bold text-[#0F766E]">
                  Instructor Feedback · {entry.reviewedBy || 'Admin'}
                  {entry.reviewedAt ? ` · ${entry.reviewedAt}` : ''}
                </div>
                <p className="font-body text-[13px] text-midnight-navy">{entry.feedback}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingReview(true)}
                className="min-h-[34px] px-3 rounded border border-light-outline-variant bg-light-surface font-label text-[12px] font-semibold text-midnight-navy hover:bg-mist shrink-0"
              >
                Edit Review
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_FEEDBACK_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onFeedbackChange(preset)}
                    className="px-2.5 py-1 rounded border border-light-outline-variant bg-mist font-label text-[11.5px] text-midnight-navy hover:bg-soft-cream transition-colors"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  value={feedbackValue}
                  onChange={(e) => onFeedbackChange(e.target.value)}
                  aria-label={`Instructor feedback for ${student?.fullName ?? entry.studentId}`}
                  placeholder="Instructor feedback likhein..."
                  className="flex-1 min-w-[220px] min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm bg-light-surface"
                />
                <button
                  type="button"
                  onClick={() => {
                    onSubmitReview(feedbackValue.trim() || 'Reviewed — acha daily kaam hai.');
                    setEditingReview(false);
                  }}
                  className="min-h-[40px] px-4 rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-sm font-bold hover:opacity-90"
                >
                  {entry.status === 'reviewed' ? 'Update Review' : 'Submit Review'}
                </button>
                {entry.status === 'reviewed' && (
                  <button
                    type="button"
                    onClick={() => setEditingReview(false)}
                    className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          )}

          {onModerateDelete && onModerationReasonChange && (
            <div className="flex flex-col gap-2 pt-1">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowModeration((v) => !v)}
                  className="font-label text-[11.5px] font-semibold text-danger hover:underline inline-flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    gavel
                  </span>
                  <span>
                    {showModeration ? 'Hide Moderation Action' : 'Remove Invalid / Blurry Diary'}
                  </span>
                </button>
              </div>
              {showModeration && (
                <div className="flex flex-wrap gap-2 items-center p-2.5 rounded-lg bg-danger-soft/40 border border-danger/25">
                  <input
                    value={moderationReasonValue}
                    onChange={(e) => onModerationReasonChange(e.target.value)}
                    placeholder="Moderation reason likhein (blank, blurry, ya ghalat tasweer)..."
                    className="flex-1 min-w-[220px] min-h-[36px] rounded-lg border border-danger/30 bg-light-surface px-3 text-body-sm"
                  />
                  <button
                    type="button"
                    onClick={() => onModerateDelete(moderationReasonValue)}
                    className="min-h-[36px] px-3.5 rounded-lg bg-danger text-pure-white font-label text-label-sm font-bold"
                  >
                    Confirm Remove
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
