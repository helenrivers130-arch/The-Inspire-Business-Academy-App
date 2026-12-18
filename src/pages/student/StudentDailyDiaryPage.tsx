import React, { useMemo, useRef, useState } from 'react';
import { ColorfulStatCard } from '../../components/ColorfulStatCard';
import { DiaryImageLightbox } from '../../components/DiaryImageLightbox';
import { StudentShell } from '../../components/StudentShell';
import { useAcademy } from '../../context/AcademyContext';
import {
  computeDiarySummaryStats,
  DIARY_MODULE_OPTIONS,
  DIARY_SELF_RATING_LABELS,
  filterDiaryEntries,
  formatAttachmentSize,
  getDiaryAttachments,
} from '../../lib/diary';
import { getAcademyToday, validateDiaryImageFile } from '../../lib/domain';
import { deleteAcademyMedia, fetchPrivateMediaObjectUrl, uploadAcademyImage } from '../../lib/mediaUpload';
import type { DiaryAttachment, DiaryEntry, DiarySelfRating } from '../../types/academy';

const MAX_DIARY_IMAGES = 4;

const TOPIC_TEMPLATES: { module: string; topic: string; summary: string }[] = [
  {
    module: 'MS Excel (Formulas & Sheets)',
    topic: 'MS Excel: VLOOKUP, IF Statements & Invoice Sheet',
    summary: 'Class mein VLOOKUP aur IF formulas ki madad se student fee aur invoice sheet tayar ki.',
  },
  {
    module: 'Web Development (HTML / CSS / JS)',
    topic: 'Responsive Flexbox & Mobile Cards Layout',
    summary: 'HTML aur Tailwind CSS/Flexbox se desktop aur mobile ke liye saaf responsive layout banaya.',
  },
  {
    module: 'Graphic Design (Canva / Corel / PS)',
    topic: 'Social Media Poster Typography & Brand Colors',
    summary: 'Aaj Canva/Corel mein grid alignment aur contrast colors use kar ke business poster design kiya.',
  },
  {
    module: 'Bilingual Typing (EN & UR)',
    topic: 'English QWERTY & Urdu Phonetic Speed Drill',
    summary: 'Aaj rozana typing lab mein home row finger placement aur bilingual accuracy behtar banayi.',
  },
];

