import {
  BATCHES,
  RANKING_WEIGHTS,
  buildWhatsAppReportDraftUrl,
  calculateLateMinutes,
  calculateUnifiedOverallScore,
  canAdminAccessBatch,
  formatPKR,
  type BatchNumber,
  type Role,
} from './domain';
import type {
  AttendanceRecord,
  DailyTest,
  DailyTestAttempt,
  DiaryEntry,
  FeePayment,
  HolidayRecord,
  InstallmentPlan,
  InstallmentRow,
  LearningResource,
  MinimumWpmConfig,
  ParentMagicToken,
  PortfolioProject,
  SpotlightOverride,
  StudentRecord,
  SyllabusNode,
  TypingSessionRecord,
} from '../types/academy';

export interface StudentCompositeEvaluation {
  studentId: string;
  compositeScore: number;
  englishTypingScore: number;
  urduTypingScore: number;
  unifiedTypingScore: number;
  avgEnWpm: number;
  avgUrWpm: number;
  avgTypingAccuracy: number;
  dailyTestAverage: number;
  diaryCompletionRate: number;
  attendanceConsistency: number;
  punctualityScore: number;
  presentDays: number;
  absentDays: number;
  leaveDays: number;
  eligibleInstructionalDays: number;
  totalLateMinutes: number;
  validDiaryCount: number;
  completedTypingCount: number;
  integrityViolationsCount: number;
}

export function isInstructionalWeekday(dateStr: string, holidayDates: Set<string>): boolean {
  if (!dateStr || holidayDates.has(dateStr)) return false;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return false;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const day = dt.getUTCDay(); // 0=Sun, 6=Sat
  return day !== 0 && day !== 6;
}

export function evaluateStudentCompositeMetrics(params: {
  student: StudentRecord;
  attendance: AttendanceRecord[];
  typingSessions: TypingSessionRecord[];
  testAttempts: DailyTestAttempt[];
  diaryEntries: DiaryEntry[];
  holidays: HolidayRecord[];
  wpmConfig?: MinimumWpmConfig;
}): StudentCompositeEvaluation {
  const { student, attendance, typingSessions, testAttempts, diaryEntries, holidays, wpmConfig } = params;
  const enTarget = wpmConfig?.enMinWpm ?? 40;
  const urTarget = wpmConfig?.urMinWpm ?? 30;
  const holidayDates = new Set(holidays.map((h) => h.date));

  // Scope records to >= student.admissionDate and exclude holidays/weekends
  const stuAtt = attendance.filter(
    (a) =>
      a.studentId === student.id &&
      a.date >= student.admissionDate &&
      a.status !== 'holiday' &&
      !holidayDates.has(a.date)
  );
  const presentDays = stuAtt.filter((a) => a.status === 'present').length;
  const absentDays = stuAtt.filter((a) => a.status === 'absent').length;
  const leaveDays = stuAtt.filter((a) => a.status === 'leave').length;
  const totalLateMinutes = stuAtt.reduce((sum, a) => sum + (a.status === 'present' ? a.lateMinutes : 0), 0);

  // Exclude approved leaves from negative denominator; fallback cleanly if brand-new student has 0 logged days yet
  const recordedEvaluatedDays = presentDays + absentDays;
  const eligibleInstructionalDays = Math.max(recordedEvaluatedDays, 1);

  let attendanceConsistency = 100;
  if (recordedEvaluatedDays > 0) {
    const rawRatio = (presentDays / recordedEvaluatedDays) * 100;
    // Direct negative weighting (-8 pts per unexcused absence) as required by spec
    attendanceConsistency = Math.max(0, Math.min(100, Math.round((rawRatio - absentDays * 8) * 100) / 100));
  }

  // Punctuality: deduct proportionally for late minutes relative to present days
  const punctualityScore =
    presentDays > 0
      ? Math.max(0, Math.min(100, Math.round((100 - (totalLateMinutes / presentDays) * 3.5) * 100) / 100))
      : stuAtt.length === 0
      ? 100
      : 0;

  // Typing sessions (EN & UR) scoped >= admissionDate
  const stuTyping = typingSessions.filter((t) => t.studentId === student.id && t.date >= student.admissionDate);
  const enSessions = stuTyping.filter((t) => t.language === 'en' && t.status !== 'LOCKED_LATE_ARRIVAL');
  const urSessions = stuTyping.filter((t) => t.language === 'ur' && t.status !== 'LOCKED_LATE_ARRIVAL');

  const calcLangScore = (sessions: TypingSessionRecord[], targetWpm: number) => {
    if (sessions.length === 0) return { score: 0, avgWpm: 0, avgAcc: 0 };
    const avgWpm = Math.round(sessions.reduce((s, r) => s + r.wpm, 0) / sessions.length);
    const avgAcc = Math.round(sessions.reduce((s, r) => s + r.accuracy, 0) / sessions.length);
    const completionRatio =
      sessions.filter((r) => r.activeSeconds >= 720 && r.status === 'completed').length / sessions.length;
    const wpmFactor = Math.min(1, avgWpm / Math.max(10, targetWpm));
    const accFactor = Math.min(1, avgAcc / 100);
    // Completion factor weighs 35% of the language score, WPM+Accuracy weigh 65%
    const score = Math.round((wpmFactor * accFactor * 65 + completionRatio * 35) * 100) / 100;
    return { score: Math.min(100, score), avgWpm, avgAcc };
  };

  const enCalc = calcLangScore(enSessions, enTarget);
  const urCalc = calcLangScore(urSessions, urTarget);
  const unifiedTypingScore =
    enSessions.length > 0 && urSessions.length > 0
      ? Math.round(((enCalc.score + urCalc.score) / 2) * 100) / 100
      : Math.round((enSessions.length > 0 ? enCalc.score : urCalc.score) * 100) / 100;

  const avgTypingAccuracy =
    enSessions.length + urSessions.length > 0
      ? Math.round(
          ([...enSessions, ...urSessions].reduce((s, r) => s + r.accuracy, 0) /
            (enSessions.length + urSessions.length)) *
            10
        ) / 10
      : 0;

  // Daily Test average: exclude integrity-flagged attempts from credit, count violations
  const stuAttempts = testAttempts.filter((a) => a.studentId === student.id && a.status === 'submitted');
  const integrityViolationsCount = stuAttempts.filter((a) => a.integrityFlagged).length;
  const cleanAttempts = stuAttempts.filter((a) => !a.integrityFlagged && typeof a.scorePercent === 'number');
  const dailyTestAverage =
    cleanAttempts.length > 0
      ? Math.round(
          (cleanAttempts.reduce((s, a) => s + (a.scorePercent ?? 0), 0) / cleanAttempts.length) * 100
        ) / 100
      : 0;

  // Diary completion rate: valid non-draft diary uploads vs present instructional days (zero backlog on Absent/Leave!)
  const validDiaryEntries = diaryEntries.filter(
    (d) =>
      d.studentId === student.id &&
      d.date >= student.admissionDate &&
      d.status !== 'draft' &&
      !holidayDates.has(d.date)
  );
  const validDiaryCount = validDiaryEntries.length;
  const diaryDenominator = Math.max(presentDays, validDiaryCount, 1);
  const diaryCompletionRate =
    presentDays === 0 && validDiaryCount === 0
      ? 0
      : Math.min(100, Math.round((validDiaryCount / diaryDenominator) * 10000) / 100);

  const compositeScore = calculateUnifiedOverallScore({
    englishTypingScore: enSessions.length > 0 ? enCalc.score : unifiedTypingScore,
    urduTypingScore: urSessions.length > 0 ? urCalc.score : unifiedTypingScore,
    dailyTestScore: dailyTestAverage,
    diaryScore: diaryCompletionRate,
    attendanceScore: attendanceConsistency,
    punctualityScore,
  });

  return {
    studentId: student.id,
    compositeScore,
    englishTypingScore: enCalc.score,
    urduTypingScore: urCalc.score,
    unifiedTypingScore,
    avgEnWpm: enCalc.avgWpm,
    avgUrWpm: urCalc.avgWpm,
    avgTypingAccuracy,
    dailyTestAverage,
    diaryCompletionRate,
    attendanceConsistency,
    punctualityScore,
    presentDays,
    absentDays,
    leaveDays,
    eligibleInstructionalDays,
    totalLateMinutes,
    validDiaryCount,
    completedTypingCount: stuTyping.filter((t) => t.status === 'completed' && t.activeSeconds >= 720).length,
    integrityViolationsCount,
  };
}

