import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdminDiaryCard } from '../../components/AdminDiaryCard';
import { TypingLessonInlineEditor } from '../../components/TypingLessonInlineEditor';
import { TypingAssessmentReviewQueue } from '../../components/TypingAssessmentReviewQueue';
import { AdminShell } from '../../components/AdminShell';
import { ColorfulStatCard } from '../../components/ColorfulStatCard';
import { DiaryImageLightbox } from '../../components/DiaryImageLightbox';
import { useAcademy } from '../../context/AcademyContext';

import {
  computeDiarySummaryStats,
  filterDiaryEntries,
} from '../../lib/diary';
import { BATCHES, getAcademyToday, type BatchNumber } from '../../lib/domain';
import { evaluateStudentCompositeMetrics } from '../../lib/intelligence';
import {
  downloadSampleDailyTestJson,
  parseDailyTestJson,
  SAMPLE_DAILY_TEST_JSON,
  type ParsedDailyTestDraft,
} from '../../lib/testImport';
import type {
  CheckpointRule,
  DailyTest,
  DailyTestQuestion,
  DiaryAttachment,
  DiaryEntry,
  LearningResource,
  TypingLesson,
} from '../../types/academy';

type OpsTab =
  | 'tests'
  | 'typing'
  | 'diary'
  | 'lectures'
  | 'syllabus'
  | 'sources'
  | 'spotlights';

const TAB_ITEMS: { id: OpsTab; label: string; icon: string }[] = [
  { id: 'tests', label: 'Daily Tests', icon: 'quiz' },
  { id: 'typing', label: 'Typing', icon: 'keyboard' },
  { id: 'diary', label: 'Diary', icon: 'menu_book' },
  { id: 'lectures', label: 'Lectures Archive', icon: 'smart_display' },
  { id: 'syllabus', label: 'Syllabus', icon: 'account_tree' },
  { id: 'sources', label: 'Sources & Notices', icon: 'campaign' },
  { id: 'spotlights', label: 'WPM & Spotlights', icon: 'workspace_premium' },
];

