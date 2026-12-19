import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_IN_ONE_MODULES,
  calculateCurrentMonthInstallmentDue,
  calculateLateMinutes,
  calculateMonthlyInstallment,
  calculateNetCashPosition,
  calculateUnifiedOverallScore,
  canAdminAccessBatch,
  canAdminModifyStudentSubrecord,
  canStudentAccessRecord,
  formatPKR,
  getClassTimelineForBatch,
  getDailyTypingLanguage,
  getTypingFingerGuide,
  isAnswerKeyReleased,
  isDailyTypingComplete,
  validateDiaryImageFile,
} from './domain';
import { parseDailyTestJson, SAMPLE_DAILY_TEST_JSON } from './testImport';
import { resolveHomeSpotlights } from './intelligence';
import {
  computeDiarySummaryStats,
  filterDiaryEntries,
  formatAttachmentSize,
  getDiaryAttachments,
} from './diary';
import type { DiaryEntry, StudentRecord } from '../types/academy';

test('formatPKR formats positive and negative amounts consistently', () => {
  assert.equal(formatPKR(25000), 'Rs. 25,000/-');
  assert.equal(formatPKR(0), 'Rs. 0/-');
  assert.equal(formatPKR(-5000), '-Rs. 5,000/-');
});

test('calculateMonthlyInstallment handles both feeIncludesAdmission modes cleanly', () => {
  const included = calculateMonthlyInstallment({
    totalFee: 30000,
    admissionFee: 5000,
    durationMonths: 5,
    feeIncludesAdmission: true,
  });
  assert.equal(included.tuitionTotal, 25000);
  assert.equal(included.monthlyInstallment, 5000);
  assert.equal(included.totalPayable, 30000);

  const excluded = calculateMonthlyInstallment({
    totalFee: 25000,
    admissionFee: 5000,
    durationMonths: 5,
    feeIncludesAdmission: false,
  });
  assert.equal(excluded.tuitionTotal, 25000);
  assert.equal(excluded.monthlyInstallment, 5000);
  assert.equal(excluded.totalPayable, 30000);
});

test('calculateNetCashPosition subtracts expenses from collected fees without calling it profit', () => {
  assert.equal(calculateNetCashPosition(395000, 112500), 282500);
});

test('calculateUnifiedOverallScore uses exact 35/30/10/15/10 weighting with 50/50 EN/UR typing split', () => {
  const score = calculateUnifiedOverallScore({
    englishTypingScore: 100,
    urduTypingScore: 80,
    dailyTestScore: 90,
    diaryScore: 100,
    attendanceScore: 100,
    punctualityScore: 100,
  });
  // 17.5 + 14 + 27 + 10 + 15 + 10 = 93.5
  assert.equal(score, 93.5);
});

test('getDailyTypingLanguage alternates EN and UR starting English on day 1', () => {
  assert.equal(getDailyTypingLanguage(1), 'en');
  assert.equal(getDailyTypingLanguage(2), 'ur');
  assert.equal(getDailyTypingLanguage(3), 'en');
});

test('isDailyTypingComplete requires 12 active minutes (720s)', () => {
  assert.equal(isDailyTypingComplete(719), false);
  assert.equal(isDailyTypingComplete(720), true);
});

test('isAnswerKeyReleased keeps answer key hidden until 19:00 PKT', () => {
  assert.equal(isAnswerKeyReleased(18, 59), false);
  assert.equal(isAnswerKeyReleased(19, 0), true);
  assert.equal(isAnswerKeyReleased(20, 15), true);
});

test('Batch 4 timeline uses Maghrib Prayer for the revision slot', () => {
  const b1 = getClassTimelineForBatch(1);
  const b4 = getClassTimelineForBatch(4);
  assert.equal(b1[1].label, 'Revision');
  assert.equal(b4[1].label, 'Maghrib Prayer');
});

test('All-in-One program includes all 10 modules and MS Office submodules', () => {
  assert.equal(ALL_IN_ONE_MODULES.length, 10);
  const msOffice = ALL_IN_ONE_MODULES.find((m) => m.code === 'MS_OFFICE');
  assert.deepEqual(msOffice?.submodules, ['MS Word', 'MS Excel', 'MS PowerPoint']);
});