export const StudentDailyDiaryPage: React.FC = () => {
  const {
    activeStudent,
    students,
    diaryEntries,
    attendance,
    saveDiaryEntry,
    deleteDraftDiaryEntry,
  } = useAcademy();

  const student = activeStudent ?? students[0];
  const myEntries = useMemo(
    () => diaryEntries.filter((d) => d.studentId === student.id),
    [diaryEntries, student.id]
  );

  // Composer state
  const [entryDate, setEntryDate] = useState(getAcademyToday());
  const [moduleName, setModuleName] = useState(DIARY_MODULE_OPTIONS[2]);
  const [topic, setTopic] = useState('');
  const [summary, setSummary] = useState('');
  const [takeawayInput, setTakeawayInput] = useState('');
  const [keyTakeaways, setKeyTakeaways] = useState<string[]>([]);
  const [practiceMinutes, setPracticeMinutes] = useState<number>(45);
  const [selfRating, setSelfRating] = useState<DiarySelfRating>('confident');
  const [questionForInstructor, setQuestionForInstructor] = useState('');
  const [attachments, setAttachments] = useState<DiaryAttachment[]>([]);
  const [savedMediaIds, setSavedMediaIds] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [notice, setNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // History filter & Lightbox state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DiaryEntry['status']>('all');
  const [photosOnly, setPhotosOnly] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    attachments: DiaryAttachment[];
    index: number;
    title: string;
    subtitle?: string;
  } | null>(null);

  const todaysAttendance = attendance.find(
    (a) => a.studentId === student.id && a.date === entryDate
  );
  const isAbsentOrLeave =
    todaysAttendance && (todaysAttendance.status === 'absent' || todaysAttendance.status === 'leave');

  const stats = useMemo(() => computeDiarySummaryStats(myEntries), [myEntries]);
  const filteredEntries = useMemo(
    () =>
      filterDiaryEntries(myEntries, {
        search: searchQuery,
        status: statusFilter,
        photosOnly,
      }),
    [myEntries, photosOnly, searchQuery, statusFilter]
  );

  const handleFilesSelected = async (fileList: FileList | null) => {
    setUploadError('');
    if (!fileList || fileList.length === 0 || isUploading) return;

    const remainingSlots = MAX_DIARY_IMAGES - attachments.length;
    if (remainingSlots <= 0) {
      setUploadError(`Aik diary mein ziyada se ziyada ${MAX_DIARY_IMAGES} tasweerein attach ho sakti hain.`);
      return;
    }

    const incoming = Array.from(fileList).slice(0, remainingSlots);
    const errors: string[] = [];
    setIsUploading(true);
    try {
      for (const file of incoming) {
        const validation = validateDiaryImageFile(file.size, file.type);
        if (!validation.valid) {
          errors.push(`${file.name}: ${validation.reason || 'Sirf JPG, PNG ya WebP image select karein.'}`);
          continue;
        }

        let uploadedMediaId: string | null = null;
        try {
          const uploaded = await uploadAcademyImage(file, 'diary');
          uploadedMediaId = uploaded.mediaId;
          const url = await fetchPrivateMediaObjectUrl(uploaded.mediaId);
          const uploadedAt = `${new Date(uploaded.uploadedAt).toLocaleString('en-GB', {
            timeZone: 'Asia/Karachi',
            hour12: false,
          })} PKT`;
          setAttachments((prev) => {
            if (prev.length >= MAX_DIARY_IMAGES) {
              URL.revokeObjectURL(url);
              return prev;
            }
            return [...prev, {
              id: uploaded.mediaId,
              mediaId: uploaded.mediaId,
              url,
              fileName: uploaded.fileName,
              fileSizeBytes: uploaded.byteSize,
              uploadedAt,
            }];
          });
        } catch (error) {
          if (uploadedMediaId) await deleteAcademyMedia(uploadedMediaId).catch(() => undefined);
          errors.push(`${file.name}: ${error instanceof Error ? error.message : 'Upload failed.'}`);
        }
      }
    } finally {
      setIsUploading(false);
    }

    if (errors.length > 0) setUploadError(errors.join(' '));
  };

  const handleAddTakeaway = () => {
    const clean = takeawayInput.trim();
    if (!clean) return;
    if (!keyTakeaways.includes(clean)) {
      setKeyTakeaways((prev) => [...prev, clean].slice(0, 8));
    }
    setTakeawayInput('');
  };

  const handleResetComposer = async () => {
    const unsavedMedia = attachments.filter((item) => item.mediaId && !savedMediaIds.includes(item.mediaId));
    await Promise.all(unsavedMedia.map((item) => deleteAcademyMedia(item.mediaId!).catch(() => undefined)));
    attachments.filter((item) => !savedMediaIds.includes(item.mediaId || '')).forEach((item) => URL.revokeObjectURL(item.url));
    setTopic('');
    setSummary('');
    setTakeawayInput('');
    setKeyTakeaways([]);
    setPracticeMinutes(45);
    setSelfRating('confident');
    setQuestionForInstructor('');
    setAttachments([]);
    setSavedMediaIds([]);
    setUploadError('');
    setNotice('');
  };

  const handleLoadEntryIntoEditor = (entry: DiaryEntry) => {
    setEntryDate(entry.date);
    setModuleName(entry.moduleName || DIARY_MODULE_OPTIONS[0]);
    setTopic(entry.topic);
    setSummary(entry.summary);
    setKeyTakeaways(entry.keyTakeaways ?? []);
    setPracticeMinutes(entry.practiceMinutes ?? 45);
    setSelfRating(entry.selfRating ?? 'confident');
    setQuestionForInstructor(entry.questionForInstructor ?? '');
    const loadedAttachments = getDiaryAttachments(entry);
    setAttachments(loadedAttachments);
    setSavedMediaIds(loadedAttachments.map((item) => item.mediaId).filter((id): id is string => Boolean(id)));
    setUploadError('');
    setNotice(`"${entry.topic}" editor mein load ho gaya — tabdeeli kar ke Submit karein.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (status: 'draft' | 'pending') => {
    setUploadError('');
    setNotice('');
    if (isUploading || isSaving) return;
    if (!topic.trim() || summary.trim().length < 15) {
      setUploadError('Meharbani farma kar Class Topic aur kam az kam 15 haroof ka Work Summary likhein.');
      return;
    }

    const pendingTakeaways = takeawayInput.trim()
      ? Array.from(new Set([...keyTakeaways, takeawayInput.trim()]))
      : keyTakeaways;
    setIsSaving(true);
    try {
      await saveDiaryEntry({
        studentId: student.id,
        batchId: student.batchId,
        date: entryDate,
        moduleName,
        topic: topic.trim(),
        summary: summary.trim(),
        keyTakeaways: pendingTakeaways.length > 0 ? pendingTakeaways : undefined,
        practiceMinutes,
        selfRating,
        questionForInstructor: questionForInstructor.trim() || undefined,
        imageUrl: attachments[0]?.url || undefined,
        images: attachments.length > 0 ? attachments : undefined,
        status,
      });
      setSavedMediaIds(attachments.map((item) => item.mediaId).filter((id): id is string => Boolean(id)));
      if (takeawayInput.trim()) {
        setKeyTakeaways(pendingTakeaways);
        setTakeawayInput('');
      }
      setNotice(status === 'draft'
        ? 'Diary draft database mein mehfooz ho gayi.'
        : 'Daily Diary aur tasweerein database mein save ho kar Ustad / Admin ke review ke liye bhej di gayin!');
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Diary save nahi ho saki. Dobara koshish karein.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <StudentShell
      title="Daily Diary & Work Upload Studio"
      subtitle="Aaj ka practical kaam, key formulas aur tasweerein upload karein — Ustad aur Admin seedha dekh sakte hain"
    >
      <div className="flex flex-col gap-5">
        {/* Colorful Summary KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <ColorfulStatCard
            label="Total Diaries"
            value={`${stats.total}`}
            subtext={`${stats.totalPhotos} uploaded photos`}
            icon="menu_book"
            tone="indigo"
            compact
          />
          <ColorfulStatCard
            label="Reviewed"
            value={`${stats.reviewed}`}
            subtext="Ustad feedback checked"
            icon="verified"
            tone="teal"
            compact
          />
          <ColorfulStatCard
            label="Pending Review"
            value={`${stats.pending}`}
            subtext={`${stats.draft} saved draft`}
            icon="schedule"
            tone="amber"
            compact
          />
          <ColorfulStatCard
            label="Practice Logged"
            value={`${stats.totalPracticeMinutes}m`}
            subtext="Rozana lab mashq"
            icon="timer"
            tone="blue"
            compact
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* LEFT: Advanced Daily Diary Composer */}
          <section className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden shadow-sm">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0F766E]" />
            <div className="p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-headline text-title-lg text-midnight-navy">
                    New Daily Diary Entry
                  </h2>
                  <p className="font-body text-[12.5px] text-light-on-surface-variant mt-0.5">
                    Aaj jo seekha uska khulasa aur lab/notebook ki 1–4 tasweerein upload karein (Admin &amp; Ustad ke liye live).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetComposer}
                  className="min-h-[34px] px-3 rounded-lg border border-light-outline-variant font-label text-[12px] font-semibold text-midnight-navy hover:bg-mist"
                >
                  Clear Form
                </button>
              </div>

              {isAbsentOrLeave && (
                <div className="p-3 rounded-lg bg-[#FFFBEB] border border-amber-300 text-midnight-navy font-body text-[12.5px] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#B45309] shrink-0" aria-hidden="true">
                    pause_circle
                  </span>
                  <span>
                    {entryDate} ko aap ki hazri{' '}
                    <strong>{todaysAttendance?.status.toUpperCase()}</strong> lagi thi — koi backlog nahi banay ga, agli class se jari rakhein.
                  </span>
                </div>
              )}

              {uploadError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-danger-soft border border-danger/30 text-danger font-label text-[12.5px] flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                    error
                  </span>
                  <span>{uploadError}</span>
                </div>
              )}
              {notice && (
                <div
                  role="status"
                  className="p-3 rounded-lg bg-[#F0FDFA] border border-[#0F766E]/30 text-[#0F766E] font-label text-[12.5px] flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                    check_circle
                  </span>
                  <span>{notice}</span>
                </div>
              )}

              {/* Quick Topic Presets */}
              <div className="flex flex-col gap-1.5">
                <span className="font-label text-[11.5px] font-bold text-light-on-surface-variant">
                  Quick Fill Templates (Click karein ya khud likhein):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {TOPIC_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.topic}
                      type="button"
                      onClick={() => {
                        setModuleName(tpl.module);
                        setTopic(tpl.topic);
                        if (!summary.trim()) setSummary(tpl.summary);
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant bg-mist font-label text-[11.5px] text-midnight-navy hover:bg-soft-cream transition-colors"
                    >
                      {tpl.topic.split(':')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date, Module & Practice Minutes */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-4">
                  <label
                    htmlFor="diary-date"
                    className="block font-label text-[12px] font-semibold text-midnight-navy mb-1"
                  >
                    Entry Date
                  </label>
                  <input
                    id="diary-date"
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-[13px] bg-light-surface"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label
                    htmlFor="diary-module"
                    className="block font-label text-[12px] font-semibold text-midnight-navy mb-1"
                  >
                    Skill Module
                  </label>
                  <select
                    id="diary-module"
                    value={moduleName}
                    onChange={(e) => setModuleName(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-[13px] bg-light-surface"
                  >
                    {DIARY_MODULE_OPTIONS.map((mod) => (
                      <option key={mod} value={mod}>
                        {mod}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="diary-minutes"
                    className="block font-label text-[12px] font-semibold text-midnight-navy mb-1"
                  >
                    Practice (Mins)
                  </label>
                  <select
                    id="diary-minutes"
                    value={practiceMinutes}
                    onChange={(e) => setPracticeMinutes(Number(e.target.value))}
                    className="w-full min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-[13px] bg-light-surface tabular-nums"
                  >
                    {[15, 30, 45, 60, 75, 90, 120].map((m) => (
                      <option key={m} value={m}>
                        {m} mins
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Class Topic */}
              <div>
                <label
                  htmlFor="diary-topic"
                  className="block font-label text-[12px] font-semibold text-midnight-navy mb-1"
                >
                  Class Topic
                </label>
                <input
                  id="diary-topic"
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Maslan: MS Excel VLOOKUP Formula & Fee Invoice Print Setup"
                  className="w-full min-h-[42px] rounded-lg border border-light-outline-variant px-3 text-[13.5px]"
                />
              </div>

              {/* Work Summary */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="diary-summary"
                    className="font-label text-[12px] font-semibold text-midnight-navy"
                  >
                    Aaj Ka Kaam / Learning Summary
                  </label>
                  <span
                    className={`font-label text-[11.5px] tabular-nums ${
                      summary.trim().length >= 15 ? 'text-[#0F766E]' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {summary.trim().length} / 15+ haroof
                  </span>
                </div>
                <textarea
                  id="diary-summary"
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Tafseel se likhein ke aaj class aur lab mein aap ne kya seekha, kya banaya, ya typing mein kya behtari ayi..."
                  className="w-full rounded-lg border border-light-outline-variant p-3 text-[13.5px]"
                />
              </div>

              {/* Key Takeaways + Question for Ustad */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="diary-takeaway"
                    className="font-label text-[12px] font-semibold text-midnight-navy"
                  >
                    Key Points / Shortcuts (Optional)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="diary-takeaway"
                      type="text"
                      value={takeawayInput}
                      onChange={(e) => setTakeawayInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTakeaway();
                        }
                      }}
                      placeholder="e.g. Ctrl+Shift+L Filter"
                      className="flex-1 min-w-0 min-h-[38px] rounded-lg border border-light-outline-variant px-3 text-[12.5px]"
                    />
                    <button
                      type="button"
                      onClick={handleAddTakeaway}
                      className="min-h-[38px] px-3 rounded-lg bg-mist border border-light-outline-variant font-label text-[12px] font-semibold text-midnight-navy hover:bg-soft-cream shrink-0"
                    >
                      Add
                    </button>
                  </div>
                  {keyTakeaways.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {keyTakeaways.map((tk) => (
                        <button
                          key={tk}
                          type="button"
                          onClick={() => setKeyTakeaways((prev) => prev.filter((item) => item !== tk))}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-mist border border-light-outline-variant font-label text-[11.5px] text-midnight-navy hover:bg-danger-soft"
                          title="Remove point"
                        >
                          <span>{tk}</span>
                          <span aria-hidden="true">×</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="diary-question"
                    className="block font-label text-[12px] font-semibold text-midnight-navy mb-1"
                  >
                    Ustad Se Sawal / Mushkil (Optional)
                  </label>
                  <input
                    id="diary-question"
                    type="text"
                    value={questionForInstructor}
                    onChange={(e) => setQuestionForInstructor(e.target.value)}
                    placeholder="Agar kisi step mein madad chahiye to yahan likhein..."
                    className="w-full min-h-[38px] rounded-lg border border-light-outline-variant px-3 text-[12.5px]"
                  />
                </div>
              </div>

              {/* Self-Confidence Selector */}
              <div className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold text-midnight-navy">
                  Aaj ke Lesson par Aap ka Confidence Level:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(DIARY_SELF_RATING_LABELS) as DiarySelfRating[]).map((ratingKey) => {
                    const active = selfRating === ratingKey;
                    const meta = DIARY_SELF_RATING_LABELS[ratingKey];
                    return (
                      <button
                        key={ratingKey}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelfRating(ratingKey)}
                        className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-left transition-all ${
                          active
                            ? 'bg-midnight-navy text-pure-white border-midnight-navy shadow-sm'
                            : 'bg-mist border-light-outline-variant text-midnight-navy hover:bg-soft-cream'
                        }`}
                      >
                        <div className="font-label text-[11.5px] font-bold">{meta.romanUrdu}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multi-Image Dropzone (Up to 4 Photos) */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFiles(true);
                }}
                onDragLeave={() => setIsDraggingFiles(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFiles(false);
                  handleFilesSelected(e.dataTransfer.files);
                }}
                className={`p-4 rounded-xl border-2 border-dashed transition-colors flex flex-col gap-3 ${
                  isDraggingFiles
                    ? 'border-light-primary bg-[#EFF6FF]'
                    : 'border-light-outline-variant bg-mist'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <div className="font-label text-[12.5px] font-bold text-midnight-navy">
                      Upload Diary / Lab Photos ({attachments.length} / {MAX_DIARY_IMAGES})
                    </div>
                    <p className="font-body text-[11.5px] text-light-on-surface-variant">
                      Apne kaam ka screenshot ya notebook photo lagayein (JPG, PNG, WebP · original max 20 MB; upload 1.5 MB tak compress hota hai). Admin aur Ustad aap ki sab tasweerein review ke waqt dekh sakte hain.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      id="diary-photo-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(e) => {
                        void handleFilesSelected(e.target.files);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                    <button
                      type="button"
                      disabled={attachments.length >= MAX_DIARY_IMAGES || isUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[38px] px-3.5 rounded-lg bg-light-surface border border-light-outline-variant font-label text-[12px] font-bold text-midnight-navy inline-flex items-center gap-1.5 hover:bg-soft-cream disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        add_photo_alternate
                      </span>
                      <span>{isUploading ? 'Compressing & uploading…' : 'Add Photo(s)'}</span>
                    </button>
                  </div>
                </div>

                {attachments.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {attachments.map((att, index) => (
                      <div
                        key={att.id}
                        className="rounded-lg border border-light-outline-variant bg-light-surface overflow-hidden flex items-center gap-2.5 p-2"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxState({
                              attachments,
                              index,
                              title: topic || 'Diary Attachment Preview',
                              subtitle: `${entryDate} · ${moduleName}`,
                            })
                          }
                          aria-label={`Preview ${att.fileName}`}
                          className="w-20 h-16 rounded overflow-hidden shrink-0 bg-soft-cream border border-light-outline-variant"
                        >
                          <img
                            src={att.url}
                            alt={att.fileName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                          <div className="font-label text-[12px] font-bold text-midnight-navy truncate">
                            {index === 0 ? `Primary · ${att.fileName}` : att.fileName}
                          </div>
                          <div className="font-label text-[11px] text-light-on-surface-variant tabular-nums">
                            {formatAttachmentSize(att.fileSizeBytes) || 'Ready to upload'}
                          </div>
                          <div className="flex items-center gap-3 mt-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxState({
                                  attachments,
                                  index,
                                  title: topic || 'Diary Attachment Preview',
                                  subtitle: `${entryDate} · ${moduleName}`,
                                })
                              }
                              className="font-label text-[11.5px] font-semibold text-light-primary hover:underline"
                            >
                              Zoom
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAttachments((prev) => prev.filter((item) => item.id !== att.id));
                                if (att.mediaId && !savedMediaIds.includes(att.mediaId)) {
                                  void deleteAcademyMedia(att.mediaId).catch((error) => setUploadError(error instanceof Error ? error.message : 'Image cleanup failed.'));
                                  URL.revokeObjectURL(att.url);
                                }
                              }}
                              className="font-label text-[11.5px] font-semibold text-danger hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void handleSave('draft')}
                  disabled={isSaving || isUploading}
                  className="min-h-[42px] px-4 rounded-lg border border-light-outline-variant font-label text-[13px] font-bold text-midnight-navy hover:bg-mist"
                >
                  {isSaving ? 'Saving…' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave('pending')}
                  disabled={isSaving || isUploading}
                  className="min-h-[42px] px-5 rounded-lg bg-light-primary text-light-on-primary font-label text-[13px] font-bold hover:bg-midnight-navy transition-colors inline-flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    cloud_upload
                  </span>
                  <span>{isSaving ? 'Saving…' : 'Submit Diary to Ustad'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT: Searchable & Filterable Diary History Gallery */}
          <section className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden shadow-sm">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#0F766E] to-[#D97706]" />
            <div className="p-4 sm:p-5 flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-title-lg text-midnight-navy">
                  Diary History Gallery ({filteredEntries.length})
                </h2>
              </div>

              {/* Search & Status Filters */}
              <div className="flex flex-col gap-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search diary entries"
                  placeholder="Topic, module ya sawal search karein..."
                  className="w-full min-h-[38px] rounded-lg border border-light-outline-variant px-3 text-[13px]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-mist">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'reviewed', label: 'Reviewed' },
                        { id: 'pending', label: 'Pending' },
                        { id: 'draft', label: 'Draft' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className={`px-2.5 py-1 rounded font-label text-[11.5px] font-semibold transition-colors ${
                          statusFilter === tab.id
                            ? 'bg-light-surface text-midnight-navy shadow-sm'
                            : 'text-light-on-surface-variant hover:text-midnight-navy'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    aria-pressed={photosOnly}
                    onClick={() => setPhotosOnly((v) => !v)}
                    className={`min-h-[32px] px-2.5 rounded-lg border font-label text-[11.5px] font-semibold inline-flex items-center gap-1 ${
                      photosOnly
                        ? 'bg-midnight-navy text-pure-white border-midnight-navy'
                        : 'bg-light-surface border-light-outline-variant text-midnight-navy hover:bg-mist'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      photo_library
                    </span>
                    <span>With Photos</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {filteredEntries.length === 0 ? (
                  <div className="p-5 rounded-xl bg-mist border border-light-outline-variant text-center flex flex-col items-center gap-1.5">
                    <span className="material-symbols-outlined text-[26px] text-light-on-surface-variant" aria-hidden="true">
                      menu_book
                    </span>
                    <div className="font-headline text-title-sm text-midnight-navy">
                      Koi Diary Entry Nahi Mili
                    </div>
                    <p className="font-body text-[12.5px] text-light-on-surface-variant">
                      Filter tabdeel karein ya upar se apni pehli Daily Diary upload karein.
                    </p>
                  </div>
                ) : (
                  filteredEntries.map((entry) => {
                    const entryPhotos = getDiaryAttachments(entry);
                    const ratingMeta = entry.selfRating
                      ? DIARY_SELF_RATING_LABELS[entry.selfRating]
                      : null;
                    return (
                      <article
                        key={entry.id}
                        className="p-3.5 rounded-xl bg-mist border border-light-outline-variant flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[12px] font-label">
                          <span className="text-light-on-surface-variant tabular-nums font-semibold">
                            {entry.date}
                            {entry.practiceMinutes ? ` · ${entry.practiceMinutes}m` : ''}
                          </span>
                          <span
                            className={`font-bold ${
                              entry.status === 'reviewed'
                                ? 'text-[#0F766E]'
                                : entry.status === 'pending'
                                  ? 'text-[#B45309]'
                                  : 'text-light-on-surface-variant'
                            }`}
                          >
                            {entry.status === 'reviewed'
                              ? 'Reviewed'
                              : entry.status === 'pending'
                                ? 'Pending Review'
                                : 'Draft'}
                          </span>
                        </div>

                        {entry.moduleName && (
                          <div className="font-label text-[11.5px] text-light-primary font-semibold">
                            {entry.moduleName}
                            {ratingMeta ? ` · ${ratingMeta.romanUrdu}` : ''}
                          </div>
                        )}

                        <h3 className="font-headline text-[15.5px] font-bold text-midnight-navy leading-snug">
                          {entry.topic}
                        </h3>
                        <p className="font-body text-[13px] text-light-on-surface-variant leading-relaxed">
                          {entry.summary}
                        </p>

                        {entry.keyTakeaways && entry.keyTakeaways.length > 0 && (
                          <div className="font-body text-[12px] text-midnight-navy/85">
                            <strong>Key Points:</strong> {entry.keyTakeaways.join(' · ')}
                          </div>
                        )}

                        {entry.questionForInstructor && (
                          <div className="p-2.5 rounded-lg bg-[#FFFBEB] border border-amber-300/60 text-[12px] text-midnight-navy">
                            <strong>Ustad se Sawal:</strong> {entry.questionForInstructor}
                          </div>
                        )}

                        {entryPhotos.length > 0 && (
                          <div
                            className={`grid gap-2 mt-1 ${
                              entryPhotos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                            }`}
                          >
                            {entryPhotos.map((att, index) => (
                              <button
                                key={att.id}
                                type="button"
                                onClick={() =>
                                  setLightboxState({
                                    attachments: entryPhotos,
                                    index,
                                    title: entry.topic,
                                    subtitle: `${entry.date} · ${entry.moduleName || 'Daily Diary'}`,
                                  })
                                }
                                aria-label={`View ${att.fileName}`}
                                className="relative group rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface h-32 text-left"
                              >
                                <img
                                  src={att.url}
                                  alt={att.caption || entry.topic}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                                />
                                <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-[#0B1633]/80 text-pure-white font-label text-[10.5px]">
                                  Zoom
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        {entry.feedback && (
                          <div className="p-3 rounded-lg bg-[#F0FDFA] border border-[#0F766E]/25 text-midnight-navy font-body text-[12.5px] mt-1">
                            <strong className="text-[#0F766E]">
                              Instructor Feedback ({entry.reviewedBy || 'Ustad'}):
                            </strong>{' '}
                            {entry.feedback}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleLoadEntryIntoEditor(entry)}
                            className="min-h-[32px] px-3 rounded border border-light-outline-variant bg-light-surface font-label text-[11.5px] font-semibold text-midnight-navy hover:bg-soft-cream"
                          >
                            {entry.status === 'draft' ? 'Edit Draft & Submit' : 'Load in Editor'}
                          </button>
                          {entry.status === 'draft' && (
                            <button
                              type="button"
                              onClick={() => void deleteDraftDiaryEntry(entry.id).catch((error) => setUploadError(error instanceof Error ? error.message : 'Draft delete nahi ho saka.'))}
                              className="min-h-[32px] px-3 rounded border border-danger/30 font-label text-[11.5px] font-semibold text-danger hover:bg-danger-soft"
                            >
                              Delete Draft
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {lightboxState && (
        <DiaryImageLightbox
          attachments={lightboxState.attachments}
          activeIndex={lightboxState.index}
          title={lightboxState.title}
          subtitle={lightboxState.subtitle}
          onChangeIndex={(nextIndex) =>
            setLightboxState((prev) => (prev ? { ...prev, index: nextIndex } : null))
          }
          onClose={() => setLightboxState(null)}
        />
      )}
    </StudentShell>
  );
};
