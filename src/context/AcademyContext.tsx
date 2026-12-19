import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { deleteAcademyMedia, fetchPrivateMediaObjectUrl } from '../lib/mediaUpload';
import {
  BATCHES,
  calculateLateMinutes,
  calculateMonthlyInstallment,
  canAdminModifyStudentSubrecord,
  getAcademyToday,
  type BatchNumber,
  type LanguageCode,
  type Role,
} from '../lib/domain';
import { TRANSLATIONS } from '../lib/i18n';
import { ACADEMY_ASSETS } from '../lib/assets';
import {
  createParentMagicToken,
  evaluateTestIntegrity,
  generateVerificationNonce,
} from '../lib/intelligence';
import { INITIAL_WPM_CONFIG } from '../data/seedData';
import type {
  AdmissionInquiry,
  AnnouncementItem,
  AttendanceRecord,
  AuditLogEvent,
  AuthUserSession,
  BatchAdminAssignment,
  CertificateRecord,
  CheckpointRule,
  DailyTest,
  DailyTestAttempt,
  DiaryEntry,
  ExpenseRecord,
  FeePayment,
  HallOfFameEntry,
  HolidayRecord,
  InstallmentPlan,
  InstallmentRow,
  LearningResource,
  LectureArchiveEntry,
  MinimumWpmConfig,
  ParentMagicToken,
  PortfolioProject,
  SpotlightOverride,
  StudentAdminNote,
  StudentAwardBadge,
  StudentRecord,
  SyllabusNode,
  TypingLesson,
  TypingQuestion,
  TypingSessionRecord,
} from '../types/academy';

interface AssignableBatchAdminProfile { userId: string; name: string; email: string; }

interface AcademyContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
  session: AuthUserSession | null;
  authLoading: boolean;
  studentsLoading: boolean;
  loginAsStudent: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginAsAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  completeStudentActivation: (password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  // Entities
  students: StudentRecord[];
  attendance: AttendanceRecord[];
  typingLessons: TypingLesson[];
  typingSessions: TypingSessionRecord[];
  dailyTests: DailyTest[];
  testAttempts: DailyTestAttempt[];
  diaryEntries: DiaryEntry[];
  payments: FeePayment[];
  expenses: ExpenseRecord[];
  resources: LearningResource[];
  announcements: AnnouncementItem[];
  portfolioProjects: PortfolioProject[];
  inquiries: AdmissionInquiry[];
  batchAdmins: BatchAdminAssignment[];
  assignableBatchAdminProfiles: AssignableBatchAdminProfile[];
  holidays: HolidayRecord[];
  auditLogs: AuditLogEvent[];
  studentNotes: StudentAdminNote[];
  studentBadges: StudentAwardBadge[];
  certificates: CertificateRecord[];
  installmentPlans: InstallmentPlan[];
  lectureArchive: LectureArchiveEntry[];
  syllabusNodes: SyllabusNode[];
  parentMagicTokens: ParentMagicToken[];
  hallOfFame: HallOfFameEntry[];
  spotlightOverride: SpotlightOverride;
  wpmConfig: MinimumWpmConfig;
  // Actions
  submitAdmissionInquiry: (payload: Omit<AdmissionInquiry, 'id' | 'referenceCode' | 'createdAt' | 'status'>, website?: string) => Promise<AdmissionInquiry>;
  updateInquiryStatus: (inquiryId: string, status: NonNullable<AdmissionInquiry['status']>) => void;
  refreshTypingData: () => Promise<void>;
  importTypingLessons: (lessons: TypingLesson[]) => Promise<void>;
  assignBatchAdmin: (userId: string, batchNumber: BatchNumber) => Promise<void>;
  inviteBatchAdmin: (displayName: string, email: string, batchNumber: BatchNumber) => Promise<void>;
  sendBatchAdminPasswordReset: (email: string) => Promise<void>;
  completeAdminActivation: (password: string) => Promise<{ ok: boolean; error?: string }>;
  revokeBatchAdminAssignment: (assignmentId: string) => Promise<void>;
  startDailyTestAttempt: (testId: string) => Promise<DailyTestAttempt>;
  saveDailyTestAttemptAnswers: (
    testId: string,
    answers: Record<string, 'A' | 'B' | 'C' | 'D'>,
    integrity?: { tabSwitchCount?: number; offlineSeconds?: number; offlineDropCount?: number }
  ) => Promise<boolean>;
  submitDailyTestAttempt: (
    testId: string,
    answers: Record<string, 'A' | 'B' | 'C' | 'D'>,
    integrity?: { tabSwitchCount?: number; offlineSeconds?: number; offlineDropCount?: number }
  ) => Promise<DailyTestAttempt>;
  saveDiaryEntry: (entry: Omit<DiaryEntry, 'id'>) => Promise<DiaryEntry>;
  deleteDraftDiaryEntry: (entryId: string) => Promise<void>;
  reviewDiaryEntry: (entryId: string, feedback: string) => Promise<void>;
  moderateDeleteDiaryEntry: (entryId: string, reason: string) => Promise<boolean>;
  addPortfolioProject: (project: Omit<PortfolioProject, 'id'>) => Promise<PortfolioProject>;
  updatePortfolioProject: (
    projectId: string,
    updates: Partial<Omit<PortfolioProject, 'id' | 'studentId'>>
  ) => Promise<boolean>;
  deletePortfolioProject: (projectId: string) => Promise<boolean>;
  moderatePortfolioVisibility: (projectId: string, visibility: 'private' | 'public') => Promise<boolean>;
  toggleStudentShowcaseConsent: (studentId: string, consent: boolean) => Promise<boolean>;
  updateStudentPhotoUrl: (studentId: string, photoUrl: string) => void;
  updateStudentProfileMedia: (
    studentId: string,
    payload: { photoUrl?: string; coverPhotoUrl?: string; bio?: string; headline?: string }
  ) => void;
  addStudent: (payload: {
    fullName: string;
    fatherName: string;
    dateOfBirth: string;
    cnic: string;
    phone: string;
    guardianPhone: string;
    address: string;
    gender: 'female' | 'male' | 'other';
    qualification: string;
    email: string;
    batchNumber: BatchNumber;
    admissionDate: string;
    courseTrack?: string;
    durationMonths: number;
    totalFee: number;
    admissionFee: number;
    feeIncludesAdmission: boolean;
  }) => Promise<StudentRecord>;
  updateStudentDetails: (
    studentId: string,
    updates: Partial<
      Pick<
        StudentRecord,
        | 'fullName'
        | 'fatherName'
        | 'dateOfBirth'
        | 'cnic'
        | 'phone'
        | 'guardianPhone'
        | 'address'
        | 'gender'
        | 'qualification'
        | 'email'
        | 'batchNumber'
        | 'durationMonths'
        | 'totalFee'
        | 'admissionFee'
        | 'feeIncludesAdmission'
        | 'courseTrack'
      >
    >
  ) => void;
  updateStudentStatus: (studentId: string, status: 'active' | 'left' | 'inactive', reason: string) => void;
  markAttendance: (payload: {
    studentId: string;
    batchId: string;
    date: string;
    status: AttendanceRecord['status'];
    checkIn?: string;
    checkOut?: string;
    reason?: string;
  }) => Promise<void>;
  updateAttendanceRecord: (
    attendanceId: string,
    updates: Partial<Pick<AttendanceRecord, 'date' | 'status' | 'checkIn' | 'checkOut' | 'reason'>>
  ) => Promise<boolean>;
  deleteAttendanceRecord: (attendanceId: string) => Promise<boolean>;
  bulkMarkBatchPresent: (batchId: string, date: string) => Promise<void>;
  addHoliday: (date: string, title: string, description: string) => Promise<void>;
  recordFeePayment: (payload: {
    studentId: string;
    amount: number;
    paidAt: string;
    method: FeePayment['method'];
    reference: string;
    installmentId?: string;
    installmentLabel?: string;
    notes?: string;
  }) => Promise<FeePayment>;
  updateFeePaymentRecord: (
    paymentId: string,
    updates: Partial<Pick<FeePayment, 'paidAt' | 'method' | 'reference' | 'installmentLabel' | 'notes'>>
  ) => Promise<boolean>;
  reverseFeePayment: (paymentId: string, reason: string) => Promise<void>;
  saveInstallmentPlan: (plan: Omit<InstallmentPlan, 'id' | 'updatedAt' | 'updatedBy'>) => Promise<InstallmentPlan>;
  updateInstallmentRowStatus: (
    studentId: string,
    rowId: string,
    status: 'pending' | 'paid' | 'waived'
  ) => Promise<boolean>;
  recordExpense: (payload: Omit<ExpenseRecord, 'id' | 'recordedBy' | 'voidedAt' | 'voidReason'>) => Promise<ExpenseRecord>;
  voidExpense: (expenseId: string, reason: string) => Promise<void>;
  addDailyTest: (test: Omit<DailyTest, 'id'>) => Promise<DailyTest>;
  updateDailyTestStatus: (testId: string, status: DailyTest['status']) => Promise<void>;
  deleteDailyTest: (testId: string) => Promise<void>;
  addResource: (resource: Omit<LearningResource, 'id'>) => Promise<LearningResource>;
  deleteResource: (resourceId: string) => Promise<boolean>;
  addAnnouncement: (ann: Omit<AnnouncementItem, 'id'>) => Promise<AnnouncementItem>;
  addLectureArchiveEntry: (entry: Omit<LectureArchiveEntry, 'id' | 'watchedByStudentIds' | 'publishedAt'>) => Promise<LectureArchiveEntry>;
  toggleLectureWatched: (lectureId: string, studentId: string) => Promise<void>;
  toggleSyllabusBatchCompletion: (nodeId: string, batchId: string) => Promise<void>;
  signOffStudentCheckpoint: (nodeId: string, studentId: string) => Promise<void>;
  reorderSyllabusNode: (nodeId: string, direction: 'up' | 'down') => Promise<void>;
  updateSyllabusCheckpointRule: (nodeId: string, rule: CheckpointRule) => Promise<void>;
  generateParentMagicLink: (studentId: string) => ParentMagicToken;
  setSpotlightOverride: (override: SpotlightOverride, auditReason?: string) => Promise<void>;
  archiveSpotlightToHallOfFame: (entry: Omit<HallOfFameEntry, 'id' | 'archivedAt'>) => Promise<void>;
  updateWpmConfig: (cfg: MinimumWpmConfig) => Promise<void>;
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => { ok: boolean; message: string };
  // Admin-manual Student Profile sub-records
  addStudentNote: (studentId: string, title: string, content: string) => Promise<StudentAdminNote>;
  updateStudentNote: (noteId: string, title: string, content: string) => Promise<boolean>;
  deleteStudentNote: (noteId: string) => Promise<boolean>;
  addStudentBadge: (
    studentId: string,
    payload: Pick<StudentAwardBadge, 'title' | 'badgeType' | 'description'>
  ) => Promise<StudentAwardBadge>;
  updateStudentBadge: (
    badgeId: string,
    payload: Pick<StudentAwardBadge, 'title' | 'description'>
  ) => Promise<boolean>;
  deleteStudentBadge: (badgeId: string) => Promise<boolean>;
  issueCertificate: (studentId: string, credentialTitle: string) => Promise<CertificateRecord | null>;
  updateCertificate: (
    certId: string,
    updates: Partial<Pick<CertificateRecord, 'credentialTitle' | 'issuedAt'>>
  ) => Promise<boolean>;
  revokeCertificate: (certId: string) => Promise<boolean>;
  // Scoped helpers
  visibleStudents: StudentRecord[];
  activeStudent: StudentRecord | null;
}

const AcademyContext = createContext<AcademyContextValue | null>(null);