test('Role and Batch Admin isolation enforces strict batch boundary', () => {
  assert.equal(canAdminAccessBatch('super_admin', null, 'batch-3'), true);
  assert.equal(canAdminAccessBatch('batch_admin', 'batch-1', 'batch-1'), true);
  assert.equal(canAdminAccessBatch('batch_admin', 'batch-1', 'batch-2'), false);
  assert.equal(canAdminAccessBatch('student', 'batch-1', 'batch-1'), false);
  assert.equal(canStudentAccessRecord('stu-1', 'stu-1'), true);
  assert.equal(canStudentAccessRecord('stu-1', 'stu-2'), false);
});

test('calculateLateMinutes calculates server-side PKT tardiness correctly', () => {
  assert.equal(calculateLateMinutes('10:00', '09:55'), 0);
  assert.equal(calculateLateMinutes('10:00', '10:12'), 12);
});

test('validateDiaryImageFile allows originals up to 20MB for compression and rejects unsupported types', () => {
  assert.equal(validateDiaryImageFile(1024 * 1024, 'image/jpeg').valid, true);
  assert.equal(validateDiaryImageFile(2 * 1024 * 1024, 'image/jpeg').valid, true);
  assert.equal(validateDiaryImageFile(21 * 1024 * 1024, 'image/jpeg').valid, false);
  assert.equal(validateDiaryImageFile(500 * 1024, 'video/mp4').valid, false);
});

test('getTypingFingerGuide maps English QWERTY, uppercase Shift, spacebar, and Urdu Phonetic keys', () => {
  const fGuide = getTypingFingerGuide('f', 'en');
  assert.equal(fGuide.hand, 'left');
  assert.equal(fGuide.finger, 'L_INDEX');
  assert.equal(fGuide.shiftHand, null);

  const upperDGuide = getTypingFingerGuide('D', 'en');
  assert.equal(upperDGuide.hand, 'left');
  assert.equal(upperDGuide.finger, 'L_MIDDLE');
  assert.equal(upperDGuide.shiftHand, 'right');

  const spaceGuide = getTypingFingerGuide(' ', 'en');
  assert.equal(spaceGuide.hand, 'both');

  const urJeem = getTypingFingerGuide('ج', 'ur');
  assert.equal(urJeem.hand, 'right');
  assert.equal(urJeem.finger, 'R_INDEX');
});

import {
  buildInstallmentSchedule,
  calculatePredictiveRisk,
  checkTypingSlotStartEligibility,
  createParentMagicToken,
  deterministicShuffleForBatch,
  evaluateMasteryTierAndRoles,
  evaluateStudentCompositeMetrics,
  evaluateTestIntegrity,
  evaluateTypingMilestones,
  generateVerificationNonce,
  parseAdminChatOpsCommand,
  validateInstallmentPlanSum,
  validateParentMagicToken,
} from './intelligence';
import {
  DEMO_STUDENTS,
  INITIAL_ATTENDANCE,
  INITIAL_DAILY_TESTS,
  INITIAL_DIARY_ENTRIES,
  INITIAL_HOLIDAYS,
  INITIAL_PAYMENTS,
  INITIAL_TEST_ATTEMPTS,
  INITIAL_TYPING_SESSIONS,
} from '../test/fixtures';

test('canAdminModifyStudentSubrecord allows only admin_manual records to be edited or deleted', () => {
  assert.equal(canAdminModifyStudentSubrecord('admin_manual', 'edit', 'super_admin').allowed, true);
  assert.equal(canAdminModifyStudentSubrecord('admin_manual', 'delete', 'batch_admin').allowed, true);
  assert.equal(canAdminModifyStudentSubrecord('system_generated', 'edit', 'super_admin').allowed, false);
  assert.equal(canAdminModifyStudentSubrecord('system_generated', 'delete', 'super_admin').allowed, false);
  assert.equal(canAdminModifyStudentSubrecord('student_authored', 'edit', 'super_admin').allowed, false);
  assert.equal(canAdminModifyStudentSubrecord('student_authored', 'delete', 'batch_admin').allowed, false);
  assert.equal(canAdminModifyStudentSubrecord('admin_manual', 'edit', 'student').allowed, false);
});

test('12-minute compulsory typing lockout locks sessions when < 720s remain in slot', () => {
  assert.equal(checkTypingSlotStartEligibility(719).allowed, false);
  assert.equal(checkTypingSlotStartEligibility(719).status, 'LOCKED_LATE_ARRIVAL');
  assert.equal(checkTypingSlotStartEligibility(720).allowed, true);
  assert.equal(checkTypingSlotStartEligibility(720).status, 'ACTIVE');
});