export function compareEvaluationsWithTieBreaker(
  a: StudentCompositeEvaluation,
  b: StudentCompositeEvaluation
): number {
  if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
  if (a.totalLateMinutes !== b.totalLateMinutes) return a.totalLateMinutes - b.totalLateMinutes;
  if (b.avgTypingAccuracy !== a.avgTypingAccuracy) return b.avgTypingAccuracy - a.avgTypingAccuracy;
  return b.validDiaryCount - a.validDiaryCount;
}

export type MasteryTierName = 'Foundation' | 'Bronze' | 'Silver' | 'Gold' | 'Platinum';

export interface RoleBadgeStatus {
  id: 'punctuality_pro' | 'typing_champion' | 'diary_devotee' | 'test_topper' | 'all_rounder_star';
  title: string;
  criteria: string;
  unlocked: boolean;
  progressPercent: number;
  icon: string;
}

export interface MasteryEvaluation {
  tier: MasteryTierName;
  nextTier: MasteryTierName | null;
  progressToNextTier: number;
  actionableTip: string;
  roleBadges: RoleBadgeStatus[];
}

export function evaluateMasteryTierAndRoles(evalMetrics: StudentCompositeEvaluation): MasteryEvaluation {
  const {
    compositeScore,
    attendanceConsistency,
    diaryCompletionRate,
    dailyTestAverage,
    unifiedTypingScore,
    avgTypingAccuracy,
    totalLateMinutes,
    completedTypingCount,
    validDiaryCount,
    integrityViolationsCount,
    presentDays,
  } = evalMetrics;

  const meetsPlatinum =
    compositeScore >= 96 &&
    attendanceConsistency >= 98 &&
    totalLateMinutes <= 5 &&
    diaryCompletionRate >= 95 &&
    dailyTestAverage >= 94 &&
    unifiedTypingScore >= 90;

  const meetsGold =
    compositeScore >= 90 &&
    attendanceConsistency >= 92 &&
    diaryCompletionRate >= 90 &&
    dailyTestAverage >= 88 &&
    unifiedTypingScore >= 80;

  const meetsSilver =
    compositeScore >= 80 &&
    attendanceConsistency >= 85 &&
    diaryCompletionRate >= 80 &&
    dailyTestAverage >= 80 &&
    unifiedTypingScore >= 65;

  const meetsBronze =
    compositeScore >= 70 &&
    attendanceConsistency >= 75 &&
    diaryCompletionRate >= 70 &&
    dailyTestAverage >= 70 &&
    completedTypingCount >= 1;

  let tier: MasteryTierName = 'Foundation';
  let nextTier: MasteryTierName | null = 'Bronze';
  let targetScore = 70;
  if (meetsPlatinum) {
    tier = 'Platinum';
    nextTier = null;
    targetScore = 100;
  } else if (meetsGold) {
    tier = 'Gold';
    nextTier = 'Platinum';
    targetScore = 96;
  } else if (meetsSilver) {
    tier = 'Silver';
    nextTier = 'Gold';
    targetScore = 90;
  } else if (meetsBronze) {
    tier = 'Bronze';
    nextTier = 'Silver';
    targetScore = 80;
  }

  const progressToNextTier = nextTier ? Math.min(99, Math.round((compositeScore / targetScore) * 100)) : 100;

  // Identify weakest pillar for actionable tip
  const pillars = [
    { name: 'Attendance & Punctuality', val: (attendanceConsistency + evalMetrics.punctualityScore) / 2 },
    { name: 'Bilingual Typing', val: unifiedTypingScore },
    { name: 'Daily Tests', val: dailyTestAverage },
    { name: 'Daily Diary', val: diaryCompletionRate },
  ].sort((a, b) => a.val - b.val);

  const actionableTip = nextTier
    ? `Improve ${pillars[0].name} (currently ${Math.round(pillars[0].val)}%) to unlock ${nextTier} Mastery Tier.`
    : 'Elite Platinum Mastery achieved across all four pillars!';

  const punctualityPro = attendanceConsistency >= 98 && presentDays >= 1 && totalLateMinutes <= 5;
  const typingChampion = completedTypingCount >= 2 && avgTypingAccuracy >= 95 && unifiedTypingScore >= 75;
  const diaryDevotee = validDiaryCount >= 1 && diaryCompletionRate >= 85;
  const testTopper = dailyTestAverage >= 90 && integrityViolationsCount === 0;
  const allRounderStar = punctualityPro && typingChampion && diaryDevotee && testTopper;

  const roleBadges: RoleBadgeStatus[] = [
    {
      id: 'punctuality_pro',
      title: 'Punctuality Pro',
      criteria: '100% attendance consistency & ≤ 5 late minutes',
      unlocked: punctualityPro,
      progressPercent: Math.min(100, Math.round((attendanceConsistency * 0.7) + (totalLateMinutes <= 5 ? 30 : Math.max(0, 30 - totalLateMinutes)))),
      icon: 'schedule',
    },
    {
      id: 'typing_champion',
      title: 'Typing Champion',
      criteria: '12m+ bilingual sessions with ≥ 95% accuracy',
      unlocked: typingChampion,
      progressPercent: Math.min(100, Math.round((avgTypingAccuracy / 95) * 70 + (completedTypingCount >= 2 ? 30 : completedTypingCount * 15))),
      icon: 'keyboard',
    },
    {
      id: 'diary_devotee',
      title: 'Diary Devotee',
      criteria: 'Verified daily lecture note photo & summary streak (≥ 85%)',
      unlocked: diaryDevotee,
      progressPercent: Math.min(100, Math.round(diaryCompletionRate)),
      icon: 'menu_book',
    },
    {
      id: 'test_topper',
      title: 'Test Topper',
      criteria: '≥ 90% Daily Test average with zero integrity flags',
      unlocked: testTopper,
      progressPercent: integrityViolationsCount > 0 ? Math.min(40, Math.round(dailyTestAverage / 2)) : Math.min(100, Math.round((dailyTestAverage / 90) * 100)),
      icon: 'quiz',
    },
    {
      id: 'all_rounder_star',
      title: 'All-Rounder Star',
      criteria: 'Hold all four Performance Role badges simultaneously',
      unlocked: allRounderStar,
      progressPercent: [punctualityPro, typingChampion, diaryDevotee, testTopper].filter(Boolean).length * 25,
      icon: 'stars',
    },
  ];

  return {
    tier,
    nextTier,
    progressToNextTier,
    actionableTip,
    roleBadges,
  };
}