export const AcademyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('iba_lang') : null;
    return saved === 'ur' ? 'ur' : 'en';
  });

  const [session, setSession] = useState<AuthUserSession | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(true);

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [typingLessons, setTypingLessons] = useState<TypingLesson[]>([]);
  const [typingSessions, setTypingSessions] = useState<TypingSessionRecord[]>([]);
  const [dailyTests, setDailyTests] = useState<DailyTest[]>([]);
  const [testAttempts, setTestAttempts] = useState<DailyTestAttempt[]>([]);
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>([]);
  const [payments, setPayments] = useState<FeePayment[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [portfolioProjects, setPortfolioProjects] = useState<PortfolioProject[]>([]);
  const portfolioMediaUrlsRef = React.useRef<string[]>([]);
  const [inquiries, setInquiries] = useState<AdmissionInquiry[]>([]);
  const [batchAdmins, setBatchAdmins] = useState<BatchAdminAssignment[]>([]);
  const [assignableBatchAdminProfiles, setAssignableBatchAdminProfiles] = useState<AssignableBatchAdminProfile[]>([]);
  const [holidays, setHolidays] = useState<HolidayRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEvent[]>([]);
  const [studentNotes, setStudentNotes] = useState<StudentAdminNote[]>([]);
  const [studentBadges, setStudentBadges] = useState<StudentAwardBadge[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [installmentPlans, setInstallmentPlans] = useState<InstallmentPlan[]>([]);
  const [lectureArchive, setLectureArchive] = useState<LectureArchiveEntry[]>([]);
  const [syllabusNodes, setSyllabusNodes] = useState<SyllabusNode[]>([]);
  const [parentMagicTokens, setParentMagicTokens] = useState<ParentMagicToken[]>([]);
  const [hallOfFame, setHallOfFame] = useState<HallOfFameEntry[]>([]);
  const [spotlightOverride, setSpotlightOverrideState] = useState<SpotlightOverride>({ weekStudentIds: [], weekNote: '', monthStudentIds: [], monthNote: '' });
  const [wpmConfig, setWpmConfig] = useState<MinimumWpmConfig>(INITIAL_WPM_CONFIG);

  const refreshLearningOpsData = React.useCallback(async () => {
    const client = supabase;
    if (!client) {
      setLectureArchive([]);
      setSyllabusNodes([]);
      setHallOfFame([]);
      setSpotlightOverrideState({ weekStudentIds: [], monthStudentIds: [] });
      setWpmConfig(INITIAL_WPM_CONFIG);
      return;
    }

    const [lectureResult, watchResult, nodeResult, progressResult, signoffResult, hallResult, settingsResult, batchResult] = await Promise.all([
      client.from('lecture_archive').select('id,lecture_date,batch_scope,batch_id,module_code,syllabus_topic_id,title,instructor_name,summary,external_video_url,key_takeaways,revision_prompt,attached_resource_ids,published_at').order('lecture_date', { ascending: false }).order('created_at', { ascending: false }),
      client.from('lecture_watches').select('lecture_id,student_id'),
      client.from('syllabus_nodes').select('id,display_order,module_code,module_name,module_name_ur,phase_label,title,sub_topics,estimated_days,checkpoint_rule,archived').order('display_order', { ascending: true }),
      client.from('syllabus_batch_progress').select('node_id,batch_number,completed'),
      client.from('syllabus_student_signoffs').select('node_id,student_id'),
      client.from('hall_of_fame').select('id,cycle_type,cycle_label,student_id,student_name_snapshot,batch_label_snapshot,composite_score,highlight_summary,archived_at').order('archived_at', { ascending: false }),
      client.from('academy_settings').select('key,value').in('key', ['wpm_config','spotlight_override']),
      client.from('batches').select('id,batch_number'),
    ]);

    if (!lectureResult.error && !watchResult.error) {
      const watchedByLecture = new Map<string, string[]>();
      for (const row of watchResult.data ?? []) {
        const ids = watchedByLecture.get(row.lecture_id) ?? [];
        ids.push(row.student_id);
        watchedByLecture.set(row.lecture_id, ids);
      }
      const batchNumberById = new Map((batchResult.data ?? []).map((row) => [row.id, Number(row.batch_number)]));
      setLectureArchive((lectureResult.data ?? []).map((row) => ({
        id: row.id,
        date: row.lecture_date,
        batchScope: row.batch_scope === 'all' ? 'all' : (batchNumberById.get(row.batch_id) ?? 1) as BatchNumber,
        moduleCode: row.module_code,
        syllabusTopicId: row.syllabus_topic_id,
        title: row.title,
        instructorName: row.instructor_name,
        summary: row.summary ?? '',
        externalVideoUrl: row.external_video_url,
        keyTakeaways: row.key_takeaways ?? [],
        revisionPrompt: row.revision_prompt ?? '',
        attachedResourceIds: row.attached_resource_ids ?? [],
        watchedByStudentIds: watchedByLecture.get(row.id) ?? [],
        publishedAt: row.published_at,
      })));
    } else {
      setLectureArchive([]);
    }

    if (!nodeResult.error && !progressResult.error && !signoffResult.error) {
      const completedByNode = new Map<string, string[]>();
      for (const row of progressResult.data ?? []) {
        if (row.completed) {
          const ids = completedByNode.get(row.node_id) ?? [];
          ids.push(`batch-${row.batch_number}`);
          completedByNode.set(row.node_id, ids);
        }
      }
      const signedByNode = new Map<string, string[]>();
      for (const row of signoffResult.data ?? []) {
        const ids = signedByNode.get(row.node_id) ?? [];
        ids.push(row.student_id);
        signedByNode.set(row.node_id, ids);
      }
      setSyllabusNodes((nodeResult.data ?? []).map((row) => ({
        id: row.id,
        order: row.display_order,
        moduleCode: row.module_code,
        moduleName: row.module_name,
        moduleNameUr: row.module_name_ur,
        phaseLabel: row.phase_label,
        title: row.title,
        subTopics: row.sub_topics ?? [],
        estimatedDays: row.estimated_days,
        checkpointRule: (row.checkpoint_rule ?? {}) as CheckpointRule,
        completedBatchIds: completedByNode.get(row.id) ?? [],
        signedOffStudentIds: signedByNode.get(row.id) ?? [],
        archived: row.archived,
      })));
    } else {
      setSyllabusNodes([]);
    }

    setHallOfFame(hallResult.error ? [] : (hallResult.data ?? []).map((row) => ({
      id: row.id,
      cycleType: row.cycle_type,
      cycleLabel: row.cycle_label,
      studentId: row.student_id,
      studentName: row.student_name_snapshot,
      batchLabel: row.batch_label_snapshot,
      compositeScore: Number(row.composite_score),
      highlightSummary: row.highlight_summary ?? '',
      archivedAt: row.archived_at,
    })));

    if (!settingsResult.error) {
      const settings = new Map((settingsResult.data ?? []).map((row) => [row.key, row.value]));
      const savedWpm = settings.get('wpm_config');
      const savedSpotlight = settings.get('spotlight_override');
      setWpmConfig(savedWpm && typeof savedWpm === 'object' ? { ...INITIAL_WPM_CONFIG, ...savedWpm } as MinimumWpmConfig : INITIAL_WPM_CONFIG);
      setSpotlightOverrideState(savedSpotlight && typeof savedSpotlight === 'object'
        ? savedSpotlight as SpotlightOverride
        : { weekStudentIds: [], monthStudentIds: [] });
    }
  }, [session?.userId, session?.role]);

  useEffect(() => {
    void refreshLearningOpsData();
  }, [refreshLearningOpsData]);

  const refreshTypingData = React.useCallback(async () => {
    const client = supabase;
    if (!client || !session) {
      setTypingLessons([]);
      setTypingSessions([]);
      return;
    }

    const [lessonResult, sessionResult, questionResult] = await Promise.all([
      client
        .from('typing_lessons')
        .select('id,lesson_number,language,title,content,target_wpm')
        .eq('is_published', true)
        .order('display_order', { ascending: true }),
      client
        .from('typing_sessions')
        .select('id,student_id,batch_id,lesson_id,language,session_date,active_seconds,status,server_wpm,accuracy_percent,error_count,weak_keys,weak_fingers,layout_confusion_count,typing_lessons(lesson_number)')
        .order('session_date', { ascending: false })
        .order('started_at', { ascending: false }),
      session?.role === 'super_admin'
        ? client.from('typing_questions').select('id,lesson_id,question_type,prompt,options,answer_key,max_score,display_order').order('display_order', { ascending: true })
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (lessonResult.error) {
      setTypingLessons([]);
    } else {
      const questionsByLesson = new Map<string, TypingQuestion[]>();
      if (!questionResult.error) {
        for (const row of questionResult.data ?? []) {
          const list = questionsByLesson.get(row.lesson_id) ?? [];
          list.push({
            id: row.id,
            questionType: row.question_type,
            prompt: row.prompt,
            options: row.options ?? undefined,
            answerKey: row.answer_key ?? undefined,
            maxScore: Number(row.max_score),
            displayOrder: row.display_order,
          });
          questionsByLesson.set(row.lesson_id, list);
        }
      }
      setTypingLessons((lessonResult.data ?? []).map((row) => {
        const questions = questionsByLesson.get(row.id) ?? [];
        return {
          id: row.id,
          lessonNumber: row.lesson_number,
          language: row.language,
          title: row.title,
          content: row.content,
          targetWpm: row.target_wpm,
          questionCount: questions.length,
          ...(session?.role === 'super_admin' ? { questions } : {}),
        };
      }));
    }

    if (sessionResult.error) {
      setTypingSessions([]);
    } else {
      setTypingSessions((sessionResult.data ?? []).map((row) => {
        const lessonRelation = row.typing_lessons as unknown as { lesson_number?: number } | { lesson_number?: number }[] | null;
        const lesson = Array.isArray(lessonRelation) ? lessonRelation[0] : lessonRelation;
        return {
          id: row.id,
          studentId: row.student_id,
          batchId: row.batch_id,
          lessonNumber: Number(lesson?.lesson_number ?? 1),
          language: row.language,
          date: row.session_date,
          activeSeconds: row.active_seconds,
          status: row.status,
          wpm: Number(row.server_wpm),
          accuracy: Number(row.accuracy_percent),
          errors: row.error_count,
          weakKeys: row.weak_keys ?? [],
          weakFingers: row.weak_fingers ?? [],
          layoutConfusionCount: row.layout_confusion_count ?? 0,
          origin: 'system_generated' as const,
        };
      }));
    }
  }, [session]);

  useEffect(() => {
    void refreshTypingData();
  }, [refreshTypingData]);

  const importTypingLessons = async (lessons: TypingLesson[]): Promise<void> => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Typing curriculum sirf Super Admin update kar sakta hai.');
    if (!Array.isArray(lessons) || lessons.length === 0 || lessons.length > 10) throw new Error('1 se 10 typing lessons import karein.');
    const seen = new Set<string>();
    const payload = lessons.map((lesson) => {
      if (!lesson || typeof lesson !== 'object') throw new Error('Typing lesson entry object hona chahiye.');
      const language = lesson.language;
      if (!Number.isInteger(lesson.lessonNumber) || lesson.lessonNumber < 1 || lesson.lessonNumber > 10
        || (language !== 'en' && language !== 'ur')
        || typeof lesson.title !== 'string' || !lesson.title.trim()
        || typeof lesson.content !== 'string' || !lesson.content.trim()
        || !Number.isFinite(lesson.targetWpm) || lesson.targetWpm <= 0 || lesson.targetWpm > 200) {
        throw new Error('Typing lesson data mein invalid number, language, title, passage ya target WPM hai.');
      }
      const key = `${lesson.lessonNumber}:${language}`;
      if (seen.has(key)) throw new Error('Same lesson number/language duplicate hai.');
      seen.add(key);
      if (lesson.questions !== undefined) {
        if (!Array.isArray(lesson.questions) || lesson.questions.length !== 10) {
          throw new Error(`Lesson ${lesson.lessonNumber}: har configured round mein exactly 10 questions honay chahiye.`);
        }
        lesson.questions.forEach((question, index) => {
          if (!question || !['mcq','short','long'].includes(question.questionType) || !question.prompt?.trim()) {
            throw new Error(`Lesson ${lesson.lessonNumber}, Question ${index + 1}: question type aur prompt required hain.`);
          }
          if (question.questionType === 'mcq' && (!Array.isArray(question.options) || question.options.length < 2 || question.options.length > 6)) {
            throw new Error(`Lesson ${lesson.lessonNumber}, Question ${index + 1}: MCQ mein 2 se 6 options required hain.`);
          }
          if (question.answerKey === undefined || question.answerKey === null || (typeof question.answerKey === 'string' && !question.answerKey.trim())) {
            throw new Error(`Lesson ${lesson.lessonNumber}, Question ${index + 1}: answerKey ya marking rubric required hai.`);
          }
        });
      }
      return {
        lessonNumber: lesson.lessonNumber,
        language,
        title: lesson.title.trim(),
        content: lesson.content.trim(),
        targetWpm: lesson.targetWpm,
        ...(lesson.questions !== undefined ? {
          questions: lesson.questions.map((question, index) => ({
            questionType: question.questionType,
            prompt: question.prompt.trim(),
            options: question.options ?? null,
            answerKey: question.answerKey,
            maxScore: question.maxScore ?? 10,
            displayOrder: index + 1,
          })),
        } : {}),
      };
    });
    const { data, error } = await client.rpc('admin_import_typing_curriculum', { p_lessons: payload });
    if (error) throw new Error(error.message || 'Typing curriculum database mein import nahi hua.');
    await refreshTypingData();
    appendAudit('IMPORTED_TYPING_CURRICULUM', 'typing_lessons', 'curriculum', `${lessons.length}-lessons / ${lessons.reduce((sum, lesson) => sum + (lesson.questions?.length ?? 0), 0)}-questions`);
  };

  const refreshBatchAdminAssignments = React.useCallback(async () => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') {
      setBatchAdmins([]);
      setAssignableBatchAdminProfiles([]);
      return;
    }
    const [assignmentResult, profileResult, roleResult, studentResult] = await Promise.all([
      client.from('batch_admin_assignments')
        .select('id,admin_user_id,batch_id,profiles!batch_admin_assignments_admin_user_id_fkey(display_name,email),batches!batch_admin_assignments_batch_id_fkey(batch_number)')
        .is('revoked_at', null).order('created_at', { ascending: true }),
      client.from('profiles').select('id,display_name,email,is_active').eq('is_active', true),
      client.from('user_roles').select('user_id,role'),
      client.from('students').select('user_id').not('user_id', 'is', null),
    ]);
    if (assignmentResult.error || profileResult.error || roleResult.error || studentResult.error) {
      setBatchAdmins([]);
      setAssignableBatchAdminProfiles([]);
      return;
    }
    const relationOne = <T,>(value: T | T[] | null | undefined): T | undefined =>
      Array.isArray(value) ? value[0] : value ?? undefined;
    const activeAssignments = assignmentResult.data ?? [];
    setBatchAdmins(activeAssignments.map((row) => {
      const profile = relationOne(row.profiles as unknown as { display_name: string; email: string } | { display_name: string; email: string }[] | null);
      const batch = relationOne(row.batches as unknown as { batch_number: number } | { batch_number: number }[] | null);
      return {
        id: row.id,
        name: profile?.display_name ?? 'Batch Admin',
        email: profile?.email ?? '',
        batchNumber: Number(batch?.batch_number ?? 1) as BatchNumber,
        batchId: row.batch_id,
        status: 'active' as const,
      };
    }));
    const assignedIds = new Set(activeAssignments.map((row) => row.admin_user_id));
    const studentIds = new Set((studentResult.data ?? []).map((row) => row.user_id).filter(Boolean));
    const rolesByUser = new Map<string, string[]>();
    for (const row of roleResult.data ?? []) {
      const roles = rolesByUser.get(row.user_id) ?? [];
      roles.push(row.role);
      rolesByUser.set(row.user_id, roles);
    }
    setAssignableBatchAdminProfiles((profileResult.data ?? [])
      .filter((profile) => {
        const roles = rolesByUser.get(profile.id) ?? [];
        return !assignedIds.has(profile.id) && !studentIds.has(profile.id)
          && !roles.includes('super_admin') && roles.every((role) => role === 'batch_admin');
      })
      .map((profile) => ({ userId: profile.id, name: profile.display_name, email: profile.email })));
  }, [session?.userId, session?.role]);

  useEffect(() => {
    void refreshBatchAdminAssignments();
  }, [refreshBatchAdminAssignments]);

  const assignBatchAdmin: AcademyContextValue['assignBatchAdmin'] = async (userId, batchNumber) => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Super Admin permission required.');
    const profile = assignableBatchAdminProfiles.find((item) => item.userId === userId);
    if (!profile) throw new Error('Selected account is not eligible for Batch Admin assignment.');
    const { data: batch, error: batchError } = await client.from('batches').select('id').eq('batch_number', batchNumber).single();
    if (batchError || !batch) throw new Error(batchError?.message || 'Batch not found.');
    const { data, error } = await client.rpc('assign_batch_admin', { p_admin_user_id: userId, p_batch_id: batch.id });
    if (error || !data) throw new Error(error?.message || 'Batch Admin assignment failed.');
    setBatchAdmins((prev) => [...prev, {
      id: data,
      name: profile.name,
      email: profile.email,
      batchNumber,
      batchId: batch.id,
      status: 'active',
    }]);
    setAssignableBatchAdminProfiles((prev) => prev.filter((item) => item.userId !== userId));
    appendAudit('ASSIGNED_BATCH_ADMIN', 'batch_admin_assignment', data, `Batch ${batchNumber}`);
  };

  const inviteBatchAdmin: AcademyContextValue['inviteBatchAdmin'] = async (displayName, email, batchNumber) => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Super Admin permission required.');
    const { data, error } = await client.functions.invoke('invite-batch-admin', {
      body: { displayName: displayName.trim(), email: email.trim().toLowerCase(), batchNumber },
    });
    if (error || !data?.ok) throw new Error(data?.error || error?.message || 'Batch Admin invitation failed.');
    await refreshBatchAdminAssignments();
    appendAudit('INVITED_BATCH_ADMIN', 'batch_admin_assignment', data.assignmentId, `Batch ${batchNumber}`);
  };

  const sendBatchAdminPasswordReset: AcademyContextValue['sendBatchAdminPasswordReset'] = async (email) => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Super Admin permission required.');
    const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: 'https://the-inspire-business-academy-app.pages.dev/admin/login?type=recovery',
    });
    if (error) throw new Error(error.message || 'Password reset email send nahi hui.');
  };

  const completeAdminActivation: AcademyContextValue['completeAdminActivation'] = async (password) => {
    const client = supabase;
    if (!client) return { ok: false, error: 'Supabase configuration is missing.' };
    if (password.length < 8) return { ok: false, error: 'Password must contain at least 8 characters.' };
    const { data, error } = await client.auth.updateUser({ password });
    if (error || !data.user) return { ok: false, error: 'Invitation/reset link invalid ya expired hai. Super Admin se naya link mangwain.' };
    const { data: authData } = await client.auth.getSession();
    const authenticated = await loadAuthSession(authData.session);
    if (!authenticated || !['super_admin','batch_admin'].includes(authenticated.role)) {
      return { ok: false, error: 'Staff role verify nahi ho saka. Super Admin se assignment check karwain.' };
    }
    return { ok: true };
  };

  const revokeBatchAdminAssignment: AcademyContextValue['revokeBatchAdminAssignment'] = async (assignmentId) => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Super Admin permission required.');
    const assignment = batchAdmins.find((item) => item.id === assignmentId);
    if (!assignment) throw new Error('Batch Admin assignment not found.');
    const { data, error } = await client.rpc('revoke_batch_admin_assignment', { p_assignment_id: assignmentId });
    if (error || data !== true) throw new Error(error?.message || 'Batch Admin assignment revoke nahi hui.');
    setBatchAdmins((prev) => prev.filter((item) => item.id !== assignmentId));
    await refreshBatchAdminAssignments();
    appendAudit('REVOKED_BATCH_ADMIN', 'batch_admin_assignment', assignmentId, `Batch ${assignment.batchNumber}`);
  };

  const refreshStudentAdminRecords = React.useCallback(async () => {
    const client = supabase;
    if (!client || !session) {
      setStudentNotes([]);
      setStudentBadges([]);
      return;
    }

    const [notesResult, badgesResult] = await Promise.all([
      client
        .from('student_admin_notes')
        .select('id,student_id,title,content,created_by_name,created_at,updated_at')
        .order('created_at', { ascending: false }),
      client
        .from('student_award_badges')
        .select('id,student_id,title,badge_type,description,awarded_at,awarded_by_name')
        .order('awarded_at', { ascending: false }),
    ]);

    setStudentNotes(notesResult.error ? [] : (notesResult.data ?? []).map((row) => ({
      id: row.id,
      studentId: row.student_id,
      title: row.title,
      content: row.content,
      createdAt: String(row.created_at).slice(0, 10),
      updatedAt: String(row.updated_at).slice(0, 10),
      createdBy: row.created_by_name,
      origin: 'admin_manual' as const,
    })));

    setStudentBadges(badgesResult.error ? [] : (badgesResult.data ?? []).map((row) => ({
      id: row.id,
      studentId: row.student_id,
      title: row.title,
      badgeType: row.badge_type as StudentAwardBadge['badgeType'],
      description: row.description,
      awardedAt: String(row.awarded_at).slice(0, 10),
      awardedBy: row.awarded_by_name,
      origin: 'admin_manual' as const,
    })));
  }, [session]);

  useEffect(() => {
    void refreshStudentAdminRecords();
  }, [refreshStudentAdminRecords]);

  const refreshPortfolioProjects = React.useCallback(async () => {
    const client = supabase;
    if (!client || !session) {
      portfolioMediaUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      portfolioMediaUrlsRef.current = [];
      setPortfolioProjects([]);
      return;
    }
    let active = true;
    const { data, error } = await client
      .from('portfolio_projects')
      .select('id,student_id,title,description,skills,category,media_type,image_url,image_object_id,external_video_url,live_url,visibility,created_at')
      .order('created_at', { ascending: false });
    if (!active) return;
    if (error) {
      setPortfolioProjects([]);
      return;
    }
    const mapped: PortfolioProject[] = (data ?? []).map((row) => ({
      id: row.id,
      studentId: row.student_id,
      title: row.title,
      description: row.description,
      skills: row.skills ?? [],
      category: row.category as PortfolioProject['category'],
      mediaType: row.media_type as PortfolioProject['mediaType'],
      createdAt: String(row.created_at).slice(0, 10),
      imageUrl: row.image_url ?? ACADEMY_ASSETS.webAiTrack,
      imageMediaId: row.image_object_id ?? undefined,
      externalVideoUrl: row.external_video_url ?? undefined,
      liveUrl: row.live_url ?? undefined,
      visibility: row.visibility,
      origin: 'student_authored',
    }));
    const resolved = await Promise.all(mapped.filter((project) => project.imageMediaId).map(async (project) => {
      try {
        return [project.id, await fetchPrivateMediaObjectUrl(project.imageMediaId!)] as const;
      } catch {
        return [project.id, null] as const;
      }
    }));
    if (!active) {
      resolved.forEach(([, url]) => { if (url) URL.revokeObjectURL(url); });
      return;
    }
    const urlMap = new Map(resolved.filter((entry): entry is readonly [string, string] => Boolean(entry[1])));
    portfolioMediaUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    portfolioMediaUrlsRef.current = [...urlMap.values()];
    setPortfolioProjects(mapped.map((project) => ({
      ...project,
      imageUrl: urlMap.get(project.id) ?? project.imageUrl,
    })));
  }, [session]);

  useEffect(() => {
    void refreshPortfolioProjects();
  }, [refreshPortfolioProjects]);

  useEffect(() => () => {
    portfolioMediaUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    portfolioMediaUrlsRef.current = [];
  }, []);

  const loadAuthSession = async (authSession: Session | null): Promise<AuthUserSession | null> => {
    const client = supabase;
    if (!client || !authSession?.user) {
      setSession(null);
      return null;
    }

    const userId = authSession.user.id;
    const [{ data: profile, error: profileError }, { data: roles, error: rolesError }] = await Promise.all([
      client.from('profiles').select('display_name,email,is_active').eq('id', userId).maybeSingle(),
      client.from('user_roles').select('role').eq('user_id', userId),
    ]);
    if (profileError || rolesError || !profile || !profile.is_active) {
      setSession(null);
      return null;
    }

    const availableRoles = (roles ?? []).map((row) => row.role);
    const role = (['super_admin', 'batch_admin', 'student'] as const).find((candidate) =>
      availableRoles.includes(candidate)
    ) as Role | undefined;
    if (!role) {
      setSession(null);
      return null;
    }

    let nextSession: AuthUserSession;
    if (role === 'student') {
      const { data: student, error: studentError } = await client
        .from('students')
        .select('id,full_name,batch_id,status')
        .eq('user_id', userId)
        .maybeSingle();
      if (studentError || !student || student.status !== 'active') {
        setSession(null);
        return null;
      }
      const { data: batch } = await client
        .from('batches')
        .select('batch_number')
        .eq('id', student.batch_id)
        .maybeSingle();
      nextSession = {
        role,
        userId,
        displayName: student.full_name || profile.display_name,
        email: profile.email,
        studentId: student.id,
        assignedBatchId: student.batch_id,
        assignedBatchNumber: batch?.batch_number ? (Number(batch.batch_number) as BatchNumber) : null,
      };
    } else if (role === 'batch_admin') {
      const { data: assignment, error: assignmentError } = await client
        .from('batch_admin_assignments')
        .select('batch_id')
        .eq('admin_user_id', userId)
        .is('revoked_at', null)
        .maybeSingle();
      if (assignmentError || !assignment) {
        setSession(null);
        return null;
      }
      const { data: batch } = await client
        .from('batches')
        .select('batch_number')
        .eq('id', assignment.batch_id)
        .maybeSingle();
      nextSession = {
        role,
        userId,
        displayName: profile.display_name,
        email: profile.email,
        assignedBatchId: assignment.batch_id,
        assignedBatchNumber: batch?.batch_number ? (Number(batch.batch_number) as BatchNumber) : null,
      };
    } else {
      nextSession = {
        role,
        userId,
        displayName: profile.display_name,
        email: profile.email,
        assignedBatchId: null,
        assignedBatchNumber: null,
      };
    }

    setSession(nextSession);
    return nextSession;
  };

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    const hydrate = async (authSession: Session | null) => {
      try {
        if (active) await loadAuthSession(authSession);
      } catch {
        if (active) setSession(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    const { data: { subscription } } = client.auth.onAuthStateChange((_event, authSession) => {
      window.setTimeout(() => { void hydrate(authSession); }, 0);
    });
    void client.auth.getSession().then(({ data }) => hydrate(data.session));

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client || !session) {
      setStudents([]);
      setInquiries([]);
      setStudentsLoading(false);
      return;
    }

    let active = true;
    setStudentsLoading(true);
    if (session.role !== 'super_admin') setInquiries([]);
    const loadStudents = async () => {
      try {
        let query = client
          .from('students')
          .select('id,user_id,student_code,full_name,father_name,date_of_birth,cnic,phone,guardian_phone,address,gender,qualification,batch_id,admission_date,status,left_at,left_reason')
          .order('admission_date', { ascending: false });
        if (session.role === 'student') query = query.eq('user_id', session.userId);
        if (session.role === 'batch_admin' && session.assignedBatchId) query = query.eq('batch_id', session.assignedBatchId);

        const { data: rows, error } = await query;
        if (error) throw error;
        const studentRows = rows ?? [];
        const studentIds = studentRows.map((row) => row.id);
        const userIds = [...new Set(studentRows.map((row) => row.user_id).filter(Boolean))];
        const batchIds = [...new Set(studentRows.map((row) => row.batch_id))];

        let profileRows: any[] = [];
        let feeRows: any[] = [];
        let batchRows: any[] = [];
        let consentRows: any[] = [];
        if (userIds.length) {
          const result = await client.from('profiles').select('id,email').in('id', userIds);
          if (result.error) throw result.error;
          profileRows = result.data ?? [];
        }
        if (studentIds.length) {
          const feeResult = await client
            .from('student_fee_accounts')
            .select('student_id,total_fee,admission_fee,fee_includes_admission,duration_months,installment_amount,discount_total,adjustment_total')
            .in('student_id', studentIds);
          if (feeResult.error) throw feeResult.error;
          feeRows = feeResult.data ?? [];
        }

        if (batchIds.length) {
          const result = await client.from('batches').select('id,batch_number').in('id', batchIds);
          if (result.error) throw result.error;
          batchRows = result.data ?? [];
        }
        if (studentIds.length) {
          const consentResult = await client
            .from('showcase_consents')
            .select('student_id')
            .in('student_id', studentIds)
            .eq('consent_type', 'public_showcase')
            .is('revoked_at', null);
          if (consentResult.error) throw consentResult.error;
          consentRows = consentResult.data ?? [];
        }

        const mapped: StudentRecord[] = studentRows.map((row) => {
          const profile = profileRows.find((item) => item.id === row.user_id);
          const fee = feeRows.find((item) => item.student_id === row.id);
          const batch = batchRows.find((item) => item.id === row.batch_id);
          return {
            id: row.id,
            studentCode: row.student_code,
            fullName: row.full_name,
            fatherName: row.father_name,
            dateOfBirth: row.date_of_birth,
            cnic: row.cnic,
            phone: row.phone,
            guardianPhone: row.guardian_phone,
            address: row.address,
            gender: row.gender,
            qualification: row.qualification,
            email: profile?.email ?? '',
            batchNumber: Number(batch?.batch_number ?? session.assignedBatchNumber ?? 1) as BatchNumber,
            batchId: row.batch_id,
            admissionDate: row.admission_date,
            courseTrack: 'All-in-One Program',
            enrolledCourses: ['All-in-One Program'],
            status: row.status,
            leftAt: row.left_at ?? undefined,
            leftReason: row.left_reason ?? undefined,
            photoUrl: ACADEMY_ASSETS.avatarPortrait,
            durationMonths: Number(fee?.duration_months ?? 6),
            totalFee: Number(fee?.total_fee ?? 0),
            admissionFee: Number(fee?.admission_fee ?? 0),
            feeIncludesAdmission: Boolean(fee?.fee_includes_admission ?? true),
            monthlyInstallment: Number(fee?.installment_amount ?? 0),
            discountAmount: Number(fee?.discount_total ?? 0),
            adjustmentTotal: Number(fee?.adjustment_total ?? 0),
            activationStatus: session.role === 'student' && row.user_id === session.userId ? 'activated' : 'pending',
            publicShowcaseConsent: consentRows.some((consent) => consent.student_id === row.id),
            parentDigestEnabled: false,
            isDemo: false,
            origin: 'admin_manual',
          };
        });

        if (active) setStudents(mapped);

        if (session.role === 'super_admin') {
          const inquiryResult = await client
            .from('admissions_inquiries')
            .select('id,reference_code,full_name,father_name,phone,father_phone,email,gender,preferred_batch_number,course_track,qualification,message,created_at,status')
            .order('created_at', { ascending: false });
          if (!inquiryResult.error && active) {
            setInquiries((inquiryResult.data ?? []).map((row) => ({
              id: row.id,
              referenceCode: row.reference_code,
              fullName: row.full_name,
              fatherName: row.father_name,
              phone: row.phone,
              fatherPhone: row.father_phone,
              email: row.email ?? undefined,
              gender: row.gender,
              preferredBatch: Number(row.preferred_batch_number) as BatchNumber,
              courseTrack: row.course_track,
              qualification: row.qualification ?? '',
              message: row.message ?? '',
              createdAt: row.created_at,
              status: row.status,
            })));
          }
        } else if (active) {
          setInquiries([]);
        }
      } catch {
        if (active) {
          setStudents([]);
          setInquiries([]);
        }
      } finally {
        if (active) setStudentsLoading(false);
      }
    };

    void loadStudents();
    return () => { active = false; };
  }, [session?.userId, session?.role, session?.assignedBatchId]);

  useEffect(() => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') {
      setInquiries([]);
      return;
    }
    let active = true;
    const loadInquiries = async () => {
      const { data, error } = await client
        .from('admissions_inquiries')
        .select('id,reference_code,full_name,father_name,phone,father_phone,email,gender,preferred_batch_number,course_track,qualification,message,created_at,status')
        .order('created_at', { ascending: false });
      if (!active) return;
      if (error) {
        setInquiries([]);
        return;
      }
      setInquiries((data ?? []).map((row) => ({
        id: row.id,
        referenceCode: row.reference_code,
        fullName: row.full_name,
        fatherName: row.father_name ?? '',
        phone: row.phone,
        fatherPhone: row.father_phone ?? '',
        email: row.email ?? undefined,
        gender: row.gender === 'male' ? 'male' : 'female',
        preferredBatch: Number(row.preferred_batch_number ?? 1) as BatchNumber,
        courseTrack: row.course_track ?? 'Not specified',
        qualification: row.qualification ?? 'Not specified',
        message: row.message ?? '',
        createdAt: row.created_at,
        status: row.status,
      })));
    };
    void loadInquiries();
    return () => { active = false; };
  }, [session?.userId, session?.role]);

  useEffect(() => {
    const client = supabase;
    if (!client || !session) {
      setDailyTests([]);
      setTestAttempts([]);
      return;
    }
    let active = true;

    const loadDailyTests = async () => {
      if (session.role === 'student') {
        const { data, error } = await client.rpc('get_student_daily_tests');
        if (!active) return;
        if (error) {
          setDailyTests([]);
          setTestAttempts([]);
          return;
        }
        const rows = Array.isArray(data) ? data as any[] : [];
        const tests: DailyTest[] = rows.map((row) => ({
          id: row.id,
          date: row.date,
          batchNumber: Number(row.batchNumber) as BatchNumber,
          batchId: row.batchId,
          targetAllBatches: Boolean(row.targetAllBatches),
          title: row.title,
          durationSeconds: Number(row.durationSeconds),
          status: row.status,
          answerKeyReleased: Boolean(row.answerKeyReleased),
          questions: (row.questions ?? []).map((question: any) => ({
            id: question.id,
            prompt: question.prompt,
            options: question.options ?? [],
            correctKey: question.correctKey || undefined,
            moduleCode: question.moduleCode || undefined,
          })),
        }));
        const attempts: DailyTestAttempt[] = rows.flatMap((row) => row.attempt ? [{
          id: row.attempt.id,
          testId: row.id,
          studentId: session.studentId ?? '',
          answers: row.attempt.answers ?? {},
          submittedAt: row.attempt.submittedAt ?? undefined,
          scorePercent: row.attempt.scorePercent == null ? undefined : Number(row.attempt.scorePercent),
          status: row.attempt.status === 'submitted' ? 'submitted' as const : row.attempt.status === 'expired' ? 'expired' as const : 'in_progress' as const,
          startedAt: row.attempt.startedAt ?? undefined,
          tabSwitchCount: Number(row.attempt.integrityFlags?.tabSwitchCount ?? 0),
          offlineSeconds: Number(row.attempt.integrityFlags?.offlineSeconds ?? 0),
          offlineDropCount: Number(row.attempt.integrityFlags?.offlineDropCount ?? 0),
          integrityFlagged: Boolean(row.attempt.integrityFlags?.tabSwitchCount > 3 ||
            row.attempt.integrityFlags?.offlineSeconds > 30 ||
            row.attempt.integrityFlags?.offlineDropCount > 0),
          origin: 'system_generated' as const,
        }] : []);
        setDailyTests(tests);
        setTestAttempts(attempts);
        return;
      }

      const [testResult, attemptResult] = await Promise.all([
        client.from('daily_tests')
          .select('id,test_date,batch_id,target_all_batches,title,duration_seconds,status,batches(batch_number),daily_test_questions(id,prompt,options,correct_option_key,display_order,module_code)')
          .order('test_date', { ascending: false }),
        client.from('daily_test_attempts')
          .select('id,test_id,student_id,started_at,submitted_at,server_score,status,integrity_flags,daily_test_answers(question_id,selected_option_key)')
          .order('submitted_at', { ascending: false }),
      ]);
      if (!active) return;
      if (testResult.error || attemptResult.error) {
        setDailyTests([]);
        setTestAttempts([]);
        return;
      }
      setDailyTests((testResult.data ?? []).map((row: any) => ({
        id: row.id,
        date: row.test_date,
        batchNumber: Number(row.batches?.batch_number ?? 1) as BatchNumber,
        batchId: row.batch_id,
        targetAllBatches: Boolean(row.target_all_batches),
        title: row.title,
        durationSeconds: Number(row.duration_seconds),
        status: row.status,
        questions: [...(row.daily_test_questions ?? [])]
          .sort((a: any, b: any) => a.display_order - b.display_order)
          .map((question: any) => ({
            id: question.id,
            prompt: question.prompt,
            options: question.options ?? [],
            correctKey: question.correct_option_key,
            moduleCode: question.module_code ?? undefined,
          })),
      })));
      setTestAttempts((attemptResult.data ?? []).map((row: any) => ({
        id: row.id,
        testId: row.test_id,
        studentId: row.student_id,
        answers: Object.fromEntries((row.daily_test_answers ?? []).map((answer: any) => [
          answer.question_id, answer.selected_option_key,
        ])),
        startedAt: row.started_at ?? undefined,
        submittedAt: row.submitted_at ?? undefined,
        scorePercent: row.server_score == null ? undefined : Number(row.server_score),
        status: row.status === 'submitted' ? 'submitted' as const : row.status === 'expired' ? 'expired' as const : 'in_progress' as const,
        tabSwitchCount: Number(row.integrity_flags?.tabSwitchCount ?? 0),
        offlineSeconds: Number(row.integrity_flags?.offlineSeconds ?? 0),
        offlineDropCount: Number(row.integrity_flags?.offlineDropCount ?? 0),
        integrityFlagged: Boolean(row.integrity_flags?.tabSwitchCount > 3 ||
          row.integrity_flags?.offlineSeconds > 30 ||
          row.integrity_flags?.offlineDropCount > 0),
        origin: 'system_generated' as const,
      })));
    };

    void loadDailyTests();
    const refresh = window.setInterval(() => { void loadDailyTests(); }, 60_000);
    return () => {
      active = false;
      window.clearInterval(refresh);
    };
  }, [session?.userId, session?.role]);

  useEffect(() => {
    const client = supabase;
    if (!client || !session) {
      setDiaryEntries([]);
      return;
    }
    let active = true;
    const objectUrls: string[] = [];
    const loadDiaryEntries = async () => {
      const { data, error } = await client
        .from('diary_entries')
        .select('id,student_id,batch_id,entry_date,topic,summary,module_name,key_takeaways,practice_minutes,self_rating,question_for_instructor,image_object_id,status,reviewed_by,reviewed_at,feedback,created_at,diary_entry_media(sort_order,media_object_id,media_objects(id,original_filename,byte_size,created_at))')
        .order('entry_date', { ascending: false });
      if (!active) return;
      if (error) {
        setDiaryEntries([]);
        return;
      }

      const mapped = await Promise.all((data ?? []).map(async (row) => {
        const joins = [...(row.diary_entry_media ?? [])].sort((a, b) => a.sort_order - b.sort_order);
        const images = await Promise.all(joins.map(async (join) => {
          const media = Array.isArray(join.media_objects) ? join.media_objects[0] : join.media_objects;
          if (!media?.id) return null;
          try {
            const url = await fetchPrivateMediaObjectUrl(media.id);
            objectUrls.push(url);
            return {
              id: media.id,
              mediaId: media.id,
              url,
              fileName: media.original_filename || 'Diary image',
              fileSizeBytes: media.byte_size ?? undefined,
              uploadedAt: media.created_at || row.created_at,
            };
          } catch {
            return null;
          }
        }));
        const attachments = images.filter((item): item is NonNullable<typeof item> => item !== null);
        return {
          id: row.id,
          studentId: row.student_id,
          batchId: row.batch_id,
          date: row.entry_date,
          topic: row.topic,
          summary: row.summary,
          moduleName: row.module_name ?? undefined,
          keyTakeaways: row.key_takeaways ?? [],
          practiceMinutes: row.practice_minutes ?? 0,
          selfRating: row.self_rating ?? undefined,
          questionForInstructor: row.question_for_instructor ?? undefined,
          imageUrl: attachments[0]?.url ?? undefined,
          images: attachments.length ? attachments : undefined,
          submittedAt: row.created_at,
          status: row.status,
          feedback: row.feedback ?? undefined,
          reviewedBy: row.reviewed_by ?? undefined,
          reviewedAt: row.reviewed_at ?? undefined,
          origin: 'student_authored' as const,
        };
      }));
      if (!active) {
        objectUrls.forEach((url) => URL.revokeObjectURL(url));
        return;
      }
      setDiaryEntries(mapped);
    };
    void loadDiaryEntries();
    return () => {
      active = false;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [session?.userId, session?.role]);

  useEffect(() => {
    const client = supabase;
    if (!client || !session) {
      setPayments([]);
      return;
    }
    let active = true;
    const formatAcademyDate = (value: string | null) => value
      ? new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Karachi',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(new Date(value))
      : '';
    const loadPayments = async () => {
      const { data, error } = await client
        .from('fee_payments')
        .select('id,student_id,amount,paid_at,payment_method,reference,receipt_number,verification_nonce,verification_hash,installment_id,installment_label,recorded_by,notes,reversed_at,reversal_reason,reversed_by')
        .order('paid_at', { ascending: false });
      if (!active) return;
      if (error) {
        setPayments([]);
        return;
      }
      setPayments((data ?? []).map((row) => ({
        id: row.id,
        studentId: row.student_id,
        amount: Number(row.amount),
        paidAt: formatAcademyDate(row.paid_at),
        method: row.payment_method,
        reference: row.reference ?? '',
        receiptNumber: row.receipt_number,
        verificationNonce: row.verification_nonce ?? undefined,
        verificationHash: row.verification_hash ?? undefined,
        installmentId: row.installment_id ?? undefined,
        installmentLabel: row.installment_label ?? undefined,
        recordedBy: row.recorded_by === session.userId ? session.displayName : 'Academy Admin',
        notes: row.notes ?? undefined,
        reversedAt: row.reversed_at ? formatAcademyDate(row.reversed_at) : undefined,
        reversalReason: row.reversal_reason ?? undefined,
        reversedBy: row.reversed_by === session.userId ? session.displayName : undefined,
        origin: 'admin_manual' as const,
      })));
    };
    void loadPayments();
    return () => { active = false; };
  }, [session?.userId, session?.role]);

  useEffect(() => {
    const client = supabase;
    if (!client || !session) {
      setInstallmentPlans([]);
      return;
    }
    let active = true;
    const loadInstallmentPlans = async () => {
      const { data, error } = await client
        .from('student_fee_accounts')
        .select('id,student_id,total_fee,admission_fee,fee_includes_admission,duration_months,installment_amount,discount_total,discount_note,plan_type,reminders_active,adjustment_total,updated_at,fee_installments(id,installment_number,due_date,amount_due,status,paid_amount,paid_at)')
        .order('updated_at', { ascending: false });
      if (!active) return;
      if (error) {
        setInstallmentPlans([]);
        return;
      }
      setInstallmentPlans((data ?? []).map((account) => {
        const rows = [...(account.fee_installments ?? [])]
          .sort((a, b) => a.installment_number - b.installment_number)
          .map((row) => ({
            id: row.id,
            label: `Installment ${row.installment_number}`,
            amount: Number(row.amount_due),
            dueDate: row.due_date,
            status: row.status === 'paid' ? 'paid' as const : row.status === 'waived' ? 'waived' as const : 'pending' as const,
            paidAmount: Number(row.paid_amount ?? 0),
            paidAt: row.paid_at ?? undefined,
          }));
        const discountAmount = Number(account.discount_total ?? 0);
        const netPayable = Math.max(0, Number(account.total_fee ?? 0) - (account.fee_includes_admission ? Number(account.admission_fee ?? 0) : 0));
        return {
          id: account.id,
          studentId: account.student_id,
          grossFee: netPayable + discountAmount,
          discountAmount,
          netPayable,
          presetType: account.plan_type ?? (rows.length === 2 ? '2_part_split' as const : rows.length === 3 ? '3_part_split' as const : rows.length === 6 ? '6_month_monthly' as const : 'custom' as const),
          discountNote: account.discount_note ?? undefined,
          remindersActive: Boolean(account.reminders_active),
          rows,
          updatedAt: account.updated_at,
          updatedBy: 'Supabase',
        };
      }));
    };
    void loadInstallmentPlans();
    return () => { active = false; };
  }, [session?.userId, session?.role]);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setResources([]);
      setAnnouncements([]);
      return;
    }
    let active = true;
    const formatAcademyDate = (value: string | null) => value
      ? new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Karachi',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(new Date(value))
      : '';
    const relationOne = <T,>(value: T | T[] | null | undefined): T | undefined =>
      Array.isArray(value) ? value[0] : value ?? undefined;
    const loadLearningContent = async () => {
      const [resourceResult, announcementResult] = await Promise.all([
        client.from('resources')
          .select('id,title,description,module_id,resource_type,object_id,external_url,visibility,batch_id,published_at,course_modules(name),batches(batch_number)')
          .order('published_at', { ascending: false }),
        client.from('announcements')
          .select('id,title,body,scope,batch_id,status,publish_at,category,pinned,batches(batch_number)')
          .order('publish_at', { ascending: false }),
      ]);
      if (!active) return;
      if (resourceResult.error) {
        setResources([]);
      } else {
        const mappedResources = await Promise.all((resourceResult.data ?? []).map(async (row) => {
          let url = row.external_url ?? '';
          if (row.object_id) {
            try { url = await fetchPrivateMediaObjectUrl(row.object_id); } catch { url = ''; }
          }
          const module = relationOne(row.course_modules);
          const batch = relationOne(row.batches);
          return {
            id: row.id,
            title: row.title,
            objectId: row.object_id ?? undefined,
            moduleName: module?.name ?? 'General',
            resourceType: row.resource_type as LearningResource['resourceType'],
            description: row.description ?? '',
            url,
            batchScope: row.visibility === 'batch'
              ? Number(batch?.batch_number) as BatchNumber
              : 'all' as const,
            publishedAt: formatAcademyDate(row.published_at),
          };
        }));
        if (active) setResources(mappedResources);
      }
      if (announcementResult.error) {
        setAnnouncements([]);
      } else if (active) {
        setAnnouncements((announcementResult.data ?? []).map((row) => {
          const batch = relationOne(row.batches);
          return {
            id: row.id,
            title: row.title,
            body: row.body,
            scope: row.scope as AnnouncementItem['scope'],
            batchNumber: row.scope === 'batch' ? Number(batch?.batch_number) as BatchNumber : undefined,
            category: row.category as AnnouncementItem['category'],
            pinned: Boolean(row.pinned),
            publishAt: formatAcademyDate(row.publish_at),
          };
        }));
      }
    };
    void loadLearningContent();
    return () => { active = false; };
  }, [session?.userId, session?.role]);

  useEffect(() => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') {
      setExpenses([]);
      return;
    }
    let active = true;
    const loadExpenses = async () => {
      const { data, error } = await client
        .from('expenses')
        .select('id,title,amount,expense_date,payment_method,vendor,description,receipt_object_id,recorded_by,voided_at,void_reason,expense_categories(name)')
        .order('expense_date', { ascending: false });
      if (!active) return;
      if (error) {
        setExpenses([]);
        return;
      }
      const validCategories: ExpenseRecord['category'][] = [
        'Lab Utilities', 'Equipment & Maintenance', 'Instructor & Staff',
        'Rent & Facility', 'Stationery & Print', 'Other',
      ];
      setExpenses((data ?? []).map((row) => {
        const categoryName = row.expense_categories?.[0]?.name as ExpenseRecord['category'] | undefined;
        return {
          id: row.id,
          title: row.title,
          category: categoryName && validCategories.includes(categoryName) ? categoryName : 'Other',
          amount: Number(row.amount),
          date: row.expense_date,
          method: row.payment_method,
          vendor: row.vendor ?? '',
          description: row.description ?? undefined,
          receiptAttached: Boolean(row.receipt_object_id),
          recordedBy: row.recorded_by ?? 'Super Admin',
          voidedAt: row.voided_at ?? undefined,
          voidReason: row.void_reason ?? undefined,
        };
      }));
    };
    void loadExpenses();
    return () => { active = false; };
  }, [session?.userId, session?.role]);

  useEffect(() => {
    const client = supabase;
    if (!client || !session) {
      setAttendance([]);
      return;
    }
    let active = true;
    const formatTime = (value: string | null) => value
      ? new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Karachi',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date(value))
      : undefined;
    const loadAttendance = async () => {
      const { data, error } = await client
        .from('attendance')
        .select('id,student_id,batch_id,attendance_date,status,check_in_at,check_out_at,late_minutes,reason')
        .order('attendance_date', { ascending: false });
      if (!active) return;
      if (error) {
        setAttendance([]);
        return;
      }
      setAttendance((data ?? []).map((row) => ({
        id: row.id,
        studentId: row.student_id,
        batchId: row.batch_id,
        date: row.attendance_date,
        status: row.status,
        checkIn: formatTime(row.check_in_at),
        checkOut: formatTime(row.check_out_at),
        lateMinutes: row.late_minutes ?? 0,
        reason: row.reason ?? undefined,
        origin: 'admin_manual' as const,
      })));
    };
    void loadAttendance();
    return () => { active = false; };
  }, [session?.userId, session?.role]);

  useEffect(() => {
    const client = supabase;
    if (!client || !session) {
      setHolidays([]);
      return;
    }
    let active = true;
    const loadHolidays = async () => {
      const { data, error } = await client
        .from('holidays')
        .select('id,holiday_date,title,description')
        .order('holiday_date', { ascending: false });
      if (!active) return;
      if (error) {
        setHolidays([]);
        return;
      }
      setHolidays((data ?? []).map((row) => ({
        id: row.id,
        date: row.holiday_date,
        title: row.title,
        description: row.description ?? '',
      })));
    };
    void loadHolidays();
    return () => { active = false; };
  }, [session?.userId, session?.role]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr';
    localStorage.setItem('iba_lang', language);
  }, [language]);