test('Daily Test integrity flags tab switches and offline drops exceeding 30s or 2 drops', () => {
  assert.equal(evaluateTestIntegrity({ tabSwitchCount: 0, offlineSeconds: 20, offlineDropCount: 2 }).integrityFlagged, false);
  assert.equal(evaluateTestIntegrity({ tabSwitchCount: 1, offlineSeconds: 0, offlineDropCount: 0 }).integrityFlagged, true);
  assert.equal(evaluateTestIntegrity({ tabSwitchCount: 0, offlineSeconds: 31, offlineDropCount: 1 }).integrityFlagged, true);
  assert.equal(evaluateTestIntegrity({ tabSwitchCount: 0, offlineSeconds: 10, offlineDropCount: 3 }).integrityFlagged, true);
});

test('deterministicShuffleForBatch gives consistent per-batch order without mutating source', () => {
  const q = INITIAL_DAILY_TESTS[0].questions;
  const b1First = deterministicShuffleForBatch(q, 'test-1:batch-1:stu-1').map((x) => x.id);
  const b1Again = deterministicShuffleForBatch(q, 'test-1:batch-1:stu-1').map((x) => x.id);
  const b2 = deterministicShuffleForBatch(q, 'test-1:batch-2:stu-2').map((x) => x.id);
  assert.deepEqual(b1First, b1Again);
  assert.notDeepEqual(b1First, b2);
});

test('evaluateStudentCompositeMetrics excludes leaves/holidays and applies unexcused absence negative weighting', () => {
  const hira = DEMO_STUDENTS[0];
  const hiraEval = evaluateStudentCompositeMetrics({
    student: hira,
    attendance: INITIAL_ATTENDANCE,
    typingSessions: INITIAL_TYPING_SESSIONS,
    testAttempts: INITIAL_TEST_ATTEMPTS,
    diaryEntries: INITIAL_DIARY_ENTRIES,
    holidays: INITIAL_HOLIDAYS,
  });
  assert.equal(hiraEval.absentDays, 0);
  assert.equal(hiraEval.leaveDays, 1);
  assert.equal(hiraEval.attendanceConsistency, 100);
  assert.ok(hiraEval.compositeScore > 75);

  const bilal = DEMO_STUDENTS[3]; // 1 absent in INITIAL_ATTENDANCE
  const bilalEval = evaluateStudentCompositeMetrics({
    student: bilal,
    attendance: INITIAL_ATTENDANCE,
    typingSessions: INITIAL_TYPING_SESSIONS,
    testAttempts: INITIAL_TEST_ATTEMPTS,
    diaryEntries: INITIAL_DIARY_ENTRIES,
    holidays: INITIAL_HOLIDAYS,
  });
  assert.equal(bilalEval.absentDays, 1);
  assert.equal(bilalEval.attendanceConsistency, 0);
});

test('evaluateMasteryTierAndRoles enforces balanced baselines and unlocks All-Rounder Star when all 4 roles qualify', () => {
  const res = evaluateMasteryTierAndRoles({
    studentId: 'stu-test',
    compositeScore: 97,
    englishTypingScore: 95,
    urduTypingScore: 93,
    unifiedTypingScore: 94,
    avgEnWpm: 50,
    avgUrWpm: 38,
    avgTypingAccuracy: 97,
    dailyTestAverage: 96,
    diaryCompletionRate: 96,
    attendanceConsistency: 100,
    punctualityScore: 98,
    presentDays: 10,
    absentDays: 0,
    leaveDays: 0,
    eligibleInstructionalDays: 10,
    totalLateMinutes: 2,
    validDiaryCount: 10,
    completedTypingCount: 10,
    integrityViolationsCount: 0,
  });
  assert.equal(res.tier, 'Platinum');
  assert.equal(res.roleBadges.every((b) => b.unlocked), true);

  // Single-area skew check: high composite but low attendance cannot reach Platinum
  const skewed = evaluateMasteryTierAndRoles({
    studentId: 'stu-skew',
    compositeScore: 91,
    englishTypingScore: 98,
    urduTypingScore: 98,
    unifiedTypingScore: 98,
    avgEnWpm: 55,
    avgUrWpm: 40,
    avgTypingAccuracy: 98,
    dailyTestAverage: 95,
    diaryCompletionRate: 95,
    attendanceConsistency: 72,
    punctualityScore: 95,
    presentDays: 5,
    absentDays: 2,
    leaveDays: 0,
    eligibleInstructionalDays: 7,
    totalLateMinutes: 0,
    validDiaryCount: 5,
    completedTypingCount: 5,
    integrityViolationsCount: 0,
  });
  assert.equal(skewed.tier, 'Foundation');
});