export interface TypingMilestoneLevel {
  level: number;
  title: string;
  requiredLessons: number;
  unlocked: boolean;
  progressLessons: number;
}

const MILESTONE_LEVEL_NAMES = ['Foundation', 'Fluency', 'Intermediate', 'Advanced', 'Mastery'];

export function evaluateTypingMilestones(completedValidSessionsCount: number): {
  currentLevel: number;
  milestones: TypingMilestoneLevel[];
} {
  const milestones: TypingMilestoneLevel[] = MILESTONE_LEVEL_NAMES.map((label, idx) => {
    const level = idx + 1;
    const requiredLessons = level * 10;
    return {
      level,
      title: `Typing Level ${level} – ${label}`,
      requiredLessons,
      unlocked: completedValidSessionsCount >= requiredLessons,
      progressLessons: Math.min(requiredLessons, completedValidSessionsCount),
    };
  });
  const currentLevel = milestones.filter((m) => m.unlocked).length;
  return { currentLevel, milestones };
}

export function checkTypingSlotStartEligibility(remainingSlotSeconds: number): {
  allowed: boolean;
  status: 'ACTIVE' | 'LOCKED_LATE_ARRIVAL';
  reason: string;
} {
  if (remainingSlotSeconds < 720) {
    return {
      allowed: false,
      status: 'LOCKED_LATE_ARRIVAL',
      reason:
        'Less than 12 minutes remain in the 20-minute batch typing slot. Today’s active typing session is locked (LOCKED_LATE_ARRIVAL).',
    };
  }
  return {
    allowed: true,
    status: 'ACTIVE',
    reason: 'Inside valid 20-minute slot with >= 12 minutes remaining.',
  };
}

export function evaluateTestIntegrity(params: {
  tabSwitchCount: number;
  offlineSeconds: number;
  offlineDropCount: number;
}): { integrityFlagged: boolean; integrityReason?: string } {
  const { tabSwitchCount, offlineSeconds, offlineDropCount } = params;
  if (tabSwitchCount > 0) {
    return {
      integrityFlagged: true,
      integrityReason: `Tab switch / focus loss detected (${tabSwitchCount}x) during Daily Test.`,
    };
  }
  if (offlineDropCount > 2 || offlineSeconds > 30) {
    return {
      integrityFlagged: true,
      integrityReason: `Exceeded offline grace allowance (${offlineDropCount} drops, ${offlineSeconds}s > 30s max).`,
    };
  }
  return { integrityFlagged: false };
}

