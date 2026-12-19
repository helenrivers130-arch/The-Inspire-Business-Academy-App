import type { AttendanceStatus, BatchNumber, LanguageCode, RecordOrigin, Role } from '../lib/domain';

export interface StudentRecord {
  id: string;
  studentCode: string;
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
  batchId: string;
  admissionDate: string;
  courseTrack?: string;
  enrolledCourses?: string[];
  status: 'active' | 'left' | 'inactive';
  leftAt?: string;
  leftReason?: string;
  photoUrl: string;
  coverPhotoUrl?: string;
  headline?: string;
  bio?: string;
  durationMonths: number;
  totalFee: number;
  admissionFee: number;
  feeIncludesAdmission: boolean;
  monthlyInstallment: number;
  discountAmount?: number;
  discountNote?: string;
  adjustmentTotal?: number;
  activationStatus: 'pending' | 'activated';
  activationLink?: string;
  publicShowcaseConsent: boolean;
  parentDigestEnabled?: boolean;
  isDemo: boolean;
  origin?: RecordOrigin;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  batchId: string;
  date: string;
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  lateMinutes: number;
  reason?: string;
  origin?: RecordOrigin;
}

export interface TypingQuestion {
  id?: string;
  questionType: 'mcq' | 'short' | 'long';
  prompt: string;
  options?: Array<{ key: string; text: string }>;
  answerKey?: string | { correctKey?: string; expected?: string; acceptableAnswers?: string[]; rubric?: string };
  maxScore?: number;
  displayOrder?: number;
}

export interface TypingLesson {
  id: string;
  lessonNumber: number;
  language: LanguageCode;
  title: string;
  content: string;
  targetWpm: number;
  questionCount: number;
  questions?: TypingQuestion[];
}

export interface TypingSessionRecord {
  id: string;
  studentId: string;
  batchId: string;
  lessonNumber: number;
  language: LanguageCode;
  date: string;
  activeSeconds: number;
  tabFocusSeconds?: number;
  status: 'in_progress' | 'completed' | 'incomplete' | 'LOCKED_LATE_ARRIVAL';
  wpm: number;
  accuracy: number;
  errors: number;
  weakKeys?: string[];
  weakFingers?: string[];
  layoutConfusionCount?: number;
  origin?: RecordOrigin;
}

export interface DailyTestQuestion {
  id: string;
  prompt: string;
  options: { key: 'A' | 'B' | 'C' | 'D'; text: string }[];
  correctKey?: 'A' | 'B' | 'C' | 'D';
  moduleCode?: string;
}

export interface DailyTest {
  id: string;
  date: string;
  batchNumber: BatchNumber;
  batchId: string;
  targetAllBatches?: boolean;
  title: string;
  durationSeconds: number;
  status: 'published' | 'closed' | 'draft';
  answerKeyReleased?: boolean;
  questions: DailyTestQuestion[];
}

export interface DailyTestAttempt {
  id: string;
  testId: string;
  studentId: string;
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
  submittedAt?: string;
  scorePercent?: number;
  status: 'in_progress' | 'submitted' | 'expired';
  startedAt?: string;
  integrityFlagged?: boolean;
  integrityReason?: string;
  tabSwitchCount?: number;
  offlineSeconds?: number;
  offlineDropCount?: number;
  origin?: RecordOrigin;
}

export interface DiaryAttachment {
  id: string;
  mediaId?: string;
  url: string;
  fileName: string;
  fileSizeBytes?: number;
  uploadedAt: string;
  caption?: string;
}

export type DiarySelfRating = 'need_help' | 'practicing' | 'confident' | 'mastered';

export interface DiaryEntry {
  id: string;
  studentId: string;
  batchId: string;
  date: string;
  topic: string;
  summary: string;
  moduleName?: string;
  keyTakeaways?: string[];
  practiceMinutes?: number;
  selfRating?: DiarySelfRating;
  questionForInstructor?: string;
  imageUrl?: string;
  images?: DiaryAttachment[];
  submittedAt?: string;
  status: 'draft' | 'pending' | 'reviewed';
  feedback?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  origin?: RecordOrigin;
}

export interface FeePayment {
  id: string;
  studentId: string;
  amount: number;
  paidAt: string;
  method: 'cash' | 'bank_transfer' | 'jazzcash' | 'easypaisa';
  reference: string;
  receiptNumber: string;
  verificationNonce?: string;
  verificationHash?: string;
  installmentId?: string;
  installmentLabel?: string;
  recordedBy: string;
  notes?: string;
  reversedAt?: string;
  reversalReason?: string;
  reversedBy?: string;
  origin?: RecordOrigin;
}

export interface InstallmentRow {
  id: string;
  label: string;
  amount: number;
  dueDate: string;
  status: 'pending' | 'paid' | 'waived';
  paidAmount?: number;
  paidAt?: string;
}

export interface InstallmentPlan {
  id: string;
  studentId: string;
  grossFee: number;
  discountAmount: number;
  discountNote?: string;
  netPayable: number;
  presetType: '6_month_monthly' | '2_part_split' | '3_part_split' | 'custom';
  remindersActive: boolean;
  rows: InstallmentRow[];
  updatedAt: string;
  updatedBy: string;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  category: 'Lab Utilities' | 'Equipment & Maintenance' | 'Instructor & Staff' | 'Rent & Facility' | 'Stationery & Print' | 'Other';
  amount: number;
  date: string;
  method: 'cash' | 'bank_transfer' | 'jazzcash' | 'easypaisa';
  vendor: string;
  description?: string;
  receiptAttached?: boolean;
  recordedBy: string;
  voidedAt?: string;
  voidReason?: string;
}