test('evaluateTypingMilestones unlocks every 10 completed valid lessons', () => {
  const lvl0 = evaluateTypingMilestones(9);
  assert.equal(lvl0.currentLevel, 0);
  const lvl2 = evaluateTypingMilestones(22);
  assert.equal(lvl2.currentLevel, 2);
  assert.equal(lvl2.milestones[0].unlocked, true);
  assert.equal(lvl2.milestones[1].unlocked, true);
  assert.equal(lvl2.milestones[2].unlocked, false);
});

test('calculatePredictiveRisk assigns higher risk to consecutive absences and low test/typing signals', () => {
  const bilal = DEMO_STUDENTS[3];
  const risk = calculatePredictiveRisk({
    student: bilal,
    attendance: INITIAL_ATTENDANCE,
    typingSessions: INITIAL_TYPING_SESSIONS,
    testAttempts: INITIAL_TEST_ATTEMPTS,
  });
  assert.ok(risk.riskScore >= 35);
  assert.ok(risk.drivers.length >= 1);
});

test('parseAdminChatOpsCommand enforces Batch Admin isolation and proposes confirmation cards', () => {
  const crossBatch = parseAdminChatOpsCommand({
    command: 'Mark Hamza Present at 12:04 PM',
    actorRole: 'batch_admin',
    assignedBatchId: 'batch-1',
    students: DEMO_STUDENTS,
    payments: INITIAL_PAYMENTS,
    attendance: INITIAL_ATTENDANCE,
    todayStr: '2026-12-18',
  });
  assert.equal(crossBatch.type, 'error');

  const valid = parseAdminChatOpsCommand({
    command: 'Mark Hira Present at 10:04 AM',
    actorRole: 'batch_admin',
    assignedBatchId: 'batch-1',
    students: DEMO_STUDENTS,
    payments: INITIAL_PAYMENTS,
    attendance: INITIAL_ATTENDANCE,
    todayStr: '2026-12-18',
  });
  assert.equal(valid.type, 'proposal');
  assert.equal(valid.proposal?.kind, 'attendance');
  if (valid.proposal?.kind === 'attendance') {
    assert.equal(valid.proposal.lateMinutes, 4);
  }
});

test('Installment schedule sums exactly to net payable and parent magic tokens respect 24h TTL', () => {
  const rows = buildInstallmentSchedule({
    grossFee: 30000,
    discountAmount: 5000,
    presetType: '3_part_split',
    startDateStr: '2026-09-01',
  });
  assert.equal(rows.length, 3);
  assert.equal(validateInstallmentPlanSum(25000, rows).valid, true);
  assert.equal(validateInstallmentPlanSum(26000, rows).valid, false);

  const now = 1_700_000_000_000;
  const tok = createParentMagicToken('stu-104', 'Mr Adeel Bhatti', now);
  assert.equal(validateParentMagicToken([tok], tok.token, now + 60_000).valid, true);
  assert.equal(validateParentMagicToken([tok], tok.token, now + 25 * 3600 * 1000).valid, false);
  assert.ok(generateVerificationNonce().length >= 32);
});