export function deterministicShuffleForBatch<T>(items: T[], seedStr: string): T[] {
  const copy = [...items];
  let seed = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const nextRand = () => {
    seed += 0x6d2b79f5;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateVerificationNonce(): string {
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export interface PredictiveRiskAssessment {
  studentId: string;
  riskScore: number; // 0..100
  tier: 'low' | 'moderate' | 'high';
  drivers: string[];
}

export function calculatePredictiveRisk(params: {
  student: StudentRecord;
  attendance: AttendanceRecord[];
  typingSessions: TypingSessionRecord[];
  testAttempts: DailyTestAttempt[];
  wpmConfig?: MinimumWpmConfig;
}): PredictiveRiskAssessment {
  const { student, attendance, typingSessions, testAttempts, wpmConfig } = params;
  const enMin = wpmConfig?.enMinWpm ?? 30;
  let score = 8;
  const drivers: string[] = [];

  const stuAtt = attendance
    .filter((a) => a.studentId === student.id && a.date >= student.admissionDate)
    .sort((a, b) => b.date.localeCompare(a.date));

  const absences = stuAtt.filter((a) => a.status === 'absent').length;
  let consecutiveAbsences = 0;
  for (const a of stuAtt) {
    if (a.status === 'absent') consecutiveAbsences += 1;
    else break;
  }
  if (consecutiveAbsences >= 2) {
    score += 32;
    drivers.push(`${consecutiveAbsences} consecutive absences in Batch ${student.batchNumber}`);
  } else if (absences >= 1) {
    score += 18;
    drivers.push(`${absences} unexcused absence logged`);
  }

  const totalLate = stuAtt.reduce((s, a) => s + (a.status === 'present' ? a.lateMinutes : 0), 0);
  if (totalLate >= 20) {
    score += 18;
    drivers.push(`High cumulative late minutes (${totalLate}m)`);
  } else if (totalLate >= 10) {
    score += 8;
    drivers.push(`Rising arrival tardiness (${totalLate}m total)`);
  }

  const stuTyping = typingSessions
    .filter((t) => t.studentId === student.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const incompleteTyping = stuTyping.filter((t) => t.status !== 'completed' || t.activeSeconds < 720).length;
  if (incompleteTyping > 0) {
    score += Math.min(20, incompleteTyping * 10);
    drivers.push(`${incompleteTyping} typing session(s) under 12m compulsory active rule`);
  }
  if (stuTyping.length >= 2) {
    const latest = stuTyping[0];
    const oldest = stuTyping[stuTyping.length - 1];
    if (latest.wpm < oldest.wpm - 5) {
      score += 15;
      drivers.push(`Typing WPM dropped from ${oldest.wpm} to ${latest.wpm} WPM`);
    }
    if (latest.language === 'en' && latest.wpm < enMin) {
      score += 10;
      drivers.push(`English speed (${latest.wpm} WPM) below ${enMin} WPM benchmark`);
    }
  } else if (stuTyping.length === 0) {
    score += 16;
    drivers.push('No verified typing telemetry logged yet');
  }

  const stuTests = testAttempts.filter((a) => a.studentId === student.id && a.status === 'submitted');
  const flagged = stuTests.filter((a) => a.integrityFlagged).length;
  if (flagged > 0) {
    score += 24;
    drivers.push(`${flagged} Daily Test anti-cheating integrity flag(s)`);
  }
  const lowTests = stuTests.filter((a) => (a.scorePercent ?? 100) < 70).length;
  if (lowTests > 0) {
    score += 16;
    drivers.push(`${lowTests} Daily Test score below 70% threshold`);
  }

  const riskScore = Math.max(0, Math.min(100, Math.round(score)));
  const tier: PredictiveRiskAssessment['tier'] =
    riskScore >= 65 ? 'high' : riskScore >= 35 ? 'moderate' : 'low';

  if (drivers.length === 0) {
    drivers.push('Consistent attendance, 12m+ typing streaks, and clean test scores');
  }

  return { studentId: student.id, riskScore, tier, drivers };
}

export interface CoachingRecommendation {
  id: string;
  category: 'typing' | 'curriculum' | 'punctuality';
  title: string;
  description: string;
  resourceId?: string;
  resourceTitle?: string;
  targetRoute: string;
}

export function generateProactiveCoaching(params: {
  student: StudentRecord;
  typingSessions: TypingSessionRecord[];
  testAttempts: DailyTestAttempt[];
  resources: LearningResource[];
}): CoachingRecommendation[] {
  const { student, typingSessions, testAttempts, resources } = params;
  const recs: CoachingRecommendation[] = [];

  const stuTyping = typingSessions.filter((t) => t.studentId === student.id);
  const weakKeys = Array.from(new Set(stuTyping.flatMap((t) => t.weakKeys ?? []))).slice(0, 4);
  const weakFingers = Array.from(new Set(stuTyping.flatMap((t) => t.weakFingers ?? []))).slice(0, 2);

  if (weakKeys.length > 0 || weakFingers.length > 0) {
    recs.push({
      id: 'coach-weak-keys',
      category: 'typing',
      title: `Remedial Drill: ${weakFingers.join(' & ') || 'Home-Row Precision'}`,
      description: `Focus 10 minutes on keys [${weakKeys.join(', ') || 'A S D F'}] during Revision to lift bilingual accuracy above 97%.`,
      targetRoute: '/student/daily-typing',
    });
  } else {
    recs.push({
      id: 'coach-ur-rhythm',
      category: 'typing',
      title: 'Maintain Alternating EN/UR 12-Minute Rhythm',
      description: 'Keep steady hand posture across English QWERTY and Urdu Phonetic home-row transitions to hit your next 10-lesson certificate.',
      targetRoute: '/student/daily-typing',
    });
  }

  const stuTests = testAttempts.filter((a) => a.studentId === student.id && a.status === 'submitted');
  const lowestAttempt = [...stuTests].sort((a, b) => (a.scorePercent ?? 100) - (b.scorePercent ?? 100))[0];
  const matchingRes =
    resources.find((r) => r.batchScope === 'all' || r.batchScope === student.batchNumber) ?? resources[0];

  if (lowestAttempt && (lowestAttempt.scorePercent ?? 100) < 85 && matchingRes) {
    recs.push({
      id: 'coach-test-review',
      category: 'curriculum',
      title: `Review Study Resource: ${matchingRes.title}`,
      description: `Recent test score (${lowestAttempt.scorePercent}%) shows room for formula revision. Open this handout in Sources before today’s Daily Test.`,
      resourceId: matchingRes.id,
      resourceTitle: matchingRes.title,
      targetRoute: '/student/learning',
    });
  } else if (matchingRes) {
    recs.push({
      id: 'coach-advance-resource',
      category: 'curriculum',
      title: `Next Recommended Guide: ${matchingRes.title}`,
      description: 'Practice the workbook exercises after lecture notes upload to prepare for your upcoming module checkpoint.',
      resourceId: matchingRes.id,
      resourceTitle: matchingRes.title,
      targetRoute: '/student/learning',
    });
  }

  return recs;
}

export type ChatOpsActionProposal =
  | {
      kind: 'attendance';
      studentId: string;
      studentName: string;
      fatherName: string;
      batchNumber: BatchNumber;
      batchId: string;
      status: 'present' | 'absent' | 'leave';
      checkIn?: string;
      lateMinutes: number;
      date: string;
      summary: string;
    }
  | {
      kind: 'fee_payment';
      studentId: string;
      studentName: string;
      fatherName: string;
      batchNumber: BatchNumber;
      amount: number;
      paidAt: string;
      installmentLabel: string;
      method: FeePayment['method'];
      summary: string;
    }
  | {
      kind: 'announcement';
      batchNumber: BatchNumber;
      title: string;
      body: string;
      summary: string;
    };

export interface ChatOpsParseResult {
  type: 'query_answer' | 'needs_disambiguation' | 'proposal' | 'error';
  message: string;
  candidates?: StudentRecord[];
  originalCommand?: string;
  proposal?: ChatOpsActionProposal;
}

export function parseAdminChatOpsCommand(params: {
  command: string;
  selectedStudentId?: string;
  actorRole: Role;
  assignedBatchId: string | null;
  students: StudentRecord[];
  payments: FeePayment[];
  attendance: AttendanceRecord[];
  todayStr: string;
}): ChatOpsParseResult {
  const { command, selectedStudentId, actorRole, assignedBatchId, students, payments, attendance, todayStr } = params;
  const trimmed = command.trim();
  const lower = trimmed.toLowerCase();

  if (!trimmed) {
    return { type: 'error', message: 'Enter an operational command (for example: "Mark Hira Present at 10:04 AM").' };
  }

  const scopedStudents = students.filter((s) => canAdminAccessBatch(actorRole, assignedBatchId, s.batchId));

  // Query: Who was absent today?
  if (lower.includes('absent') && (lower.includes('who') || lower.includes('show') || lower.includes('list'))) {
    const absentToday = attendance.filter(
      (a) =>
        a.date === todayStr &&
        a.status === 'absent' &&
        scopedStudents.some((s) => s.id === a.studentId)
    );
    if (absentToday.length === 0) {
      return { type: 'query_answer', message: `Zero students marked Absent today (${todayStr}) within your authorized scope.` };
    }
    const names = absentToday.map((a) => {
      const stu = scopedStudents.find((s) => s.id === a.studentId);
      return stu ? `${stu.fullName} (Batch ${stu.batchNumber})` : a.studentId;
    });
    return {
      type: 'query_answer',
      message: `Absent today (${todayStr}): ${names.join(', ')}.`,
    };
  }

  // Query: Show pending fees for Batch X
  if (lower.includes('pending fee') || lower.includes('pending fees') || lower.includes('due fee')) {
    const batchMatch = lower.match(/batch\s*(\d)/);
    const targetBatchNum = batchMatch ? (Number(batchMatch[1]) as BatchNumber) : null;
    if (targetBatchNum && !canAdminAccessBatch(actorRole, assignedBatchId, `batch-${targetBatchNum}`)) {
      return {
        type: 'error',
        message: `RBAC Blocked: You are only authorized to inspect your assigned batch, not Batch ${targetBatchNum}.`,
      };
    }
    const targetStudents = scopedStudents.filter(
      (s) => s.status === 'active' && (!targetBatchNum || s.batchNumber === targetBatchNum)
    );
    const lines = targetStudents
      .map((s) => {
        const paid = payments
          .filter((p) => p.studentId === s.id && !p.reversedAt)
          .reduce((sum, p) => sum + p.amount, 0);
        const bal = Math.max(0, s.totalFee - paid);
        return { name: s.fullName, batch: s.batchNumber, bal };
      })
      .filter((x) => x.bal > 0);
    if (lines.length === 0) {
      return { type: 'query_answer', message: 'All active students in the selected batch have zero remaining balance.' };
    }
    return {
      type: 'query_answer',
      message: `Pending Balances: ${lines.map((l) => `${l.name} (Batch ${l.batch}: ${formatPKR(l.bal)})`).join(' • ')}`,
    };
  }

  // Draft notice / announcement
  if (lower.startsWith('draft notice') || lower.startsWith('post notice') || lower.startsWith('announce')) {
    const batchMatch = lower.match(/batch\s*(\d)/);
    const batchNum = (batchMatch ? Number(batchMatch[1]) : 1) as BatchNumber;
    if (!canAdminAccessBatch(actorRole, assignedBatchId, `batch-${batchNum}`)) {
      return {
        type: 'error',
        message: `RBAC Blocked: Batch Admins cannot post notices to Batch ${batchNum}.`,
      };
    }
    const colonIdx = trimmed.indexOf(':');
    const body = colonIdx >= 0 ? trimmed.slice(colonIdx + 1).trim() : trimmed;
    return {
      type: 'proposal',
      message: `Ready to publish notice to Batch ${batchNum}. Please review and confirm:`,
      proposal: {
        kind: 'announcement',
        batchNumber: batchNum,
        title: `Batch ${batchNum} Official Notice`,
        body: body || 'Scheduled batch update from Academy Administration.',
        summary: `Publish notice to Batch ${batchNum}: "${body || 'Scheduled batch update'}"`,
      },
    };
  }

  // Helper to resolve student by name
  const resolveStudent = (queryText: string): { student?: StudentRecord; ambiguous?: StudentRecord[] } => {
    if (selectedStudentId) {
      const exact = scopedStudents.find((s) => s.id === selectedStudentId);
      if (exact) return { student: exact };
    }
    const matches = scopedStudents.filter((s) => {
      const parts = s.fullName.toLowerCase().replace('(demo)', '').trim().split(/\s+/);
      return parts.some((p) => p.length >= 3 && queryText.includes(p)) || queryText.includes(s.studentCode.toLowerCase());
    });
    if (matches.length === 1) return { student: matches[0] };
    if (matches.length > 1) return { ambiguous: matches };

    // Check if they mentioned a student outside their batch scope!
    const outOfScope = students.find((s) => {
      const parts = s.fullName.toLowerCase().replace('(demo)', '').trim().split(/\s+/);
      return parts.some((p) => p.length >= 3 && queryText.includes(p));
    });
    if (outOfScope) {
      return { student: undefined, ambiguous: [] }; // signals permission/scope miss
    }
    return {};
  };

  // Mutation: Fee Payment ("Add fee 5000 for Hira" / "Record installment payment of 5000 for Hamza for Month 3")
  if (lower.includes('fee') || lower.includes('installment') || lower.includes('payment')) {
    const amountMatch = trimmed.match(/(?:rs\.?|pkr|\$)?\s*(\d{3,6})/i);
    const amount = amountMatch ? Number(amountMatch[1]) : 0;
    if (!amount || amount <= 0) {
      return { type: 'error', message: 'Please specify a valid PKR amount (e.g., "Add fee 5000 for Hira").' };
    }
    const resolved = resolveStudent(lower);
    if (resolved.ambiguous && resolved.ambiguous.length > 1) {
      return {
        type: 'needs_disambiguation',
        message: 'Multiple matching students found. Please select the exact student:',
        candidates: resolved.ambiguous,
        originalCommand: trimmed,
      };
    }
    if (!resolved.student) {
      return {
        type: 'error',
        message: 'Could not resolve an authorized student matching that name in your batch scope.',
      };
    }
    const monthMatch = trimmed.match(/(?:for\s+)?(month\s*\d+|installment\s*\d+)/i);
    const installmentLabel = monthMatch ? monthMatch[1] : 'Manual Fee Entry (ChatOps)';
    return {
      type: 'proposal',
      message: `Prepared fee payment entry for ${resolved.student.fullName}. Confirm to save & generate QR receipt:`,
      proposal: {
        kind: 'fee_payment',
        studentId: resolved.student.id,
        studentName: resolved.student.fullName,
        fatherName: resolved.student.fatherName,
        batchNumber: resolved.student.batchNumber,
        amount,
        paidAt: todayStr,
        installmentLabel,
        method: 'cash',
        summary: `Record ${formatPKR(amount)} (${installmentLabel}) for ${resolved.student.fullName} (Batch ${resolved.student.batchNumber})`,
      },
    };
  }

  // Mutation: Attendance ("Mark Hira Present at 10:04 AM" / "Mark Bilal on Leave today")
  if (lower.includes('mark') || lower.includes('attendance') || lower.includes('present') || lower.includes('leave') || lower.includes('absent')) {
    const resolved = resolveStudent(lower);
    if (resolved.ambiguous && resolved.ambiguous.length > 1) {
      return {
        type: 'needs_disambiguation',
        message: 'Multiple matching students found. Choose the exact student:',
        candidates: resolved.ambiguous,
        originalCommand: trimmed,
      };
    }
    if (!resolved.student) {
      return {
        type: 'error',
        message: 'Could not find that student within your authorized batch scope.',
      };
    }
    const status: 'present' | 'absent' | 'leave' = lower.includes('leave')
      ? 'leave'
      : lower.includes('absent')
      ? 'absent'
      : 'present';

    let checkIn: string | undefined;
    const timeMatch = lower.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i);
    if (timeMatch && status === 'present') {
      let hr = Number(timeMatch[1]);
      const min = Number(timeMatch[2]);
      const ampm = timeMatch[3]?.toLowerCase();
      if (ampm === 'pm' && hr < 12) hr += 12;
      if (ampm === 'am' && hr === 12) hr = 0;
      checkIn = `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    } else if (status === 'present') {
      const b = BATCHES.find((x) => x.batchNumber === resolved.student!.batchNumber) ?? BATCHES[0];
      checkIn = b.startTime;
    }

    const batchDef = BATCHES.find((b) => b.batchNumber === resolved.student!.batchNumber) ?? BATCHES[0];
    const lateMinutes = status === 'present' && checkIn ? calculateLateMinutes(batchDef.startTime, checkIn) : 0;

    return {
      type: 'proposal',
      message: `Prepared attendance update for ${resolved.student.fullName}. Confirm to commit:`,
      proposal: {
        kind: 'attendance',
        studentId: resolved.student.id,
        studentName: resolved.student.fullName,
        fatherName: resolved.student.fatherName,
        batchNumber: resolved.student.batchNumber,
        batchId: resolved.student.batchId,
        status,
        checkIn,
        lateMinutes,
        date: todayStr,
        summary: `Mark ${resolved.student.fullName} as ${status.toUpperCase()} on ${todayStr}${
          checkIn ? ` at ${checkIn} (${lateMinutes}m late)` : ''
        }`,
      },
    };
  }

  return {
    type: 'error',
    message:
      'Command not recognized. Try: "Mark Hira Present at 10:04 AM", "Add fee 5000 for Hira", "Who was absent today?", or "Show pending fees for Batch 1".',
  };
}

export interface MorningDigest {
  dateStr: string;
  isInstructionalDay: boolean;
  skipReason?: string;
  overdueBalancesCount: number;
  totalReceivablePkr: number;
  upcomingDueCount: number;
  priorAbsencesCount: number;
  activeLeavesCount: number;
  highRiskCount: number;
  topPerformerName: string;
  topPerformerScore: number;
}

export function generateMorningDigest(params: {
  dateStr: string;
  students: StudentRecord[];
  payments: FeePayment[];
  installmentPlans: InstallmentPlan[];
  attendance: AttendanceRecord[];
  typingSessions: TypingSessionRecord[];
  testAttempts: DailyTestAttempt[];
  diaryEntries: DiaryEntry[];
  holidays: HolidayRecord[];
  wpmConfig?: MinimumWpmConfig;
}): MorningDigest {
  const { dateStr, students, payments, installmentPlans, attendance, typingSessions, testAttempts, diaryEntries, holidays, wpmConfig } = params;
  const holidayDates = new Set(holidays.map((h) => h.date));
  const isInstructionalDay = isInstructionalWeekday(dateStr, holidayDates);

  const active = students.filter((s) => s.status === 'active');
  let overdueBalancesCount = 0;
  let totalReceivablePkr = 0;
  for (const s of active) {
    const paid = payments.filter((p) => p.studentId === s.id && !p.reversedAt).reduce((sum, p) => sum + p.amount, 0);
    const bal = Math.max(0, s.totalFee - paid);
    totalReceivablePkr += bal;
    if (bal > 0) overdueBalancesCount += 1;
  }

  const upcomingDueCount = installmentPlans
    .filter((pl) => active.some((s) => s.id === pl.studentId))
    .flatMap((pl) => pl.rows)
    .filter((r) => r.status === 'pending').length;

  const priorAbsencesCount = attendance.filter(
    (a) => a.status === 'absent' && active.some((s) => s.id === a.studentId)
  ).length;
  const activeLeavesCount = attendance.filter(
    (a) => a.status === 'leave' && active.some((s) => s.id === a.studentId)
  ).length;

  const highRiskCount = active.filter(
    (s) => calculatePredictiveRisk({ student: s, attendance, typingSessions, testAttempts, wpmConfig }).tier !== 'low'
  ).length;

  const evals = active
    .map((s) => ({
      student: s,
      eval: evaluateStudentCompositeMetrics({
        student: s,
        attendance,
        typingSessions,
        testAttempts,
        diaryEntries,
        holidays,
        wpmConfig,
      }),
    }))
    .sort((a, b) => compareEvaluationsWithTieBreaker(a.eval, b.eval));

  return {
    dateStr,
    isInstructionalDay,
    skipReason: isInstructionalDay ? undefined : 'Scheduled Off Day (Weekend or Admin Holiday)',
    overdueBalancesCount,
    totalReceivablePkr,
    upcomingDueCount,
    priorAbsencesCount,
    activeLeavesCount,
    highRiskCount,
    topPerformerName: evals[0]?.student.fullName ?? 'N/A',
    topPerformerScore: evals[0]?.eval.compositeScore ?? 0,
  };
}

export function buildInstallmentSchedule(params: {
  grossFee: number;
  discountAmount: number;
  presetType: '6_month_monthly' | '2_part_split' | '3_part_split';
  startDateStr: string;
}): InstallmentRow[] {
  const net = Math.max(0, Math.round(params.grossFee - params.discountAmount));
  const count = params.presetType === '2_part_split' ? 2 : params.presetType === '3_part_split' ? 3 : 6;
  const baseAmt = Math.floor(net / count);
  const remainder = net - baseAmt * count;

  const start = new Date(params.startDateStr || '2026-09-01');
  return Array.from({ length: count }, (_, idx) => {
    const dt = new Date(start.getTime());
    dt.setMonth(dt.getMonth() + idx);
    const dueDate = dt.toISOString().slice(0, 10);
    const amount = idx === 0 ? baseAmt + remainder : baseAmt;
    return {
      id: `inst-row-${idx + 1}`,
      label: idx === 0 ? 'Admission & Installment 1' : `Installment ${idx + 1}`,
      amount,
      dueDate,
      status: 'pending',
    };
  });
}

export function validateInstallmentPlanSum(netPayable: number, rows: InstallmentRow[]): { valid: boolean; diff: number } {
  const sum = rows.reduce((s, r) => s + (Number.isFinite(r.amount) ? r.amount : 0), 0);
  const diff = Math.round((netPayable - sum) * 100) / 100;
  return { valid: Math.abs(diff) < 1, diff };
}

export function createParentMagicToken(studentId: string, createdBy: string, nowMs = Date.now()): ParentMagicToken {
  const expiresMs = nowMs + 24 * 60 * 60 * 1000; // Strict TTL <= 24 hours
  return {
    id: `pmt-${nowMs}`,
    token: `ptk-${generateVerificationNonce().slice(0, 20)}`,
    studentId,
    createdAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(expiresMs).toISOString(),
    createdBy,
    revoked: false,
  };
}

export function validateParentMagicToken(
  tokens: ParentMagicToken[],
  tokenStr: string,
  nowMs = Date.now()
): { valid: boolean; tokenRecord?: ParentMagicToken; reason?: string } {
  const rec = tokens.find((t) => t.token === tokenStr);
  if (!rec) return { valid: false, reason: 'Parent Portal link not found or invalid.' };
  if (rec.revoked) return { valid: false, reason: 'Parent Portal link was revoked by administration.' };
  if (new Date(rec.expiresAt).getTime() < nowMs) {
    return { valid: false, reason: 'Parent Portal link expired (24-hour TTL reached). Request a fresh link from admin.' };
  }
  return { valid: true, tokenRecord: rec };
}

export function buildWeeklyParentWhatsAppDigest(params: {
  student: StudentRecord;
  evalMetrics: StudentCompositeEvaluation;
  remainingBalance: number;
  magicLink: string;
}): string {
  const { student, evalMetrics, remainingBalance, magicLink } = params;
  const text = `The Inspire Business Academy — Weekly Parent Update\nStudent: ${student.fullName} (Batch ${student.batchNumber})\n1. Attendance & Punctuality: ${evalMetrics.presentDays} Present, ${evalMetrics.absentDays} Absent, ${evalMetrics.leaveDays} Leave (${evalMetrics.attendanceConsistency}% consistency, ${evalMetrics.totalLateMinutes}m late)\n2. Fee Status: Remaining Balance ${formatPKR(remainingBalance)}\n3. Progress Score: ${evalMetrics.compositeScore}% Unified Score · ${evalMetrics.completedTypingCount} typing sessions\nParent Portal Link (24h TTL): ${magicLink}`;
  return buildWhatsAppReportDraftUrl(student.guardianPhone || student.phone, text);
}

export function evaluateSyllabusNodeStatus(params: {
  node: SyllabusNode;
  prevNodeCompleted: boolean;
  student: StudentRecord;
  evalMetrics: StudentCompositeEvaluation;
  portfolioProjects: PortfolioProject[];
  todayAttendanceStatus?: AttendanceRecord['status'];
}): 'Completed' | 'In Progress' | 'Paused (Absent/Leave)' | 'Locked' | 'Upcoming' {
  const { node, prevNodeCompleted, student, evalMetrics, portfolioProjects, todayAttendanceStatus } = params;

  if (todayAttendanceStatus === 'absent' || todayAttendanceStatus === 'leave') {
    if (node.completedBatchIds.includes(student.batchId) || node.signedOffStudentIds.includes(student.id)) {
      return 'Completed';
    }
    if (prevNodeCompleted) return 'Paused (Absent/Leave)';
  }

  const rule = node.checkpointRule;
  const meetsTest = !rule.minTestPercent || evalMetrics.dailyTestAverage >= rule.minTestPercent;
  const meetsEn = !rule.minTypingWpmEn || evalMetrics.avgEnWpm >= rule.minTypingWpmEn;
  const meetsUr = !rule.minTypingWpmUr || evalMetrics.avgUrWpm >= rule.minTypingWpmUr;
  const meetsPort = !rule.requirePortfolioDeliverable || portfolioProjects.some((p) => p.studentId === student.id);
  const meetsAdmin =
    !rule.requireManualAdminSignOff || node.signedOffStudentIds.includes(student.id);

  const batchMarkedDone = node.completedBatchIds.includes(student.batchId);
  if (batchMarkedDone && meetsTest && meetsEn && meetsUr && meetsPort && meetsAdmin) {
    return 'Completed';
  }
  if (!prevNodeCompleted) {
    return 'Locked';
  }
  return batchMarkedDone ? 'In Progress' : 'In Progress';
}

export interface ScoredSpotlightStudent {
  student: StudentRecord;
  metrics: StudentCompositeEvaluation;
}

export interface ResolvedHomeSpotlights {
  weekWinners: ScoredSpotlightStudent[];
  monthWinners: ScoredSpotlightStudent[];
}

function collectOverrideIds(ids?: string[], legacyId?: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...(ids ?? []), ...(legacyId ? [legacyId] : [])]) {
    const clean = raw.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

export function resolveHomeSpotlights(params: {
  scoredStudents: ScoredSpotlightStudent[];
  spotlightOverride?: SpotlightOverride;
}): ResolvedHomeSpotlights {
  const active = [...params.scoredStudents]
    .filter((entry) => entry.student.status === 'active')
    .sort((a, b) => compareEvaluationsWithTieBreaker(a.metrics, b.metrics));

  if (active.length === 0) {
    return { weekWinners: [], monthWinners: [] };
  }

  const byId = new Map(active.map((entry) => [entry.student.id, entry]));

  const pickFromIds = (ids: string[]): ScoredSpotlightStudent[] =>
    ids.map((id) => byId.get(id)).filter((x): x is ScoredSpotlightStudent => Boolean(x));

  const manualWeekIds = collectOverrideIds(
    params.spotlightOverride?.weekStudentIds,
    params.spotlightOverride?.weekStudentId
  );
  const manualMonthIds = collectOverrideIds(
    params.spotlightOverride?.monthStudentIds,
    params.spotlightOverride?.monthStudentId
  );

  // Auto-select top scorer(s) including exact score ties if no override is selected
  const autoWeek: ScoredSpotlightStudent[] = (() => {
    const topScore = active[0].metrics.compositeScore;
    const tied = active.filter((item) => Math.abs(item.metrics.compositeScore - topScore) < 0.01);
    return tied.length > 0 ? tied : [active[0]];
  })();

  const autoMonth: ScoredSpotlightStudent[] = (() => {
    const candidatePool = active.slice(0, 2).filter((item) => item.metrics.compositeScore >= 65);
    if (candidatePool.length > 0) return [candidatePool[0]];
    return [active[0]];
  })();

  const weekResolved = pickFromIds(manualWeekIds);
  const monthResolved = pickFromIds(manualMonthIds);

  return {
    weekWinners: weekResolved.length > 0 ? weekResolved : autoWeek,
    monthWinners: monthResolved.length > 0 ? monthResolved : autoMonth,
  };
}

export function getSpotlightHighlightLine(metrics: StudentCompositeEvaluation): string {
  const highlights: string[] = [];
  if (metrics.attendanceConsistency >= 95) highlights.push('Baqaida hazri');
  if (metrics.avgEnWpm >= 40 || metrics.avgUrWpm >= 28) highlights.push('Tez bilingual typing');
  if (metrics.dailyTestAverage >= 80) highlights.push('Shandaar daily tests');
  if (metrics.validDiaryCount >= 2) highlights.push('Rozana diary mashq');

  if (highlights.length >= 2) {
    return `${highlights.slice(0, 2).join(' aur ')} mein numaya karkardagi.`;
  }
  if (highlights.length === 1) {
    return `${highlights[0]} aur class discipline mein behtareen misal.`;
  }
  return 'All-in-One Digital Skills track mein musalsal mehnat aur behtar natayij.';
}

// Keep unused import guard clean
void RANKING_WEIGHTS;
void (undefined as unknown as DailyTest);