const setLanguage = (lang: LanguageCode) => setLanguageState(lang);
  const toggleLanguage = () => setLanguageState((prev) => (prev === 'en' ? 'ur' : 'en'));
  const t = (key: string) => TRANSLATIONS[language][key] ?? TRANSLATIONS.en[key] ?? key;

  useEffect(() => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') {
      setAuditLogs([]);
      return;
    }
    let active = true;
    const loadAuditLog = async () => {
      const { data, error } = await client.from('audit_log')
        .select('id,actor_user_id,action,entity_type,entity_id,reason,created_at')
        .order('created_at', { ascending: false })
        .limit(500);
      if (!active || error) return;
      setAuditLogs((data ?? []).map((row) => ({
        id: row.id,
        timestamp: new Date(row.created_at).toLocaleString('en-GB', { timeZone: 'Asia/Karachi', hour12: false }) + ' PKT',
        actorName: row.actor_user_id === session.userId ? session.displayName : 'Academy user',
        actorRole: row.actor_user_id === session.userId ? session.role : 'public',
        action: row.action,
        entityType: row.entity_type,
        entityId: row.entity_id,
        reason: row.reason ?? undefined,
      })));
    };
    void loadAuditLog();
    return () => { active = false; };
  }, [session?.userId, session?.role]);

  const appendAudit = (action: string, entityType: string, entityId: string, reason?: string) => {
    const event = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleString('en-GB', { timeZone: 'Asia/Karachi', hour12: false }) + ' PKT',
      actorName: session?.displayName ?? 'System',
      actorRole: session?.role ?? 'public',
      action,
      entityType,
      entityId,
      reason,
    };
    setAuditLogs((prev) => [event, ...prev]);
    if (supabase && session?.userId) {
      void supabase.rpc('append_audit_event', {
        p_action: action,
        p_entity_type: entityType,
        p_entity_id: entityId,
        p_reason: reason ?? null,
      });
    }
  };

  const loginAsStudent = async (email: string, password: string) => {
    const client = supabase;
    if (!client) return { ok: false, error: 'Supabase configuration is missing. Please contact the academy administrator.' };
    if (!email.includes('@')) return { ok: false, error: 'Filhal registered student email se sign in karein. Student-code login secure Worker endpoint ke baad enable hoga.' };
    const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.session) return { ok: false, error: 'Email ya password durust nahi, ya account abhi activate nahi hua.' };
    const authenticated = await loadAuthSession(data.session);
    if (!authenticated || authenticated.role !== 'student') {
      await client.auth.signOut();
      setSession(null);
      return { ok: false, error: 'Yeh active student account nahi hai. Academy administration se rabta karein.' };
    }
    return { ok: true };
  };

  const loginAsAdmin = async (email: string, password: string) => {
    const client = supabase;
    if (!client) return { ok: false, error: 'Supabase configuration is missing. Please contact the academy administrator.' };
    const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.session) return { ok: false, error: 'Email ya password durust nahi.' };
    const authenticated = await loadAuthSession(data.session);
    if (!authenticated || (authenticated.role !== 'super_admin' && authenticated.role !== 'batch_admin')) {
      await client.auth.signOut();
      setSession(null);
      return { ok: false, error: 'Is account ko admin console ki permission nahi di gayi.' };
    }
    return { ok: true };
  };

  const completeStudentActivation = async (password: string) => {
    const client = supabase;
    if (!client) return { ok: false, error: 'Supabase configuration is missing.' };
    if (password.length < 8) return { ok: false, error: 'Password must contain at least 8 characters.' };
    const { data, error } = await client.auth.updateUser({ password });
    if (error || !data.user) return { ok: false, error: 'Invitation link is invalid or expired. Request a new activation link.' };
    const { data: authData } = await client.auth.getSession();
    const authenticated = await loadAuthSession(authData.session);
    if (!authenticated || authenticated.role !== 'student') {
      return { ok: false, error: 'Student account could not be verified after activation.' };
    }
    return { ok: true };
  };

  const logout = () => {
    setSession(null);
    if (supabase) void supabase.auth.signOut();
  };

  const submitAdmissionInquiry = async (
    payload: Omit<AdmissionInquiry, 'id' | 'referenceCode' | 'createdAt' | 'status'>,
    website = '',
  ): Promise<AdmissionInquiry> => {
    const response = await fetch('/api/v1/admissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, website }),
    });
    const result = await response.json().catch(() => null) as {
      ok?: boolean;
      error?: { message?: string };
      inquiry?: { id?: string; reference_code?: string; created_at?: string };
    } | null;
    if (!response.ok || !result?.ok || !result.inquiry?.reference_code) {
      throw new Error(result?.error?.message || 'Admission inquiry could not be submitted. Please try again.');
    }
    return {
      ...payload,
      id: result.inquiry.id || `inq-${result.inquiry.reference_code}`,
      referenceCode: result.inquiry.reference_code,
      createdAt: result.inquiry.created_at || new Date().toISOString(),
      status: 'new',
    };
  };

  const updateInquiryStatus = (inquiryId: string, status: NonNullable<AdmissionInquiry['status']>) => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') return;
    void client.from('admissions_inquiries').update({ status }).eq('id', inquiryId).then(({ error }) => {
      if (error) return;
      setInquiries((prev) => prev.map((inquiry) => inquiry.id === inquiryId ? { ...inquiry, status } : inquiry));
      appendAudit('UPDATED_INQUIRY_STATUS', 'admission_inquiry', inquiryId, status);
    });
  };

  const startDailyTestAttempt = async (testId: string): Promise<DailyTestAttempt> => {
    const client = supabase;
    if (!client || session?.role !== 'student' || !session.studentId) {
      throw new Error('Student sign-in required to start a test.');
    }
    const { data, error } = await client.rpc('start_student_daily_test', { p_test_id: testId });
    if (error || !data) throw new Error(error?.message || 'Test start nahi ho saka.');
    const result = data as any;
    const attempt: DailyTestAttempt = {
      id: result.id,
      testId: result.testId,
      studentId: result.studentId,
      answers: result.answers ?? {},
      startedAt: result.startedAt ?? undefined,
      submittedAt: result.submittedAt ?? undefined,
      scorePercent: result.scorePercent == null ? undefined : Number(result.scorePercent),
      status: result.status === 'submitted' ? 'submitted' : result.status === 'expired' ? 'expired' : 'in_progress',
      origin: 'system_generated',
    };
    setTestAttempts((prev) => [attempt, ...prev.filter((item) => !(item.testId === testId && item.studentId === attempt.studentId))]);
    return attempt;
  };

  const saveDailyTestAttemptAnswers = async (
    testId: string,
    answers: Record<string, 'A' | 'B' | 'C' | 'D'>,
    integrity?: { tabSwitchCount?: number; offlineSeconds?: number; offlineDropCount?: number }
  ): Promise<boolean> => {
    const client = supabase;
    if (!client || session?.role !== 'student') throw new Error('Student sign-in required.');
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
    const { data, error } = await client.rpc('save_student_daily_test_answers', {
      p_test_id: testId,
      p_answers: answers,
      p_integrity: {
        tabSwitchCount: integrity?.tabSwitchCount ?? 0,
        offlineSeconds: integrity?.offlineSeconds ?? 0,
        offlineDropCount: integrity?.offlineDropCount ?? 0,
      },
    });
    if (error || !data) throw new Error(error?.message || 'Answers save nahi ho sakay.');
    const result = data as any;
    if (result.expired) {
      setTestAttempts((prev) => prev.map((attempt) => attempt.testId === testId && attempt.status === 'in_progress'
        ? { ...attempt, status: 'expired', submittedAt: new Date().toISOString() }
        : attempt));
      return false;
    }
    return Boolean(result.saved);
  };

  const submitDailyTestAttempt = async (
    testId: string,
    answers: Record<string, 'A' | 'B' | 'C' | 'D'>,
    integrity?: { tabSwitchCount?: number; offlineSeconds?: number; offlineDropCount?: number }
  ): Promise<DailyTestAttempt> => {
    const client = supabase;
    if (!client || session?.role !== 'student' || !session.studentId) {
      throw new Error('Student sign-in required to submit a test.');
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new Error('Internet connection ke baghair test submit nahi ho sakta.');
    }
    const { data, error } = await client.rpc('submit_student_daily_test', {
      p_test_id: testId,
      p_answers: answers,
      p_integrity: {
        tabSwitchCount: integrity?.tabSwitchCount ?? 0,
        offlineSeconds: integrity?.offlineSeconds ?? 0,
        offlineDropCount: integrity?.offlineDropCount ?? 0,
      },
    });
    if (error || !data) throw new Error(error?.message || 'Test submit nahi ho saka. Dobara koshish karein.');
    const result = data as any;
    const attempt: DailyTestAttempt = {
      id: result.id,
      testId: result.testId ?? testId,
      studentId: result.studentId ?? session.studentId,
      answers: result.answers ?? answers,
      startedAt: result.startedAt ?? undefined,
      submittedAt: result.submittedAt ?? undefined,
      scorePercent: result.scorePercent == null ? undefined : Number(result.scorePercent),
      status: result.status === 'expired' ? 'expired' : 'submitted',
      integrityFlagged: Boolean(result.integrityFlagged),
      tabSwitchCount: Number(result.tabSwitchCount ?? 0),
      offlineSeconds: Number(result.offlineSeconds ?? 0),
      offlineDropCount: Number(result.offlineDropCount ?? 0),
      origin: 'system_generated',
    };
    setTestAttempts((prev) => [attempt, ...prev.filter((item) => !(item.testId === testId && item.studentId === attempt.studentId))]);
    return attempt;
  };

  const saveDiaryEntry = async (entry: Omit<DiaryEntry, 'id'>): Promise<DiaryEntry> => {
    const client = supabase;
    if (!client || session?.role !== 'student') throw new Error('Student sign-in required to save a diary.');
    if (entry.studentId !== activeStudent?.id && !students.some((student) => student.id === entry.studentId)) {
      throw new Error('Student record could not be verified.');
    }

    const { data: existing, error: existingError } = await client
      .from('diary_entries')
      .select('id,status,image_object_id,created_at')
      .eq('student_id', entry.studentId)
      .eq('entry_date', entry.date)
      .maybeSingle();
    if (existingError) throw new Error('Existing diary could not be checked.');
    if (existing && existing.status !== 'draft') {
      throw new Error('Is date ki diary pehle hi submit ho chuki hai. Sirf draft diary edit ki ja sakti hai.');
    }

    const oldLinksResult = existing
      ? await client.from('diary_entry_media').select('media_object_id,sort_order').eq('diary_entry_id', existing.id)
      : { data: [], error: null };
    if (oldLinksResult.error) throw new Error('Existing diary attachments could not be checked.');
    const oldMediaIds = Array.from(new Set([
      ...(oldLinksResult.data ?? []).map((row) => row.media_object_id),
      ...(existing?.image_object_id ? [existing.image_object_id] : []),
    ]));
    const newMediaIds = (entry.images ?? []).map((image) => image.mediaId).filter((id): id is string => Boolean(id));

    if (existing) {
      const { error: removeLinksError } = await client
        .from('diary_entry_media')
        .delete()
        .eq('diary_entry_id', existing.id);
      if (removeLinksError) throw new Error('Old diary attachments could not be updated.');
    }

    const diaryPayload = {
      student_id: entry.studentId,
      batch_id: entry.batchId,
      entry_date: entry.date,
      module_name: entry.moduleName ?? null,
      topic: entry.topic,
      summary: entry.summary,
      key_takeaways: entry.keyTakeaways ?? [],
      practice_minutes: entry.practiceMinutes ?? 0,
      self_rating: entry.selfRating ?? null,
      question_for_instructor: entry.questionForInstructor ?? null,
      image_object_id: newMediaIds[0] ?? null,
      status: 'draft',
    };

    let savedRow: { id: string; created_at: string };
    if (existing) {
      const { data, error } = await client
        .from('diary_entries')
        .update(diaryPayload)
        .eq('id', existing.id)
        .select('id,created_at')
        .single();
      if (error || !data) throw new Error('Diary draft could not be updated.');
      savedRow = data;
    } else {
      const { data, error } = await client
        .from('diary_entries')
        .insert(diaryPayload)
        .select('id,created_at')
        .single();
      if (error || !data) throw new Error('Diary draft could not be created.');
      savedRow = data;
    }

    if (newMediaIds.length > 0) {
      const { error } = await client.from('diary_entry_media').insert(
        newMediaIds.map((mediaId, index) => ({
          diary_entry_id: savedRow.id,
          media_object_id: mediaId,
          sort_order: index,
        })),
      );
      if (error) {
        if (existing && oldLinksResult.data?.length) {
          await client.from('diary_entry_media').insert(oldLinksResult.data.map((row) => ({
            diary_entry_id: savedRow.id,
            media_object_id: row.media_object_id,
            sort_order: row.sort_order,
          })));
        }
        throw new Error('Diary attachments could not be linked. Draft remains saved; please retry.');
      }
    }

    if (entry.status === 'pending') {
      const { error } = await client
        .from('diary_entries')
        .update({ status: 'pending', image_object_id: newMediaIds[0] ?? null })
        .eq('id', savedRow.id);
      if (error) throw new Error('Diary was saved as a draft but could not be submitted for review.');
    }

    await Promise.all(oldMediaIds.filter((id) => !newMediaIds.includes(id)).map((id) => deleteAcademyMedia(id).catch(() => undefined)));

    const created: DiaryEntry = {
      ...entry,
      id: savedRow.id,
      imageUrl: entry.images?.[0]?.url || undefined,
      submittedAt: savedRow.created_at,
      status: entry.status,
      origin: 'student_authored',
    };
    setDiaryEntries((prev) => [
      created,
      ...prev.filter((diary) => !(diary.studentId === entry.studentId && diary.date === entry.date)),
    ]);
    return created;
  };

  const deleteDraftDiaryEntry = async (entryId: string): Promise<void> => {
    const client = supabase;
    if (!client || session?.role !== 'student') throw new Error('Student sign-in required.');
    const { data: links, error: linksError } = await client
      .from('diary_entry_media')
      .select('media_object_id')
      .eq('diary_entry_id', entryId);
    if (linksError) throw new Error('Diary attachments could not be checked.');
    const { error } = await client
      .from('diary_entries')
      .delete()
      .eq('id', entryId)
      .eq('status', 'draft');
    if (error) throw new Error('Only a saved draft can be deleted.');
    setDiaryEntries((prev) => prev.filter((diary) => diary.id !== entryId));
    await Promise.all((links ?? []).map((row) => deleteAcademyMedia(row.media_object_id).catch(() => undefined)));
  };

  const reviewDiaryEntry = async (entryId: string, feedback: string): Promise<void> => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) {
      throw new Error('Admin permission required.');
    }
    const reviewedAt = new Date().toISOString();
    const { error } = await client
      .from('diary_entries')
      .update({ status: 'reviewed', feedback, reviewed_by: session.userId, reviewed_at: reviewedAt })
      .eq('id', entryId);
    if (error) throw new Error('Diary review could not be saved.');
    setDiaryEntries((prev) => prev.map((diary) => diary.id === entryId
      ? { ...diary, status: 'reviewed', feedback, reviewedBy: session.userId, reviewedAt }
      : diary));
    appendAudit('REVIEWED_DIARY', 'diary_entry', entryId, feedback);
  };

  const moderateDeleteDiaryEntry = async (entryId: string, reason: string): Promise<boolean> => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) return false;
    const target = diaryEntries.find((diary) => diary.id === entryId);
    if (!target) return false;

    const { data: links, error: linksError } = await client
      .from('diary_entry_media')
      .select('media_object_id')
      .eq('diary_entry_id', entryId);
    if (linksError) return false;

    const { error } = await client.from('diary_entries').delete().eq('id', entryId);
    if (error) return false;

    setDiaryEntries((prev) => prev.filter((diary) => diary.id !== entryId));
    await Promise.all((links ?? []).map((row) => deleteAcademyMedia(row.media_object_id).catch(() => undefined)));
    appendAudit('MODERATED_REMOVED_INVALID_DIARY', 'diary_entry', entryId, reason || 'Invalid or blank entry');
    return true;
  };

  const addPortfolioProject: AcademyContextValue['addPortfolioProject'] = async (project) => {
    const client = supabase;
    if (!client || session?.role !== 'student' || !session.studentId) throw new Error('Student sign-in required to add a portfolio project.');
    if (!project.title.trim()) throw new Error('Project title is required.');
    const { data, error } = await client.from('portfolio_projects').insert({
      student_id: session.studentId, title: project.title.trim(), description: project.description?.trim() || null,
      skills: project.skills ?? [], category: project.category ?? null,
      media_type: project.mediaType ?? (project.externalVideoUrl ? 'video' : 'photo'),
      image_object_id: project.imageMediaId ?? null,
      image_url: project.imageMediaId ? null : (project.imageUrl?.startsWith('https://') ? project.imageUrl : null),
      external_video_url: project.externalVideoUrl ?? null, live_url: project.liveUrl ?? null, visibility: 'private',
    }).select('id,student_id,title,description,skills,category,media_type,image_url,image_object_id,external_video_url,live_url,visibility,created_at').single();
    if (error || !data) throw new Error(error?.message || 'Portfolio project could not be saved.');
    let imageUrl = data.image_url ?? ACADEMY_ASSETS.webAiTrack;
    if (data.image_object_id) { try { imageUrl = await fetchPrivateMediaObjectUrl(data.image_object_id); } catch { imageUrl = ACADEMY_ASSETS.webAiTrack; } }
    const created: PortfolioProject = {
      id: data.id, studentId: data.student_id, title: data.title, description: data.description ?? '',
      skills: data.skills ?? [], category: data.category as PortfolioProject['category'],
      mediaType: data.media_type as PortfolioProject['mediaType'], createdAt: String(data.created_at).slice(0, 10),
      imageUrl, imageMediaId: data.image_object_id ?? undefined, externalVideoUrl: data.external_video_url ?? undefined,
      liveUrl: data.live_url ?? undefined, visibility: data.visibility, origin: 'student_authored',
    };
    setPortfolioProjects((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    appendAudit('CREATED_PORTFOLIO_PROJECT', 'portfolio_project', created.id, created.title);
    return created;
  };

  const updatePortfolioProject: AcademyContextValue['updatePortfolioProject'] = async (projectId, updates) => {
    const client = supabase;
    if (!client || !session || !portfolioProjects.some((project) => project.id === projectId)) return false;
    const payload: Record<string, unknown> = {};
    if (updates.title !== undefined) payload.title = updates.title.trim();
    if (updates.description !== undefined) payload.description = updates.description.trim();
    if (updates.skills !== undefined) payload.skills = updates.skills;
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.mediaType !== undefined) payload.media_type = updates.mediaType;
    if (updates.imageMediaId !== undefined) payload.image_object_id = updates.imageMediaId || null;
    if (updates.imageUrl !== undefined && updates.imageMediaId === undefined) payload.image_url = updates.imageUrl.startsWith('https://') ? updates.imageUrl : null;
    if (updates.externalVideoUrl !== undefined) payload.external_video_url = updates.externalVideoUrl || null;
    if (updates.liveUrl !== undefined) payload.live_url = updates.liveUrl || null;
    if (!Object.keys(payload).length) return true;
    payload.updated_at = new Date().toISOString();
    const { data, error } = await client.from('portfolio_projects').update(payload).eq('id', projectId).select('id').maybeSingle();
    if (error || !data) return false;
    await refreshPortfolioProjects();
    appendAudit('UPDATED_PORTFOLIO_PROJECT', 'portfolio_project', projectId);
    return true;
  };

  const deletePortfolioProject: AcademyContextValue['deletePortfolioProject'] = async (projectId) => {
    const client = supabase;
    const existing = portfolioProjects.find((project) => project.id === projectId);
    if (!client || !existing) return false;
    const { data, error } = await client.from('portfolio_projects').delete().eq('id', projectId).select('id').maybeSingle();
    if (error || !data) return false;
    setPortfolioProjects((prev) => prev.filter((project) => project.id !== projectId));
    if (existing.imageMediaId) await deleteAcademyMedia(existing.imageMediaId).catch(() => undefined);
    appendAudit('DELETED_PORTFOLIO_PROJECT', 'portfolio_project', projectId, existing.title);
    return true;
  };

  const moderatePortfolioVisibility: AcademyContextValue['moderatePortfolioVisibility'] = async (projectId, visibility) => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) return false;
    const { data, error } = await client.from('portfolio_projects').update({ visibility, updated_at: new Date().toISOString() })
      .eq('id', projectId).select('id').maybeSingle();
    if (error || !data) return false;
    setPortfolioProjects((prev) => prev.map((project) => project.id === projectId ? { ...project, visibility } : project));
    appendAudit('MODERATED_PORTFOLIO_VISIBILITY', 'portfolio_project', projectId, visibility);
    return true;
  };

  const toggleStudentShowcaseConsent: AcademyContextValue['toggleStudentShowcaseConsent'] = async (studentId, consent) => {
    const client = supabase;
    if (!client || !session || (session.role !== 'super_admin' && session.role !== 'batch_admin' && !(session.role === 'student' && session.studentId === studentId))) return false;
    const { data: activeConsent, error: lookupError } = await client.from('showcase_consents').select('id')
      .eq('student_id', studentId).eq('consent_type', 'public_showcase').is('revoked_at', null).maybeSingle();
    if (lookupError) return false;
    if (consent && !activeConsent) {
      const { error } = await client.from('showcase_consents').insert({ student_id: studentId, consent_type: 'public_showcase', recorded_by: session.userId });
      if (error) return false;
    } else if (!consent && activeConsent) {
      const { error } = await client.from('showcase_consents').update({ revoked_at: new Date().toISOString() }).eq('id', activeConsent.id);
      if (error) return false;
    }
    setStudents((prev) => prev.map((student) => student.id === studentId ? { ...student, publicShowcaseConsent: consent } : student));
    await refreshPortfolioProjects();
    appendAudit(consent ? 'GRANTED_SHOWCASE_CONSENT' : 'REVOKED_SHOWCASE_CONSENT', 'student', studentId);
    return true;
  };

  const updateStudentPhotoUrl = (studentId: string, photoUrl: string) => {
    if (session?.role !== 'super_admin' && session?.role !== 'batch_admin') return;
    const cleanUrl = photoUrl.trim();
    if (!cleanUrl) return;
    setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, photoUrl: cleanUrl } : s)));
    appendAudit('UPDATED_ADMIN_MANAGED_STUDENT_PHOTO', 'student', studentId, 'Admin updated showcase & ID photo URL');
  };

  const updateStudentProfileMedia = (
    studentId: string,
    payload: { photoUrl?: string; coverPhotoUrl?: string; bio?: string; headline?: string }
  ) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        return {
          ...s,
          ...(payload.photoUrl !== undefined ? { photoUrl: payload.photoUrl } : {}),
          ...(payload.coverPhotoUrl !== undefined ? { coverPhotoUrl: payload.coverPhotoUrl } : {}),
          ...(payload.bio !== undefined ? { bio: payload.bio } : {}),
          ...(payload.headline !== undefined ? { headline: payload.headline } : {}),
        };
      })
    );
  };

  const addStudent: AcademyContextValue['addStudent'] = async (payload) => {
    const client = supabase;
    if (!client) throw new Error('Supabase configuration is missing.');
    const { data: authData, error: authError } = await client.auth.getSession();
    const accessToken = authData.session?.access_token;
    if (authError || !accessToken) throw new Error('Admin session is not available. Please sign in again.');

    const calc = calculateMonthlyInstallment({
      totalFee: payload.totalFee,
      admissionFee: payload.admissionFee,
      durationMonths: payload.durationMonths,
      feeIncludesAdmission: payload.feeIncludesAdmission,
    });

    const response = await fetch('/api/v1/students', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ...payload, monthlyInstallment: calc.monthlyInstallment }),
    });
    const result = await response.json().catch(() => null) as { ok?: boolean; student?: StudentRecord; error?: string } | null;
    if (!response.ok || !result?.ok || !result.student) {
      throw new Error(result?.error || 'Student enrollment could not be completed.');
    }

    const newStudent = result.student;
    setStudents((prev) => [newStudent, ...prev]);
    appendAudit('CREATED_STUDENT_ALL_IN_ONE', 'student', newStudent.studentCode, 'Supabase Auth invite and database enrollment created');
    return newStudent;
  };

  const updateStudentDetails: AcademyContextValue['updateStudentDetails'] = (studentId, updates) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;
    const check = canAdminModifyStudentSubrecord(target.origin ?? 'admin_manual', 'edit', session?.role ?? 'public');
    if (!check.allowed) return;

    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        const merged = { ...s, ...updates };
        if (updates.batchNumber) {
          merged.batchId = `batch-${updates.batchNumber}`;
        }
        const calc = calculateMonthlyInstallment({
          totalFee: merged.totalFee,
          admissionFee: merged.admissionFee,
          durationMonths: merged.durationMonths,
          feeIncludesAdmission: merged.feeIncludesAdmission,
        });
        merged.monthlyInstallment = calc.monthlyInstallment;
        return merged;
      })
    );
    appendAudit('EDITED_STUDENT_PROFILE', 'student', target.studentCode, 'Admin updated personal/fee profile fields');
  };

  const updateStudentStatus = (studentId: string, status: 'active' | 'left' | 'inactive', reason: string) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              status,
              leftAt: status === 'left' ? new Date().toISOString().slice(0, 10) : undefined,
              leftReason: status !== 'active' ? reason : undefined,
            }
          : s
      )
    );
    appendAudit(`SET_STUDENT_STATUS_${status.toUpperCase()}`, 'student', studentId, reason);
  };

  const markAttendance: AcademyContextValue['markAttendance'] = async (payload) => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) {
      throw new Error('Admin permission required to mark attendance.');
    }
    const student = students.find((item) => item.id === payload.studentId);
    if (!student) throw new Error('Student record could not be verified.');
    const batch = BATCHES.find((item) => item.batchNumber === student.batchNumber) ?? BATCHES[0];
    const lateMinutes = payload.status === 'present' && payload.checkIn
      ? calculateLateMinutes(batch.startTime, payload.checkIn)
      : 0;
    const { data, error } = await client.from('attendance').upsert({
      student_id: student.id,
      batch_id: student.batchId,
      attendance_date: payload.date,
      status: payload.status,
      check_in_at: payload.status === 'present' && payload.checkIn ? `${payload.date}T${payload.checkIn}:00+05:00` : null,
      check_out_at: payload.status === 'present' && payload.checkOut ? `${payload.date}T${payload.checkOut}:00+05:00` : null,
      late_minutes: lateMinutes,
      marked_by: session.userId,
      reason: payload.reason ?? null,
    }, { onConflict: 'student_id,attendance_date' }).select('*').single();
    if (error || !data) throw new Error('Attendance could not be saved. Please check your batch access.');
    const formatTime = (value: string | null) => value
      ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value))
      : undefined;
    const record: AttendanceRecord = {
      id: data.id,
      studentId: data.student_id,
      batchId: data.batch_id,
      date: data.attendance_date,
      status: data.status,
      checkIn: formatTime(data.check_in_at),
      checkOut: formatTime(data.check_out_at),
      lateMinutes: data.late_minutes ?? 0,
      reason: data.reason ?? undefined,
      origin: 'admin_manual',
    };
    setAttendance((prev) => [record, ...prev.filter((item) => item.id !== record.id && !(item.studentId === record.studentId && item.date === record.date))]);
    appendAudit('MARKED_ATTENDANCE', 'attendance', `${student.id}:${payload.date}`, payload.reason);
  };

  const updateAttendanceRecord: AcademyContextValue['updateAttendanceRecord'] = async (attendanceId, updates) => {
    const target = attendance.find((item) => item.id === attendanceId);
    if (!target || !supabase || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) return false;
    const guard = canAdminModifyStudentSubrecord(target.origin ?? 'admin_manual', 'edit', session.role);
    if (!guard.allowed) return false;
    const student = students.find((item) => item.id === target.studentId);
    if (!student) return false;
    const merged = { ...target, ...updates };
    const batch = BATCHES.find((item) => item.batchNumber === student.batchNumber) ?? BATCHES[0];
    const lateMinutes = merged.status === 'present' && merged.checkIn
      ? calculateLateMinutes(batch.startTime, merged.checkIn)
      : 0;
    const { data, error } = await supabase.from('attendance').update({
      attendance_date: merged.date,
      status: merged.status,
      check_in_at: merged.status === 'present' && merged.checkIn ? `${merged.date}T${merged.checkIn}:00+05:00` : null,
      check_out_at: merged.status === 'present' && merged.checkOut ? `${merged.date}T${merged.checkOut}:00+05:00` : null,
      late_minutes: lateMinutes,
      reason: merged.reason ?? null,
    }).eq('id', attendanceId).select('*').single();
    if (error || !data) return false;
    const formatTime = (value: string | null) => value
      ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value))
      : undefined;
    const updated: AttendanceRecord = {
      id: data.id,
      studentId: data.student_id,
      batchId: data.batch_id,
      date: data.attendance_date,
      status: data.status,
      checkIn: formatTime(data.check_in_at),
      checkOut: formatTime(data.check_out_at),
      lateMinutes: data.late_minutes ?? 0,
      reason: data.reason ?? undefined,
      origin: 'admin_manual',
    };
    setAttendance((prev) => [updated, ...prev.filter((item) => item.id !== attendanceId)]);
    appendAudit('EDITED_MANUAL_ATTENDANCE', 'attendance', `${target.studentId}:${updates.date ?? target.date}`, updates.reason);
    return true;
  };

  const deleteAttendanceRecord = async (attendanceId: string): Promise<boolean> => {
    const target = attendance.find((item) => item.id === attendanceId);
    if (!target || !supabase || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) return false;
    const guard = canAdminModifyStudentSubrecord(target.origin ?? 'admin_manual', 'delete', session.role);
    if (!guard.allowed) return false;
    const { error } = await supabase.from('attendance').delete().eq('id', attendanceId);
    if (error) return false;
    setAttendance((prev) => prev.filter((item) => item.id !== attendanceId));
    appendAudit('DELETED_MANUAL_ATTENDANCE', 'attendance', `${target.studentId}:${target.date}`);
    return true;
  };

  const bulkMarkBatchPresent = async (batchId: string, date: string): Promise<void> => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) {
      throw new Error('Admin permission required to mark a batch present.');
    }
    const targetStudents = students.filter((student) => student.batchId === batchId && student.status === 'active');
    if (targetStudents.length === 0) throw new Error('No active students found in this batch.');
    const batch = BATCHES.find((item) => item.batchNumber === targetStudents[0].batchNumber) ?? BATCHES[0];
    const rows = targetStudents.map((student) => ({
      student_id: student.id,
      batch_id: student.batchId,
      attendance_date: date,
      status: 'present',
      check_in_at: `${date}T${batch.startTime}:00+05:00`,
      check_out_at: `${date}T${batch.endTime}:00+05:00`,
      late_minutes: 0,
      marked_by: session.userId,
      reason: null,
    }));
    const { data, error } = await client.from('attendance').upsert(rows, {
      onConflict: 'student_id,attendance_date',
    }).select('*');
    if (error) throw new Error('Batch attendance could not be saved. Please check your batch assignment.');
    const mapped: AttendanceRecord[] = (data ?? []).map((row) => ({
      id: row.id,
      studentId: row.student_id,
      batchId: row.batch_id,
      date: row.attendance_date,
      status: row.status,
      checkIn: batch.startTime,
      checkOut: batch.endTime,
      lateMinutes: row.late_minutes ?? 0,
      reason: row.reason ?? undefined,
      origin: 'admin_manual',
    }));
    setAttendance((prev) => [
      ...mapped,
      ...prev.filter((item) => !(item.date === date && targetStudents.some((student) => student.id === item.studentId))),
    ]);
    appendAudit('BULK_MARKED_PRESENT', 'batch', batchId, date);
  };

  const addHoliday = async (date: string, title: string, description: string): Promise<void> => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Only the Super Admin can add academy holidays.');
    const { data, error } = await client.from('holidays').insert({
      holiday_date: date,
      title: title.trim(),
      description: description.trim() || null,
      created_by: session.userId,
    }).select('id,holiday_date,title,description').single();
    if (error || !data) throw new Error('Holiday could not be saved. Please try again.');
    const holiday: HolidayRecord = {
      id: data.id,
      date: data.holiday_date,
      title: data.title,
      description: data.description ?? '',
    };
    setHolidays((prev) => [holiday, ...prev.filter((item) => item.date !== holiday.date)]);
    appendAudit('ADDED_HOLIDAY', 'holiday', date, title);
  };

  const recordFeePayment: AcademyContextValue['recordFeePayment'] = async (payload) => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) {
      throw new Error('Admin permission required to record a fee payment.');
    }
    const student = students.find((item) => item.id === payload.studentId);
    if (!student) throw new Error('Student record could not be verified.');
    const { data: account, error: accountError } = await client
      .from('student_fee_accounts')
      .select('id')
      .eq('student_id', payload.studentId)
      .single();
    if (accountError || !account) throw new Error('Student fee account could not be found.');

    const paidAt = `${payload.paidAt}T12:00:00+05:00`;
    const { data, error } = await client.from('fee_payments').insert({
      fee_account_id: account.id,
      student_id: payload.studentId,
      amount: payload.amount,
      paid_at: paidAt,
      payment_method: payload.method,
      reference: payload.reference || null,
      installment_id: payload.installmentId ?? null,
      installment_label: payload.installmentLabel ?? null,
      notes: payload.notes ?? null,
    }).select('id,student_id,amount,paid_at,payment_method,reference,receipt_number,verification_nonce,verification_hash,installment_id,installment_label,recorded_by,notes,reversed_at,reversal_reason,reversed_by').single();
    if (error || !data) throw new Error('Fee payment could not be saved. Please try again.');

    const payment: FeePayment = {
      id: data.id,
      studentId: data.student_id,
      amount: Number(data.amount),
      paidAt: payload.paidAt,
      method: data.payment_method,
      reference: data.reference ?? '',
      receiptNumber: data.receipt_number,
      verificationNonce: data.verification_nonce ?? undefined,
      verificationHash: data.verification_hash ?? undefined,
      installmentId: data.installment_id ?? undefined,
      installmentLabel: data.installment_label ?? undefined,
      recordedBy: session.displayName,
      notes: data.notes ?? undefined,
      origin: 'admin_manual',
    };
    setPayments((prev) => [payment, ...prev]);
    if (payment.installmentId) {
      const { data: installment } = await client
        .from('fee_installments')
        .select('id,paid_amount,paid_at,status')
        .eq('id', payment.installmentId)
        .maybeSingle();
      if (installment) {
        setInstallmentPlans((prev) => prev.map((plan) => plan.studentId !== payment.studentId ? plan : {
          ...plan,
          rows: plan.rows.map((row) => row.id !== installment.id ? row : {
            ...row,
            paidAmount: Number(installment.paid_amount ?? 0),
            paidAt: installment.paid_at ?? undefined,
            status: installment.status === 'paid' ? 'paid' as const : installment.status === 'waived' ? 'waived' as const : 'pending' as const,
          }),
        }));
      }
    }
    appendAudit('RECORDED_FEE_PAYMENT', 'fee_payment', payment.receiptNumber, `Amount Rs. ${payload.amount}/-`);
    return payment;
  };

  const updateFeePaymentRecord: AcademyContextValue['updateFeePaymentRecord'] = async () => false;

  const reverseFeePayment: AcademyContextValue['reverseFeePayment'] = async (paymentId, reason) => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Only the Super Admin can reverse fee payments.');
    const existing = payments.find((payment) => payment.id === paymentId);
    if (!existing || existing.reversedAt) throw new Error('Payment is already reversed or unavailable.');
    const reversedAt = getAcademyToday();
    const { error } = await client.from('fee_payments').update({
      reversed_at: `${reversedAt}T12:00:00+05:00`,
      reversed_by: session.userId,
      reversal_reason: reason.trim(),
      updated_at: new Date().toISOString(),
    }).eq('id', paymentId).is('reversed_at', null);
    if (error) throw new Error('Fee payment could not be reversed. Please try again.');
    setPayments((prev) => prev.map((payment) => payment.id === paymentId
      ? { ...payment, reversedAt, reversedBy: session.displayName, reversalReason: reason.trim() }
      : payment));
    if (existing.installmentId) {
      const { data: installment } = await client
        .from('fee_installments')
        .select('id,paid_amount,paid_at,status')
        .eq('id', existing.installmentId)
        .maybeSingle();
      if (installment) {
        setInstallmentPlans((prev) => prev.map((plan) => plan.studentId !== existing.studentId ? plan : {
          ...plan,
          rows: plan.rows.map((row) => row.id !== installment.id ? row : {
            ...row,
            paidAmount: Number(installment.paid_amount ?? 0),
            paidAt: installment.paid_at ?? undefined,
            status: installment.status === 'paid' ? 'paid' as const : installment.status === 'waived' ? 'waived' as const : 'pending' as const,
          }),
        }));
      }
    }
    appendAudit('REVERSED_FEE_PAYMENT', 'fee_payment', paymentId, reason);
  };

  const saveInstallmentPlan: AcademyContextValue['saveInstallmentPlan'] = async (plan) => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) {
      throw new Error('Admin permission required to save installment plans.');
    }
    const { data: accountId, error: saveError } = await client.rpc('save_student_fee_plan', {
      p_student_id: plan.studentId,
      p_gross_fee: plan.grossFee,
      p_discount_amount: plan.discountAmount,
      p_discount_note: plan.discountNote ?? null,
      p_net_payable: plan.netPayable,
      p_plan_type: plan.presetType,
      p_reminders_active: plan.remindersActive,
      p_rows: plan.rows.map((row) => ({
        dueDate: row.dueDate,
        amount: row.amount,
        status: row.status,
      })),
    });
    if (saveError || !accountId) throw new Error(saveError?.message ?? 'Installment plan could not be saved.');

    const { data: account, error: reloadError } = await client
      .from('student_fee_accounts')
      .select('id,student_id,total_fee,admission_fee,fee_includes_admission,discount_total,discount_note,plan_type,reminders_active,updated_at,fee_installments(id,installment_number,due_date,amount_due,status,paid_amount,paid_at)')
      .eq('id', accountId)
      .single();
    if (reloadError || !account) throw new Error('Installment plan was saved but could not be reloaded.');

    const rows: InstallmentRow[] = [...(account.fee_installments ?? [])]
      .sort((a, b) => a.installment_number - b.installment_number)
      .map((row) => ({
        id: row.id,
        label: `Installment ${row.installment_number}`,
        amount: Number(row.amount_due),
        dueDate: row.due_date,
        status: row.status === 'paid' ? 'paid' as const : row.status === 'waived' ? 'waived' as const : 'pending' as const,
        paidAmount: Number(row.paid_amount ?? 0),
        paidAt: row.paid_at ?? undefined,
      }));
    const saved: InstallmentPlan = {
      id: account.id,
      studentId: account.student_id,
      grossFee: Math.max(0, Number(account.total_fee) - (account.fee_includes_admission ? Number(account.admission_fee ?? 0) : 0)) + Number(account.discount_total ?? 0),
      discountAmount: Number(account.discount_total ?? 0),
      discountNote: account.discount_note ?? undefined,
      netPayable: Math.max(0, Number(account.total_fee) - (account.fee_includes_admission ? Number(account.admission_fee ?? 0) : 0)),
      presetType: account.plan_type ?? plan.presetType,
      remindersActive: Boolean(account.reminders_active),
      rows,
      updatedAt: account.updated_at,
      updatedBy: session.displayName,
    };
    setInstallmentPlans((prev) => [saved, ...prev.filter((item) => item.studentId !== plan.studentId)]);
    setStudents((prev) => prev.map((student) => student.id === plan.studentId
      ? { ...student, totalFee: saved.netPayable + (student.feeIncludesAdmission ? student.admissionFee : 0), discountAmount: saved.discountAmount, discountNote: saved.discountNote }
      : student));
    appendAudit('SAVED_CUSTOM_INSTALLMENT_PLAN', 'installment_plan', plan.studentId, `Net ${plan.netPayable}`);
    return saved;
  };

  const updateInstallmentRowStatus: AcademyContextValue['updateInstallmentRowStatus'] = async (
    studentId,
    rowId,
    status,
  ) => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin') || status === 'paid') return false;
    const plan = installmentPlans.find((item) => item.studentId === studentId);
    if (!plan) return false;
    const dbStatus = status === 'waived' ? 'waived' : 'scheduled';
    const { error } = await client
      .from('fee_installments')
      .update({ status: dbStatus, updated_at: new Date().toISOString() })
      .eq('id', rowId)
      .eq('fee_account_id', plan.id)
      .eq('paid_amount', 0);
    if (error) return false;
    setInstallmentPlans((prev) => prev.map((item) => item.studentId !== studentId ? item : {
      ...item,
      updatedAt: getAcademyToday(),
      updatedBy: session.displayName,
      rows: item.rows.map((row) => row.id === rowId ? { ...row, status } : row),
    }));
    appendAudit('UPDATED_INSTALLMENT_STATUS', 'installment_plan', studentId, `${rowId} → ${status}`);
    return true;
  };


  useEffect(() => {
    const client = supabase;
    if (!client || !session) {
      setCertificates([]);
      return;
    }
    let active = true;
    const loadCertificates = async () => {
      const { data, error } = await client
        .from('certificates')
        .select('id,student_id,certificate_number,credential_title,issued_at,status,issued_by')
        .order('issued_at', { ascending: false });
      if (!active) return;
      if (error) {
        setCertificates([]);
        return;
      }
      const mapped: CertificateRecord[] = (data ?? []).map((row) => {
        const student = students.find((item) => item.id === row.student_id);
        const batch = BATCHES.find((item) => item.batchNumber === student?.batchNumber) ?? BATCHES[0];
        return {
          id: row.id,
          studentId: row.student_id,
          studentName: student?.fullName ?? 'Student',
          fatherName: student?.fatherName,
          studentCode: student?.studentCode ?? '',
          certificateNumber: row.certificate_number,
          credentialTitle: row.credential_title,
          batchLabel: batch.label,
          issuedAt: String(row.issued_at).slice(0, 10),
          issuedBy: row.issued_by === session.userId ? session.displayName : 'Academy Administration',
          status: row.status,
          origin: 'admin_manual',
        };
      });
      setCertificates(mapped);
    };
    void loadCertificates();
    return () => { active = false; };
  }, [session?.userId, session?.role, students]);

  const recordExpense: AcademyContextValue['recordExpense'] = async (payload) => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Only the Super Admin can record operating expenses.');
    if (!payload.title.trim() || !Number.isFinite(payload.amount) || payload.amount <= 0) {
      throw new Error('Expense title and a positive amount are required.');
    }
    const { data: categoryRow, error: categoryError } = await client
      .from('expense_categories')
      .select('id')
      .eq('name', payload.category)
      .eq('is_active', true)
      .single();
    if (categoryError || !categoryRow) throw new Error('Selected expense category is unavailable.');
    const { data, error } = await client.from('expenses').insert({
      title: payload.title.trim(),
      category_id: categoryRow.id,
      amount: payload.amount,
      expense_date: payload.date,
      payment_method: payload.method,
      vendor: payload.vendor.trim() || null,
      description: payload.description?.trim() || null,
      receipt_object_id: null,
      recorded_by: session.userId,
      updated_by: session.userId,
    }).select('id,title,amount,expense_date,payment_method,vendor,description,receipt_object_id,recorded_by,voided_at,void_reason,expense_categories(name)').single();
    if (error || !data) throw new Error('Expense could not be saved. Please try again.');
    const validCategories: ExpenseRecord['category'][] = [
      'Lab Utilities', 'Equipment & Maintenance', 'Instructor & Staff',
      'Rent & Facility', 'Stationery & Print', 'Other',
    ];
    const categoryName = data.expense_categories?.[0]?.name as ExpenseRecord['category'] | undefined;
    const exp: ExpenseRecord = {
      id: data.id,
      title: data.title,
      category: categoryName && validCategories.includes(categoryName) ? categoryName : 'Other',
      amount: Number(data.amount),
      date: data.expense_date,
      method: data.payment_method,
      vendor: data.vendor ?? '',
      description: data.description ?? undefined,
      receiptAttached: Boolean(data.receipt_object_id),
      recordedBy: session.displayName,
      voidedAt: data.voided_at ?? undefined,
      voidReason: data.void_reason ?? undefined,
    };
    setExpenses((prev) => [exp, ...prev]);
    appendAudit('RECORDED_EXPENSE', 'expense', exp.id, `${exp.title} (${exp.amount})`);
    return exp;
  };

  const voidExpense: AcademyContextValue['voidExpense'] = async (expenseId, reason) => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Only the Super Admin can void expenses.');
    if (!reason.trim()) throw new Error('A reason is required to void an expense.');
    const { data, error } = await client.from('expenses').update({
      voided_at: new Date().toISOString(),
      void_reason: reason.trim(),
      updated_by: session.userId,
      updated_at: new Date().toISOString(),
    }).eq('id', expenseId).is('voided_at', null)
      .select('id').maybeSingle();
    if (error || !data) throw new Error('Expense could not be voided. It may already be voided.');
    setExpenses((prev) => prev.map((item) => item.id === expenseId
      ? { ...item, voidedAt: new Date().toISOString(), voidReason: reason.trim() }
      : item));
    appendAudit('VOIDED_EXPENSE', 'expense', expenseId, reason.trim());
  };

  const addDailyTest = async (test: Omit<DailyTest, 'id'>): Promise<DailyTest> => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) {
      throw new Error('Admin permission required to create a Daily Test.');
    }
    if (test.targetAllBatches && session.role !== 'super_admin') {
      throw new Error('Only Super Admin can publish a test to all batches.');
    }
    if (test.questions.length < 20 || test.questions.length > 40) {
      throw new Error('Daily Test mein 20 se 40 MCQs honay chahiyen.');
    }
    const { data: batch, error: batchError } = await client
      .from('batches')
      .select('id,batch_number')
      .eq('batch_number', test.batchNumber)
      .single();
    if (batchError || !batch) throw new Error('Selected batch could not be verified.');

    const date = test.date || getAcademyToday();
    const scheduledStart = new Date(`${date}T00:00:00+05:00`).toISOString();
    const scheduledEnd = new Date(`${date}T23:59:59+05:00`).toISOString();
    const answerKeyReleaseAt = new Date(`${date}T19:00:00+05:00`).toISOString();
    const { data: inserted, error: insertError } = await client
      .from('daily_tests')
      .insert({
        test_date: date,
        batch_id: batch.id,
        target_all_batches: Boolean(test.targetAllBatches),
        title: test.title.trim(),
        duration_seconds: 1500,
        question_count: test.questions.length,
        status: 'draft',
        scheduled_start: scheduledStart,
        scheduled_end: scheduledEnd,
        answer_key_release_at: answerKeyReleaseAt,
        created_by: session.userId,
      })
      .select('id')
      .single();
    if (insertError || !inserted) throw new Error(insertError?.message || 'Daily Test could not be saved.');

    const questionRows = test.questions.map((question, index) => ({
      test_id: inserted.id,
      prompt: question.prompt.trim(),
      options: question.options,
      correct_option_key: question.correctKey,
      points: 1,
      display_order: index + 1,
    }));
    const { error: questionError } = await client.from('daily_test_questions').insert(questionRows);
    if (questionError) {
      await client.from('daily_tests').delete().eq('id', inserted.id);
      throw new Error(questionError.message || 'Test questions could not be saved.');
    }
    if (test.status === 'published') {
      const { data: published, error: publishError } = await client
        .from('daily_tests')
        .update({ status: 'published', updated_at: new Date().toISOString() })
        .eq('id', inserted.id)
        .select('id')
        .single();
      if (publishError || !published) {
        await client.from('daily_tests').delete().eq('id', inserted.id);
        throw new Error(publishError?.message || 'Test could not be published.');
      }
    }

    const created: DailyTest = {
      ...test,
      id: inserted.id,
      batchId: batch.id,
      batchNumber: Number(batch.batch_number) as BatchNumber,
      date,
      durationSeconds: 1500,
    };
    setDailyTests((prev) => [created, ...prev]);
    appendAudit(
      created.status === 'published' ? 'PUBLISHED_DAILY_TEST' : 'SAVED_DAILY_TEST_DRAFT',
      'daily_test',
      created.id,
      created.title
    );
    return created;
  };

  const updateDailyTestStatus = async (testId: string, status: DailyTest['status']): Promise<void> => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) {
      throw new Error('Admin permission required to update a Daily Test.');
    }
    const { data, error } = await client.from('daily_tests').update({ status, updated_at: new Date().toISOString() }).eq('id', testId).select('id').maybeSingle();
    if (error || !data) throw new Error(error?.message || 'Daily Test status could not be updated.');
    setDailyTests((prev) => prev.map((test) => test.id === testId ? { ...test, status } : test));
    appendAudit('UPDATED_DAILY_TEST_STATUS', 'daily_test', testId, `Status → ${status}`);
  };

  const deleteDailyTest = async (testId: string): Promise<void> => {
    const client = supabase;
    const target = dailyTests.find((test) => test.id === testId);
    if (!client || !target || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) {
      throw new Error('Daily Test could not be found or admin access is missing.');
    }
    if (target.status !== 'draft') throw new Error('Published ya closed test delete nahi ho sakta; pehle close karein.');
    if (testAttempts.some((attempt) => attempt.testId === testId)) {
      throw new Error('Is test ki attempts maujood hain; record history protect karne ke liye delete blocked hai.');
    }
    const { data, error } = await client.from('daily_tests').delete().eq('id', testId).select('id').maybeSingle();
    if (error || !data) throw new Error(error?.message || 'Daily Test could not be deleted.');
    setDailyTests((prev) => prev.filter((test) => test.id !== testId));
    appendAudit('DELETED_DAILY_TEST', 'daily_test', testId, target.title);
  };

  const addResource: AcademyContextValue['addResource'] = async (resource) => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) {
      throw new Error('Admin permission required to publish learning resources.');
    }
    if (!resource.title.trim() || (!resource.objectId && !resource.url.trim())) throw new Error('Resource title and a file or secure URL are required.');
    const { data: moduleRow } = resource.moduleName
      ? await client.from('course_modules').select('id').eq('name', resource.moduleName).maybeSingle()
      : { data: null };
    let batchId: string | null = null;
    if (resource.batchScope !== 'all') {
      const { data: batchRow, error: batchError } = await client
        .from('batches').select('id').eq('batch_number', resource.batchScope).single();
      if (batchError || !batchRow) throw new Error('Selected batch is unavailable.');
      batchId = batchRow.id;
    }
    const { data, error } = await client.from('resources').insert({
      title: resource.title.trim(),
      description: resource.description.trim() || null,
      module_id: moduleRow?.id ?? null,
      resource_type: resource.resourceType,
      object_id: resource.objectId ?? null,
      external_url: resource.objectId ? null : resource.url.trim(),
      visibility: resource.batchScope === 'all' ? 'student' : 'batch',
      batch_id: batchId,
      published_at: new Date().toISOString(),
      created_by: session.userId,
    }).select('id,title,description,resource_type,object_id,external_url,visibility,published_at,course_modules(name),batches(batch_number)').single();
    if (error || !data) throw new Error(error?.message ?? 'Resource could not be saved.');
    const module = Array.isArray(data.course_modules) ? data.course_modules[0] : data.course_modules;
    const batch = Array.isArray(data.batches) ? data.batches[0] : data.batches;
    let createdUrl = data.external_url ?? '';
    if (data.object_id) {
      try { createdUrl = await fetchPrivateMediaObjectUrl(data.object_id); } catch { createdUrl = ''; }
    }
    const created: LearningResource = {
      id: data.id,
      title: data.title,
      objectId: data.object_id ?? undefined,
      moduleName: module?.name ?? resource.moduleName,
      resourceType: data.resource_type as LearningResource['resourceType'],
      description: data.description ?? '',
      url: createdUrl,
      batchScope: data.visibility === 'batch' ? Number(batch?.batch_number) as BatchNumber : 'all',
      publishedAt: resource.publishedAt,
    };
    setResources((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    appendAudit('PUBLISHED_RESOURCE', 'resource', created.id, created.title);
    return created;
  };

  const deleteResource: AcademyContextValue['deleteResource'] = async (resourceId) => {
    const client = supabase;
    const existing = resources.find((resource) => resource.id === resourceId);
    if (!client || !existing || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) return false;
    const { error } = await client.from('resources').delete().eq('id', resourceId);
    if (error) return false;
    setResources((prev) => prev.filter((resource) => resource.id !== resourceId));
    if (existing.objectId) {
      await deleteAcademyMedia(existing.objectId).catch(() => undefined);
    }
    appendAudit('DELETED_RESOURCE', 'resource', resourceId, existing.title);
    return true;
  };

  const addAnnouncement: AcademyContextValue['addAnnouncement'] = async (ann) => {
    const client = supabase;
    if (!client || (session?.role !== 'super_admin' && session?.role !== 'batch_admin')) {
      throw new Error('Admin permission required to publish announcements.');
    }
    let batchId: string | null = null;
    if (ann.scope === 'batch') {
      if (!ann.batchNumber) throw new Error('Batch announcement requires a batch.');
      const { data: batchRow, error: batchError } = await client
        .from('batches').select('id').eq('batch_number', ann.batchNumber).single();
      if (batchError || !batchRow) throw new Error('Selected batch is unavailable.');
      batchId = batchRow.id;
    }
    const { data, error } = await client.from('announcements').insert({
      title: ann.title.trim(),
      body: ann.body.trim(),
      scope: ann.scope,
      batch_id: batchId,
      status: 'published',
      publish_at: new Date().toISOString(),
      category: ann.category ?? 'General',
      pinned: Boolean(ann.pinned),
      created_by: session.userId,
    }).select('id,title,body,scope,publish_at,category,pinned,batches(batch_number)').single();
    if (error || !data) throw new Error(error?.message ?? 'Announcement could not be saved.');
    const batch = Array.isArray(data.batches) ? data.batches[0] : data.batches;
    const created: AnnouncementItem = {
      id: data.id,
      title: data.title,
      body: data.body,
      scope: data.scope as AnnouncementItem['scope'],
      batchNumber: data.scope === 'batch' ? Number(batch?.batch_number) as BatchNumber : undefined,
      category: data.category as AnnouncementItem['category'],
      pinned: Boolean(data.pinned),
      publishAt: ann.publishAt,
    };
    setAnnouncements((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    appendAudit('PUBLISHED_ANNOUNCEMENT', 'announcement', created.id, created.title);
    return created;
  };

  const addLectureArchiveEntry: AcademyContextValue['addLectureArchiveEntry'] = async (entry) => {
    const client = supabase;
    if (!client || !session || !['super_admin','batch_admin'].includes(session.role)) throw new Error('Admin login required.');
    const batchId = entry.batchScope === 'all' ? null : (await client.from('batches').select('id').eq('batch_number', entry.batchScope).single()).data?.id ?? null;
    if (entry.batchScope !== 'all' && !batchId) throw new Error('Selected batch not found.');
    const { data, error } = await client.from('lecture_archive').insert({
      lecture_date: entry.date,
      batch_scope: entry.batchScope === 'all' ? 'all' : 'batch',
      batch_id: batchId,
      module_code: entry.moduleCode,
      syllabus_topic_id: entry.syllabusTopicId,
      title: entry.title.trim(),
      instructor_name: entry.instructorName.trim() || session.displayName,
      summary: entry.summary.trim(),
      external_video_url: entry.externalVideoUrl.trim(),
      key_takeaways: entry.keyTakeaways,
      revision_prompt: entry.revisionPrompt,
      attached_resource_ids: entry.attachedResourceIds,
      created_by: session.userId,
    }).select('id,published_at').single();
    if (error || !data) throw new Error(error?.message || 'Lecture database mein save nahi hui.');
    const created: LectureArchiveEntry = { ...entry, id: data.id, watchedByStudentIds: [], publishedAt: data.published_at };
    setLectureArchive((prev) => [created, ...prev]);
    appendAudit('PUBLISHED_DAILY_LECTURE', 'lecture_archive', created.id, created.title);
    return created;
  };

  const toggleLectureWatched = async (lectureId: string, studentId: string) => {
    const client = supabase;
    if (!client || session?.role !== 'student' || session.studentId !== studentId) throw new Error('Student account required.');
    const { data: existing, error: readError } = await client.from('lecture_watches').select('id').eq('lecture_id', lectureId).eq('student_id', studentId).maybeSingle();
    if (readError) throw new Error(readError.message);
    if (existing) {
      const { error } = await client.from('lecture_watches').delete().eq('id', existing.id);
      if (error) throw new Error(error.message);
      setLectureArchive((prev) => prev.map((l) => l.id === lectureId ? { ...l, watchedByStudentIds: l.watchedByStudentIds.filter((id) => id !== studentId) } : l));
    } else {
      const { error } = await client.from('lecture_watches').insert({ lecture_id: lectureId, student_id: studentId });
      if (error) throw new Error(error.message);
      setLectureArchive((prev) => prev.map((l) => l.id === lectureId ? { ...l, watchedByStudentIds: [...new Set([...l.watchedByStudentIds, studentId])] } : l));
    }
  };

  const toggleSyllabusBatchCompletion = async (nodeId: string, batchId: string) => {
    const client = supabase;
    if (!client || !session || !['super_admin','batch_admin'].includes(session.role)) throw new Error('Admin login required.');
    const batchNumber = Number(batchId.replace('batch-', ''));
    if (!Number.isInteger(batchNumber) || batchNumber < 1 || batchNumber > 4) throw new Error('Invalid batch.');
    const node = syllabusNodes.find((item) => item.id === nodeId);
    if (!node) throw new Error('Syllabus node not found.');
    const completed = !node.completedBatchIds.includes(`batch-${batchNumber}`);
    const { error } = await client.from('syllabus_batch_progress').upsert({
      node_id: nodeId, batch_number: batchNumber, completed, updated_by: session.userId,
    }, { onConflict: 'node_id,batch_number' });
    if (error) throw new Error(error.message);
    setSyllabusNodes((prev) => prev.map((item) => item.id === nodeId ? {
      ...item,
      completedBatchIds: completed
        ? [...new Set([...item.completedBatchIds, `batch-${batchNumber}`])]
        : item.completedBatchIds.filter((id) => id !== `batch-${batchNumber}`),
    } : item));
    appendAudit('TOGGLED_SYLLABUS_BATCH_PACING', 'syllabus_node', `${nodeId}:batch-${batchNumber}`);
  };

  const signOffStudentCheckpoint = async (nodeId: string, studentId: string) => {
    const client = supabase;
    if (!client || !session || !['super_admin','batch_admin'].includes(session.role)) throw new Error('Admin login required.');
    const { data: existing, error: readError } = await client.from('syllabus_student_signoffs').select('id').eq('node_id', nodeId).eq('student_id', studentId).maybeSingle();
    if (readError) throw new Error(readError.message);
    if (existing) {
      const { error } = await client.from('syllabus_student_signoffs').delete().eq('id', existing.id);
      if (error) throw new Error(error.message);
      setSyllabusNodes((prev) => prev.map((n) => n.id === nodeId ? { ...n, signedOffStudentIds: n.signedOffStudentIds.filter((id) => id !== studentId) } : n));
    } else {
      const { error } = await client.from('syllabus_student_signoffs').insert({ node_id: nodeId, student_id: studentId, signed_by: session.userId });
      if (error) throw new Error(error.message);
      setSyllabusNodes((prev) => prev.map((n) => n.id === nodeId ? { ...n, signedOffStudentIds: [...new Set([...n.signedOffStudentIds, studentId])] } : n));
    }
    appendAudit('SIGNED_OFF_SYLLABUS_CHECKPOINT', 'syllabus_checkpoint', `${nodeId}:${studentId}`);
  };

  const reorderSyllabusNode = async (nodeId: string, direction: 'up' | 'down') => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Super Admin permission required.');
    const { error } = await client.rpc('reorder_syllabus_node', { p_node_id: nodeId, p_direction: direction });
    if (error) throw new Error(error.message);
    await refreshLearningOpsData();
    appendAudit('REORDERED_SYLLABUS_NODE', 'syllabus_node', nodeId, direction);
  };

  const updateSyllabusCheckpointRule = async (nodeId: string, rule: CheckpointRule) => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Super Admin permission required.');
    const { error } = await client.from('syllabus_nodes').update({
      checkpoint_rule: rule, updated_by: session.userId, updated_at: new Date().toISOString(),
    }).eq('id', nodeId);
    if (error) throw new Error(error.message);
    setSyllabusNodes((prev) => prev.map((n) => n.id === nodeId ? { ...n, checkpointRule: rule } : n));
    appendAudit('UPDATED_CHECKPOINT_RULE', 'syllabus_node', nodeId);
  };

  const generateParentMagicLink = (studentId: string): ParentMagicToken => {
    const tok = createParentMagicToken(studentId, session?.displayName ?? 'Admin');
    setParentMagicTokens((prev) => [tok, ...prev]);
    appendAudit('GENERATED_PARENT_MAGIC_LINK', 'parent_token', studentId, '24-hour TTL');
    return tok;
  };

  const setSpotlightOverride: AcademyContextValue['setSpotlightOverride'] = async (override, auditReason) => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Super Admin permission required.');
    const weekIds = Array.from(new Set([...(override.weekStudentIds ?? []), ...(override.weekStudentId ? [override.weekStudentId] : [])].filter(Boolean)));
    const monthIds = Array.from(new Set([...(override.monthStudentIds ?? []), ...(override.monthStudentId ? [override.monthStudentId] : [])].filter(Boolean)));
    const selectedIds = [...weekIds, ...monthIds];
    const invalidConsentStudent = selectedIds.find((id) => !students.some((student) => student.id === id && student.publicShowcaseConsent));
    if (invalidConsentStudent) throw new Error('Spotlight sirf un students ke liye publish ho sakti hai jinki public showcase consent active hai.');
    const normalized: SpotlightOverride = {
      ...override,
      weekStudentIds: weekIds.length > 0 ? weekIds : undefined,
      weekStudentId: weekIds[0],
      monthStudentIds: monthIds.length > 0 ? monthIds : undefined,
      monthStudentId: monthIds[0],
      updatedAt: new Date().toISOString(),
      updatedBy: session.displayName,
    };
    const { error } = await client.from('academy_settings').upsert({
      key: 'spotlight_override', value: normalized, updated_by: session.userId,
    }, { onConflict: 'key' });
    if (error) throw new Error(error.message);
    setSpotlightOverrideState(normalized);
    appendAudit('UPDATED_SPOTLIGHT_OVERRIDE', 'home_spotlight', 'override', auditReason || 'Admin showcase override');
  };

  const archiveSpotlightToHallOfFame: AcademyContextValue['archiveSpotlightToHallOfFame'] = async (entry) => {
    const client = supabase;
    if (!client || !session || !['super_admin','batch_admin'].includes(session.role)) throw new Error('Admin login required.');
    const student = students.find((item) => item.id === entry.studentId);
    if (!student) throw new Error('Student record not found.');
    if (!student.publicShowcaseConsent) throw new Error('Hall of Fame publication ke liye student ki active public showcase consent required hai.');
    const { data, error } = await client.from('hall_of_fame').insert({
      cycle_type: entry.cycleType,
      cycle_label: entry.cycleLabel,
      student_id: entry.studentId,
      student_name_snapshot: entry.studentName,
      batch_label_snapshot: entry.batchLabel,
      composite_score: entry.compositeScore,
      highlight_summary: entry.highlightSummary,
      archived_by: session.userId,
    }).select('id,archived_at').single();
    if (error || !data) throw new Error(error?.message || 'Hall of Fame record save nahi hua.');
    const created: HallOfFameEntry = { ...entry, id: data.id, archivedAt: data.archived_at };
    setHallOfFame((prev) => [created, ...prev]);
    appendAudit('ARCHIVED_HALL_OF_FAME', 'hall_of_fame', created.studentId, created.cycleLabel);
  };

  const updateWpmConfig: AcademyContextValue['updateWpmConfig'] = async (cfg) => {
    const client = supabase;
    if (!client || session?.role !== 'super_admin') throw new Error('Super Admin permission required.');
    const { error } = await client.from('academy_settings').upsert({
      key: 'wpm_config', value: cfg, updated_by: session.userId,
    }, { onConflict: 'key' });
    if (error) throw new Error(error.message);
    setWpmConfig(cfg);
    appendAudit('UPDATED_WPM_AND_SPOTLIGHT_THRESHOLDS', 'settings', 'wpm_config', `EN ${cfg.enMinWpm} / UR ${cfg.urMinWpm}`);
  };

  const exportBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      academy: 'The Inspire Business Academy',
      students,
      attendance,
      payments,
      expenses,
      installmentPlans,
      resources,
      lectureArchive,
      syllabusNodes,
      holidays,
      wpmConfig,
      hallOfFame,
    };
    appendAudit('EXPORTED_JSON_BACKUP', 'system', 'snapshot');
    return JSON.stringify(payload, null, 2);
  };

  const importBackupJson = (_jsonText: string): { ok: boolean; message: string } => ({
    ok: false,
    message: 'JSON restore is disabled. The previous import only changed temporary browser state and did not restore Supabase. Do not rely on it for recovery.',
  });

  const isStudentSubrecordAdmin = session?.role === 'super_admin' || session?.role === 'batch_admin';

  const addStudentNote = async (studentId: string, title: string, content: string): Promise<StudentAdminNote> => {
    const client = supabase;
    if (!client || !session || !isStudentSubrecordAdmin) throw new Error('Aap ko student notes manage karne ki permission nahi.');
    if (!title.trim() || !content.trim()) throw new Error('Note title aur content required hain.');
    const { data, error } = await client.from('student_admin_notes').insert({
      student_id: studentId,
      title: title.trim(),
      content: content.trim(),
      created_by: session.userId,
      created_by_name: session.displayName,
    }).select('id,student_id,title,content,created_by_name,created_at,updated_at').single();
    if (error || !data) throw new Error(error?.message || 'Student note database mein save nahi hua.');
    const created: StudentAdminNote = {
      id: data.id,
      studentId: data.student_id,
      title: data.title,
      content: data.content,
      createdAt: String(data.created_at).slice(0, 10),
      updatedAt: String(data.updated_at).slice(0, 10),
      createdBy: data.created_by_name,
      origin: 'admin_manual',
    };
    setStudentNotes((previous) => [created, ...previous]);
    appendAudit('ADDED_MANUAL_ADMIN_NOTE', 'student_note', studentId, created.title);
    return created;
  };

  const updateStudentNote = async (noteId: string, title: string, content: string): Promise<boolean> => {
    const client = supabase;
    if (!client || !session || !isStudentSubrecordAdmin || !title.trim() || !content.trim()) return false;
    const { data, error } = await client.from('student_admin_notes').update({
      title: title.trim(),
      content: content.trim(),
      updated_at: new Date().toISOString(),
    }).eq('id', noteId).select('id,student_id,title,content,created_by_name,created_at,updated_at').maybeSingle();
    if (error || !data) return false;
    setStudentNotes((previous) => previous.map((note) => note.id === noteId ? {
      ...note,
      title: data.title,
      content: data.content,
      updatedAt: String(data.updated_at).slice(0, 10),
    } : note));
    appendAudit('EDITED_MANUAL_ADMIN_NOTE', 'student_note', noteId, title.trim());
    return true;
  };

  const deleteStudentNote = async (noteId: string): Promise<boolean> => {
    const client = supabase;
    if (!client || !session || !isStudentSubrecordAdmin) return false;
    const { data, error } = await client.from('student_admin_notes').delete().eq('id', noteId).select('id').maybeSingle();
    if (error || !data) return false;
    setStudentNotes((previous) => previous.filter((note) => note.id !== noteId));
    appendAudit('DELETED_MANUAL_ADMIN_NOTE', 'student_note', noteId);
    return true;
  };

  const addStudentBadge = async (
    studentId: string,
    payload: Pick<StudentAwardBadge, 'title' | 'badgeType' | 'description'>
  ): Promise<StudentAwardBadge> => {
    const client = supabase;
    if (!client || !session || !isStudentSubrecordAdmin) throw new Error('Aap ko student badges manage karne ki permission nahi.');
    if (!payload.title.trim()) throw new Error('Badge title required hai.');
    const { data, error } = await client.from('student_award_badges').insert({
      student_id: studentId,
      title: payload.title.trim(),
      badge_type: payload.badgeType,
      description: payload.description.trim(),
      awarded_by: session.userId,
      awarded_by_name: session.displayName,
    }).select('id,student_id,title,badge_type,description,awarded_at,awarded_by_name').single();
    if (error || !data) throw new Error(error?.message || 'Student badge database mein save nahi hua.');
    const created: StudentAwardBadge = {
      id: data.id,
      studentId: data.student_id,
      title: data.title,
      badgeType: data.badge_type as StudentAwardBadge['badgeType'],
      description: data.description,
      awardedAt: String(data.awarded_at).slice(0, 10),
      awardedBy: data.awarded_by_name,
      origin: 'admin_manual',
    };
    setStudentBadges((previous) => [created, ...previous]);
    appendAudit('AWARDED_MANUAL_BADGE', 'student_badge', studentId, created.title);
    return created;
  };

  const updateStudentBadge = async (
    badgeId: string,
    payload: Pick<StudentAwardBadge, 'title' | 'description'>
  ): Promise<boolean> => {
    const client = supabase;
    if (!client || !session || !isStudentSubrecordAdmin || !payload.title.trim()) return false;
    const { data, error } = await client.from('student_award_badges').update({
      title: payload.title.trim(),
      description: payload.description.trim(),
    }).eq('id', badgeId).select('id,title,description').maybeSingle();
    if (error || !data) return false;
    setStudentBadges((previous) => previous.map((badge) => badge.id === badgeId ? {
      ...badge,
      title: data.title,
      description: data.description,
    } : badge));
    appendAudit('EDITED_MANUAL_BADGE', 'student_badge', badgeId, payload.title.trim());
    return true;
  };

  const deleteStudentBadge = async (badgeId: string): Promise<boolean> => {
    const client = supabase;
    if (!client || !session || !isStudentSubrecordAdmin) return false;
    const { data, error } = await client.from('student_award_badges').delete().eq('id', badgeId).select('id').maybeSingle();
    if (error || !data) return false;
    setStudentBadges((previous) => previous.filter((badge) => badge.id !== badgeId));
    appendAudit('DELETED_MANUAL_BADGE', 'student_badge', badgeId);
    return true;
  };

  const issueCertificate: AcademyContextValue['issueCertificate'] = async (studentId, credentialTitle) => {
    const client = supabase;
    const stu = students.find((student) => student.id === studentId);
    if (!client || !session || !stu || !credentialTitle.trim()) return null;
    const guard = canAdminModifyStudentSubrecord('admin_manual', 'edit', session.role);
    if (!guard.allowed) return null;

    const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
    const verificationNonce = Array.from(tokenBytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificationNonce));
    const verificationHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const suffix = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
    const certificateNumber = `IBA-CERT-${getAcademyToday().slice(0, 4)}-${suffix}`;

    const { data, error } = await client.from('certificates').insert({
      student_id: stu.id,
      certificate_number: certificateNumber,
      credential_title: credentialTitle.trim(),
      issued_at: new Date(getAcademyToday() + 'T12:00:00+05:00').toISOString(),
      verification_token_hash: verificationHash,
      issued_by: session.userId,
      status: 'valid',
    }).select('id,student_id,certificate_number,credential_title,issued_at,status,issued_by').single();

    if (error || !data) throw new Error('Certificate could not be saved to the academy register.');
    const batch = BATCHES.find((item) => item.batchNumber === stu.batchNumber) ?? BATCHES[0];
    const cert: CertificateRecord = {
      id: data.id,
      studentId: stu.id,
      studentName: stu.fullName,
      fatherName: stu.fatherName,
      studentCode: stu.studentCode,
      certificateNumber: data.certificate_number,
      verificationNonce,
      credentialTitle: data.credential_title,
      batchLabel: batch.label,
      issuedAt: String(data.issued_at).slice(0, 10),
      issuedBy: session.displayName,
      status: data.status,
      origin: 'admin_manual',
    };
    setCertificates((prev) => [cert, ...prev]);
    appendAudit('ISSUED_CERTIFICATE', 'certificate', cert.certificateNumber, stu.studentCode);
    return cert;
  };
  const updateCertificate: AcademyContextValue['updateCertificate'] = async (certId, updates) => {
    const existing = certificates.find((certificate) => certificate.id === certId);
    const client = supabase;
    if (!client || !existing) return false;
    const guard = canAdminModifyStudentSubrecord(existing.origin, 'edit', session?.role ?? 'public');
    if (!guard.allowed) return false;

    const dbUpdates: Record<string, string> = {};
    if (updates.credentialTitle !== undefined) dbUpdates.credential_title = updates.credentialTitle.trim();
    if (updates.issuedAt !== undefined) dbUpdates.issued_at = new Date(updates.issuedAt + 'T12:00:00+05:00').toISOString();
    const { error } = await client.from('certificates').update(dbUpdates).eq('id', certId);
    if (error) return false;

    setCertificates((prev) => prev.map((certificate) => certificate.id === certId
      ? {
          ...certificate,
          credentialTitle: updates.credentialTitle !== undefined ? updates.credentialTitle.trim() : certificate.credentialTitle,
          issuedAt: updates.issuedAt !== undefined ? updates.issuedAt : certificate.issuedAt,
        }
      : certificate));
    appendAudit('UPDATED_CERTIFICATE', 'certificate', existing.certificateNumber);
    return true;
  };

  const revokeCertificate: AcademyContextValue['revokeCertificate'] = async (certId) => {
    const existing = certificates.find((certificate) => certificate.id === certId);
    const client = supabase;
    if (!client || !existing) return false;
    const guard = canAdminModifyStudentSubrecord(existing.origin, 'edit', session?.role ?? 'public');
    if (!guard.allowed) return false;
    const nextStatus = existing.status === 'valid' ? 'revoked' : 'valid';
    const { error } = await client.from('certificates').update({
      status: nextStatus,
      revoked_at: nextStatus === 'revoked' ? new Date().toISOString() : null,
    }).eq('id', certId);
    if (error) return false;
    setCertificates((prev) => prev.map((certificate) => certificate.id === certId
      ? { ...certificate, status: nextStatus }
      : certificate));
    appendAudit('TOGGLED_CERTIFICATE_STATUS', 'certificate', existing.certificateNumber);
    return true;
  };


  const visibleStudents =
    session?.role === 'batch_admin' && session.assignedBatchId
      ? students.filter((s) => s.batchId === session.assignedBatchId)
      : session?.role === 'student' && session.studentId
      ? students.filter((s) => s.id === session.studentId)
      : students;

  const activeStudent =
    session?.role === 'student'
      ? students.find((s) => s.id === session.studentId) ?? students[0]
      : null;

  return (
    <AcademyContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t,
        session,
        authLoading,
        studentsLoading,
        loginAsStudent,
        loginAsAdmin,
        completeStudentActivation,
        logout,
        students,
        attendance,
        typingLessons,
        typingSessions,
        dailyTests,
        testAttempts,
        diaryEntries,
        payments,
        expenses,
        resources,
        announcements,
        portfolioProjects,
        inquiries,
        batchAdmins,
        assignableBatchAdminProfiles,
        holidays,
        auditLogs,
        studentNotes,
        studentBadges,
        certificates,
        installmentPlans,
        lectureArchive,
        syllabusNodes,
        parentMagicTokens,
        hallOfFame,
        spotlightOverride,
        wpmConfig,
        submitAdmissionInquiry,
        updateInquiryStatus,
        refreshTypingData,
        importTypingLessons,
        assignBatchAdmin,
        inviteBatchAdmin,
        sendBatchAdminPasswordReset,
        completeAdminActivation,
        revokeBatchAdminAssignment,
        startDailyTestAttempt,
        saveDailyTestAttemptAnswers,
        submitDailyTestAttempt,
        saveDiaryEntry,
        deleteDraftDiaryEntry,
        reviewDiaryEntry,
        moderateDeleteDiaryEntry,
        addPortfolioProject,
        updatePortfolioProject,
        deletePortfolioProject,
        moderatePortfolioVisibility,
        toggleStudentShowcaseConsent,
        updateStudentPhotoUrl,
        updateStudentProfileMedia,
        addStudent,
        updateStudentDetails,
        updateStudentStatus,
        markAttendance,
        updateAttendanceRecord,
        deleteAttendanceRecord,
        bulkMarkBatchPresent,
        addHoliday,
        recordFeePayment,
        updateFeePaymentRecord,
        reverseFeePayment,
        saveInstallmentPlan,
        updateInstallmentRowStatus,
        recordExpense,
        voidExpense,
        addDailyTest,
        updateDailyTestStatus,
        deleteDailyTest,
        addResource,
        deleteResource,
        addAnnouncement,
        addLectureArchiveEntry,
        toggleLectureWatched,
        toggleSyllabusBatchCompletion,
        signOffStudentCheckpoint,
        reorderSyllabusNode,
        updateSyllabusCheckpointRule,
        generateParentMagicLink,
        setSpotlightOverride,
        archiveSpotlightToHallOfFame,
        updateWpmConfig,
        exportBackupJson,
        importBackupJson,
        addStudentNote,
        updateStudentNote,
        deleteStudentNote,
        addStudentBadge,
        updateStudentBadge,
        deleteStudentBadge,
        issueCertificate,
        updateCertificate,
        revokeCertificate,
        visibleStudents,
        activeStudent,
      }}
    >
      {children}
    </AcademyContext.Provider>
  );
};

export function useAcademy() {
  const ctx = useContext(AcademyContext);
  if (!ctx) throw new Error('useAcademy must be used inside AcademyProvider');
  return ctx;
}