test('calculateCurrentMonthInstallmentDue combines current month and previous unpaid arrears', () => {
  // Custom plan where Dec is paid -> 0 due this month even though future Jan/Feb remain
  const clearDec = calculateCurrentMonthInstallmentDue({
    status: 'active',
    admissionDate: '2026-09-01',
    durationMonths: 5,
    totalFee: 30000,
    admissionFee: 5000,
    feeIncludesAdmission: true,
    monthlyInstallment: 5000,
    paidTotal: 20000,
    currentDateStr: '2026-12-18',
    installmentRows: [
      { id: '1', label: 'Dec', amount: 5000, dueDate: '2026-12-06', status: 'paid' },
      { id: '2', label: 'Jan', amount: 5000, dueDate: '2027-01-05', status: 'pending' },
    ],
  });
  assert.equal(clearDec.totalDueWithArrears, 0);

  // Custom plan with Nov unpaid + Dec unpaid -> 10,000 combined
  const withArrears = calculateCurrentMonthInstallmentDue({
    status: 'active',
    admissionDate: '2026-09-01',
    durationMonths: 5,
    totalFee: 30000,
    admissionFee: 5000,
    feeIncludesAdmission: true,
    monthlyInstallment: 5000,
    paidTotal: 10000,
    currentDateStr: '2026-12-18',
    installmentRows: [
      { id: '1', label: 'Nov', amount: 5000, dueDate: '2026-11-05', status: 'pending' },
      { id: '2', label: 'Dec', amount: 5000, dueDate: '2026-12-05', status: 'pending' },
      { id: '3', label: 'Jan', amount: 5000, dueDate: '2027-01-05', status: 'pending' },
    ],
  });
  assert.equal(withArrears.totalDueWithArrears, 10000);
  assert.equal(withArrears.previousUnpaidAmount, 5000);
  assert.equal(withArrears.currentMonthAmount, 5000);
  assert.equal(withArrears.dueDate, '2026-11-05');
  assert.equal(withArrears.isOverdue, true);

  // Standard derived schedule (no custom plan): Bilal admitted Oct 15, paid 0
  const derivedUnpaid = calculateCurrentMonthInstallmentDue({
    status: 'active',
    admissionDate: '2026-10-15',
    durationMonths: 5,
    totalFee: 30000,
    admissionFee: 5000,
    feeIncludesAdmission: true,
    monthlyInstallment: 5000,
    paidTotal: 0,
    currentDateStr: '2026-12-18',
  });
  assert.equal(derivedUnpaid.totalDueWithArrears, 20000);
  assert.equal(derivedUnpaid.previousUnpaidAmount, 15000);
  assert.equal(derivedUnpaid.currentMonthAmount, 5000);
  assert.equal(derivedUnpaid.dueDate, '2026-10-15');
  assert.equal(derivedUnpaid.isOverdue, true);
});

test('parseDailyTestJson validates sample and rejects malformed tests', () => {
  const ok = parseDailyTestJson(SAMPLE_DAILY_TEST_JSON);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.test.questions.length, 20);
    assert.equal(ok.test.targetAllBatches, true);
    assert.equal(ok.test.durationMinutes, 25);
  }

  const flexible = parseDailyTestJson(
    JSON.stringify({
      title: 'Quick Quiz',
      batchNumber: 2,
      questions: Array.from({ length: 20 }, (_, index) => ({
        question: `2 + 2 = ? #${index + 1}`,
        options: [
          { key: 'A', text: '3' },
          { key: 'B', text: '4' },
          { key: 'C', text: '5' },
          { key: 'D', text: '6' },
        ],
        correctIndex: 1,
      })),
    })
  );
  assert.equal(flexible.ok, true);
  if (flexible.ok) {
    assert.equal(flexible.test.targetAllBatches, false);
    assert.equal(flexible.test.batchNumber, 2);
    assert.equal(flexible.test.questions[0].correctKey, 'B');
  }

  const bad = parseDailyTestJson('{"title": "", "questions": [{"prompt": "Hi", "options": ["Only 1"], "correctKey": "Z"}]}');
  assert.equal(bad.ok, false);
  if (!bad.ok) {
    assert.ok(bad.errors.length >= 2);
  }
});