export interface LearningResource {
  id: string;
  title: string;
  moduleName: string;
  resourceType: 'pdf' | 'workbook' | 'prompt_pack' | 'external_video';
  description: string;
  url: string;
  objectId?: string;
  batchScope: 'all' | BatchNumber;
  publishedAt: string;
}

export interface LectureArchiveEntry {
  id: string;
  date: string;
  batchScope: 'all' | BatchNumber;
  moduleCode: string;
  syllabusTopicId: string;
  title: string;
  instructorName: string;
  summary: string;
  externalVideoUrl: string;
  keyTakeaways: string[];
  revisionPrompt: string;
  attachedResourceIds: string[];
  watchedByStudentIds: string[];
  publishedAt: string;
}

export interface CheckpointRule {
  minTestPercent?: number;
  minTypingWpmEn?: number;
  minTypingWpmUr?: number;
  requirePortfolioDeliverable?: boolean;
  requireManualAdminSignOff?: boolean;
}

export interface SyllabusNode {
  id: string;
  order: number;
  moduleCode: string;
  moduleName: string;
  moduleNameUr: string;
  phaseLabel: string;
  title: string;
  subTopics: string[];
  estimatedDays: number;
  checkpointRule: CheckpointRule;
  completedBatchIds: string[];
  signedOffStudentIds: string[];
  archived?: boolean;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  scope: 'academy' | 'batch';
  batchNumber?: BatchNumber;
  category?: 'General' | 'Holidays' | 'Schedule' | 'Tests/Events';
  pinned?: boolean;
  publishAt: string;
}

export type PortfolioCategory =
  | 'Web Development'
  | 'Graphic Design'
  | 'Video Editing'
  | 'MS Office'
  | 'AI & Apps'
  | 'Social Media'
  | 'Other';

export interface PortfolioProject {
  id: string;
  studentId: string;
  title: string;
  description: string;
  skills: string[];
  category?: PortfolioCategory;
  mediaType?: 'photo' | 'video' | 'link';
  createdAt?: string;
  imageUrl: string;
  imageMediaId?: string;
  externalVideoUrl?: string;
  liveUrl?: string;
  visibility: 'private' | 'public';
  origin?: RecordOrigin;
}

export interface AdmissionInquiry {
  id: string;
  referenceCode: string;
  fullName: string;
  fatherName: string;
  phone: string;
  fatherPhone: string;
  gender: 'female' | 'male';
  email?: string;
  preferredBatch: BatchNumber;
  courseTrack: string;
  qualification: string;
  message: string;
  createdAt: string;
  status?: 'new' | 'contacted' | 'enrolled' | 'archived';
}

export interface StudentAdminNote {
  id: string;
  studentId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  origin: 'admin_manual';
}

export interface StudentAwardBadge {
  id: string;
  studentId: string;
  title: string;
  badgeType: 'student_of_week' | 'student_of_month' | 'typing_star' | 'attendance_excellence' | 'milestone_level' | 'custom';
  description: string;
  awardedAt: string;
  awardedBy: string;
  origin: 'admin_manual' | 'system_generated';
}

export interface CertificateRecord {
  id: string;
  studentId: string;
  studentName: string;
  fatherName?: string;
  studentCode: string;
  certificateNumber: string;
  verificationNonce?: string;
  credentialTitle: string;
  batchLabel: string;
  issuedAt: string;
  issuedBy: string;
  metricsSummary?: string;
  status: 'valid' | 'revoked';
  origin: 'admin_manual' | 'system_generated';
}

export interface ParentMagicToken {
  id: string;
  token: string;
  studentId: string;
  createdAt: string;
  expiresAt: string;
  createdBy: string;
  revoked?: boolean;
}

export interface HallOfFameEntry {
  id: string;
  cycleType: 'week' | 'month';
  cycleLabel: string;
  studentId: string;
  studentName: string;
  batchLabel: string;
  compositeScore: number;
  highlightSummary: string;
  archivedAt: string;
}

export interface SpotlightOverride {
  weekStudentId?: string;
  weekStudentIds?: string[];
  weekNote?: string;
  monthStudentId?: string;
  monthStudentIds?: string[];
  monthNote?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface MinimumWpmConfig {
  enMinWpm: number;
  urMinWpm: number;
  minAccuracy: number;
  weeklyTestThreshold: number;
  monthlyTestThreshold: number;
}

export interface BatchAdminAssignment {
  id: string;
  name: string;
  email: string;
  batchNumber: BatchNumber;
  batchId: string;
  status: 'active' | 'disabled';
  lastResetToken?: string;
  lastResetExpiresAt?: string;
}

export interface AuditLogEvent {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: Role;
  action: string;
  entityType: string;
  entityId: string;
  reason?: string;
}

export interface HolidayRecord {
  id: string;
  date: string;
  title: string;
  description: string;
}

export interface AuthUserSession {
  role: Role;
  userId: string;
  displayName: string;
  email: string;
  studentId?: string;
  assignedBatchId: string | null;
  assignedBatchNumber: BatchNumber | null;
}