export const AdminLearningOpsPage: React.FC = () => {
  const {
    session,
    visibleStudents,
    attendance,
    typingSessions,
    testAttempts,
    holidays,
    dailyTests,
    addDailyTest,
    updateDailyTestStatus,
    deleteDailyTest,
    typingLessons,
    importTypingLessons,
    diaryEntries,
    reviewDiaryEntry,
    moderateDeleteDiaryEntry,
    resources,
    addResource,
    deleteResource,
    announcements,
    addAnnouncement,
    lectureArchive,
    addLectureArchiveEntry,
    syllabusNodes,
    toggleSyllabusBatchCompletion,
    reorderSyllabusNode,
    updateSyllabusCheckpointRule,
    wpmConfig,
    updateWpmConfig,
    spotlightOverride,
    setSpotlightOverride,
    archiveSpotlightToHallOfFame,
  } = useAcademy();

  const [activeTab, setActiveTab] = useState<OpsTab>('tests');
  const [persistenceError, setPersistenceError] = useState<string | null>(null);
  const isSuperAdmin = session?.role === 'super_admin';
  const visibleIds = new Set(visibleStudents.map((s) => s.id));
  const defaultBatch = (session?.assignedBatchNumber ?? 1) as BatchNumber;

  // Test studio mode & feedback
  const [testMode, setTestMode] = useState<'manual' | 'json'>('manual');
  const [testMsg, setTestMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Manual multi-question test builder state
  const [testTitle, setTestTitle] = useState('');
  const [testDate, setTestDate] = useState(getAcademyToday());
  const [testBatchScope, setTestBatchScope] = useState<'all' | BatchNumber>(
    isSuperAdmin ? 'all' : defaultBatch
  );
  const [queuedQuestions, setQueuedQuestions] = useState<DailyTestQuestion[]>([]);
  const [questionPrompt, setQuestionPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctKey, setCorrectKey] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [questionModule, setQuestionModule] = useState('MS_OFFICE');

  // Upload JSON Test File state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDraggingJson, setIsDraggingJson] = useState(false);
  const [testJsonText, setTestJsonText] = useState('');
  const [testJsonFileName, setTestJsonFileName] = useState('');
  const [testJsonErrors, setTestJsonErrors] = useState<string[]>([]);
  const [pendingJsonTest, setPendingJsonTest] = useState<ParsedDailyTestDraft | null>(null);

  // Daily Tests library filter & preview
  const [testSearch, setTestSearch] = useState('');
  const [testStatusFilter, setTestStatusFilter] = useState<'all' | DailyTest['status']>('all');
  const [expandedTestId, setExpandedTestId] = useState<string | null>(null);
  const [confirmDeleteTestId, setConfirmDeleteTestId] = useState<string | null>(null);

  // Typing JSON import state
  const [jsonInput, setJsonInput] = useState('');
  const [jsonMsg, setJsonMsg] = useState('');

  // Diary review feedback, filters & lightbox state
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  const [diaryModReasonMap, setDiaryModReasonMap] = useState<Record<string, string>>({});
  const [diarySearch, setDiarySearch] = useState('');
  const [diaryStatusFilter, setDiaryStatusFilter] = useState<'all' | DiaryEntry['status']>('all');
  const [diaryBatchFilter, setDiaryBatchFilter] = useState<string>('all');
  const [diaryPhotosOnly, setDiaryPhotosOnly] = useState(false);
  const [diaryOpMsg, setDiaryOpMsg] = useState('');
  const [diaryLightbox, setDiaryLightbox] = useState<{
    attachments: DiaryAttachment[];
    index: number;
    title: string;
    subtitle?: string;
  } | null>(null);

  // Resource & Announcement state
  const [resTitle, setResTitle] = useState('');
  const [resModule, setResModule] = useState('MS Office (Word, Excel, PowerPoint)');
  const [resType, setResType] = useState<LearningResource['resourceType']>('workbook');
  const [resUrl, setResUrl] = useState('');
  const [resDesc, setResDesc] = useState('');
  const [resMsg, setResMsg] = useState('');
  const [resourceDeleteBusy, setResourceDeleteBusy] = useState<string | null>(null);

  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annCategory, setAnnCategory] = useState<
    'General' | 'Holidays' | 'Schedule' | 'Tests/Events'
  >('General');
  const [annPinned, setAnnPinned] = useState(false);

  // Daily Lecture Archive state
  const [lecDate, setLecDate] = useState(getAcademyToday());
  const [lecModule, setLecModule] = useState('AI_WEB_DEV');
  const [lecBatchScope, setLecBatchScope] = useState<'all' | BatchNumber>('all');
  const [lecTitle, setLecTitle] = useState('');
  const [lecVideoUrl, setLecVideoUrl] = useState('');
  const [lecSummary, setLecSummary] = useState('');
  const [lecTakeaways, setLecTakeaways] = useState('');
  const [lecRevision, setLecRevision] = useState('');
  const [lecMsg, setLecMsg] = useState('');
  const [lecSearch, setLecSearch] = useState('');

  // WPM & Spotlight Override state
  const [enMinWpm, setEnMinWpm] = useState(wpmConfig.enMinWpm);
  const [urMinWpm, setUrMinWpm] = useState(wpmConfig.urMinWpm);
  const [minAcc, setMinAcc] = useState(wpmConfig.minAccuracy);
  const [wkTestMin, setWkTestMin] = useState(wpmConfig.weeklyTestThreshold);
  const [moTestMin, setMoTestMin] = useState(wpmConfig.monthlyTestThreshold);
  const [wkStuIds, setWkStuIds] = useState<string[]>(() =>
    spotlightOverride.weekStudentIds && spotlightOverride.weekStudentIds.length > 0
      ? spotlightOverride.weekStudentIds
      : spotlightOverride.weekStudentId
        ? [spotlightOverride.weekStudentId]
        : []
  );
  const [moStuIds, setMoStuIds] = useState<string[]>(() =>
    spotlightOverride.monthStudentIds && spotlightOverride.monthStudentIds.length > 0
      ? spotlightOverride.monthStudentIds
      : spotlightOverride.monthStudentId
        ? [spotlightOverride.monthStudentId]
        : []
  );
  const [spotWeekNote, setSpotWeekNote] = useState(spotlightOverride.weekNote ?? '');
  const [spotMonthNote, setSpotMonthNote] = useState(spotlightOverride.monthNote ?? '');
  const [spotMsg, setSpotMsg] = useState('');

  useEffect(() => {
    setWkStuIds(
      spotlightOverride.weekStudentIds && spotlightOverride.weekStudentIds.length > 0
        ? spotlightOverride.weekStudentIds
        : spotlightOverride.weekStudentId
          ? [spotlightOverride.weekStudentId]
          : []
    );
    setMoStuIds(
      spotlightOverride.monthStudentIds && spotlightOverride.monthStudentIds.length > 0
        ? spotlightOverride.monthStudentIds
        : spotlightOverride.monthStudentId
          ? [spotlightOverride.monthStudentId]
          : []
    );
    setSpotWeekNote(spotlightOverride.weekNote ?? '');
    setSpotMonthNote(spotlightOverride.monthNote ?? '');
  }, [spotlightOverride]);

  const handleQueueQuestion = () => {
    if (!questionPrompt.trim()) {
      setTestMsg({ type: 'error', text: 'Pehle sawal ka prompt darj karein.' });
      return;
    }
    const q: DailyTestQuestion = {
      id: `q-${Date.now()}-${queuedQuestions.length + 1}`,
      prompt: questionPrompt.trim(),
      options: [
        { key: 'A', text: optA.trim() || 'Option A' },
        { key: 'B', text: optB.trim() || 'Option B' },
        { key: 'C', text: optC.trim() || 'Option C' },
        { key: 'D', text: optD.trim() || 'Option D' },
      ],
      correctKey,
      moduleCode: questionModule,
    };
    setQueuedQuestions((prev) => [...prev, q]);
    setQuestionPrompt('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setCorrectKey('A');
    setTestMsg({
      type: 'success',
      text: `Sawal #${queuedQuestions.length + 1} shamil ho gaya. Mazeed sawal add karein ya test publish karein.`,
    });
  };

  const handleSaveManualTest = async (status: 'published' | 'draft') => {
    if (!testTitle.trim()) {
      setTestMsg({ type: 'error', text: 'Test ka Title likhna zaroori hai.' });
      return;
    }
    const allQuestions = [...queuedQuestions];
    if (questionPrompt.trim()) {
      allQuestions.push({
        id: `q-${Date.now()}-final`,
        prompt: questionPrompt.trim(),
        options: [
          { key: 'A', text: optA.trim() || 'Option A' },
          { key: 'B', text: optB.trim() || 'Option B' },
          { key: 'C', text: optC.trim() || 'Option C' },
          { key: 'D', text: optD.trim() || 'Option D' },
        ],
        correctKey,
        moduleCode: questionModule,
      });
    }
    if (allQuestions.length < 20 || allQuestions.length > 40) {
      setTestMsg({
        type: 'error',
        text: 'Daily Test mein 20 se 40 MCQs honay chahiyen.',
      });
      return;
    }

    const effectiveAll = isSuperAdmin && testBatchScope === 'all';
    const targetBatch: BatchNumber = effectiveAll
      ? 1
      : isSuperAdmin
      ? (testBatchScope as BatchNumber)
      : defaultBatch;

    let created: DailyTest;
    try {
      created = await addDailyTest({
      date: testDate || getAcademyToday(),
      batchNumber: targetBatch,
      batchId: `batch-${targetBatch}`,
      targetAllBatches: effectiveAll,
      title: testTitle.trim(),
      durationSeconds: 25 * 60,
      status,
      questions: allQuestions,
      });
    } catch (error) {
      setTestMsg({ type: 'error', text: error instanceof Error ? error.message : 'Test save nahi ho saka.' });
      return;
    }

    setTestTitle('');
    setQueuedQuestions([]);
    setQuestionPrompt('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setCorrectKey('A');
    setExpandedTestId(created.id);
    setTestMsg({
      type: 'success',
      text:
        status === 'published'
          ? `Test "${created.title}" (${created.questions.length} MCQs) approve aur publish ho gaya! Answer key sham 7:00 PM PKT tak locked rahay gi.`
          : `Test "${created.title}" draft ke tor par mehfooz ho gaya.`,
    });
  };

  const validateAndPreviewTestJson = (rawText: string) => {
    const res = parseDailyTestJson(rawText);
    if (!res.ok) {
      setTestJsonErrors(res.errors);
      setPendingJsonTest(null);
      return;
    }
    setTestJsonErrors([]);
    setPendingJsonTest(
      isSuperAdmin
        ? res.test
        : { ...res.test, targetAllBatches: false, batchNumber: defaultBatch }
    );
    setTestMsg({
      type: 'success',
      text: `JSON file bilkul sahi hai — ${res.test.questions.length} sawalat preview ke liye tayar hain. Nechy check kar ke Approve & Publish karein.`,
    });
  };

  const handleJsonFileSelected = (file: File | undefined) => {
    if (!file) return;
    setTestJsonFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setTestJsonText(text);
      validateAndPreviewTestJson(text);
    };
    reader.readAsText(file);
  };

  const handleApproveJsonTest = async (status: 'published' | 'draft') => {
    if (!pendingJsonTest) return;
    if (!pendingJsonTest.title.trim() || pendingJsonTest.questions.length < 20 || pendingJsonTest.questions.length > 40) {
      setTestJsonErrors(['Test title aur 20 se 40 MCQs zaroori hain.']);
      return;
    }
    const effectiveAll = isSuperAdmin ? pendingJsonTest.targetAllBatches : false;
    const targetBatch = isSuperAdmin ? pendingJsonTest.batchNumber : defaultBatch;
    let created: DailyTest;
    try {
      created = await addDailyTest({
      date: pendingJsonTest.date || getAcademyToday(),
      batchNumber: targetBatch,
      batchId: `batch-${targetBatch}`,
      targetAllBatches: effectiveAll,
      title: pendingJsonTest.title.trim(),
      durationSeconds: 25 * 60,
      status,
      questions: pendingJsonTest.questions,
      });
    } catch (error) {
      setTestMsg({ type: 'error', text: error instanceof Error ? error.message : 'JSON test save nahi ho saka.' });
      return;
    }
    setPendingJsonTest(null);
    setTestJsonText('');
    setTestJsonFileName('');
    setTestJsonErrors([]);
    setExpandedTestId(created.id);
    setTestMsg({
      type: 'success',
      text:
        status === 'published'
          ? `Approved! "${created.title}" (${created.questions.length} MCQs) ${
              effectiveAll ? 'tamam students (Batches 1–4)' : `Batch ${targetBatch}`
            } ke Daily Test portal par live ho chuka hai.`
          : `"${created.title}" draft mein mehfooz ho gaya.`,
    });
  };

  const filteredTests = useMemo(() => {
    const q = testSearch.trim().toLowerCase();
    return dailyTests.filter((dt) => {
      if (testStatusFilter !== 'all' && dt.status !== testStatusFilter) return false;
      if (!q) return true;
      return (
        dt.title.toLowerCase().includes(q) ||
        dt.date.includes(q) ||
        dt.questions.some((qs) => qs.prompt.toLowerCase().includes(q))
      );
    });
  }, [dailyTests, testSearch, testStatusFilter]);

  const handleImportLessons = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsed = JSON.parse(jsonInput) as TypingLesson[];
      if (!Array.isArray(parsed) || parsed.length === 0) {
        setJsonMsg('Meharbani farma kar typing lessons ka valid JSON array paste karein.');
        return;
      }
      await importTypingLessons(parsed);
      setJsonMsg(`${parsed.length} lesson(s) aur ${parsed.reduce((sum, lesson) => sum + (lesson.questions?.length ?? 0), 0)} question(s) Supabase mein save aur publish ho gaye.`);
      setJsonInput('');
    } catch (error) {
      setJsonMsg(error instanceof Error ? error.message : 'JSON ya database import mein error aaya.');
    }
  };

  const handlePublishResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim() || !resUrl.trim()) {
      setResMsg('Resource title aur hosted URL dono zaroori hain.');
      return;
    }
    try {
      const parsedUrl = new URL(resUrl.trim());
      if (parsedUrl.protocol !== 'https:') {
        setResMsg('Resource link HTTPS hona chahiye.');
        return;
      }
      if (resType === 'external_video' && !['youtube.com', 'www.youtube.com', 'youtu.be', 'vimeo.com', 'www.vimeo.com'].includes(parsedUrl.hostname)) {
        setResMsg('Video ke liye YouTube ya Vimeo ka external link use karein.');
        return;
      }
      setResMsg('');
      await addResource({
        title: resTitle.trim(),
        moduleName: resModule,
        resourceType: resType,
        description: resDesc.trim(),
        url: parsedUrl.toString(),
        batchScope: isSuperAdmin ? 'all' : defaultBatch,
        publishedAt: getAcademyToday(),
      });
      setResTitle('');
      setResDesc('');
      setResUrl('');
      setResMsg('Resource link Supabase mein publish ho gaya.');
    } catch (error) {
      setResMsg(error instanceof Error ? error.message : 'Resource publish nahi ho saka.');
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) {
      setAnnMsg('Announcement title aur message dono zaroori hain.');
      return;
    }
    setAnnMsg('');
    try {
      await addAnnouncement({
        title: annTitle.trim(),
        body: annBody.trim(),
        scope: isSuperAdmin ? 'academy' : 'batch',
        batchNumber: isSuperAdmin ? undefined : defaultBatch,
        category: annCategory,
        pinned: annPinned,
        publishAt: getAcademyToday(),
      });
      setAnnTitle('');
      setAnnBody('');
      setAnnPinned(false);
      setAnnMsg('Announcement Supabase mein publish ho gaya.');
    } catch (error) {
      setAnnMsg(error instanceof Error ? error.message : 'Announcement publish nahi ho saka.');
    }
  };

  const isExternalYouTubeOrDriveUrl = (url: string) => {
    const clean = url.trim().toLowerCase();
    if (/\.(mp4|mov|avi|webm|mkv)(\?|$)/.test(clean)) return false;
    return (
      clean.includes('youtube.com') ||
      clean.includes('youtu.be') ||
      clean.includes('drive.google.com')
    );
  };

  const handlePublishLecture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isExternalYouTubeOrDriveUrl(lecVideoUrl)) {
      setLecMsg(
        'Direct video links (.mp4/.mov/.webm) mana hain. Sirf YouTube ya Google Drive URL paste karein.'
      );
      return;
    }
    const matchingNode = syllabusNodes.find((n) => n.moduleCode === lecModule) ?? syllabusNodes[0];
    try {
      await addLectureArchiveEntry({
      date: lecDate,
      batchScope: isSuperAdmin ? lecBatchScope : defaultBatch,
      moduleCode: lecModule,
      syllabusTopicId: matchingNode?.id ?? 'syl-1',
      title: lecTitle.trim(),
      instructorName: session?.displayName ?? '',
      summary: lecSummary.trim(),
      externalVideoUrl: lecVideoUrl.trim(),
      keyTakeaways: lecTakeaways
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      revisionPrompt: lecRevision.trim() || 'Kal ke Daily Test se pehle aham points revise karein.',
      attachedResourceIds: resources[0] ? [resources[0].id] : [],
    });
    } catch (error) {
      setLecMsg(error instanceof Error ? error.message : 'Lecture save nahi hui.');
      return;
    }
    setLecTitle('');
    setLecVideoUrl('');
    setLecSummary('');
    setLecTakeaways('');
    setLecRevision('');
    setLecMsg('Daily 35-Minute Lecture Archive entry publish ho gayi.');
  };

  const filteredLectures = useMemo(() => {
    const q = lecSearch.trim().toLowerCase();
    return lectureArchive.filter(
      (l) =>
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.moduleCode.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q)
    );
  }, [lectureArchive, lecSearch]);

  const exportCurriculumCsv = () => {
    const rows = [
      ['Date', 'Batch', 'Module', 'Title', 'Instructor', 'External Video URL'],
      ...filteredLectures.map((l) => [
        l.date,
        String(l.batchScope),
        l.moduleCode,
        l.title,
        l.instructorName,
        l.externalVideoUrl,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'curriculum-lecture-audit.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const scopedDiaries = diaryEntries.filter((d) => visibleIds.has(d.studentId));
  const studentLookupMap = useMemo(
    () => new Map(visibleStudents.map((s) => [s.id, s])),
    [visibleStudents]
  );
  const diaryStats = useMemo(() => computeDiarySummaryStats(scopedDiaries), [scopedDiaries]);
  const filteredDiaries = useMemo(
    () =>
      filterDiaryEntries(
        scopedDiaries,
        {
          search: diarySearch,
          status: diaryStatusFilter,
          batchId: diaryBatchFilter,
          photosOnly: diaryPhotosOnly,
        },
        studentLookupMap
      ),
    [scopedDiaries, diarySearch, diaryStatusFilter, diaryBatchFilter, diaryPhotosOnly, studentLookupMap]
  );
  const publishedCount = dailyTests.filter((t) => t.status === 'published').length;
  const draftCount = dailyTests.filter((t) => t.status === 'draft').length;

  const getTabCount = (id: OpsTab): string => {
    switch (id) {
      case 'tests':
        return `${dailyTests.length}`;
      case 'typing':
        return `${typingLessons.length}`;
      case 'diary':
        return `${scopedDiaries.length}`;
      case 'lectures':
        return `${lectureArchive.length}`;
      case 'syllabus':
        return `${syllabusNodes.length}`;
      case 'sources':
        return `${resources.length + announcements.length}`;
      default:
        return '';
    }
  };

  return (
    <AdminShell title="Learning Operations Studio">
      <div className="flex flex-col gap-4">
        {persistenceError && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
            {persistenceError}
            <button type="button" onClick={() => setPersistenceError(null)} className="ml-3 underline">Dismiss</button>
          </div>
        )}
        {/* Studio Hero Banner */}
        <section className="rounded-xl bg-gradient-to-r from-[#0B1633] via-[#1E3A8A] to-[#0F766E] text-pure-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex flex-col gap-1 max-w-2xl">
            <span className="font-label text-[10.5px] uppercase font-bold tracking-wider text-warm-amber">
              Academic Control Center
            </span>
            <h1 className="font-headline text-title-lg sm:text-headline-md leading-tight">
              Learning Operations Studio
            </h1>
            <p className="font-body text-[12px] sm:text-[12.5px] text-pure-white/85 leading-snug">
              Daily MCQ Tests manual banayein ya JSON file upload kar ke preview aur approve karein — approval ke baad test foran students ko nazar aata hai.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab('tests');
                setTestMode('manual');
              }}
              className="min-h-[38px] px-3.5 rounded-lg bg-pure-white text-midnight-navy font-label text-[12px] font-bold hover:bg-soft-cream inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add_circle</span>
              <span>Create Test</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('tests');
                setTestMode('json');
              }}
              className="min-h-[38px] px-3.5 rounded-lg bg-warm-amber text-midnight-navy font-label text-[12px] font-bold hover:brightness-95 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">upload_file</span>
              <span>Upload JSON Test</span>
            </button>
          </div>
        </section>

        {/* 4 Colorful Learning Ops Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          <ColorfulStatCard
            label="Daily Tests"
            value={dailyTests.length}
            subtext={`${publishedCount} live • ${draftCount} draft`}
            icon="quiz"
            tone="indigo"
            onClick={() => setActiveTab('tests')}
            compact
          />
          <ColorfulStatCard
            label="Typing Lessons"
            value={typingLessons.length}
            subtext="EN & UR Bilingual"
            icon="keyboard"
            tone="teal"
            onClick={() => setActiveTab('typing')}
            compact
          />
          <ColorfulStatCard
            label="Study Sources"
            value={resources.length}
            subtext="PDFs, notes & prompts"
            icon="menu_book"
            tone="blue"
            onClick={() => setActiveTab('sources')}
            compact
          />
          <ColorfulStatCard
            label="Recorded Lectures"
            value={lectureArchive.length}
            subtext="Daily class catch-ups"
            icon="smart_display"
            tone="amber"
            onClick={() => setActiveTab('lectures')}
            compact
          />
        </div>

        {/* Modern Tab Bar */}
        <div className="bg-light-surface border border-light-outline-variant rounded-xl p-1.5 flex overflow-x-auto gap-1.5">
          {TAB_ITEMS.map((t) => {
            const active = activeTab === t.id;
            const count = getTabCount(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[38px] px-3 sm:px-3.5 rounded-lg font-label text-[11.5px] sm:text-[12px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#14213D] to-[#0F766E] text-pure-white shadow-sm'
                    : 'text-midnight-navy hover:bg-mist'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {t.icon}
                </span>
                <span>{t.label}</span>
                {count && (
                  <span
                    className={`text-[10.5px] tabular-nums ${
                      active ? 'text-warm-amber' : 'text-light-on-surface-variant'
                    }`}
                  >
                    ({count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ================= TAB 1: DAILY TESTS STUDIO ================= */}
        {activeTab === 'tests' && (
          <div className="flex flex-col gap-4">
            {/* Global Feedback Toast */}
            {testMsg && (
              <div
                role="status"
                className={`rounded-xl px-4 py-3 border flex items-center justify-between gap-3 text-[12.5px] font-body ${
                  testMsg.type === 'success'
                    ? 'bg-[#ECFDF5] border-emerald-200 text-emerald-950'
                    : 'bg-[#FFF1F2] border-rose-200 text-rose-950'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    {testMsg.type === 'success' ? 'check_circle' : 'error'}
                  </span>
                  <span>{testMsg.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTestMsg(null)}
                  className="font-label text-[11px] font-bold underline shrink-0"
                >
                  Close
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              {/* LEFT: Creator / JSON Uploader */}
              <section className="xl:col-span-7 bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden shadow-sm">
                <div className="h-1.5 w-full bg-gradient-to-r from-[#4338CA] via-[#2563EB] to-[#0D9488]" />
                <div className="p-4 sm:p-5 flex flex-col gap-4">
                  {/* Mode Switcher */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-3">
                    <div>
                      <h2 className="font-headline text-title-lg text-midnight-navy">
                        Test Builder &amp; Importer
                      </h2>
                      <p className="font-body text-[12px] text-light-on-surface-variant">
                        Manual sawal banayein ya ready JSON test file upload kar ke preview aur approve karein.
                      </p>
                    </div>
                    <div className="inline-flex p-1 rounded-lg bg-mist border border-light-outline-variant gap-1">
                      <button
                        type="button"
                        onClick={() => setTestMode('manual')}
                        className={`min-h-[34px] px-3 rounded-md font-label text-[11.5px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                          testMode === 'manual'
                            ? 'bg-midnight-navy text-pure-white'
                            : 'text-midnight-navy hover:bg-pure-white'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">edit_square</span>
                        <span>Create Manually</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTestMode('json')}
                        className={`min-h-[34px] px-3 rounded-md font-label text-[11.5px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                          testMode === 'json'
                            ? 'bg-indigo-700 text-pure-white'
                            : 'text-midnight-navy hover:bg-pure-white'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">upload_file</span>
                        <span>Upload JSON Test</span>
                      </button>
                    </div>
                  </div>

                  {/* MODE A: MANUAL MULTI-QUESTION BUILDER */}
                  {testMode === 'manual' && (
                    <div className="flex flex-col gap-4">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-12 flex flex-col gap-1">
                          <label htmlFor="dt-title" className="font-label text-[11.5px] font-semibold text-midnight-navy">
                            Test Title
                          </label>
                          <input
                            id="dt-title"
                            value={testTitle}
                            onChange={(e) => setTestTitle(e.target.value)}
                            placeholder="Maslan: MS Excel Formulas & AI Prompting (20 MCQs)"
                            className="min-h-[40px] rounded-lg border border-light-outline-variant bg-pure-white px-3 text-[13px] text-midnight-navy"
                          />
                        </div>
                        <div className="sm:col-span-4 flex flex-col gap-1">
                          <label htmlFor="dt-date" className="font-label text-[11.5px] font-semibold text-midnight-navy">
                            Test Date
                          </label>
                          <input
                            id="dt-date"
                            type="date"
                            value={testDate}
                            onChange={(e) => setTestDate(e.target.value)}
                            className="min-h-[40px] rounded-lg border border-light-outline-variant bg-pure-white px-3 text-[12.5px] text-midnight-navy tabular-nums"
                          />
                        </div>
                        <div className="sm:col-span-3 flex flex-col gap-1">
                          <label htmlFor="dt-duration" className="font-label text-[11.5px] font-semibold text-midnight-navy">
                            Minutes
                          </label>
                          <input
                            id="dt-duration"
                            type="number"
                            min={25}
                            max={25}
                            value={25}
                            disabled
                            className="min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface-container px-3 text-[12.5px] text-midnight-navy tabular-nums"
                          />
                        </div>
                        <div className="sm:col-span-5 flex flex-col gap-1">
                          <label htmlFor="dt-batch" className="font-label text-[11.5px] font-semibold text-midnight-navy">
                            Target Audience
                          </label>
                          <select
                            id="dt-batch"
                            disabled={!isSuperAdmin}
                            value={isSuperAdmin ? testBatchScope : defaultBatch}
                            onChange={(e) =>
                              setTestBatchScope(
                                e.target.value === 'all'
                                  ? 'all'
                                  : (Number(e.target.value) as BatchNumber)
                              )
                            }
                            className="min-h-[40px] rounded-lg border border-light-outline-variant bg-pure-white px-3 text-[12.5px] text-midnight-navy"
                          >
                            {isSuperAdmin && <option value="all">All Batches (1–4)</option>}
                            {BATCHES.map((b) => (
                              <option key={b.id} value={b.batchNumber}>
                                {b.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Question Composer Box */}
                      <div className="rounded-xl bg-gradient-to-br from-[#F8FAFC] to-[#EEF2FF]/60 border border-light-outline-variant p-3.5 sm:p-4 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-label text-[12px] font-bold text-midnight-navy">
                            Add Question #{queuedQuestions.length + 1}
                          </span>
                          <div className="flex items-center gap-2">
                            <select
                              aria-label="Question Module"
                              value={questionModule}
                              onChange={(e) => setQuestionModule(e.target.value)}
                              className="min-h-[32px] rounded-md border border-light-outline-variant bg-pure-white px-2 text-[11.5px] text-midnight-navy"
                            >
                              <option value="MS_OFFICE">MS Office</option>
                              <option value="WEB_DEV">Web Dev</option>
                              <option value="AI_WEB_DEV">AI Web Dev</option>
                              <option value="GRAPHIC_DESIGN">Graphic Design</option>
                              <option value="BILINGUAL_TYPING">Typing</option>
                              <option value="COMP_BASICS">Computer Basics</option>
                            </select>
                            <select
                              id="dt-key"
                              aria-label="Correct Answer Key"
                              value={correctKey}
                              onChange={(e) =>
                                setCorrectKey(e.target.value as 'A' | 'B' | 'C' | 'D')
                              }
                              className="min-h-[32px] rounded-md border border-emerald-300 bg-[#ECFDF5] px-2 font-label text-[11.5px] font-bold text-emerald-900"
                            >
                              <option value="A">Correct: A</option>
                              <option value="B">Correct: B</option>
                              <option value="C">Correct: C</option>
                              <option value="D">Correct: D</option>
                            </select>
                          </div>
                        </div>

                        <textarea
                          id="dt-q"
                          rows={2}
                          value={questionPrompt}
                          onChange={(e) => setQuestionPrompt(e.target.value)}
                          placeholder="Yahan MCQ sawal likhein..."
                          className="rounded-lg border border-light-outline-variant bg-pure-white p-2.5 text-[12.5px] text-midnight-navy"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            value={optA}
                            onChange={(e) => setOptA(e.target.value)}
                            placeholder="Option A"
                            className={`min-h-[36px] rounded-lg border px-2.5 text-[12px] bg-pure-white ${
                              correctKey === 'A' ? 'border-emerald-500 ring-1 ring-emerald-200' : 'border-light-outline-variant'
                            }`}
                          />
                          <input
                            value={optB}
                            onChange={(e) => setOptB(e.target.value)}
                            placeholder="Option B"
                            className={`min-h-[36px] rounded-lg border px-2.5 text-[12px] bg-pure-white ${
                              correctKey === 'B' ? 'border-emerald-500 ring-1 ring-emerald-200' : 'border-light-outline-variant'
                            }`}
                          />
                          <input
                            value={optC}
                            onChange={(e) => setOptC(e.target.value)}
                            placeholder="Option C"
                            className={`min-h-[36px] rounded-lg border px-2.5 text-[12px] bg-pure-white ${
                              correctKey === 'C' ? 'border-emerald-500 ring-1 ring-emerald-200' : 'border-light-outline-variant'
                            }`}
                          />
                          <input
                            value={optD}
                            onChange={(e) => setOptD(e.target.value)}
                            placeholder="Option D"
                            className={`min-h-[36px] rounded-lg border px-2.5 text-[12px] bg-pure-white ${
                              correctKey === 'D' ? 'border-emerald-500 ring-1 ring-emerald-200' : 'border-light-outline-variant'
                            }`}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={handleQueueQuestion}
                          className="self-start min-h-[36px] px-3.5 rounded-lg bg-pure-white border border-indigo-300 text-indigo-800 font-label text-[11.5px] font-bold hover:bg-indigo-50 inline-flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">add</span>
                          <span>Add Question to Test</span>
                        </button>
                      </div>

                      {/* Queued Questions Preview */}
                      {queuedQuestions.length > 0 && (
                        <div className="flex flex-col gap-2">
                          <div className="font-label text-[11.5px] font-bold text-midnight-navy">
                            Added Questions ({queuedQuestions.length})
                          </div>
                          <div className="max-h-48 overflow-y-auto flex flex-col gap-1.5 pr-1">
                            {queuedQuestions.map((q, idx) => (
                              <div
                                key={q.id}
                                className="rounded-lg border border-light-outline-variant bg-mist px-3 py-2 flex items-start justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="font-body text-[12px] font-semibold text-midnight-navy">
                                    {idx + 1}. {q.prompt}
                                  </div>
                                  <div className="font-label text-[10.5px] text-emerald-800">
                                    Correct: {q.correctKey} (
                                    {q.options.find((o) => o.key === q.correctKey)?.text})
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQueuedQuestions((prev) => prev.filter((item) => item.id !== q.id))
                                  }
                                  className="text-danger font-label text-[11px] font-bold shrink-0 hover:underline"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSaveManualTest('published')}
                          className="min-h-[42px] px-5 rounded-lg bg-gradient-to-r from-[#14213D] to-[#0F766E] text-pure-white font-label text-[12.5px] font-bold hover:opacity-95 inline-flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">publish</span>
                          <span>Publish Daily Test</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveManualTest('draft')}
                          className="min-h-[42px] px-4 rounded-lg bg-mist border border-light-outline-variant text-midnight-navy font-label text-[12px] font-semibold hover:bg-soft-cream"
                        >
                          Save as Draft
                        </button>
                      </div>
                    </div>
                  )}

                  {/* MODE B: UPLOAD JSON TEST FILE + PREVIEW + APPROVE */}
                  {testMode === 'json' && (
                    <div className="flex flex-col gap-4">
                      {/* Dropzone & Sample Controls */}
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingJson(true);
                        }}
                        onDragLeave={() => setIsDraggingJson(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDraggingJson(false);
                          handleJsonFileSelected(e.dataTransfer.files?.[0]);
                        }}
                        className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors flex flex-col items-center gap-2 ${
                          isDraggingJson
                            ? 'border-indigo-600 bg-indigo-50/70'
                            : 'border-light-outline-variant bg-gradient-to-br from-[#F8FAFC] to-[#EEF2FF]/50'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[34px] text-indigo-700" aria-hidden="true">
                          cloud_upload
                        </span>
                        <div className="font-headline text-title-sm text-midnight-navy">
                          {testJsonFileName
                            ? `Selected File: ${testJsonFileName}`
                            : 'JSON Test File Yahan Drop Karein ya Choose Karein'}
                        </div>
                        <p className="font-body text-[11.5px] text-light-on-surface-variant max-w-md">
                          Upload karne ke baad pehle poora test aur us ke jawabat preview honge — phir aap Approve &amp; Publish karein ge.
                        </p>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".json,application/json"
                          className="hidden"
                          onChange={(e) => handleJsonFileSelected(e.target.files?.[0])}
                        />
                        <div className="flex flex-wrap justify-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="min-h-[36px] px-3.5 rounded-lg bg-midnight-navy text-pure-white font-label text-[11.5px] font-bold hover:bg-light-primary"
                          >
                            Choose .json File
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTestJsonFileName('sample-daily-test.json');
                              setTestJsonText(SAMPLE_DAILY_TEST_JSON);
                              validateAndPreviewTestJson(SAMPLE_DAILY_TEST_JSON);
                            }}
                            className="min-h-[36px] px-3.5 rounded-lg bg-indigo-700 text-pure-white font-label text-[11.5px] font-bold hover:bg-indigo-800"
                          >
                            Load Sample JSON
                          </button>
                          <button
                            type="button"
                            onClick={downloadSampleDailyTestJson}
                            className="min-h-[36px] px-3.5 rounded-lg bg-pure-white border border-light-outline-variant text-midnight-navy font-label text-[11.5px] font-semibold hover:bg-mist inline-flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">download</span>
                            <span>Download Sample</span>
                          </button>
                        </div>
                      </div>

                      {/* Paste JSON Textarea */}
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="json-test-textarea" className="font-label text-[11.5px] font-semibold text-midnight-navy">
                          Ya JSON Text Direct Paste Karein
                        </label>
                        <textarea
                          id="json-test-textarea"
                          rows={5}
                          value={testJsonText}
                          onChange={(e) => setTestJsonText(e.target.value)}
                          placeholder='{"title":"Weekly Quiz","date":"YYYY-MM-DD","durationMinutes":25,"batchNumber":"all","questions":[{"prompt":"...","options":["A","B","C","D"],"correctKey":"A"}]}'
                          className="rounded-lg border border-light-outline-variant bg-pure-white p-3 font-mono text-[11.5px] text-midnight-navy"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => validateAndPreviewTestJson(testJsonText)}
                            className="min-h-[38px] px-4 rounded-lg bg-indigo-700 text-pure-white font-label text-[12px] font-bold hover:bg-indigo-800 inline-flex items-center gap-1.5"
                          >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">fact_check</span>
                            <span>Validate &amp; Preview Test</span>
                          </button>
                          {testJsonText && (
                            <button
                              type="button"
                              onClick={() => {
                                setTestJsonText('');
                                setTestJsonFileName('');
                                setTestJsonErrors([]);
                                setPendingJsonTest(null);
                              }}
                              className="min-h-[38px] px-3 rounded-lg border border-light-outline-variant text-midnight-navy font-label text-[11.5px]"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Validation Errors */}
                      {testJsonErrors.length > 0 && (
                        <div className="rounded-xl bg-[#FFF1F2] border border-rose-200 p-3.5 flex flex-col gap-1.5">
                          <div className="font-label text-[12px] font-bold text-rose-900">
                            JSON mein kuch ghaltiyan mili hain:
                          </div>
                          <ul className="list-disc list-inside font-body text-[12px] text-rose-800 space-y-0.5">
                            {testJsonErrors.map((err, i) => (
                              <li key={i}>{err}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* PENDING APPROVAL PREVIEW CARD */}
                      {pendingJsonTest && (
                        <div
                          className="rounded-xl border-2 border-emerald-400 bg-gradient-to-br from-[#ECFDF5] via-pure-white to-[#EEF2FF]/60 overflow-hidden shadow-sm"
                          data-testid="json-test-preview-card"
                        >
                          <div className="px-4 py-3 bg-gradient-to-r from-[#0F766E] to-[#1E3A8A] text-pure-white flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="material-symbols-outlined text-warm-amber" aria-hidden="true">
                                verified
                              </span>
                              <div>
                                <div className="font-headline text-title-sm leading-tight">
                                  Preview Ready — Approval Required
                                </div>
                                <div className="font-body text-[11px] text-pure-white/85 tabular-nums">
                                  {pendingJsonTest.questions.length} MCQs parsed • Tasdeeq kar ke Publish karein
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="p-4 flex flex-col gap-3.5">
                            {/* Editable metadata before approval */}
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                              <div className="sm:col-span-12 flex flex-col gap-1">
                                <label className="font-label text-[11px] font-semibold text-midnight-navy">
                                  Test Title (Edit kar saktay hain)
                                </label>
                                <input
                                  value={pendingJsonTest.title}
                                  onChange={(e) =>
                                    setPendingJsonTest({ ...pendingJsonTest, title: e.target.value })
                                  }
                                  className="min-h-[38px] rounded-lg border border-light-outline-variant bg-pure-white px-3 text-[12.5px] font-semibold text-midnight-navy"
                                />
                              </div>
                              <div className="sm:col-span-4 flex flex-col gap-1">
                                <label className="font-label text-[11px] font-semibold text-midnight-navy">Date</label>
                                <input
                                  type="date"
                                  value={pendingJsonTest.date}
                                  onChange={(e) =>
                                    setPendingJsonTest({ ...pendingJsonTest, date: e.target.value })
                                  }
                                  className="min-h-[36px] rounded-lg border border-light-outline-variant bg-pure-white px-2.5 text-[12px] tabular-nums"
                                />
                              </div>
                              <div className="sm:col-span-3 flex flex-col gap-1">
                                <label className="font-label text-[11px] font-semibold text-midnight-navy">Minutes</label>
                                <input
                                  type="number"
                                  min={25}
                                  max={25}
                                  value={25}
                                  disabled
                                  className="min-h-[36px] rounded-lg border border-light-outline-variant bg-light-surface-container px-2.5 text-[12px] tabular-nums"
                                />
                              </div>
                              <div className="sm:col-span-5 flex flex-col gap-1">
                                <label className="font-label text-[11px] font-semibold text-midnight-navy">
                                  Audience
                                </label>
                                <select
                                  disabled={!isSuperAdmin}
                                  value={
                                    isSuperAdmin
                                      ? pendingJsonTest.targetAllBatches
                                        ? 'all'
                                        : pendingJsonTest.batchNumber
                                      : defaultBatch
                                  }
                                  onChange={(e) => {
                                    if (e.target.value === 'all') {
                                      setPendingJsonTest({ ...pendingJsonTest, targetAllBatches: true });
                                    } else {
                                      setPendingJsonTest({
                                        ...pendingJsonTest,
                                        targetAllBatches: false,
                                        batchNumber: Number(e.target.value) as BatchNumber,
                                      });
                                    }
                                  }}
                                  className="min-h-[36px] rounded-lg border border-light-outline-variant bg-pure-white px-2.5 text-[12px]"
                                >
                                  {isSuperAdmin && <option value="all">All Batches (1–4)</option>}
                                  {BATCHES.map((b) => (
                                    <option key={b.id} value={b.batchNumber}>
                                      {b.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* All Parsed Questions Preview */}
                            <div className="max-h-72 overflow-y-auto flex flex-col gap-2 pr-1">
                              {pendingJsonTest.questions.map((q, idx) => (
                                <div
                                  key={q.id}
                                  className="rounded-lg border border-light-outline-variant bg-pure-white p-3 flex flex-col gap-2"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="font-body text-[12.5px] font-semibold text-midnight-navy">
                                      {idx + 1}. {q.prompt}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPendingJsonTest({
                                          ...pendingJsonTest,
                                          questions: pendingJsonTest.questions.filter(
                                            (item) => item.id !== q.id
                                          ),
                                        })
                                      }
                                      className="font-label text-[10.5px] text-danger font-bold shrink-0 hover:underline"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                    {q.options.map((opt) => {
                                      const isCorrect = opt.key === q.correctKey;
                                      return (
                                        <div
                                          key={opt.key}
                                          className={`px-2.5 py-1.5 rounded-md border text-[11.5px] flex items-center gap-1.5 ${
                                            isCorrect
                                              ? 'bg-[#ECFDF5] border-emerald-400 text-emerald-950 font-semibold'
                                              : 'bg-mist/60 border-light-outline-variant/60 text-midnight-navy'
                                          }`}
                                        >
                                          <span className="font-label font-bold shrink-0">{opt.key}.</span>
                                          <span className="min-w-0 break-words">{opt.text}</span>
                                          {isCorrect && (
                                            <span className="material-symbols-outlined text-[14px] text-emerald-700 ml-auto shrink-0" aria-hidden="true">
                                              check_circle
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* Approval Actions */}
                            <div className="flex flex-wrap gap-2 pt-2 border-t border-light-outline-variant">
                              <button
                                type="button"
                                onClick={() => handleApproveJsonTest('published')}
                                className="min-h-[42px] px-4 sm:px-5 rounded-lg bg-gradient-to-r from-[#0F766E] to-[#14213D] text-pure-white font-label text-[12px] sm:text-[12.5px] font-bold hover:opacity-95 inline-flex items-center gap-1.5"
                              >
                                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                                  task_alt
                                </span>
                                <span>
                                  {pendingJsonTest.targetAllBatches && isSuperAdmin
                                    ? 'Approve & Publish to All Students'
                                    : `Approve & Publish (Batch ${pendingJsonTest.batchNumber})`}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApproveJsonTest('draft')}
                                className="min-h-[42px] px-4 rounded-lg bg-pure-white border border-light-outline-variant text-midnight-navy font-label text-[12px] font-semibold hover:bg-mist"
                              >
                                Save as Draft
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPendingJsonTest(null);
                                  setTestJsonErrors([]);
                                }}
                                className="min-h-[42px] px-4 rounded-lg text-danger font-label text-[12px] font-semibold hover:bg-rose-50"
                              >
                                Discard
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>

              {/* RIGHT: Active & Past Daily Tests Library */}
              <section className="xl:col-span-5 bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden shadow-sm">
                <div className="h-1.5 w-full bg-gradient-to-r from-[#0D9488] via-[#2563EB] to-[#D97706]" />
                <div className="p-4 sm:p-5 flex flex-col gap-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-headline text-title-lg text-midnight-navy">
                        Tests Library ({filteredTests.length})
                      </h2>
                      <p className="font-body text-[11.5px] text-light-on-surface-variant">
                        Live, draft aur purane tests manage aur preview karein.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      value={testSearch}
                      onChange={(e) => setTestSearch(e.target.value)}
                      placeholder="Test title ya date search..."
                      className="flex-1 min-w-[160px] min-h-[36px] rounded-lg border border-light-outline-variant bg-pure-white px-3 text-[12px]"
                    />
                    <select
                      aria-label="Filter Tests by Status"
                      value={testStatusFilter}
                      onChange={(e) =>
                        setTestStatusFilter(e.target.value as 'all' | DailyTest['status'])
                      }
                      className="min-h-[36px] rounded-lg border border-light-outline-variant bg-pure-white px-2.5 text-[12px] text-midnight-navy"
                    >
                      <option value="all">All Status</option>
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-2.5 max-h-[600px] overflow-y-auto pr-1">
                    {filteredTests.length === 0 ? (
                      <div className="p-5 rounded-xl bg-mist border border-light-outline-variant text-center font-body text-[12.5px] text-light-on-surface-variant">
                        Is filter ke mutabiq koi test nahi mila.
                      </div>
                    ) : (
                      filteredTests.map((dt) => {
                        const isOpen = expandedTestId === dt.id;
                        const topBar =
                          dt.status === 'published'
                            ? 'bg-gradient-to-r from-[#0F766E] to-[#14B8A6]'
                            : dt.status === 'draft'
                            ? 'bg-gradient-to-r from-[#D97706] to-[#F59E0B]'
                            : 'bg-gradient-to-r from-[#475569] to-[#64748B]';
                        return (
                          <div
                            key={dt.id}
                            className="rounded-xl bg-mist/60 border border-light-outline-variant overflow-hidden"
                          >
                            <div className={`h-1 w-full ${topBar}`} />
                            <div className="p-3.5 flex flex-col gap-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="font-label text-[13px] font-bold text-midnight-navy leading-snug">
                                    {dt.title}
                                  </div>
                                  <div className="font-body text-[11px] text-light-on-surface-variant mt-0.5 tabular-nums">
                                    {dt.targetAllBatches ? 'All Batches (1–4)' : `Batch ${dt.batchNumber}`} •{' '}
                                    {dt.date} • {dt.questions.length} MCQs •{' '}
                                    {Math.round(dt.durationSeconds / 60)} min
                                  </div>
                                </div>
                                <span
                                  className={`font-label text-[10.5px] font-bold uppercase shrink-0 ${
                                    dt.status === 'published'
                                      ? 'text-teal-700'
                                      : dt.status === 'draft'
                                      ? 'text-amber-700'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {dt.status}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setExpandedTestId(isOpen ? null : dt.id)}
                                  className="min-h-[30px] px-2.5 rounded-md bg-pure-white border border-light-outline-variant font-label text-[11px] font-semibold text-midnight-navy hover:bg-soft-cream"
                                >
                                  {isOpen ? 'Hide Questions' : 'Preview Questions'}
                                </button>
                                {dt.status === 'draft' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void updateDailyTestStatus(dt.id, 'published').then(() => {
                                        setTestMsg({ type: 'success', text: `"${dt.title}" approve kar ke publish kar diya gaya hai.` });
                                      }).catch((error) => {
                                        setTestMsg({ type: 'error', text: error instanceof Error ? error.message : 'Test publish nahi ho saka.' });
                                      });
                                    }}
                                    className="min-h-[30px] px-2.5 rounded-md bg-inspire-teal text-midnight-navy font-label text-[11px] font-bold"
                                  >
                                    Publish Draft
                                  </button>
                                )}
                                {dt.status === 'published' && (
                                  <button
                                    type="button"
                                    onClick={() => { void updateDailyTestStatus(dt.id, 'closed').catch((error) => setTestMsg({ type: 'error', text: error instanceof Error ? error.message : 'Test close nahi ho saka.' })); }}
                                    className="min-h-[30px] px-2.5 rounded-md bg-pure-white border border-light-outline-variant font-label text-[11px] text-midnight-navy"
                                  >
                                    Close
                                  </button>
                                )}
                                {dt.status === 'closed' && (
                                  <button
                                    type="button"
                                    onClick={() => { void updateDailyTestStatus(dt.id, 'published').catch((error) => setTestMsg({ type: 'error', text: error instanceof Error ? error.message : 'Test reopen nahi ho saka.' })); }}
                                    className="min-h-[30px] px-2.5 rounded-md bg-pure-white border border-light-outline-variant font-label text-[11px] text-teal-800"
                                  >
                                    Reopen
                                  </button>
                                )}

                                {confirmDeleteTestId === dt.id ? (
                                  <div className="flex items-center gap-1 ml-auto">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        void deleteDailyTest(dt.id).then(() => {
                                          setConfirmDeleteTestId(null);
                                          setTestMsg({ type: 'success', text: `"${dt.title}" delete kar diya gaya.` });
                                        }).catch((error) => {
                                          setTestMsg({ type: 'error', text: error instanceof Error ? error.message : 'Test delete nahi ho saka.' });
                                        });
                                      }}
                                      className="min-h-[30px] px-2.5 rounded-md bg-danger text-pure-white font-label text-[10.5px] font-bold"
                                    >
                                      Confirm Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteTestId(null)}
                                      className="min-h-[30px] px-2 rounded-md border border-light-outline-variant font-label text-[10.5px]"
                                    >
                                      No
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteTestId(dt.id)}
                                    className="min-h-[30px] px-2 rounded-md text-danger font-label text-[11px] font-semibold hover:bg-rose-50 ml-auto"
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>

                              {isOpen && (
                                <div className="mt-2 pt-2 border-t border-light-outline-variant flex flex-col gap-2">
                                  {dt.questions.map((q, idx) => (
                                    <div
                                      key={q.id}
                                      className="p-2.5 rounded-lg bg-pure-white border border-light-outline-variant/80"
                                    >
                                      <div className="font-body text-[12px] font-semibold text-midnight-navy">
                                        {idx + 1}. {q.prompt}
                                      </div>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-1.5">
                                        {q.options.map((opt) => (
                                          <div
                                            key={opt.key}
                                            className={`px-2 py-1 rounded text-[11px] ${
                                              opt.key === q.correctKey
                                                ? 'bg-[#ECFDF5] text-emerald-900 font-bold'
                                                : 'text-light-on-surface-variant'
                                            }`}
                                          >
                                            {opt.key}. {opt.text}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* ================= TAB 2: TYPING LESSONS ================= */}
        {activeTab === 'typing' && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-[#0F766E] to-[#0EA5E9]" />
              <div className="p-5 flex flex-col gap-3">
                <h2 className="font-headline text-title-lg text-midnight-navy">
                  10-Lesson Bilingual Curriculum (Alternating EN / UR)
                </h2>
                <div className="flex flex-col gap-2.5">
                  {typingLessons.map((lesson) => (
                    <div
                      key={lesson.id}
                      className="p-3.5 rounded-lg bg-mist border border-light-outline-variant flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-label text-label-md text-midnight-navy">
                          #{lesson.lessonNumber} • {lesson.title}
                        </div>
                        <div className="font-body text-body-sm text-light-on-surface-variant truncate max-w-md">
                          {lesson.content}
                        </div>
                      </div>
                      <span className="font-label text-[11.5px] font-bold text-inspire-teal uppercase whitespace-nowrap shrink-0">
                        {lesson.language === 'en' ? 'English' : 'Urdu'} • {lesson.targetWpm} WPM • {lesson.questionCount}/10 questions
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <form
              onSubmit={handleImportLessons}
              className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden"
            >
              <div className="h-1.5 bg-gradient-to-r from-[#14213D] to-[#4F46E5]" />
              <div className="p-5 flex flex-col gap-4">
                <h2 className="font-headline text-title-lg text-midnight-navy">
                  Import Typing Lessons JSON
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  1–10 lessons import karein. Har lesson ke `questions` array mein exactly 10 questions hon: `mcq`, `short` ya `long`. MCQ ke 2–6 options aur correctKey dein; short/long ke liye answerKey ya marking rubric dein. Existing questions tabhi replace honge jab `questions` property bhejein.
                </p>
                <textarea
                  rows={8}
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  placeholder='[{"lessonNumber":1,"language":"en","title":"Lesson 1","content":"asdf jkl;","targetWpm":25,"questions":[{"questionType":"mcq","prompt":"Which key is on the home row?","options":[{"key":"A","text":"A"},{"key":"B","text":"Q"}],"answerKey":{"correctKey":"A"},"maxScore":10},{"questionType":"short","prompt":"Name the home row keys.","answerKey":{"expected":"ASDF JKL;","rubric":"Correct home row sequence."},"maxScore":10},{"questionType":"long","prompt":"Explain why correct finger placement matters.","answerKey":{"rubric":"Award marks for accuracy, ergonomics and speed."},"maxScore":10},{"questionType":"mcq","prompt":"Which hand types J?","options":[{"key":"A","text":"Left"},{"key":"B","text":"Right"}],"answerKey":{"correctKey":"B"},"maxScore":10},{"questionType":"short","prompt":"What is touch typing?","answerKey":{"expected":"Typing without looking at the keyboard."},"maxScore":10},{"questionType":"long","prompt":"Describe a safe typing posture.","answerKey":{"rubric":"Back, wrists, elbows and screen posture."},"maxScore":10},{"questionType":"mcq","prompt":"Which finger presses F?","options":[{"key":"A","text":"Left index"},{"key":"B","text":"Right index"}],"answerKey":{"correctKey":"A"},"maxScore":10},{"questionType":"short","prompt":"What is a typing accuracy percentage?","answerKey":{"expected":"Correct characters divided by total typed characters, multiplied by 100."},"maxScore":10},{"questionType":"long","prompt":"Give two ways to reduce typing errors.","answerKey":{"rubric":"Slow deliberate practice, correct posture, home row, proofreading."},"maxScore":10},{"questionType":"mcq","prompt":"What should a beginner prioritize?","options":[{"key":"A","text":"Accuracy"},{"key":"B","text":"Speed only"}],"answerKey":{"correctKey":"A"},"maxScore":10}]}]'
                  className="rounded-lg border border-light-outline-variant p-3 font-mono text-body-sm text-midnight-navy"
                />
                {jsonMsg && <div className="text-body-sm text-midnight-navy">{jsonMsg}</div>}
                <button
                  type="submit"
                  className="min-h-[44px] rounded-lg bg-midnight-navy text-pure-white font-label text-label-md"
                >
                  Import Curriculum JSON
                </button>
              </div>
            </form>
            </div>
            {isSuperAdmin && (
              <TypingLessonInlineEditor
                lessons={typingLessons}
                onSave={(lesson) => importTypingLessons([lesson])}
              />
            )}
            <TypingAssessmentReviewQueue />
          </div>
        )}

        {/* ================= TAB 3: DIARY REVIEW QUEUE ================= */}
        {activeTab === 'diary' && (
          <div className="flex flex-col gap-4">
            {/* Colorful Diary Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <ColorfulStatCard
                label="Total Diaries"
                value={`${diaryStats.total}`}
                subtext={`${diaryStats.totalPracticeMinutes} mins logged`}
                icon="menu_book"
                tone="indigo"
                compact
              />
              <ColorfulStatCard
                label="Pending Review"
                value={`${diaryStats.pending}`}
                subtext="Ustad review baqi"
                icon="schedule"
                tone="amber"
                compact
              />
              <ColorfulStatCard
                label="Reviewed"
                value={`${diaryStats.reviewed}`}
                subtext="Feedback bhej diya gaya"
                icon="verified"
                tone="teal"
                compact
              />
              <ColorfulStatCard
                label="Uploaded Photos"
                value={`${diaryStats.totalPhotos}`}
                subtext={`${diaryStats.withPhotos} entries with images`}
                icon="photo_library"
                tone="blue"
                compact
              />
            </div>

            <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-[#7C3AED] to-[#EC4899]" />
              <div className="p-4 sm:p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-title-lg text-midnight-navy">
                      Student Daily Diary &amp; Uploaded Photos Queue ({filteredDiaries.length})
                    </h2>
                    <p className="font-body text-[12.5px] text-light-on-surface-variant">
                      Students ki submit ki gayi Daily Diary, module details, sawal aur upload ki gayi tasweerein yahan inspect aur review karein.
                    </p>
                  </div>
                </div>

                {/* Search & Filters */}
                <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-mist border border-light-outline-variant">
                  <input
                    type="search"
                    value={diarySearch}
                    onChange={(e) => setDiarySearch(e.target.value)}
                    aria-label="Search student diaries"
                    placeholder="Student name, Roll No, topic ya module search karein..."
                    className="flex-1 min-w-[210px] min-h-[38px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm"
                  />

                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-light-surface border border-light-outline-variant">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'pending', label: 'Pending' },
                        { id: 'reviewed', label: 'Reviewed' },
                        { id: 'draft', label: 'Draft' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setDiaryStatusFilter(st.id)}
                        className={`px-2.5 py-1 rounded font-label text-[11.5px] font-semibold transition-colors ${
                          diaryStatusFilter === st.id
                            ? 'bg-midnight-navy text-pure-white'
                            : 'text-light-on-surface-variant hover:text-midnight-navy'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  {isSuperAdmin && (
                    <select
                      value={diaryBatchFilter}
                      onChange={(e) => setDiaryBatchFilter(e.target.value)}
                      aria-label="Filter diaries by batch"
                      className="min-h-[38px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm"
                    >
                      <option value="all">All Batches</option>
                      {BATCHES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    aria-pressed={diaryPhotosOnly}
                    onClick={() => setDiaryPhotosOnly((v) => !v)}
                    className={`min-h-[38px] px-3 rounded-lg border font-label text-[12px] font-semibold inline-flex items-center gap-1.5 ${
                      diaryPhotosOnly
                        ? 'bg-midnight-navy text-pure-white border-midnight-navy'
                        : 'bg-light-surface border-light-outline-variant text-midnight-navy hover:bg-soft-cream'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      photo_camera
                    </span>
                    <span>With Photos Only</span>
                  </button>
                </div>

                {diaryOpMsg && (
                  <div
                    role="status"
                    className="p-3 rounded-lg bg-[#F0FDFA] border border-[#0F766E]/25 text-[#0F766E] font-label text-[12.5px]"
                  >
                    {diaryOpMsg}
                  </div>
                )}

                <div className="flex flex-col gap-4">
                  {filteredDiaries.length === 0 ? (
                    <div className="p-6 rounded-xl bg-mist border border-light-outline-variant text-center text-body-sm text-light-on-surface-variant">
                      Muntakhib filters ke mutabiq koi Daily Diary entry mojood nahi hai.
                    </div>
                  ) : (
                    filteredDiaries.map((entry) => {
                      const stu = studentLookupMap.get(entry.studentId);
                      return (
                        <AdminDiaryCard
                          key={entry.id}
                          entry={entry}
                          student={stu}
                          feedbackValue={feedbackMap[entry.id] ?? entry.feedback ?? ''}
                          onFeedbackChange={(val) =>
                            setFeedbackMap((prev) => ({ ...prev, [entry.id]: val }))
                          }
                          onSubmitReview={async (fb) => {
                            try {
                              await reviewDiaryEntry(entry.id, fb);
                              setDiaryOpMsg(
                                `${stu?.fullName ?? entry.studentId} (${entry.date}) ki diary par feedback mehfooz ho gaya.`
                              );
                            } catch {
                              setDiaryOpMsg('Diary feedback save nahi ho saka. Dobara koshish karein.');
                            }
                          }}
                          moderationReasonValue={diaryModReasonMap[entry.id] ?? ''}
                          onModerationReasonChange={(val) =>
                            setDiaryModReasonMap((prev) => ({ ...prev, [entry.id]: val }))
                          }
                          onModerateDelete={async (reason) => {
                            if (!reason.trim()) {
                              setDiaryOpMsg(
                                'Delete karne se pehle moderation reason likhna zaroori hai.'
                              );
                              return;
                            }
                            const removed = await moderateDeleteDiaryEntry(entry.id, reason.trim());
                            setDiaryOpMsg(
                              removed
                                ? `Invalid diary entry (${entry.date}) moderation audit ke sath remove ho gayi.`
                                : 'Diary entry delete nahi ho saki. Permissions ya connection check karein.'
                            );
                          }}
                          onInspectAttachments={(attachments, index) =>
                            setDiaryLightbox({
                              attachments,
                              index,
                              title: `${stu?.fullName ?? entry.studentId} — ${entry.topic}`,
                              subtitle: `${entry.date} · ${entry.moduleName || 'Daily Diary'}`,
                            })
                          }
                        />
                      );
                    })
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= TAB 4: SOURCES & NOTICES ================= */}
        {activeTab === 'sources' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form
              onSubmit={handlePublishResource}
              className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden"
            >
              <div className="h-1.5 bg-gradient-to-r from-[#2563EB] to-[#06B6D4]" />
              <div className="p-5 flex flex-col gap-4">
                <h2 className="font-headline text-title-lg text-midnight-navy">
                  Publish 24/7 Learning Hub Resource ({resources.length})
                </h2>
                <input
                  required
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="Resource Title"
                  className="min-h-[42px] rounded-lg border border-light-outline-variant px-3 text-midnight-navy"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={resModule}
                    onChange={(e) => setResModule(e.target.value)}
                    placeholder="Module Name"
                    className="min-h-[42px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                  />
                  <select
                    value={resType}
                    onChange={(e) =>
                      setResType(e.target.value as LearningResource['resourceType'])
                    }
                    className="min-h-[42px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm"
                  >
                    <option value="workbook">Workbook</option>
                    <option value="prompt_pack">AI Prompt Pack</option>
                    <option value="pdf">PDF Guide</option>
                    <option value="external_video">External Video Link</option>
                  </select>
                </div>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-midnight-navy">Hosted Resource URL</span>
                  <input
                    type="url"
                    required
                    value={resUrl}
                    onChange={(e) => setResUrl(e.target.value)}
                    placeholder={resType === 'external_video' ? 'https://youtube.com/... or https://vimeo.com/...' : 'https://...'}
                    className="min-h-[42px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                  />
                  <span className="text-body-xs text-light-on-surface-variant">
                    Video ke liye YouTube/Vimeo link dein. Private R2 file upload backup verification ke baad enable hoga.
                  </span>
                </label>
                <textarea
                  rows={2}
                  value={resDesc}
                  onChange={(e) => setResDesc(e.target.value)}
                  placeholder="Mukhtasar study description..."
                  className="rounded-lg border border-light-outline-variant p-3 text-body-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm font-bold"
                >
                  Publish Resource
                </button>
                {resMsg && <p role="status" className="text-body-sm text-light-on-surface-variant">{resMsg}</p>}
              </div>
            </form>

            <section className="bg-light-surface border border-light-outline-variant rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-headline text-title-sm text-midnight-navy">Published Learning Resources</h3>
                <span className="text-body-xs text-light-on-surface-variant">{resources.length} total</span>
              </div>
              {resources.length === 0 ? (
                <p className="text-body-sm text-light-on-surface-variant">Abhi koi learning resource publish nahi hua.</p>
              ) : (
                <div className="space-y-2">
                  {resources.slice(0, 12).map((resource) => (
                    <div key={resource.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-light-outline-variant p-3">
                      <div className="min-w-0">
                        <p className="font-label text-label-md text-midnight-navy">{resource.title}</p>
                        <p className="text-body-xs text-light-on-surface-variant">
                          {resource.moduleName} · {resource.resourceType.replace('_', ' ')} · {resource.batchScope === 'all' ? 'All students' : `Batch ${resource.batchScope}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {resource.url && <a href={resource.url} target="_blank" rel="noreferrer" className="text-label-sm text-light-primary underline">Open</a>}
                        <button
                          type="button"
                          disabled={resourceDeleteBusy === resource.id}
                          onClick={async () => {
                            setResourceDeleteBusy(resource.id);
                            const deleted = await deleteResource(resource.id);
                            setResourceDeleteBusy(null);
                            setResMsg(deleted ? 'Resource delete ho gaya.' : 'Resource delete nahi ho saka.');
                          }}
                          className="min-h-[34px] px-3 rounded-lg border border-red-300 text-red-700 text-label-sm disabled:opacity-60"
                        >
                          {resourceDeleteBusy === resource.id ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <form
              onSubmit={handlePublishAnnouncement}
              className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden"
            >
              <div className="h-1.5 bg-gradient-to-r from-[#D97706] to-[#E11D48]" />
              <div className="p-5 flex flex-col gap-4">
                <h2 className="font-headline text-title-lg text-midnight-navy">
                  Publish Notice / Announcement ({announcements.length})
                </h2>
                <input
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Announcement Headline"
                  className="min-h-[42px] rounded-lg border border-light-outline-variant px-3 text-midnight-navy"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={annCategory}
                    onChange={(e) => setAnnCategory(e.target.value as typeof annCategory)}
                    aria-label="Announcement Category"
                    className="min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm text-midnight-navy"
                  >
                    <option value="General">General</option>
                    <option value="Holidays">Holidays</option>
                    <option value="Schedule">Schedule</option>
                    <option value="Tests/Events">Tests/Events</option>
                  </select>
                  <label className="flex items-center gap-2 px-3 min-h-[40px] rounded-lg bg-mist border border-light-outline-variant text-body-sm text-midnight-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={annPinned}
                      onChange={(e) => setAnnPinned(e.target.checked)}
                      className="w-4 h-4 accent-light-primary"
                    />
                    <span>Pin Priority Notice</span>
                  </label>
                </div>
                <textarea
                  required
                  rows={3}
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  placeholder="Students ke liye notice likhein..."
                  className="rounded-lg border border-light-outline-variant p-3 text-body-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] rounded-lg bg-midnight-navy text-pure-white font-label text-label-sm font-bold"
                >
                  Publish Announcement
                </button>
                {annMsg && <p role="status" className="text-body-sm text-light-on-surface-variant">{annMsg}</p>}
              </div>
            </form>
          </div>
        )}

        {/* ================= TAB 5: LECTURES ARCHIVE ================= */}
        {activeTab === 'lectures' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handlePublishLecture}
              className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden"
            >
              <div className="h-1.5 bg-gradient-to-r from-[#D97706] to-[#F59E0B]" />
              <div className="p-5 flex flex-col gap-3.5">
                <h2 className="font-headline text-title-lg text-midnight-navy">
                  Publish Daily 35-Minute Lecture Archive
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Sirf YouTube ya Google Drive links allow hain (direct video upload band hai).
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="date"
                    required
                    value={lecDate}
                    onChange={(e) => setLecDate(e.target.value)}
                    className="min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                  />
                  <select
                    disabled={!isSuperAdmin}
                    value={isSuperAdmin ? lecBatchScope : defaultBatch}
                    onChange={(e) =>
                      setLecBatchScope(
                        e.target.value === 'all'
                          ? 'all'
                          : (Number(e.target.value) as BatchNumber)
                      )
                    }
                    className="min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm"
                  >
                    <option value="all">All Batches</option>
                    {BATCHES.map((b) => (
                      <option key={b.id} value={b.batchNumber}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>
                <select
                  value={lecModule}
                  onChange={(e) => setLecModule(e.target.value)}
                  className="min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm"
                >
                  {syllabusNodes.map((n) => (
                    <option key={n.id} value={n.moduleCode}>
                      {n.order}. {n.title}
                    </option>
                  ))}
                </select>
                <input
                  required
                  value={lecTitle}
                  onChange={(e) => setLecTitle(e.target.value)}
                  placeholder="Lecture Title (maslan: AI Website Layout & Tailwind)"
                  className="min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                />
                <input
                  type="url"
                  required
                  value={lecVideoUrl}
                  onChange={(e) => setLecVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... ya Google Drive link"
                  className="min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                />
                <textarea
                  rows={2}
                  required
                  value={lecSummary}
                  onChange={(e) => setLecSummary(e.target.value)}
                  placeholder="35-min lecture ka khulasa..."
                  className="rounded-lg border border-light-outline-variant p-3 text-body-sm"
                />
                <textarea
                  rows={2}
                  value={lecTakeaways}
                  onChange={(e) => setLecTakeaways(e.target.value)}
                  placeholder="Aham points (har line mein ek)..."
                  className="rounded-lg border border-light-outline-variant p-3 text-body-sm"
                />
                <input
                  value={lecRevision}
                  onChange={(e) => setLecRevision(e.target.value)}
                  placeholder="Agle din ki 25m revision / quiz prompt..."
                  className="min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                />
                {lecMsg && (
                  <div className="p-3 rounded-lg bg-mist border border-light-outline-variant text-body-sm text-midnight-navy">
                    {lecMsg}
                  </div>
                )}
                <button
                  type="submit"
                  className="min-h-[42px] rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm font-bold"
                >
                  Publish Lecture Entry
                </button>
              </div>
            </form>

            <section className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-[#14213D] to-[#0F766E]" />
              <div className="p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-headline text-title-lg text-midnight-navy">
                    Archived Lectures ({filteredLectures.length})
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={lecSearch}
                      onChange={(e) => setLecSearch(e.target.value)}
                      placeholder="Search lectures..."
                      className="min-h-[36px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                    />
                    <button
                      type="button"
                      onClick={exportCurriculumCsv}
                      className="min-h-[36px] px-3 rounded-lg border border-light-outline-variant font-label text-label-sm text-midnight-navy"
                    >
                      Export CSV
                    </button>
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  {filteredLectures.map((l) => (
                    <div
                      key={l.id}
                      className="p-4 rounded-xl bg-mist border border-light-outline-variant flex flex-col gap-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-headline text-title-md text-midnight-navy">
                          {l.title}
                        </span>
                        <span className="font-label text-label-sm text-inspire-teal tabular-nums">
                          {l.date} • {l.batchScope === 'all' ? 'All Batches' : `Batch ${l.batchScope}`}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {l.summary}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-midnight-navy pt-1">
                        <span>
                          {l.instructorName} • Module: {l.moduleCode}
                        </span>
                        <a
                          href={l.externalVideoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-label text-light-primary hover:underline"
                        >
                          Open Recording →
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= TAB 6: SYLLABUS & CHECKPOINTS ================= */}
        {activeTab === 'syllabus' && (
          <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-[#0F766E] to-[#4F46E5]" />
            <div className="p-5 flex flex-col gap-4">
              <div>
                <h2 className="font-headline text-title-lg text-midnight-navy">
                  Master Syllabus Builder, Batch Pacing &amp; Checkpoint Rules
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Module order tarteeb dein, batch completion toggle karein aur checkpoint thresholds set karein.
                </p>
              </div>
              <div className="flex flex-col gap-4">
                {syllabusNodes.map((node, idx) => (
                  <div
                    key={node.id}
                    className="p-4 rounded-xl bg-mist border border-light-outline-variant flex flex-col gap-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-headline text-title-md text-midnight-navy">
                          {node.order}. {node.title} ({node.phaseLabel})
                        </div>
                        <div className="font-body text-body-sm text-light-on-surface-variant">
                          {node.moduleName} ({node.moduleCode}) • ~{node.estimatedDays} days
                        </div>
                      </div>
                      {isSuperAdmin && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => { void reorderSyllabusNode(node.id, 'up').catch((error) => setPersistenceError(error instanceof Error ? error.message : 'Syllabus reorder failed.')); }}
                            className="min-h-[34px] px-2.5 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm disabled:opacity-40"
                          >
                            ↑ Up
                          </button>
                          <button
                            type="button"
                            disabled={idx === syllabusNodes.length - 1}
                            onClick={() => { void reorderSyllabusNode(node.id, 'down').catch((error) => setPersistenceError(error instanceof Error ? error.message : 'Syllabus reorder failed.')); }}
                            className="min-h-[34px] px-2.5 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm disabled:opacity-40"
                          >
                            ↓ Down
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Live Batch Completion:
                      </span>
                      {([1, 2, 3, 4] as BatchNumber[])
                        .filter((b) => isSuperAdmin || b === defaultBatch)
                        .map((bn) => {
                          const batchKey = `batch-${bn}`;
                          const completed = node.completedBatchIds.includes(batchKey);
                          return (
                            <button
                              key={bn}
                              type="button"
                              onClick={() => { void toggleSyllabusBatchCompletion(node.id, batchKey).catch((error) => setPersistenceError(error instanceof Error ? error.message : 'Batch pacing save failed.')); }}
                              className={`min-h-[32px] px-3 rounded-lg font-label text-label-sm border ${
                                completed
                                  ? 'bg-inspire-teal text-midnight-navy border-inspire-teal font-bold'
                                  : 'bg-light-surface text-midnight-navy border-light-outline-variant'
                              }`}
                            >
                              Batch {bn}: {completed ? 'Delivered' : 'Pending'}
                            </button>
                          );
                        })}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-light-outline-variant text-body-sm">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] text-light-on-surface-variant">
                          Min Test %
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={node.checkpointRule.minTestPercent ?? 70}
                          onChange={(e) => {
                            const updated: CheckpointRule = {
                              ...node.checkpointRule,
                              minTestPercent: Number(e.target.value) || 0,
                            };
                            void updateSyllabusCheckpointRule(node.id, updated).catch((error) => setPersistenceError(error instanceof Error ? error.message : 'Checkpoint rule save failed.'));
                          }}
                          className="min-h-[34px] rounded border border-light-outline-variant bg-light-surface px-2 tabular-nums"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] text-light-on-surface-variant">
                          Min EN WPM
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={120}
                          value={node.checkpointRule.minTypingWpmEn ?? 30}
                          onChange={(e) => {
                            const updated: CheckpointRule = {
                              ...node.checkpointRule,
                              minTypingWpmEn: Number(e.target.value) || 0,
                            };
                            updateSyllabusCheckpointRule(node.id, updated);
                          }}
                          className="min-h-[34px] rounded border border-light-outline-variant bg-light-surface px-2 tabular-nums"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] text-light-on-surface-variant">
                          Min UR WPM
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={120}
                          value={node.checkpointRule.minTypingWpmUr ?? 22}
                          onChange={(e) => {
                            const updated: CheckpointRule = {
                              ...node.checkpointRule,
                              minTypingWpmUr: Number(e.target.value) || 0,
                            };
                            updateSyllabusCheckpointRule(node.id, updated);
                          }}
                          className="min-h-[34px] rounded border border-light-outline-variant bg-light-surface px-2 tabular-nums"
                        />
                      </label>
                      <label className="flex items-center gap-2 pt-4 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(node.checkpointRule.requirePortfolioDeliverable)}
                          onChange={(e) => {
                            const updated: CheckpointRule = {
                              ...node.checkpointRule,
                              requirePortfolioDeliverable: e.target.checked,
                            };
                            updateSyllabusCheckpointRule(node.id, updated);
                          }}
                        />
                        <span className="font-label text-[11px]">Portfolio Req.</span>
                      </label>
                      <label className="flex items-center gap-2 pt-4 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(node.checkpointRule.requireManualAdminSignOff)}
                          onChange={(e) => {
                            const updated: CheckpointRule = {
                              ...node.checkpointRule,
                              requireManualAdminSignOff: e.target.checked,
                            };
                            updateSyllabusCheckpointRule(node.id, updated);
                          }}
                        />
                        <span className="font-label text-[11px]">Admin Sign-Off</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ================= TAB 7: WPM & SPOTLIGHTS ================= */}
        {activeTab === 'spotlights' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void updateWpmConfig({
                  enMinWpm,
                  urMinWpm,
                  minAccuracy: minAcc,
                  weeklyTestThreshold: wkTestMin,
                  monthlyTestThreshold: moTestMin,
                }).then(() => setSpotMsg('WPM benchmarks aur Student of Week/Month thresholds save ho gaye.'))
                  .catch((error) => setPersistenceError(error instanceof Error ? error.message : 'WPM settings save failed.'));
              }}
              className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden"
            >
              <div className="h-1.5 bg-gradient-to-r from-[#0D9488] to-[#2563EB]" />
              <div className="p-5 flex flex-col gap-4">
                <h2 className="font-headline text-title-lg text-midnight-navy">
                  Bilingual WPM &amp; Recognition Benchmarks
                </h2>
                <div className="grid grid-cols-2 gap-3 text-body-sm">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Min EN WPM</span>
                    <input
                      type="number"
                      min={10}
                      max={120}
                      value={enMinWpm}
                      onChange={(e) => setEnMinWpm(Number(e.target.value) || 35)}
                      className="min-h-[40px] rounded-lg border border-light-outline-variant px-3 tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Min UR WPM</span>
                    <input
                      type="number"
                      min={10}
                      max={120}
                      value={urMinWpm}
                      onChange={(e) => setUrMinWpm(Number(e.target.value) || 28)}
                      className="min-h-[40px] rounded-lg border border-light-outline-variant px-3 tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Min Accuracy %</span>
                    <input
                      type="number"
                      min={50}
                      max={100}
                      value={minAcc}
                      onChange={(e) => setMinAcc(Number(e.target.value) || 95)}
                      className="min-h-[40px] rounded-lg border border-light-outline-variant px-3 tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">Weekly Test Min %</span>
                    <input
                      type="number"
                      min={50}
                      max={100}
                      value={wkTestMin}
                      onChange={(e) => setWkTestMin(Number(e.target.value) || 85)}
                      className="min-h-[40px] rounded-lg border border-light-outline-variant px-3 tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1 col-span-2">
                    <span className="font-label text-label-sm">Monthly Test Min %</span>
                    <input
                      type="number"
                      min={50}
                      max={100}
                      value={moTestMin}
                      onChange={(e) => setMoTestMin(Number(e.target.value) || 90)}
                      className="min-h-[40px] rounded-lg border border-light-outline-variant px-3 tabular-nums"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="min-h-[42px] rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm font-bold"
                >
                  Save Threshold Configuration
                </button>
              </div>
            </form>

            <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-[#D97706] to-[#7C3AED]" />
              <div className="p-5 flex flex-col gap-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-title-lg text-midnight-navy">
                      Home Spotlight Override &amp; Hall of Fame Archive
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Aik ya aik se zyada students ko Student of the Week aur Student of the Month ke liye muntakhib karein. Khali chhornay par Auto-Score top student khud muntakhib hoga.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 text-body-sm">
                  {/* Multi-select: Students of the Week */}
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label text-label-sm font-bold text-midnight-navy">
                        Students of the Week Selection ({wkStuIds.length} Selected)
                      </span>
                      {wkStuIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setWkStuIds([])}
                          className="font-label text-[12px] font-bold text-light-primary hover:underline"
                        >
                          Clear to Auto-Select
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {visibleStudents
                        .filter((s) => s.status === 'active')
                        .map((s) => {
                          const isSelected = wkStuIds.includes(s.id);
                          return (
                            <button
                              key={`wk-${s.id}`}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() =>
                                setWkStuIds((prev) =>
                                  prev.includes(s.id)
                                    ? prev.filter((id) => id !== s.id)
                                    : [...prev, s.id]
                                )
                              }
                              className={`min-h-[44px] px-3 py-2 rounded-lg border text-left transition-all flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'border-amber-500 bg-amber-50 text-midnight-navy shadow-sm'
                                  : 'border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:bg-mist'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-label text-[13px] font-bold text-midnight-navy truncate">
                                  {s.fullName}
                                </div>
                                <div className="font-label text-[11px] text-light-on-surface-variant">
                                  Batch {s.batchNumber} · {s.studentCode}
                                </div>
                              </div>
                              <span
                                className={`material-symbols-outlined text-[20px] shrink-0 ${
                                  isSelected ? 'text-[#B45309]' : 'text-light-outline'
                                }`}
                                aria-hidden="true"
                              >
                                {isSelected ? 'check_circle' : 'radio_button_unchecked'}
                              </span>
                            </button>
                          );
                        })}
                    </div>
                    <input
                      value={spotWeekNote}
                      onChange={(e) => setSpotWeekNote(e.target.value)}
                      placeholder="Week spotlight note / citation (optional)..."
                      className="min-h-[40px] rounded-lg border border-light-outline-variant px-3"
                    />
                  </div>

                  {/* Multi-select: Students of the Month */}
                  <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label text-label-sm font-bold text-midnight-navy">
                        Students of the Month Selection ({moStuIds.length} Selected)
                      </span>
                      {moStuIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setMoStuIds([])}
                          className="font-label text-[12px] font-bold text-light-primary hover:underline"
                        >
                          Clear to Auto-Select
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {visibleStudents
                        .filter((s) => s.status === 'active')
                        .map((s) => {
                          const isSelected = moStuIds.includes(s.id);
                          return (
                            <button
                              key={`mo-${s.id}`}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() =>
                                setMoStuIds((prev) =>
                                  prev.includes(s.id)
                                    ? prev.filter((id) => id !== s.id)
                                    : [...prev, s.id]
                                )
                              }
                              className={`min-h-[44px] px-3 py-2 rounded-lg border text-left transition-all flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'border-[#0F4C5C] bg-[#F0FDFA] text-midnight-navy shadow-sm'
                                  : 'border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:bg-mist'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-label text-[13px] font-bold text-midnight-navy truncate">
                                  {s.fullName}
                                </div>
                                <div className="font-label text-[11px] text-light-on-surface-variant">
                                  Batch {s.batchNumber} · {s.studentCode}
                                </div>
                              </div>
                              <span
                                className={`material-symbols-outlined text-[20px] shrink-0 ${
                                  isSelected ? 'text-[#0F766E]' : 'text-light-outline'
                                }`}
                                aria-hidden="true"
                              >
                                {isSelected ? 'check_circle' : 'radio_button_unchecked'}
                              </span>
                            </button>
                          );
                        })}
                    </div>
                    <input
                      value={spotMonthNote}
                      onChange={(e) => setSpotMonthNote(e.target.value)}
                      placeholder="Month spotlight note / citation (optional)..."
                      className="min-h-[40px] rounded-lg border border-light-outline-variant px-3"
                    />
                  </div>
                </div>

                {spotMsg && (
                  <div className="p-3 rounded-lg bg-inspire-teal/15 text-body-sm text-midnight-navy">
                    {spotMsg}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void setSpotlightOverride({
                        weekStudentIds: wkStuIds,
                        monthStudentIds: moStuIds,
                        weekStudentId: wkStuIds[0] || undefined,
                        monthStudentId: moStuIds[0] || undefined,
                        weekNote: spotWeekNote.trim() || undefined,
                        monthNote: spotMonthNote.trim() || undefined,
                      }).then(() => setSpotMsg(`Spotlight selection (${wkStuIds.length || 'Auto'} Week, ${moStuIds.length || 'Auto'} Month) saved and published.`))
                        .catch((error) => setPersistenceError(error instanceof Error ? error.message : 'Spotlight save failed.'));
                    }}
                    className="min-h-[42px] px-4 rounded-lg bg-midnight-navy text-pure-white font-label text-label-sm font-bold"
                  >
                    Apply Spotlight Selection
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const activePool = visibleStudents.filter((s) => s.status === 'active' && s.publicShowcaseConsent);
                      const selectedWeekStudents =
                        wkStuIds.length > 0
                          ? activePool.filter((s) => wkStuIds.includes(s.id))
                          : activePool.slice(0, 1);
                      if (selectedWeekStudents.length === 0) {
                        setPersistenceError('Hall of Fame ke liye pehle student ki public showcase consent active honi chahiye.');
                        return;
                      }
                      void Promise.all(selectedWeekStudents.map(async (targetStu) => {
                        const batchObj = BATCHES.find((b) => b.batchNumber === targetStu.batchNumber);
                        const metrics = evaluateStudentCompositeMetrics({
                          student: targetStu,
                          attendance,
                          typingSessions,
                          testAttempts,
                          diaryEntries,
                          holidays,
                          wpmConfig,
                        });
                        await archiveSpotlightToHallOfFame({
                          cycleType: 'week',
                          cycleLabel: `Week of ${getAcademyToday()}`,
                          studentId: targetStu.id,
                          studentName: targetStu.fullName,
                          batchLabel: batchObj?.label ?? `Batch ${targetStu.batchNumber}`,
                          compositeScore: metrics.compositeScore,
                          highlightSummary:
                            spotWeekNote.trim() || 'Archived from the calculated academy performance score',
                        });
                      })).then(() => setSpotMsg(`${selectedWeekStudents.map((s) => s.fullName).join(', ')} Hall of Fame mein archive ho gaye.`))
                        .catch((error) => setPersistenceError(error instanceof Error ? error.message : 'Hall of Fame archive failed.'));
                    }}
                    className="min-h-[42px] px-4 rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-sm font-bold"
                  >
                    Archive Selected Winners to Hall of Fame
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>

      {diaryLightbox && (
        <DiaryImageLightbox
          attachments={diaryLightbox.attachments}
          activeIndex={diaryLightbox.index}
          title={diaryLightbox.title}
          subtitle={diaryLightbox.subtitle}
          onChangeIndex={(nextIndex) =>
            setDiaryLightbox((prev) => (prev ? { ...prev, index: nextIndex } : null))
          }
          onClose={() => setDiaryLightbox(null)}
        />
      )}
    </AdminShell>
  );
};