test('resolveHomeSpotlights supports multiple Week and Month students and filters inactive records', () => {
  const mkStu = (id: string, status: StudentRecord['status'] = 'active'): StudentRecord => ({
    id,
    studentCode: `IBA-2026-${id.slice(-3)}`,
    fullName: `Student ${id}`,
    fatherName: 'Father',
    dateOfBirth: '2004-01-01',
    cnic: '31304-0000000-1',
    phone: '+92 300 0000000',
    guardianPhone: '+92 300 0000001',
    address: 'Sadiqabad',
    gender: 'female',
    qualification: 'ICS',
    email: `${id}@demo.pk`,
    batchNumber: 1,
    batchId: 'batch-1',
    admissionDate: '2026-09-01',
    status,
    durationMonths: 5,
    totalFee: 30000,
    admissionFee: 5000,
    feeIncludesAdmission: true,
    monthlyInstallment: 5000,
    activationStatus: 'activated',
    publicShowcaseConsent: true,
    photoUrl: '',
    isDemo: true,
  });

  const makeEntry = (id: string, score: number, status: StudentRecord['status'] = 'active') => {
    const student = mkStu(id, status);
    const metrics = evaluateStudentCompositeMetrics({
      student,
      attendance: [],
      typingSessions: [],
      testAttempts: [],
      diaryEntries: [],
      holidays: [],
    });
    return { student, metrics: { ...metrics, compositeScore: score } };
  };

  const scored = [
    makeEntry('stu-101', 94),
    makeEntry('stu-102', 91),
    makeEntry('stu-103', 89),
    makeEntry('stu-104', 99, 'left'),
  ];

  // Explicit multi-student selection ignores inactive student 'stu-104'
  const multi = resolveHomeSpotlights({
    scoredStudents: scored,
    spotlightOverride: {
      weekStudentIds: ['stu-101', 'stu-102', 'stu-104'],
      monthStudentIds: ['stu-102', 'stu-103'],
    },
  });
  assert.deepEqual(
    multi.weekWinners.map((w) => w.student.id),
    ['stu-101', 'stu-102']
  );
  assert.deepEqual(
    multi.monthWinners.map((m) => m.student.id),
    ['stu-102', 'stu-103']
  );

  // Legacy single ID compatibility + auto tie-breaking when empty
  const legacy = resolveHomeSpotlights({
    scoredStudents: [makeEntry('stu-201', 92), makeEntry('stu-202', 92), makeEntry('stu-203', 75)],
    spotlightOverride: { monthStudentId: 'stu-203' },
  });
  assert.deepEqual(
    legacy.weekWinners.map((w) => w.student.id),
    ['stu-201', 'stu-202']
  );
  assert.deepEqual(
    legacy.monthWinners.map((m) => m.student.id),
    ['stu-203']
  );
});

test('Diary helpers normalize multi-image attachments, calculate stats, and filter queues accurately', () => {
  const entries: DiaryEntry[] = [
    {
      id: 'd-1',
      studentId: 'stu-104',
      batchId: 'batch-1',
      date: '2026-12-18',
      moduleName: 'MS Excel (Formulas & Sheets)',
      topic: 'VLOOKUP Sheet',
      summary: 'Built lookup formulas.',
      practiceMinutes: 45,
      imageUrl: 'data:image/png;base64,AAA',
      images: [
        { id: 'img-1', url: 'data:image/png;base64,AAA', fileName: 'sheet.png', fileSizeBytes: 20480, uploadedAt: '2026-12-18' },
        { id: 'img-2', url: 'data:image/png;base64,BBB', fileName: 'print.png', fileSizeBytes: 10240, uploadedAt: '2026-12-18' },
      ],
      status: 'pending',
    },
    {
      id: 'd-2',
      studentId: 'stu-108',
      batchId: 'batch-2',
      date: '2026-12-17',
      moduleName: 'Web Development (HTML / CSS / JS)',
      topic: 'Flexbox Layout',
      summary: 'Tested responsive layout.',
      practiceMinutes: 30,
      imageUrl: 'data:image/jpeg;base64,CCC',
      status: 'reviewed',
      feedback: 'Good work',
    },
    {
      id: 'd-3',
      studentId: 'stu-104',
      batchId: 'batch-1',
      date: '2026-12-16',
      topic: 'Typing Drill',
      summary: 'Draft summary without photo.',
      status: 'draft',
    },
  ];

  // Deduplicates primary imageUrl when also present in images[]
  assert.equal(getDiaryAttachments(entries[0]).length, 2);
  // Falls back cleanly to legacy imageUrl
  assert.equal(getDiaryAttachments(entries[1]).length, 1);
  assert.equal(formatAttachmentSize(20480), '20 KB');

  const stats = computeDiarySummaryStats(entries);
  assert.equal(stats.total, 3);
  assert.equal(stats.pending, 1);
  assert.equal(stats.reviewed, 1);
  assert.equal(stats.draft, 1);
  assert.equal(stats.withPhotos, 2);
  assert.equal(stats.totalPhotos, 3);
  assert.equal(stats.totalPracticeMinutes, 75);

  const filteredPhotosPending = filterDiaryEntries(entries, {
    status: 'pending',
    photosOnly: true,
    search: 'vlookup',
  });
  assert.deepEqual(
    filteredPhotosPending.map((e) => e.id),
    ['d-1']
  );
});




