import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AdminDiaryCard } from '../../components/AdminDiaryCard';
import { AdminShell } from '../../components/AdminShell';
import { ColorfulStatCard } from '../../components/ColorfulStatCard';
import { DiaryImageLightbox } from '../../components/DiaryImageLightbox';
import { FeeReceiptModal } from '../../components/FeeReceiptModal';
import { PortfolioLightboxModal } from '../../components/PortfolioLightboxModal';
import { PrintableBadgeModal } from '../../components/PrintableBadgeModal';
import { PrintableCertificateModal } from '../../components/PrintableCertificateModal';
import { useAcademy } from '../../context/AcademyContext';
import { ACADEMY_ASSETS } from '../../lib/assets';
import {
  ALL_IN_ONE_MODULES,
  BATCHES,
  canAdminModifyStudentSubrecord,
  formatPKR,
  type AttendanceStatus,
  type BatchNumber,
} from '../../lib/domain';
import {
  buildWeeklyParentWhatsAppDigest,
  calculatePredictiveRisk,
  evaluateMasteryTierAndRoles,
  evaluateStudentCompositeMetrics,
  generateProactiveCoaching,
} from '../../lib/intelligence';
import type {
  CertificateRecord,
  DiaryAttachment,
  FeePayment,
  PortfolioProject,
  StudentAwardBadge,
} from '../../types/academy';

type ProfileTab =
  | 'overview'
  | 'attendance'
  | 'typing'
  | 'tests'
  | 'diary'
  | 'fees'
  | 'portfolio'
  | 'notes_awards'
  | 'audit';

export const AdminStudentsPage: React.FC = () => {
  const { studentId } = useParams<{ studentId?: string }>();
  const navigate = useNavigate();
  const {
    session,
    students,
    visibleStudents,
    attendance,
    payments,
    installmentPlans,
    diaryEntries,
    typingSessions,
    dailyTests,
    testAttempts,
    portfolioProjects,
    studentNotes,
    studentBadges,
    certificates,
    auditLogs,
    inquiries,
    syllabusNodes,
    holidays,
    wpmConfig,
    resources,
    updateStudentDetails,
    updateStudentPhotoUrl,
    updateStudentStatus,
    markAttendance,
    updateAttendanceRecord,
    deleteAttendanceRecord,
    recordFeePayment,
    updateFeePaymentRecord,
    reverseFeePayment,
    updateInstallmentRowStatus,
    reviewDiaryEntry,
    moderateDeleteDiaryEntry,
    moderatePortfolioVisibility,
    addStudentNote,
    updateStudentNote,
    deleteStudentNote,
    addStudentBadge,
    updateStudentBadge,
    deleteStudentBadge,
    issueCertificate,
    updateCertificate,
    revokeCertificate,
    signOffStudentCheckpoint,
    generateParentMagicLink,
    updateInquiryStatus,
  } = useAcademy();

  const [sectionView, setSectionView] = useState<'directory' | 'inquiries'>('directory');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'left'>('all');
  const [batchFilter, setBatchFilter] = useState<'all' | number>('all');
  const [feeFilter, setFeeFilter] = useState<'all' | 'paid' | 'remaining'>('all');

  const [profileTab, setProfileTab] = useState<ProfileTab>('overview');
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveReason, setLeaveReason] = useState('');
  const [actionBanner, setActionBanner] = useState('');

  // Edit Personal Details (admin_manual only)
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editFatherName, setEditFatherName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editGuardianPhone, setEditGuardianPhone] = useState('');
  const [editCnic, setEditCnic] = useState('');
  const [editQualification, setEditQualification] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editBatchNumber, setEditBatchNumber] = useState<BatchNumber>(1);
  const [editTotalFee, setEditTotalFee] = useState(30000);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [generatedParentToken, setGeneratedParentToken] = useState<string | null>(null);
  const [adminSelectedReceipt, setAdminSelectedReceipt] = useState<FeePayment | null>(null);

  // Manual Attendance quick form & inline edit
  const [attDate, setAttDate] = useState('2026-12-18');
  const [attStatus, setAttStatus] = useState<AttendanceStatus>('present');
  const [attCheckIn, setAttCheckIn] = useState('10:00');
  const [attReason, setAttReason] = useState('');
  const [editingAttId, setEditingAttId] = useState<string | null>(null);
  const [editAttDate, setEditAttDate] = useState('');
  const [editAttStatus, setEditAttStatus] = useState<AttendanceStatus>('present');
  const [editAttCheckIn, setEditAttCheckIn] = useState('');
  const [editAttCheckOut, setEditAttCheckOut] = useState('');
  const [editAttReason, setEditAttReason] = useState('');

  // Quick Fee Payment & Receipt inline edit
  const [showAddPayForm, setShowAddPayForm] = useState(false);
  const [payAmount, setPayAmount] = useState('5000');
  const [payDate, setPayDate] = useState('2026-12-18');
  const [payMethod, setPayMethod] = useState<FeePayment['method']>('cash');
  const [payRef, setPayRef] = useState('');
  const [payLabel, setPayLabel] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [editingPayId, setEditingPayId] = useState<string | null>(null);
  const [editPayDate, setEditPayDate] = useState('');
  const [editPayMethod, setEditPayMethod] = useState<FeePayment['method']>('cash');
  const [editPayRef, setEditPayRef] = useState('');
  const [editPayLabel, setEditPayLabel] = useState('');
  const [editPayNotes, setEditPayNotes] = useState('');

  // Expandable Test Attempt breakdown
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null);

  // Portfolio & Badge/Certificate Preview modals
  const [previewProject, setPreviewProject] = useState<PortfolioProject | null>(null);
  const [previewBadge, setPreviewBadge] = useState<StudentAwardBadge | null>(null);
  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(null);

  // Diary feedback, moderation & lightbox state
  const [diaryFeedbackMap, setDiaryFeedbackMap] = useState<Record<string, string>>({});
  const [diaryModReasonMap, setDiaryModReasonMap] = useState<Record<string, string>>({});
  const [diaryLightbox, setDiaryLightbox] = useState<{
    attachments: DiaryAttachment[];
    index: number;
    title: string;
    subtitle?: string;
  } | null>(null);

  // Manual Notes state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteTitle, setEditNoteTitle] = useState('');
  const [editNoteContent, setEditNoteContent] = useState('');

  // Manual Badges state
  const [badgeTitle, setBadgeTitle] = useState('');
  const [badgeType, setBadgeType] = useState<StudentAwardBadge['badgeType']>('student_of_week');
  const [badgeDesc, setBadgeDesc] = useState('');
  const [editingBadgeId, setEditingBadgeId] = useState<string | null>(null);
  const [editBadgeTitle, setEditBadgeTitle] = useState('');
  const [editBadgeDesc, setEditBadgeDesc] = useState('');

  // Manual Certificate state & inline edit
  const [certTitle, setCertTitle] = useState('All-in-One Digital Skills Program Completion');
  const [editingCertId, setEditingCertId] = useState<string | null>(null);
  const [editCertTitle, setEditCertTitle] = useState('');
  const [editCertDate, setEditCertDate] = useState('');

  const isSuperAdmin = session?.role === 'super_admin';
  const actorRole = session?.role ?? 'public';

  const selectedStudent = useMemo(
    () => (studentId ? visibleStudents.find((s) => s.id === studentId) ?? null : null),
    [studentId, visibleStudents]
  );

  useEffect(() => {
    if (selectedStudent) {
      setEditFullName(selectedStudent.fullName);
      setEditFatherName(selectedStudent.fatherName);
      setEditPhone(selectedStudent.phone);
      setEditGuardianPhone(selectedStudent.guardianPhone);
      setEditCnic(selectedStudent.cnic);
      setEditQualification(selectedStudent.qualification);
      setEditAddress(selectedStudent.address);
      setEditBatchNumber(selectedStudent.batchNumber);
      setEditTotalFee(selectedStudent.totalFee);
      setPhotoUrlInput(selectedStudent.photoUrl ?? '');
      setGeneratedParentToken(null);
      setIsEditingDetails(false);
      setEditingAttId(null);
      setEditingPayId(null);
      setEditingCertId(null);
      setPreviewProject(null);
      setActionBanner('');
    }
  }, [selectedStudent?.id]);

  useEffect(() => {
    if (!selectedStudent) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showLeaveModal) {
        navigate('/admin/students');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedStudent, showLeaveModal, navigate]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleStudents.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (batchFilter !== 'all' && s.batchNumber !== batchFilter) return false;
      const paid = payments
        .filter((p) => p.studentId === s.id && !p.reversedAt)
        .reduce((sum, p) => sum + p.amount, 0);
      const rem = Math.max(0, s.totalFee - paid);
      if (feeFilter === 'paid' && rem > 0) return false;
      if (feeFilter === 'remaining' && rem === 0) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    });
  }, [visibleStudents, statusFilter, batchFilter, feeFilter, payments, search]);

  const studentSummary = useMemo(() => {
    if (!selectedStudent) return null;
    const myAtt = attendance.filter((a) => a.studentId === selectedStudent.id);
    const presentCount = myAtt.filter((a) => a.status === 'present').length;
    const attPct = myAtt.length > 0 ? Math.round((presentCount / myAtt.length) * 100) : 100;
    const myTyping = typingSessions.filter((t) => t.studentId === selectedStudent.id);
    const latestWpm = myTyping[0]?.wpm ?? 0;
    const myAttempts = testAttempts.filter(
      (a) => a.studentId === selectedStudent.id && a.status === 'submitted'
    );
    const testAvg =
      myAttempts.length > 0
        ? Math.round(
            myAttempts.reduce((sum, a) => sum + (a.scorePercent ?? 0), 0) / myAttempts.length
          )
        : 0;
    const myPayments = payments.filter((p) => p.studentId === selectedStudent.id);
    const paid = myPayments
      .filter((p) => !p.reversedAt)
      .reduce((sum, p) => sum + p.amount, 0);
    const remaining = Math.max(0, selectedStudent.totalFee - paid);
    const myDiaries = diaryEntries.filter((d) => d.studentId === selectedStudent.id);
    const myProjects = portfolioProjects.filter((p) => p.studentId === selectedStudent.id);
    const myNotes = studentNotes.filter((n) => n.studentId === selectedStudent.id);
    const myBadges = studentBadges.filter((b) => b.studentId === selectedStudent.id);
    const myCerts = certificates.filter((c) => c.studentId === selectedStudent.id);
    const relatedEntityIds = new Set<string>([
      selectedStudent.id,
      selectedStudent.studentCode,
      ...myPayments.map((p) => p.id),
      ...myPayments.map((p) => p.receiptNumber),
      ...myNotes.map((n) => n.id),
      ...myBadges.map((b) => b.id),
      ...myCerts.map((c) => c.id),
      ...myCerts.map((c) => c.certificateNumber),
    ]);
    const myAudits = auditLogs.filter((a) => {
      if (relatedEntityIds.has(a.entityId)) return true;
      return (
        a.entityId.includes(selectedStudent.id) ||
        a.entityId.includes(selectedStudent.studentCode) ||
        (a.reason ? a.reason.includes(selectedStudent.studentCode) : false)
      );
    });
    const evalMetrics = evaluateStudentCompositeMetrics({
      student: selectedStudent,
      attendance,
      typingSessions,
      testAttempts,
      diaryEntries,
      holidays,
      wpmConfig,
    });
    const mastery = evaluateMasteryTierAndRoles(evalMetrics);
    const risk = calculatePredictiveRisk({
      student: selectedStudent,
      attendance,
      typingSessions,
      testAttempts,
      wpmConfig,
    });
    const coaching = generateProactiveCoaching({
      student: selectedStudent,
      typingSessions,
      testAttempts,
      resources,
    });
    const activeAll = students.filter((s) => s.status === 'active');
    const allEvals = activeAll.map((s) => ({
      student: s,
      m: evaluateStudentCompositeMetrics({
        student: s,
        attendance,
        typingSessions,
        testAttempts,
        diaryEntries,
        holidays,
        wpmConfig,
      }),
    }));
    const batchEvals = allEvals.filter((e) => e.student.batchNumber === selectedStudent.batchNumber);
    const avgOf = (arr: typeof allEvals, pick: (x: (typeof allEvals)[0]['m']) => number) =>
      arr.length > 0 ? Math.round(arr.reduce((sum, x) => sum + pick(x.m), 0) / arr.length) : 0;

    const batchAvg = {
      composite: avgOf(batchEvals, (m) => m.compositeScore),
      enWpm: avgOf(batchEvals, (m) => m.avgEnWpm),
      urWpm: avgOf(batchEvals, (m) => m.avgUrWpm),
      testAvg: avgOf(batchEvals, (m) => m.dailyTestAverage),
    };
    const academyAvg = {
      composite: avgOf(allEvals, (m) => m.compositeScore),
      enWpm: avgOf(allEvals, (m) => m.avgEnWpm),
      urWpm: avgOf(allEvals, (m) => m.avgUrWpm),
      testAvg: avgOf(allEvals, (m) => m.dailyTestAverage),
    };
    const stuInstallmentPlan = installmentPlans.find((pl) => pl.studentId === selectedStudent.id) ?? null;

    return {
      myAtt,
      attPct,
      myTyping,
      latestWpm,
      myAttempts,
      testAvg,
      myPayments,
      paid,
      remaining,
      myDiaries,
      myProjects,
      myNotes,
      myBadges,
      myCerts,
      myAudits,
      evalMetrics,
      mastery,
      risk,
      coaching,
      batchAvg,
      academyAvg,
      stuInstallmentPlan,
    };
  }, [
    selectedStudent,
    students,
    attendance,
    typingSessions,
    testAttempts,
    payments,
    installmentPlans,
    diaryEntries,
    portfolioProjects,
    studentNotes,
    studentBadges,
    certificates,
    auditLogs,
    holidays,
    wpmConfig,
    resources,
  ]);

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    updateStudentDetails(selectedStudent.id, {
      fullName: editFullName.trim(),
      fatherName: editFatherName.trim(),
      phone: editPhone.trim(),
      guardianPhone: editGuardianPhone.trim(),
      cnic: editCnic.trim(),
      qualification: editQualification.trim(),
      address: editAddress.trim(),
      batchNumber: isSuperAdmin ? editBatchNumber : selectedStudent.batchNumber,
      totalFee: editTotalFee,
    });
    setIsEditingDetails(false);
    setActionBanner('Student manual profile details updated and recorded in audit log.');
  };

  const handleMarkLeft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !leaveReason.trim()) return;
    updateStudentStatus(selectedStudent.id, 'left', leaveReason.trim());
    setLeaveReason('');
    setShowLeaveModal(false);
    setActionBanner('Student marked as Left. Historical financial and academic records remain preserved.');
  };

  const handleAddManualAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    markAttendance({
      studentId: selectedStudent.id,
      batchId: selectedStudent.batchId,
      date: attDate,
      status: attStatus,
      checkIn: attStatus === 'present' ? attCheckIn : undefined,
      reason: attReason.trim() || undefined,
    });
    setAttReason('');
    setActionBanner(`Manual attendance entry saved for ${attDate}.`);
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !noteTitle.trim() || !noteContent.trim()) return;
    try {
      await addStudentNote(selectedStudent.id, noteTitle, noteContent);
      setNoteTitle('');
      setNoteContent('');
      setActionBanner('Internal admin note saved to the academy database.');
    } catch (error) {
      setActionBanner(error instanceof Error ? error.message : 'Internal admin note could not be saved.');
    }
  };

  const handleAddBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !badgeTitle.trim()) return;
    try {
      await addStudentBadge(selectedStudent.id, {
        title: badgeTitle,
        badgeType,
        description: badgeDesc || 'Manually awarded by academy administration.',
      });
      setBadgeTitle('');
      setBadgeDesc('');
      setActionBanner('Manual student award badge saved to the academy database.');
    } catch (error) {
      setActionBanner(error instanceof Error ? error.message : 'Manual badge could not be saved.');
    }
  };

  const handleIssueCert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !certTitle.trim()) return;
    try {
      const cert = await issueCertificate(selectedStudent.id, certTitle);
      if (!cert) {
        setActionBanner('Certificate could not be issued for this student or your role is not permitted.');
        return;
      }
      setPreviewCert(cert);
      setActionBanner(`Certificate ${cert.certificateNumber} saved to the academy register.`);
      setCertTitle('');
    } catch (error) {
      setActionBanner(error instanceof Error ? error.message : 'Certificate could not be issued.');
    }
  };

  return (
    <AdminShell
      title="Student Directory & 360° Profiles"
      searchQuery={search}
      onSearchChange={setSearch}
    >
      <div className="flex flex-col gap-4">
        {/* 4 Colorful Roster KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          <ColorfulStatCard label="Total Students" value={visibleStudents.length} subtext={`${visibleStudents.filter((s) => s.status === 'left').length} left record mehfooz`} icon="groups" tone="indigo" onClick={() => setSectionView('directory')} compact />
          <ColorfulStatCard label="Active Students" value={visibleStudents.filter((s) => s.status === 'active').length} subtext="All-in-One dakhil" icon="school" tone="teal" onClick={() => setSectionView('directory')} compact />
          <ColorfulStatCard label="Showcase Consent" value={visibleStudents.filter((s) => s.publicShowcaseConsent).length} subtext="Public spotlight ke liye" icon="verified" tone="blue" compact />
          <ColorfulStatCard label="Admissions Inquiries" value={inquiries.filter((i) => i.status !== 'archived').length} subtext="Pending follow-ups" icon="inbox" tone="amber" onClick={() => setSectionView('inquiries')} compact />
        </div>

        {/* Mode Switch + Actions */}
        <div className="bg-light-surface border border-light-outline-variant rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSectionView('directory')}
              className={`min-h-[40px] px-4 rounded-lg font-label text-label-md inline-flex items-center gap-2 ${
                sectionView === 'directory'
                  ? 'bg-midnight-navy text-pure-white'
                  : 'bg-mist border border-light-outline-variant text-midnight-navy'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">groups</span>
              <span>Student Directory ({visibleStudents.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSectionView('inquiries')}
              className={`min-h-[40px] px-4 rounded-lg font-label text-label-md inline-flex items-center gap-2 ${
                sectionView === 'inquiries'
                  ? 'bg-midnight-navy text-pure-white'
                  : 'bg-mist border border-light-outline-variant text-midnight-navy'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">inbox</span>
              <span>
                Admissions Inquiries ({inquiries.filter((i) => i.status !== 'archived').length})
              </span>
            </button>
          </div>

          <Link
            to="/admin/students/new"
            className="min-h-[42px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm inline-flex items-center gap-1.5 hover:bg-midnight-navy transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            <span>+ Add Student (All-in-One)</span>
          </Link>
        </div>

        {sectionView === 'directory' ? (
          <>
            {/* Filter Controls */}
            <div className="bg-light-surface border border-light-outline-variant rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'all', label: `All (${visibleStudents.length})` },
                    { id: 'active', label: `Active (${visibleStudents.filter((s) => s.status === 'active').length})` },
                    { id: 'left', label: `Left (${visibleStudents.filter((s) => s.status === 'left').length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`min-h-[38px] px-3.5 rounded-lg font-label text-label-sm ${
                      statusFilter === tab.id
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-mist border border-light-outline-variant text-midnight-navy'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isSuperAdmin && (
                  <select
                    value={batchFilter}
                    onChange={(e) =>
                      setBatchFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                    }
                    aria-label="Filter by batch"
                    className="min-h-[38px] rounded-lg border border-light-outline-variant bg-light-surface px-3 font-label text-label-sm text-midnight-navy"
                  >
                    <option value="all">All 4 Batches</option>
                    {BATCHES.map((b) => (
                      <option key={b.id} value={b.batchNumber}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  value={feeFilter}
                  onChange={(e) => setFeeFilter(e.target.value as typeof feeFilter)}
                  aria-label="Filter by fee status"
                  className="min-h-[38px] rounded-lg border border-light-outline-variant bg-light-surface px-3 font-label text-label-sm text-midnight-navy"
                >
                  <option value="all">All Fee Status</option>
                  <option value="paid">Fully Paid</option>
                  <option value="remaining">Remaining Balance</option>
                </select>
              </div>
            </div>

            {/* Full-width Directory Table */}
            <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden shadow-sm">
              <div className="p-4 sm:p-5 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-headline text-title-lg text-midnight-navy">
                    Enrolled Students ({filteredStudents.length})
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Click any student row to open their complete 360° profile with all academic, attendance, financial, and admin records.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-mist border-b border-light-outline-variant font-label text-label-sm text-light-on-surface-variant">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Batch</th>
                      <th className="py-3 px-4">Phone</th>
                      <th className="py-3 px-4">Program</th>
                      <th className="py-3 px-4">Fee Remaining</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Profile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
                    {filteredStudents.map((stu) => {
                      const paid = payments
                        .filter((p) => p.studentId === stu.id && !p.reversedAt)
                        .reduce((sum, p) => sum + p.amount, 0);
                      const rem = Math.max(0, stu.totalFee - paid);
                      return (
                        <tr
                          key={stu.id}
                          onClick={() => navigate(`/admin/students/${stu.id}`)}
                          className="cursor-pointer hover:bg-soft-cream/70 transition-colors"
                          data-testid={`student-row-${stu.id}`}
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={stu.photoUrl || ACADEMY_ASSETS.avatarPortrait}
                                alt={stu.fullName}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-full object-cover border border-light-outline-variant shrink-0"
                              />
                              <div>
                                <div className="font-medium text-midnight-navy">{stu.fullName}</div>
                                <div className="text-light-on-surface-variant tabular-nums text-[12px]">
                                  {stu.studentCode}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 tabular-nums">Batch {stu.batchNumber}</td>
                          <td className="py-3.5 px-4 tabular-nums ltr-isolate text-light-on-surface-variant">
                            {stu.phone}
                          </td>
                          <td className="py-3.5 px-4 text-midnight-navy">All-in-One (10)</td>
                          <td className="py-3.5 px-4 font-medium tabular-nums">
                            {rem === 0 ? (
                              <span className="text-success font-label text-label-sm">Paid in Full</span>
                            ) : (
                              <span className="text-warning font-label text-label-sm">{formatPKR(rem)}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 capitalize">
                            <span
                              className={`font-label text-label-sm ${
                                stu.status === 'active' ? 'text-inspire-teal' : 'text-danger'
                              }`}
                            >
                              {stu.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/admin/students/${stu.id}`);
                              }}
                              className="min-h-[34px] px-3 rounded-lg border border-light-outline-variant bg-light-surface text-light-primary font-label text-label-sm hover:bg-light-primary hover:text-pure-white transition-colors"
                            >
                              Open 360° Profile
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : (
          /* Admissions Inquiries Inbox */
          <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden shadow-sm">
            <div className="p-5 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-title-lg text-midnight-navy">
                  Admissions Inquiries Inbox ({inquiries.length})
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Track public applicants, update follow-up status, and pre-fill an All-in-One admission form in one click.
                </p>
              </div>
            </div>

            <div className="divide-y divide-light-outline-variant">
              {inquiries.length === 0 ? (
                <div className="p-8 text-center font-body text-body-md text-light-on-surface-variant">
                  No admissions inquiries submitted yet.
                </div>
              ) : (
                inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="p-5 flex flex-wrap items-start justify-between gap-4 hover:bg-mist/40"
                  >
                    <div className="flex flex-col gap-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-headline text-title-md text-midnight-navy">{inq.fullName}</span>
                        <span className="font-label text-label-sm text-light-primary tabular-nums">
                          {inq.referenceCode}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          • Batch {inq.preferredBatch}
                        </span>
                      </div>
                      <div className="font-body text-body-sm text-midnight-navy tabular-nums ltr-isolate">
                        Student: {inq.phone} {inq.email ? `• ${inq.email}` : ''} • Qualification: {inq.qualification}
                      </div>
                      <div className="font-body text-[12px] text-light-on-surface-variant tabular-nums ltr-isolate">
                        Father: <strong>{inq.fatherName || '—'}</strong> ({inq.fatherPhone || '—'}) • Track: {inq.courseTrack || '6-Month All-in-One'}
                      </div>
                      {inq.message && (
                        <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                          “{inq.message}”
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <select
                        value={inq.status ?? 'new'}
                        onChange={(e) =>
                          updateInquiryStatus(
                            inq.id,
                            e.target.value as 'new' | 'contacted' | 'enrolled' | 'archived'
                          )
                        }
                        aria-label={`Status for ${inq.fullName}`}
                        className="min-h-[38px] rounded-lg border border-light-outline-variant bg-light-surface px-3 font-label text-label-sm text-midnight-navy"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="enrolled">Enrolled</option>
                        <option value="archived">Archived</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          updateInquiryStatus(inq.id, 'contacted');
                          navigate('/admin/students/new', { state: { inquiry: inq } });
                        }}
                        className="min-h-[38px] px-3.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-midnight-navy transition-colors"
                      >
                        Convert to Admission →
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* 360° Complete Student Profile Modal Overlay */}
        {selectedStudent && studentSummary && (
          <div
            className="fixed inset-0 z-50 bg-midnight-navy/70 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label={`Complete profile for ${selectedStudent.fullName}`}
            data-testid="student-360-modal"
          >
            <div className="bg-light-background border border-light-outline-variant rounded-2xl w-full max-w-[1160px] max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
              {/* Modal Top Header */}
              <div className="bg-midnight-navy text-pure-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-4">
                  <img
                    src={selectedStudent.photoUrl || ACADEMY_ASSETS.avatarPortrait}
                    alt={selectedStudent.fullName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-full object-cover border-2 border-warm-amber shrink-0"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-headline text-headline-sm sm:text-headline-md text-pure-white">
                        {selectedStudent.fullName}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded font-label text-label-sm ${
                          selectedStudent.status === 'active'
                            ? 'bg-inspire-teal text-midnight-navy'
                            : 'bg-danger text-pure-white'
                        }`}
                      >
                        {selectedStudent.status.toUpperCase()}
                      </span>
                      <span className="px-2.5 py-0.5 rounded bg-warm-amber text-midnight-navy font-label text-label-sm">
                        {studentSummary.mastery.tier} Tier
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded font-label text-label-sm uppercase tabular-nums ${
                          studentSummary.risk.tier === 'high'
                            ? 'bg-danger text-pure-white'
                            : studentSummary.risk.tier === 'moderate'
                            ? 'bg-warning text-midnight-navy'
                            : 'bg-dark-surface-container text-inspire-teal border border-inspire-teal/40'
                        }`}
                      >
                        {studentSummary.risk.tier} Risk ({studentSummary.risk.riskScore}/100)
                      </span>
                    </div>
                    <div className="font-label text-label-sm text-warm-amber tabular-nums mt-0.5">
                      {selectedStudent.studentCode} • Batch {selectedStudent.batchNumber} • {selectedStudent.courseTrack || 'All-in-One Digital Skills (10 Modules)'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-[40px] px-3.5 rounded-lg border border-dark-outline-variant bg-dark-surface-container text-pure-white font-label text-label-sm hover:bg-dark-surface-container-low"
                  >
                    Print Record
                  </button>
                  {selectedStudent.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() => setShowLeaveModal(true)}
                      className="min-h-[40px] px-3.5 rounded-lg border border-danger text-pure-white bg-danger/90 font-label text-label-sm"
                    >
                      Mark Left
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        updateStudentStatus(
                          selectedStudent.id,
                          'active',
                          'Re-activated by administration'
                        );
                        setActionBanner('Student account reactivated.');
                      }}
                      className="min-h-[40px] px-3.5 rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-sm"
                    >
                      Reactivate
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('/admin/students')}
                    className="min-h-[40px] px-3.5 rounded-lg bg-warm-amber text-midnight-navy font-label text-label-sm inline-flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[18px]">close</span>
                    <span>Close</span>
                  </button>
                </div>
              </div>

              {/* Quick 360° KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 sm:px-6 bg-light-surface border-b border-light-outline-variant shrink-0">
                <div className="p-3 rounded-lg bg-mist">
                  <span className="font-label text-label-sm text-light-on-surface-variant">Attendance</span>
                  <div className="font-headline text-title-md text-midnight-navy tabular-nums">
                    {studentSummary.attPct}% ({studentSummary.myAtt.length} logs)
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-mist">
                  <span className="font-label text-label-sm text-light-on-surface-variant">Daily Typing (System)</span>
                  <div className="font-headline text-title-md text-light-primary tabular-nums">
                    {studentSummary.latestWpm} WPM ({studentSummary.myTyping.length} logs)
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-mist">
                  <span className="font-label text-label-sm text-light-on-surface-variant">Daily Tests (System)</span>
                  <div className="font-headline text-title-md text-inspire-teal tabular-nums">
                    {studentSummary.testAvg}% Avg ({studentSummary.myAttempts.length})
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-mist">
                  <span className="font-label text-label-sm text-light-on-surface-variant">Fee Balance</span>
                  <div className="font-headline text-title-md text-warning tabular-nums">
                    {formatPKR(studentSummary.remaining)} left
                  </div>
                </div>
              </div>

              {/* Sub-Navigation Tabs */}
              <div className="px-4 sm:px-6 py-3 bg-light-surface border-b border-light-outline-variant flex flex-wrap gap-2 shrink-0 no-print">
                {(
                  [
                    { id: 'overview', label: 'Personal & Edit' },
                    { id: 'attendance', label: `Attendance (${studentSummary.myAtt.length})` },
                    { id: 'typing', label: `Daily Typing (${studentSummary.myTyping.length})` },
                    { id: 'tests', label: `Daily Tests (${studentSummary.myAttempts.length})` },
                    { id: 'diary', label: `Daily Diary (${studentSummary.myDiaries.length})` },
                    { id: 'fees', label: `Fees (${studentSummary.myPayments.length})` },
                    { id: 'portfolio', label: `Portfolio (${studentSummary.myProjects.length})` },
                    {
                      id: 'notes_awards',
                      label: `Notes, Badges & Certs (${
                        studentSummary.myNotes.length +
                        studentSummary.myBadges.length +
                        studentSummary.myCerts.length
                      })`,
                    },
                    { id: 'audit', label: `Audit (${studentSummary.myAudits.length})` },
                  ] as { id: ProfileTab; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setProfileTab(t.id)}
                    className={`min-h-[36px] px-3 rounded-lg font-label text-label-sm transition-colors ${
                      profileTab === t.id
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-mist text-midnight-navy hover:bg-light-primary-container/50'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Scrollable Modal Body */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 flex flex-col gap-5">
                {actionBanner && (
                  <div className="p-3.5 rounded-lg bg-success-soft border border-success/40 font-label text-label-md text-midnight-navy flex items-center justify-between gap-3">
                    <span>{actionBanner}</span>
                    <button
                      type="button"
                      onClick={() => setActionBanner('')}
                      className="text-midnight-navy font-bold"
                    >
                      ×
                    </button>
                  </div>
                )}

                {/* TAB 1: PERSONAL & PROGRAM (ADMIN-MANUAL -> EDITABLE) */}
                {profileTab === 'overview' && (
                  <div className="flex flex-col gap-5">
                    <div className="p-3.5 rounded-lg bg-light-primary-container/40 border border-light-primary/30 flex flex-wrap items-center justify-between gap-3">
                      <div className="font-body text-body-sm text-midnight-navy">
                        <strong>Admin-Manual Admission Record:</strong> Demographic and fee structure fields entered manually at admission can be edited here. Student Code ({selectedStudent.studentCode}) stays immutable.
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsEditingDetails((v) => !v)}
                        className="min-h-[36px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm"
                      >
                        {isEditingDetails ? 'Cancel Edit' : 'Edit Student Details'}
                      </button>
                    </div>

                    {isEditingDetails ? (
                      <form
                        onSubmit={handleSaveDetails}
                        className="bg-light-surface border border-light-outline-variant rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
                      >
                        <div>
                          <label className="block font-label text-label-sm text-midnight-navy mb-1">Full Name</label>
                          <input
                            required
                            value={editFullName}
                            onChange={(e) => setEditFullName(e.target.value)}
                            className="w-full min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                          />
                        </div>
                        <div>
                          <label className="block font-label text-label-sm text-midnight-navy mb-1">Father's Name</label>
                          <input
                            required
                            value={editFatherName}
                            onChange={(e) => setEditFatherName(e.target.value)}
                            className="w-full min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                          />
                        </div>
                        <div>
                          <label className="block font-label text-label-sm text-midnight-navy mb-1">Student Phone</label>
                          <input
                            required
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                            className="w-full min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                          />
                        </div>
                        <div>
                          <label className="block font-label text-label-sm text-midnight-navy mb-1">Guardian Phone</label>
                          <input
                            required
                            value={editGuardianPhone}
                            onChange={(e) => setEditGuardianPhone(e.target.value)}
                            className="w-full min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                          />
                        </div>
                        <div>
                          <label className="block font-label text-label-sm text-midnight-navy mb-1">CNIC</label>
                          <input
                            required
                            value={editCnic}
                            onChange={(e) => setEditCnic(e.target.value)}
                            className="w-full min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                          />
                        </div>
                        <div>
                          <label className="block font-label text-label-sm text-midnight-navy mb-1">Qualification</label>
                          <input
                            required
                            value={editQualification}
                            onChange={(e) => setEditQualification(e.target.value)}
                            className="w-full min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                          />
                        </div>
                        <div>
                          <label className="block font-label text-label-sm text-midnight-navy mb-1">Assigned Batch</label>
                          <select
                            disabled={!isSuperAdmin}
                            value={editBatchNumber}
                            onChange={(e) => setEditBatchNumber(Number(e.target.value) as BatchNumber)}
                            className="w-full min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm"
                          >
                            {BATCHES.map((b) => (
                              <option key={b.id} value={b.batchNumber}>{b.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-label text-label-sm text-midnight-navy mb-1">Total Fee (PKR)</label>
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={editTotalFee}
                            onChange={(e) => setEditTotalFee(Number(e.target.value) || 0)}
                            className="w-full min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm tabular-nums"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block font-label text-label-sm text-midnight-navy mb-1">Residential Address</label>
                          <input
                            required
                            value={editAddress}
                            onChange={(e) => setEditAddress(e.target.value)}
                            className="w-full min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                          />
                        </div>
                        <div className="sm:col-span-2 flex justify-end gap-2">
                          <button
                            type="submit"
                            className="min-h-[40px] px-5 rounded-lg bg-midnight-navy text-pure-white font-label text-label-sm"
                          >
                            Save Student Changes
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="bg-light-surface border border-light-outline-variant rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-body-sm">
                        <div>
                          <div className="text-light-on-surface-variant">Father's Name</div>
                          <div className="font-medium text-midnight-navy">{selectedStudent.fatherName}</div>
                        </div>
                        <div>
                          <div className="text-light-on-surface-variant">Date of Birth</div>
                          <div className="font-medium text-midnight-navy tabular-nums">{selectedStudent.dateOfBirth}</div>
                        </div>
                        <div>
                          <div className="text-light-on-surface-variant">CNIC / B-Form</div>
                          <div className="font-medium text-midnight-navy tabular-nums">{selectedStudent.cnic}</div>
                        </div>
                        <div>
                          <div className="text-light-on-surface-variant">Phone / WhatsApp</div>
                          <div className="font-medium text-midnight-navy tabular-nums ltr-isolate">{selectedStudent.phone}</div>
                        </div>
                        <div>
                          <div className="text-light-on-surface-variant">Guardian Phone</div>
                          <div className="font-medium text-midnight-navy tabular-nums ltr-isolate">{selectedStudent.guardianPhone}</div>
                        </div>
                        <div>
                          <div className="text-light-on-surface-variant">Portal Email</div>
                          <div className="font-medium text-midnight-navy break-all">{selectedStudent.email}</div>
                        </div>
                        <div>
                          <div className="text-light-on-surface-variant">Qualification</div>
                          <div className="font-medium text-midnight-navy">{selectedStudent.qualification}</div>
                        </div>
                        <div>
                          <div className="text-light-on-surface-variant">Admission Date</div>
                          <div className="font-medium text-midnight-navy tabular-nums">{selectedStudent.admissionDate}</div>
                        </div>
                        <div>
                          <div className="text-light-on-surface-variant">Public Consent</div>
                          <div className="font-medium text-midnight-navy">
                            {selectedStudent.publicShowcaseConsent ? 'Granted' : 'Private Only'}
                          </div>
                        </div>
                        <div className="sm:col-span-3">
                          <div className="text-light-on-surface-variant">Address</div>
                          <div className="font-medium text-midnight-navy">{selectedStudent.address}</div>
                        </div>
                      </div>
                    )}

                    <div className="bg-light-surface border border-light-outline-variant rounded-xl p-5">
                      <div className="font-headline text-title-md text-midnight-navy mb-2">
                        All-in-One Program ({ALL_IN_ONE_MODULES.length} Modules Included)
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 font-body text-body-sm text-light-on-surface-variant">
                        {ALL_IN_ONE_MODULES.map((m) => (
                          <div key={m.code} className="p-2 rounded bg-mist text-midnight-navy">
                            {m.order}. {m.name}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Showcase Photo Editor & Parent Portal 24h Magic Link */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!photoUrlInput.trim()) return;
                          updateStudentPhotoUrl(selectedStudent.id, photoUrlInput.trim());
                          setActionBanner('Admin showcase photo updated.');
                        }}
                        className="bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-col gap-3"
                      >
                        <h3 className="font-headline text-title-md text-midnight-navy">
                          Admin Showcase Photo (Read-Only for Student)
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Only Admins can upload or replace verified student showcase photos used on ID profiles and Student of the Week / Month cards.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="url"
                            value={photoUrlInput}
                            onChange={(e) => setPhotoUrlInput(e.target.value)}
                            placeholder="https://... (Portrait photo URL)"
                            className="flex-1 min-w-[200px] min-h-[38px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                          />
                          <button
                            type="submit"
                            className="min-h-[38px] px-4 rounded-lg bg-midnight-navy text-pure-white font-label text-label-sm"
                          >
                            Update Photo
                          </button>
                        </div>
                      </form>

                      <div className="bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-col gap-3">
                        <h3 className="font-headline text-title-md text-midnight-navy">
                          Parent Portal View &amp; Weekly WhatsApp Digest
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Generate a 24-hour single-session Parent View link or send the Saturday WhatsApp digest to <span className="ltr-isolate tabular-nums">{selectedStudent.guardianPhone}</span>.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const tok = generateParentMagicLink(selectedStudent.id);
                              setGeneratedParentToken(tok.token);
                              setActionBanner(`Generated 24h Parent Magic Link: /parent/${tok.token}`);
                            }}
                            className="min-h-[38px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm"
                          >
                            Generate 24h Parent Link
                          </button>
                          <a
                            href={generatedParentToken ? buildWeeklyParentWhatsAppDigest({
                              student: selectedStudent,
                              evalMetrics: studentSummary.evalMetrics,
                              remainingBalance: studentSummary.remaining,
                              magicLink: `${window.location.origin}/parent/${generatedParentToken}`,
                            }) : '#'}
                            onClick={(event) => {
                              if (!generatedParentToken) {
                                event.preventDefault();
                                setActionBanner('Pehle Generate 24h Parent Link par click karein; koi demo link use nahi hota.');
                              }
                            }}
                            target={generatedParentToken ? '_blank' : undefined}
                            rel={generatedParentToken ? 'noopener noreferrer' : undefined}
                            aria-disabled={!generatedParentToken}
                            className={`min-h-[38px] px-4 rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-sm inline-flex items-center gap-1.5 ${generatedParentToken ? '' : 'opacity-50 cursor-not-allowed'}`}
                          >
                            <span className="material-symbols-outlined text-[16px]">chat</span>
                            <span>Send Weekly Digest</span>
                          </a>
                        </div>
                        {generatedParentToken && (
                          <div className="p-2.5 rounded-lg bg-mist border border-light-outline-variant flex flex-wrap items-center justify-between gap-2 text-[12px]">
                            <code className="font-mono text-midnight-navy break-all">
                              /parent/{generatedParentToken}
                            </code>
                            <Link
                              to={`/parent/${generatedParentToken}`}
                              className="font-label text-light-primary hover:underline"
                            >
                              Open Parent Portal →
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Performance vs Class Average & Proactive Coaching Interventions */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-col gap-3">
                        <h3 className="font-headline text-title-md text-midnight-navy">
                          Performance vs Class Average
                        </h3>
                        {(
                          [
                            {
                              label: 'Unified Composite Score (%)',
                              stu: studentSummary.evalMetrics.compositeScore,
                              batch: studentSummary.batchAvg.composite,
                              acad: studentSummary.academyAvg.composite,
                            },
                            {
                              label: 'English Typing (WPM)',
                              stu: studentSummary.evalMetrics.avgEnWpm,
                              batch: studentSummary.batchAvg.enWpm,
                              acad: studentSummary.academyAvg.enWpm,
                            },
                            {
                              label: 'Urdu Typing (WPM)',
                              stu: studentSummary.evalMetrics.avgUrWpm,
                              batch: studentSummary.batchAvg.urWpm,
                              acad: studentSummary.academyAvg.urWpm,
                            },
                            {
                              label: 'Daily Test Avg (%)',
                              stu: studentSummary.evalMetrics.dailyTestAverage,
                              batch: studentSummary.batchAvg.testAvg,
                              acad: studentSummary.academyAvg.testAvg,
                            },
                          ] as const
                        ).map((row) => (
                          <div key={row.label} className="p-3 rounded-lg bg-mist border border-light-outline-variant flex flex-col gap-1.5">
                            <div className="flex flex-wrap justify-between text-[12px]">
                              <span className="font-label text-midnight-navy">{row.label}</span>
                              <span className="tabular-nums text-light-on-surface-variant">
                                Student: <strong className="text-midnight-navy">{row.stu}</strong> • Batch Avg: {row.batch} • Academy Avg: {row.acad}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-light-outline-variant/50 overflow-hidden">
                              <div className="h-full bg-light-primary rounded-full" style={{ width: `${Math.min(100, row.stu)}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-col gap-3">
                        <h3 className="font-headline text-title-md text-midnight-navy">
                          Predictive Risk Drivers &amp; Proactive Coaching
                        </h3>
                        <div className="p-3 rounded-lg bg-mist border border-light-outline-variant text-body-sm">
                          <div className="font-label text-label-sm text-midnight-navy">
                            Risk Assessment: {studentSummary.risk.tier.toUpperCase()} ({studentSummary.risk.riskScore}/100)
                          </div>
                          <ul className="mt-1 list-disc pl-5 text-light-on-surface-variant">
                            {studentSummary.risk.drivers.map((drv, i) => (
                              <li key={i}>{drv}</li>
                            ))}
                          </ul>
                        </div>
                        {studentSummary.coaching.map((rec) => (
                          <div key={rec.id} className="p-3 rounded-lg bg-soft-cream border border-light-outline-variant">
                            <div className="font-label text-label-sm text-midnight-navy">{rec.title}</div>
                            <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">{rec.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: MANUAL ATTENDANCE (ADMIN-MANUAL -> EDIT & DELETE ALLOWED) */}
                {profileTab === 'attendance' && (
                  <div className="flex flex-col gap-5">
                    <form
                      onSubmit={handleAddManualAttendance}
                      className="bg-light-surface border border-light-outline-variant rounded-xl p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
                    >
                      <div>
                        <label className="block font-label text-label-sm text-midnight-navy mb-1">Date</label>
                        <input
                          type="date"
                          required
                          value={attDate}
                          onChange={(e) => setAttDate(e.target.value)}
                          className="w-full min-h-[38px] rounded-lg border border-light-outline-variant px-2.5 text-body-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-label text-label-sm text-midnight-navy mb-1">Status</label>
                        <select
                          value={attStatus}
                          onChange={(e) => setAttStatus(e.target.value as AttendanceStatus)}
                          className="w-full min-h-[38px] rounded-lg border border-light-outline-variant bg-light-surface px-2.5 text-body-sm"
                        >
                          <option value="present">Present</option>
                          <option value="absent">Absent</option>
                          <option value="leave">Leave</option>
                          <option value="holiday">Holiday</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-label text-label-sm text-midnight-navy mb-1">Check-In</label>
                        <input
                          type="time"
                          value={attCheckIn}
                          onChange={(e) => setAttCheckIn(e.target.value)}
                          className="w-full min-h-[38px] rounded-lg border border-light-outline-variant px-2.5 text-body-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-label text-label-sm text-midnight-navy mb-1">Reason (Optional)</label>
                        <input
                          value={attReason}
                          onChange={(e) => setAttReason(e.target.value)}
                          placeholder="e.g., Sick leave"
                          className="w-full min-h-[38px] rounded-lg border border-light-outline-variant px-2.5 text-body-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        className="min-h-[38px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm"
                      >
                        Save Manual Attendance
                      </button>
                    </form>

                    <div className="bg-light-surface border border-light-outline-variant rounded-xl divide-y divide-light-outline-variant">
                      {studentSummary.myAtt.length === 0 ? (
                        <div className="p-6 text-center text-body-sm text-light-on-surface-variant">
                          Is student ka abhi koi attendance record darj nahi hai. Upar form se manual attendance add karein.
                        </div>
                      ) : (
                        studentSummary.myAtt.map((a) => {
                          const canEdit = canAdminModifyStudentSubrecord(
                            a.origin ?? 'admin_manual',
                            'edit',
                            actorRole
                          ).allowed;
                          const canDel = canAdminModifyStudentSubrecord(
                            a.origin ?? 'admin_manual',
                            'delete',
                            actorRole
                          ).allowed;
                          return (
                            <div key={a.id} className="p-4 flex flex-col gap-3 text-body-sm">
                              {editingAttId === a.id ? (
                                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end bg-mist p-3 rounded-lg border border-light-primary/30">
                                  <div>
                                    <label className="block font-label text-[11px] text-midnight-navy mb-1">Date</label>
                                    <input type="date" value={editAttDate} onChange={(e) => setEditAttDate(e.target.value)} className="w-full min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-2 text-body-sm" />
                                  </div>
                                  <div>
                                    <label className="block font-label text-[11px] text-midnight-navy mb-1">Status</label>
                                    <select value={editAttStatus} onChange={(e) => setEditAttStatus(e.target.value as AttendanceStatus)} className="w-full min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-2 text-body-sm">
                                      <option value="present">Present</option>
                                      <option value="absent">Absent</option>
                                      <option value="leave">Leave</option>
                                      <option value="holiday">Holiday</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block font-label text-[11px] text-midnight-navy mb-1">Check-In</label>
                                    <input type="time" value={editAttCheckIn} onChange={(e) => setEditAttCheckIn(e.target.value)} className="w-full min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-2 text-body-sm" />
                                  </div>
                                  <div>
                                    <label className="block font-label text-[11px] text-midnight-navy mb-1">Check-Out</label>
                                    <input type="time" value={editAttCheckOut} onChange={(e) => setEditAttCheckOut(e.target.value)} className="w-full min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-2 text-body-sm" />
                                  </div>
                                  <div>
                                    <label className="block font-label text-[11px] text-midnight-navy mb-1">Reason / Note</label>
                                    <input value={editAttReason} onChange={(e) => setEditAttReason(e.target.value)} placeholder="Optional note..." className="w-full min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-2 text-body-sm" />
                                  </div>
                                  <div className="sm:col-span-5 flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        void updateAttendanceRecord(a.id, {
                                          date: editAttDate,
                                          status: editAttStatus,
                                          checkIn: editAttStatus === 'present' ? editAttCheckIn || undefined : undefined,
                                          checkOut: editAttStatus === 'present' ? editAttCheckOut || undefined : undefined,
                                          reason: editAttReason.trim() || undefined,
                                        }).then((updated) => {
                                          if (updated) {
                                            setEditingAttId(null);
                                            setActionBanner(`Attendance record for ${editAttDate} updated & saved.`);
                                          } else {
                                            setActionBanner('Attendance update failed. Please check your batch access.');
                                          }
                                        });
                                      }}
                                      className="min-h-[34px] px-4 rounded bg-midnight-navy text-pure-white font-label text-label-sm"
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingAttId(null)}
                                      className="min-h-[34px] px-3 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <div className="font-medium text-midnight-navy tabular-nums">
                                      {a.date} · <span className="capitalize font-semibold">{a.status}</span>{' '}
                                      {a.lateMinutes > 0 ? `(${a.lateMinutes}m late)` : ''}
                                    </div>
                                    <div className="text-light-on-surface-variant tabular-nums">
                                      In: {a.checkIn || '—'} · Out: {a.checkOut || '—'} {a.reason ? `· ${a.reason}` : ''}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-label text-light-on-surface-variant">
                                      Admin Manual
                                    </span>
                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingAttId(a.id);
                                          setEditAttDate(a.date);
                                          setEditAttStatus(a.status);
                                          setEditAttCheckIn(a.checkIn || '');
                                          setEditAttCheckOut(a.checkOut || '');
                                          setEditAttReason(a.reason || '');
                                        }}
                                        className="min-h-[32px] px-3 rounded border border-midnight-navy/30 text-midnight-navy font-label text-label-sm hover:bg-mist"
                                      >
                                        Edit
                                      </button>
                                    )}
                                    {canDel && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          void deleteAttendanceRecord(a.id).then((deleted) => {
                                            setActionBanner(deleted
                                              ? `Deleted manual attendance entry for ${a.date}.`
                                              : 'Attendance record could not be deleted.');
                                          });
                                        }}
                                        className="min-h-[32px] px-2.5 rounded border border-danger text-danger font-label text-label-sm hover:bg-danger-soft"
                                      >
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 3: DAILY TYPING (SYSTEM-GENERATED -> STRICTLY LOCKED READ-ONLY) */}
                {profileTab === 'typing' && (
                  <div className="flex flex-col gap-4">
                    <div
                      className="p-4 rounded-xl bg-mist border border-light-outline-variant flex items-center gap-3"
                      data-testid="typing-provenance-lock"
                    >
                      <span className="material-symbols-outlined text-midnight-navy">lock</span>
                      <div className="font-body text-body-sm text-midnight-navy">
                        <strong>System-Recorded Performance (Read-Only):</strong> Typing WPM, accuracy, errors, and active seconds are recorded by the system timer and cannot be edited or deleted by Admins.
                      </div>
                    </div>

                    <div className="bg-light-surface border border-light-outline-variant rounded-xl divide-y divide-light-outline-variant">
                      {studentSummary.myTyping.length === 0 ? (
                        <div className="p-5 text-body-sm text-light-on-surface-variant">No typing sessions recorded yet.</div>
                      ) : (
                        studentSummary.myTyping.map((t) => (
                          <div key={t.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-body-sm">
                            <div>
                              <div className="font-medium text-midnight-navy">
                                {t.date} • Lesson {t.lessonNumber} ({t.language === 'en' ? 'English QWERTY' : 'Urdu Phonetic'})
                              </div>
                              <div className="text-light-on-surface-variant tabular-nums">
                                Active: {Math.round(t.activeSeconds / 60)} min • Errors: {t.errors} • Status: {t.status}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-headline text-title-md text-light-primary tabular-nums">
                                {t.wpm} WPM • {t.accuracy}%
                              </span>
                              <span className="px-2.5 py-1 rounded bg-mist font-label text-[11px] text-light-on-surface-variant inline-flex items-center gap-1">
                                <span className="material-symbols-outlined text-[14px]">lock</span>
                                System Locked
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 4: DAILY TESTS (SYSTEM-GRADED -> STRICTLY LOCKED READ-ONLY) */}
                {profileTab === 'tests' && (
                  <div className="flex flex-col gap-4">
                    <div
                      className="p-4 rounded-xl bg-mist border border-light-outline-variant flex items-center gap-3"
                      data-testid="tests-provenance-lock"
                    >
                      <span className="material-symbols-outlined text-midnight-navy">lock</span>
                      <div className="font-body text-body-sm text-midnight-navy">
                        <strong>System-Graded Daily Tests (Read-Only):</strong> MCQ test attempts and scores are auto-graded by the system and locked against manual edits or deletion.
                      </div>
                    </div>

                    <div className="bg-light-surface border border-light-outline-variant rounded-xl divide-y divide-light-outline-variant">
                      {studentSummary.myAttempts.length === 0 ? (
                        <div className="p-6 text-center text-body-sm text-light-on-surface-variant">
                          Is student ne abhi tak koi Daily Test submit nahi kiya hai. Jab student test submit karega to mukammal score aur answer breakdown yahan nazar aayega.
                        </div>
                      ) : (
                        studentSummary.myAttempts.map((att) => {
                          const test = dailyTests.find((dt) => dt.id === att.testId);
                          const isExpanded = expandedAttemptId === att.id;
                          return (
                            <div key={att.id} className="p-4 flex flex-col gap-3 text-body-sm">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <div className="font-medium text-midnight-navy">
                                    {test?.title ?? att.testId}
                                  </div>
                                  <div className="text-light-on-surface-variant tabular-nums">
                                    Date: {test?.date ?? '—'} · Submitted: {att.submittedAt?.slice(0, 10) ?? '—'} ·{' '}
                                    {att.integrityFlagged ? 'Integrity Flagged' : 'Verified Clean'}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2.5">
                                  <span className="font-headline text-title-md text-inspire-teal tabular-nums font-bold">
                                    {att.scorePercent ?? 0}%
                                  </span>
                                  {test && (
                                    <button
                                      type="button"
                                      onClick={() => setExpandedAttemptId(isExpanded ? null : att.id)}
                                      className="min-h-[32px] px-3 rounded border border-light-outline-variant font-label text-label-sm text-midnight-navy hover:bg-mist"
                                    >
                                      {isExpanded ? 'Hide Answers' : 'View Breakdown'}
                                    </button>
                                  )}
                                </div>
                              </div>
                              {isExpanded && test && (
                                <div className="bg-mist rounded-lg border border-light-outline-variant p-3 flex flex-col gap-2">
                                  {test.questions.map((q, idx) => {
                                    const picked = att.answers[q.id];
                                    const ok = picked === q.correctKey;
                                    return (
                                      <div key={q.id} className={`p-2.5 rounded border text-[12.5px] ${ok ? 'bg-success-soft/40 border-success/30' : 'bg-danger-soft/40 border-danger/30'}`}>
                                        <div className="font-medium text-midnight-navy">
                                          {idx + 1}. {q.prompt}
                                        </div>
                                        <div className="mt-1 text-[11.5px] text-midnight-navy/80">
                                          Student Choice: <strong>{picked ?? 'Blank'}</strong> · Correct Key: <strong className="text-success">{q.correctKey}</strong>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 5: DAILY DIARY (STUDENT-AUTHORED -> CONTENT LOCKED, REVIEW ALLOWED) */}
                {profileTab === 'diary' && (
                  <div className="flex flex-col gap-4">
                    <div className="p-4 rounded-xl bg-mist border border-light-outline-variant flex items-center gap-3">
                      <span className="material-symbols-outlined text-midnight-navy">edit_off</span>
                      <div className="font-body text-body-sm text-midnight-navy">
                        <strong>Student-Authored Diary (Original Content Locked):</strong> Student topic, summary, and uploaded work cannot be modified or deleted by Admins. You may add or update instructor review feedback below.
                      </div>
                    </div>

                    {studentSummary.myDiaries.length === 0 ? (
                      <div className="bg-light-surface border border-light-outline-variant rounded-xl p-5 text-body-sm text-light-on-surface-variant">
                        No Daily Diary entries submitted by this student yet.
                      </div>
                    ) : (
                      studentSummary.myDiaries.map((d) => (
                        <AdminDiaryCard
                          key={d.id}
                          entry={d}
                          student={selectedStudent}
                          showStudentHeader={false}
                          feedbackValue={diaryFeedbackMap[d.id] ?? d.feedback ?? ''}
                          onFeedbackChange={(val) =>
                            setDiaryFeedbackMap((prev) => ({ ...prev, [d.id]: val }))
                          }
                          onSubmitReview={(fb) => {
                            reviewDiaryEntry(d.id, fb);
                            setActionBanner('Instructor diary feedback saved.');
                          }}
                          moderationReasonValue={diaryModReasonMap[d.id] ?? ''}
                          onModerationReasonChange={(val) =>
                            setDiaryModReasonMap((prev) => ({ ...prev, [d.id]: val }))
                          }
                          onModerateDelete={(reason) => {
                            if (!reason.trim()) {
                              setActionBanner(
                                'Provide a mandatory moderation reason before removing an invalid diary entry.'
                              );
                              return;
                            }
                            moderateDeleteDiaryEntry(d.id, reason.trim());
                            setActionBanner(
                              `Policy moderation removed invalid diary entry (${d.date}) and logged to immutable audit trail.`
                            );
                          }}
                          onInspectAttachments={(attachments, index) =>
                            setDiaryLightbox({
                              attachments,
                              index,
                              title: `${selectedStudent.fullName} — ${d.topic}`,
                              subtitle: `${d.date} · ${d.moduleName || 'Daily Diary'}`,
                            })
                          }
                        />
                      ))
                    )}
                  </div>
                )}

                {/* TAB 6: FEES & RECEIPTS */}
                {profileTab === 'fees' && (
                  <div className="flex flex-col gap-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-4 rounded-xl bg-light-surface border border-light-outline-variant">
                        <div className="font-label text-label-sm text-light-on-surface-variant">Total Package</div>
                        <div className="font-headline text-title-lg text-midnight-navy tabular-nums">
                          {formatPKR(selectedStudent.totalFee)}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-light-surface border border-light-outline-variant">
                        <div className="font-label text-label-sm text-light-on-surface-variant">Collected</div>
                        <div className="font-headline text-title-lg text-inspire-teal tabular-nums">
                          {formatPKR(studentSummary.paid)}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-light-surface border border-light-outline-variant">
                        <div className="font-label text-label-sm text-light-on-surface-variant">Remaining</div>
                        <div className="font-headline text-title-lg text-warning tabular-nums">
                          {formatPKR(studentSummary.remaining)}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-light-surface border border-light-outline-variant">
                        <div className="font-label text-label-sm text-light-on-surface-variant">Monthly Plan</div>
                        <div className="font-headline text-title-lg text-midnight-navy tabular-nums">
                          {formatPKR(selectedStudent.monthlyInstallment)}
                        </div>
                      </div>
                    </div>

                    {studentSummary.stuInstallmentPlan && (
                      <div className="bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-headline text-title-md text-midnight-navy">
                              Custom Installment Schedule ({studentSummary.stuInstallmentPlan.presetType.replace(/_/g, ' ')})
                            </h3>
                            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                              Net Payable: {formatPKR(studentSummary.stuInstallmentPlan.netPayable)} · Discount: {formatPKR(studentSummary.stuInstallmentPlan.discountAmount)}
                            </p>
                          </div>
                          <Link to="/admin/fees" className="font-label text-label-sm text-light-primary hover:underline">
                            Edit in Fee Builder →
                          </Link>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {studentSummary.stuInstallmentPlan.rows.map((row) => (
                            <div key={row.id} className="p-3 rounded-lg bg-mist border border-light-outline-variant flex flex-col gap-2 text-body-sm">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-label text-midnight-navy font-semibold">{row.label}</div>
                                  <div className="text-[12px] text-light-on-surface-variant tabular-nums">Due {row.dueDate}</div>
                                </div>
                                <div className="text-right tabular-nums">
                                  <div className="font-semibold text-midnight-navy">{formatPKR(row.amount)}</div>
                                  <div className={`text-[10.5px] uppercase font-bold ${row.status === 'paid' ? 'text-success' : row.status === 'waived' ? 'text-slate' : 'text-warning'}`}>
                                    {row.status}
                                  </div>
                                </div>
                              </div>
                              <div className="flex gap-1.5 pt-1 border-t border-light-outline-variant">
                                {(['pending', 'waived'] as const).map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={async () => {
                                      const updated = await updateInstallmentRowStatus(selectedStudent.id, row.id, st);
                                      setActionBanner(
                                        updated
                                          ? `${row.label} status updated to ${st.toUpperCase()}.`
                                          : 'Installment status update nahi ho saka. Paid status receipt se hi update hota hai.'
                                      );
                                    }}
                                    className={`flex-1 min-h-[28px] rounded font-label text-[10.5px] capitalize border transition-colors ${
                                      row.status === st
                                        ? 'bg-midnight-navy text-pure-white border-midnight-navy'
                                        : 'bg-light-surface text-midnight-navy border-light-outline-variant hover:bg-soft-cream'
                                    }`}
                                  >
                                    {st}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Quick Manual Fee Entry */}
                    <div className="bg-light-surface border border-light-outline-variant rounded-xl p-4 flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-headline text-title-md text-midnight-navy">
                          Fee Receipts ({studentSummary.myPayments.length})
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAddPayForm((v) => !v)}
                          className="min-h-[36px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm"
                        >
                          {showAddPayForm ? 'Cancel' : '+ Record Fee Payment'}
                        </button>
                      </div>

                      {showAddPayForm && (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const amt = Math.max(100, Number(payAmount) || 0);
                            try {
                              const created = await recordFeePayment({
                                studentId: selectedStudent.id,
                                amount: amt,
                                paidAt: payDate,
                                method: payMethod,
                                reference: payRef.trim() || `REF-${Date.now().toString().slice(-5)}`,
                                installmentLabel: payLabel.trim() || undefined,
                                notes: payNotes.trim() || undefined,
                              });
                              setShowAddPayForm(false);
                              setPayRef('');
                              setPayLabel('');
                              setPayNotes('');
                              setAdminSelectedReceipt(created);
                              setActionBanner(`Receipt ${created.receiptNumber} issued for ${formatPKR(amt)}.`);
                            } catch (error) {
                              setActionBanner(error instanceof Error ? error.message : 'Fee payment could not be saved.');
                            }
                          }}
                          className="grid grid-cols-1 sm:grid-cols-6 gap-2.5 p-3 rounded-lg bg-mist border border-light-outline-variant items-end"
                        >
                          <div>
                            <label className="block font-label text-[11px] mb-1">Amount (PKR)</label>
                            <input type="number" required min={100} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-2.5 text-body-sm tabular-nums" />
                          </div>
                          <div>
                            <label className="block font-label text-[11px] mb-1">Date</label>
                            <input type="date" required value={payDate} onChange={(e) => setPayDate(e.target.value)} className="w-full min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-2.5 text-body-sm" />
                          </div>
                          <div>
                            <label className="block font-label text-[11px] mb-1">Method</label>
                            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as FeePayment['method'])} className="w-full min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-2 text-body-sm">
                              <option value="cash">Cash</option>
                              <option value="jazzcash">JazzCash</option>
                              <option value="easypaisa">Easypaisa</option>
                              <option value="bank_transfer">Bank Transfer</option>
                            </select>
                          </div>
                          <div>
                            <label className="block font-label text-[11px] mb-1">Reference</label>
                            <input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="JC-12345" className="w-full min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-2.5 text-body-sm" />
                          </div>
                          <div>
                            <label className="block font-label text-[11px] mb-1">Installment Label</label>
                            <input value={payLabel} onChange={(e) => setPayLabel(e.target.value)} placeholder="Dec 2026" className="w-full min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-2.5 text-body-sm" />
                          </div>
                          <button type="submit" className="min-h-[36px] px-4 rounded bg-midnight-navy text-pure-white font-label text-label-sm">
                            Save &amp; Receipt
                          </button>
                        </form>
                      )}
                    </div>

                    <div className="bg-light-surface border border-light-outline-variant rounded-xl divide-y divide-light-outline-variant">
                      {studentSummary.myPayments.length === 0 ? (
                        <div className="p-6 text-center text-body-sm text-light-on-surface-variant">
                          Abhi tak is student ki koi fee receipt darj nahi hui hai. Upar "+ Record Fee Payment" button se pehli receipt banayein.
                        </div>
                      ) : (
                        studentSummary.myPayments.map((p) => {
                          const canEdit =
                            !p.reversedAt &&
                            canAdminModifyStudentSubrecord(p.origin ?? 'admin_manual', 'edit', actorRole).allowed;
                          return (
                            <div key={p.id} className="p-4 flex flex-col gap-2.5 text-body-sm">
                              {editingPayId === p.id ? (
                                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 p-3 rounded-lg bg-mist border border-light-primary/30 items-end">
                                  <div>
                                    <label className="block font-label text-[11px] mb-1">Date</label>
                                    <input type="date" value={editPayDate} onChange={(e) => setEditPayDate(e.target.value)} className="w-full min-h-[34px] rounded border border-light-outline-variant bg-light-surface px-2 text-body-sm" />
                                  </div>
                                  <div>
                                    <label className="block font-label text-[11px] mb-1">Method</label>
                                    <select value={editPayMethod} onChange={(e) => setEditPayMethod(e.target.value as FeePayment['method'])} className="w-full min-h-[34px] rounded border border-light-outline-variant bg-light-surface px-2 text-body-sm">
                                      <option value="cash">Cash</option>
                                      <option value="jazzcash">JazzCash</option>
                                      <option value="easypaisa">Easypaisa</option>
                                      <option value="bank_transfer">Bank Transfer</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block font-label text-[11px] mb-1">Reference</label>
                                    <input value={editPayRef} onChange={(e) => setEditPayRef(e.target.value)} className="w-full min-h-[34px] rounded border border-light-outline-variant bg-light-surface px-2 text-body-sm" />
                                  </div>
                                  <div>
                                    <label className="block font-label text-[11px] mb-1">Label</label>
                                    <input value={editPayLabel} onChange={(e) => setEditPayLabel(e.target.value)} className="w-full min-h-[34px] rounded border border-light-outline-variant bg-light-surface px-2 text-body-sm" />
                                  </div>
                                  <div>
                                    <label className="block font-label text-[11px] mb-1">Notes</label>
                                    <input value={editPayNotes} onChange={(e) => setEditPayNotes(e.target.value)} className="w-full min-h-[34px] rounded border border-light-outline-variant bg-light-surface px-2 text-body-sm" />
                                  </div>
                                  <div className="sm:col-span-5 flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateFeePaymentRecord(p.id, {
                                          paidAt: editPayDate,
                                          method: editPayMethod,
                                          reference: editPayRef.trim() || p.reference,
                                          installmentLabel: editPayLabel.trim() || undefined,
                                          notes: editPayNotes.trim() || undefined,
                                        });
                                        setEditingPayId(null);
                                        setActionBanner(`Receipt ${p.receiptNumber} updated & logged.`);
                                      }}
                                      className="min-h-[32px] px-4 rounded bg-midnight-navy text-pure-white font-label text-label-sm"
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingPayId(null)}
                                      className="min-h-[32px] px-3 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <div className={`font-medium tabular-nums ${p.reversedAt ? 'line-through text-danger' : 'text-midnight-navy'}`}>
                                      {p.receiptNumber} · {p.paidAt} {p.installmentLabel ? `· ${p.installmentLabel}` : ''}
                                    </div>
                                    <div className="text-light-on-surface-variant capitalize text-[12px]">
                                      {p.method.replace('_', ' ')} ({p.reference}) · Recorded by {p.recordedBy}
                                      {p.reversedAt ? ` · Reversed: ${p.reversalReason}` : ''}
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-headline text-title-md text-midnight-navy tabular-nums font-bold">
                                      {formatPKR(p.amount)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setAdminSelectedReceipt(p)}
                                      className="min-h-[32px] px-2.5 rounded border border-light-outline-variant text-midnight-navy font-label text-[11.5px] hover:bg-mist inline-flex items-center gap-1"
                                    >
                                      <span className="material-symbols-outlined text-[14px]">receipt_long</span>
                                      <span>View Receipt</span>
                                    </button>
                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingPayId(p.id);
                                          setEditPayDate(p.paidAt);
                                          setEditPayMethod(p.method);
                                          setEditPayRef(p.reference);
                                          setEditPayLabel(p.installmentLabel || '');
                                          setEditPayNotes(p.notes || '');
                                        }}
                                        className="min-h-[32px] px-2.5 rounded border border-midnight-navy/30 text-midnight-navy font-label text-[11.5px] hover:bg-mist"
                                      >
                                        Edit
                                      </button>
                                    )}
                                    {isSuperAdmin && !p.reversedAt && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          reverseFeePayment(p.id, 'Corrected by Super Admin via Student 360 profile');
                                          setActionBanner(`Receipt ${p.receiptNumber} reversed & logged.`);
                                        }}
                                        className="min-h-[32px] px-2.5 rounded border border-danger text-danger font-label text-[11.5px] hover:bg-danger-soft"
                                      >
                                        Reverse
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 7: PORTFOLIO (STUDENT-AUTHORED -> CONTENT LOCKED, VISIBILITY MODERATION) */}
                {profileTab === 'portfolio' && (
                  <div className="flex flex-col gap-4">
                    <div className="p-4 rounded-xl bg-mist border border-light-outline-variant flex items-center gap-3">
                      <span className="material-symbols-outlined text-midnight-navy">lock</span>
                      <div className="font-body text-body-sm text-midnight-navy">
                        <strong>Student-Authored Portfolio:</strong> Project titles, descriptions, and screenshots belong to the student and cannot be edited or deleted by Admins. You may moderate showcase visibility (`public` / `private`).
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {studentSummary.myProjects.length === 0 ? (
                        <div className="p-5 bg-light-surface border border-light-outline-variant rounded-xl text-body-sm text-light-on-surface-variant">
                          No portfolio projects uploaded yet.
                        </div>
                      ) : (
                        studentSummary.myProjects.map((proj) => (
                          <div
                            key={proj.id}
                            className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden flex flex-col"
                          >
                            <img
                              src={proj.imageUrl}
                              alt={proj.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-36 object-cover"
                            />
                            <div className="p-4 flex flex-col gap-2 flex-1">
                              <div className="font-headline text-title-md text-midnight-navy">{proj.title}</div>
                              <p className="font-body text-body-sm text-light-on-surface-variant">{proj.description}</p>
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 mt-auto border-t border-light-outline-variant">
                                <span className="font-label text-label-sm capitalize text-inspire-teal">
                                  Visibility: {proj.visibility}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewProject(proj)}
                                    className="min-h-[32px] px-3 rounded bg-midnight-navy text-pure-white font-label text-label-sm hover:bg-light-primary inline-flex items-center gap-1"
                                  >
                                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">visibility</span>
                                    <span>Preview</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      moderatePortfolioVisibility(
                                        proj.id,
                                        proj.visibility === 'public' ? 'private' : 'public'
                                      );
                                      setActionBanner(`Updated showcase visibility for "${proj.title}".`);
                                    }}
                                    className="min-h-[32px] px-3 rounded border border-light-outline-variant font-label text-label-sm text-midnight-navy hover:bg-mist"
                                  >
                                    Set {proj.visibility === 'public' ? 'Private' : 'Public'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 8: MANUAL ADMIN NOTES, BADGES & CERTIFICATES */}
                {profileTab === 'notes_awards' && (
                  <div className="flex flex-col gap-6">
                    {/* Section A: Internal Admin Notes (admin_manual -> Full Add/Edit/Delete) */}
                    <section className="bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-col gap-4">
                      <div>
                        <h3 className="font-headline text-title-lg text-midnight-navy">
                          Internal Admin Notes (Never Student-Visible)
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Admin-created manual observations can be added, edited, and deleted freely with audit logging.
                        </p>
                      </div>

                      <form onSubmit={handleAddNote} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <input
                          required
                          value={noteTitle}
                          onChange={(e) => setNoteTitle(e.target.value)}
                          placeholder="Note title (e.g., Discipline & Mentoring)"
                          className="sm:col-span-4 min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                        />
                        <input
                          required
                          value={noteContent}
                          onChange={(e) => setNoteContent(e.target.value)}
                          placeholder="Write internal observation..."
                          className="sm:col-span-6 min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                        />
                        <button
                          type="submit"
                          className="sm:col-span-2 min-h-[40px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm"
                        >
                          Add Note
                        </button>
                      </form>

                      <div className="flex flex-col gap-3">
                        {studentSummary.myNotes.length === 0 ? (
                          <div className="p-4 rounded-lg bg-mist text-body-sm text-light-on-surface-variant">
                            Is student ke liye abhi koi internal admin note darj nahi hai. Upar form se pehla note add karein.
                          </div>
                        ) : (
                        studentSummary.myNotes.map((n) => (
                          <div key={n.id} className="p-4 rounded-lg bg-warning-soft/50 border border-warning/40 flex flex-col gap-2">
                            {editingNoteId === n.id ? (
                              <div className="flex flex-col gap-2">
                                <input
                                  value={editNoteTitle}
                                  onChange={(e) => setEditNoteTitle(e.target.value)}
                                  className="min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-3 text-body-sm"
                                />
                                <textarea
                                  rows={2}
                                  value={editNoteContent}
                                  onChange={(e) => setEditNoteContent(e.target.value)}
                                  className="rounded border border-light-outline-variant bg-light-surface p-2.5 text-body-sm"
                                />
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void (async () => {
                                        const saved = await updateStudentNote(n.id, editNoteTitle, editNoteContent);
                                        if (saved) {
                                          setEditingNoteId(null);
                                          setActionBanner('Manual admin note updated in the database.');
                                        } else {
                                          setActionBanner('Manual admin note could not be updated.');
                                        }
                                      })();
                                    }}
                                    className="min-h-[34px] px-3 rounded bg-midnight-navy text-pure-white font-label text-label-sm"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingNoteId(null)}
                                    className="min-h-[34px] px-3 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="font-headline text-title-md text-midnight-navy">{n.title}</div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-label text-[11px] text-midnight-navy bg-light-surface px-2 py-0.5 rounded">
                                      Admin Manual · {n.updatedAt}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingNoteId(n.id);
                                        setEditNoteTitle(n.title);
                                        setEditNoteContent(n.content);
                                      }}
                                      className="min-h-[30px] px-2.5 rounded border border-midnight-navy/30 bg-light-surface font-label text-label-sm text-midnight-navy"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        void (async () => {
                                          const deleted = await deleteStudentNote(n.id);
                                          setActionBanner(deleted ? `Deleted manual note "${n.title}" from the database.` : 'Manual admin note could not be deleted.');
                                        })();
                                      }}
                                      className="min-h-[30px] px-2.5 rounded border border-danger bg-light-surface font-label text-label-sm text-danger"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </div>
                                <p className="font-body text-body-sm text-midnight-navy">{n.content}</p>
                              </>
                            )}
                          </div>
                        ))
                        )}
                      </div>
                    </section>

                    {/* Section B: Student Badges & Awards (Manual Editable/Deletable vs System Locked) */}
                    <section className="bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-col gap-4">
                      <div>
                        <h3 className="font-headline text-title-lg text-midnight-navy">
                          Badges &amp; Recognition Awards
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Only Admin-awarded manual badges can be edited or deleted. System-generated milestone badges remain locked.
                        </p>
                      </div>

                      <form onSubmit={handleAddBadge} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <select
                          value={badgeType}
                          onChange={(e) => setBadgeType(e.target.value as StudentAwardBadge['badgeType'])}
                          className="sm:col-span-3 min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm"
                        >
                          <option value="student_of_week">Student of the Week</option>
                          <option value="student_of_month">Student of the Month</option>
                          <option value="attendance_excellence">Attendance Excellence</option>
                          <option value="custom">Custom Manual Award</option>
                        </select>
                        <input
                          required
                          value={badgeTitle}
                          onChange={(e) => setBadgeTitle(e.target.value)}
                          placeholder="Award title..."
                          className="sm:col-span-3 min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                        />
                        <input
                          value={badgeDesc}
                          onChange={(e) => setBadgeDesc(e.target.value)}
                          placeholder="Reason / award citation..."
                          className="sm:col-span-4 min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                        />
                        <button
                          type="submit"
                          className="sm:col-span-2 min-h-[40px] px-4 rounded-lg bg-midnight-navy text-pure-white font-label text-label-sm"
                        >
                          Award Badge
                        </button>
                      </form>

                      <div className="flex flex-col gap-3">
                        {studentSummary.myBadges.length === 0 ? (
                          <div className="p-4 rounded-lg bg-mist text-body-sm text-light-on-surface-variant">
                            Is student ko abhi koi badge ya award nahi diya gaya. Upar form se pehla badge award karein.
                          </div>
                        ) : (
                        studentSummary.myBadges.map((b) => {
                          const canEdit = canAdminModifyStudentSubrecord(b.origin, 'edit', actorRole).allowed;
                          const canDelete = canAdminModifyStudentSubrecord(b.origin, 'delete', actorRole).allowed;
                          return (
                            <div
                              key={b.id}
                              className="p-4 rounded-lg bg-mist border border-light-outline-variant flex flex-col gap-2"
                            >
                              {editingBadgeId === b.id ? (
                                <div className="flex flex-col gap-2">
                                  <input
                                    value={editBadgeTitle}
                                    onChange={(e) => setEditBadgeTitle(e.target.value)}
                                    className="min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-3 text-body-sm"
                                  />
                                  <input
                                    value={editBadgeDesc}
                                    onChange={(e) => setEditBadgeDesc(e.target.value)}
                                    className="min-h-[36px] rounded border border-light-outline-variant bg-light-surface px-3 text-body-sm"
                                  />
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        void (async () => {
                                          const saved = await updateStudentBadge(b.id, {
                                            title: editBadgeTitle,
                                            description: editBadgeDesc,
                                          });
                                          if (saved) {
                                            setEditingBadgeId(null);
                                            setActionBanner('Manual award badge updated in the database.');
                                          } else {
                                            setActionBanner('Manual award badge could not be updated.');
                                          }
                                        })();
                                      }}
                                      className="min-h-[32px] px-3 rounded bg-midnight-navy text-pure-white font-label text-label-sm"
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingBadgeId(null)}
                                      className="min-h-[32px] px-3 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <div className="font-headline text-title-md text-midnight-navy">{b.title}</div>
                                    <div className="font-body text-body-sm text-light-on-surface-variant">
                                      {b.description} · {b.awardedAt} ({b.awardedBy})
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setPreviewBadge(b)}
                                      className="min-h-[30px] px-2.5 rounded bg-midnight-navy text-pure-white font-label text-label-sm"
                                    >
                                      Preview / Print
                                    </button>
                                    {b.origin === 'system_generated' ? (
                                      <span className="text-[11px] font-label text-light-on-surface-variant inline-flex items-center gap-1">
                                        <span className="material-symbols-outlined text-[14px]">lock</span>
                                        System Locked
                                      </span>
                                    ) : (
                                      <>
                                        {canEdit && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingBadgeId(b.id);
                                              setEditBadgeTitle(b.title);
                                              setEditBadgeDesc(b.description);
                                            }}
                                            className="min-h-[30px] px-2.5 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm text-midnight-navy"
                                          >
                                            Edit
                                          </button>
                                        )}
                                        {canDelete && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              void (async () => {
                                                const deleted = await deleteStudentBadge(b.id);
                                                setActionBanner(deleted ? `Deleted manual badge "${b.title}" from the database.` : 'Manual award badge could not be deleted.');
                                              })();
                                            }}
                                            className="min-h-[30px] px-2.5 rounded border border-danger bg-light-surface font-label text-label-sm text-danger"
                                          >
                                            Delete
                                          </button>
                                        )}
                                      </>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                        )}
                      </div>
                    </section>

                    {/* Section C: Certificates (Admin-Manual -> Issue / Revoke / Delete) */}
                    <section className="bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-col gap-4">
                      <div>
                        <h3 className="font-headline text-title-lg text-midnight-navy">
                          Certificates &amp; Public Verification Records
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Issued certificates are publicly verifiable by certificate number on the All-in-One Program page without exposing any private student details.
                        </p>
                      </div>

                      <form onSubmit={handleIssueCert} className="flex flex-wrap gap-3">
                        <input
                          required
                          value={certTitle}
                          onChange={(e) => setCertTitle(e.target.value)}
                          className="flex-1 min-w-[240px] min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                        />
                        <button
                          type="submit"
                          className="min-h-[40px] px-4 rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-sm"
                        >
                          Issue Certificate
                        </button>
                      </form>

                      <div className="divide-y divide-light-outline-variant border border-light-outline-variant rounded-lg">
                        {studentSummary.myCerts.length === 0 ? (
                          <div className="p-4 text-body-sm text-light-on-surface-variant">
                            No certificates issued yet for this student.
                          </div>
                        ) : (
                          studentSummary.myCerts.map((c) => (
                            <div key={c.id} className="p-4 flex flex-col gap-2.5 text-body-sm">
                              {editingCertId === c.id ? (
                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-mist p-3 rounded-lg border border-light-primary/30 items-end">
                                  <div className="sm:col-span-2">
                                    <label className="block font-label text-[11px] mb-1">Credential Title</label>
                                    <input value={editCertTitle} onChange={(e) => setEditCertTitle(e.target.value)} className="w-full min-h-[34px] rounded border border-light-outline-variant bg-light-surface px-2.5 text-body-sm" />
                                  </div>
                                  <div>
                                    <label className="block font-label text-[11px] mb-1">Issue Date</label>
                                    <input type="date" value={editCertDate} onChange={(e) => setEditCertDate(e.target.value)} className="w-full min-h-[34px] rounded border border-light-outline-variant bg-light-surface px-2.5 text-body-sm" />
                                  </div>
                                  <div className="sm:col-span-4 flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const saved = await updateCertificate(c.id, {
                                          credentialTitle: editCertTitle,
                                          issuedAt: editCertDate,
                                        });
                                        if (saved) {
                                          setEditingCertId(null);
                                          setActionBanner(`Certificate ${c.certificateNumber} updated in the academy register.`);
                                        } else {
                                          setActionBanner('Certificate update could not be saved.');
                                        }
                                      }}
                                      className="min-h-[32px] px-4 rounded bg-midnight-navy text-pure-white font-label text-label-sm"
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingCertId(null)}
                                      className="min-h-[32px] px-3 rounded border border-light-outline-variant bg-light-surface font-label text-label-sm"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <div className="font-headline text-title-md text-midnight-navy tabular-nums">
                                      {c.certificateNumber} ·{' '}
                                      <span className={c.status === 'valid' ? 'text-success' : 'text-danger'}>
                                        {c.status.toUpperCase()}
                                      </span>
                                    </div>
                                    <div className="text-light-on-surface-variant">
                                      {c.credentialTitle} · Issued {c.issuedAt} by {c.issuedBy}
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setPreviewCert(c)}
                                      className="min-h-[32px] px-3 rounded bg-midnight-navy text-pure-white font-label text-label-sm"
                                    >
                                      Preview / Print
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingCertId(c.id);
                                        setEditCertTitle(c.credentialTitle);
                                        setEditCertDate(c.issuedAt);
                                      }}
                                      className="min-h-[32px] px-3 rounded border border-midnight-navy/30 font-label text-label-sm text-midnight-navy"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const saved = await revokeCertificate(c.id);
                                        setActionBanner(saved ? `Certificate ${c.certificateNumber} status updated.` : 'Certificate status could not be updated.');
                                      }}
                                      className="min-h-[32px] px-3 rounded border border-light-outline-variant font-label text-label-sm text-midnight-navy"
                                    >
                                      {c.status === 'valid' ? 'Revoke' : 'Restore'}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </section>

                    {/* Section D: Syllabus Checkpoint Practical Sign-Off */}
                    <section className="bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-col gap-4">
                      <div>
                        <h3 className="font-headline text-title-lg text-midnight-navy">
                          Syllabus Module Checkpoint Sign-Off
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Approve practical skill demonstrations so the student unlocks sequential roadmap modules.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {syllabusNodes.map((node) => {
                          const signed = node.signedOffStudentIds.includes(selectedStudent.id);
                          return (
                            <div
                              key={node.id}
                              className="p-3.5 rounded-lg bg-mist border border-light-outline-variant flex items-center justify-between gap-2 text-body-sm"
                            >
                              <div>
                                <div className="font-label text-midnight-navy">
                                  {node.order}. {node.title}
                                </div>
                                <div className="text-[12px] text-light-on-surface-variant">{node.moduleName}</div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  signOffStudentCheckpoint(node.id, selectedStudent.id);
                                  setActionBanner(`Updated checkpoint sign-off for ${node.title}.`);
                                }}
                                className={`min-h-[34px] px-3 rounded-lg font-label text-label-sm border ${
                                  signed
                                    ? 'bg-inspire-teal text-midnight-navy border-inspire-teal'
                                    : 'bg-light-surface text-midnight-navy border-light-outline-variant'
                                }`}
                              >
                                {signed ? 'Signed Off ✓' : 'Sign Off'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  </div>
                )}

                {/* TAB 9: AUDIT TRAIL */}
                {profileTab === 'audit' && (
                  <div className="bg-light-surface border border-light-outline-variant rounded-xl divide-y divide-light-outline-variant">
                    {studentSummary.myAudits.length === 0 ? (
                      <div className="p-5 text-body-sm text-light-on-surface-variant">
                        No student-specific audit events logged in this session yet. Any manual edit, deletion, or status change appears here immediately.
                      </div>
                    ) : (
                      studentSummary.myAudits.map((log) => (
                        <div key={log.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-body-sm">
                          <div>
                            <div className="font-label text-midnight-navy">{log.action}</div>
                            <div className="text-light-on-surface-variant">
                              {log.actorName} • {log.reason || log.entityId}
                            </div>
                          </div>
                          <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                            {log.timestamp}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Mark Student Left Modal */}
        {showLeaveModal && selectedStudent && (
          <div className="fixed inset-0 z-[60] bg-midnight-navy/70 flex items-center justify-center p-4">
            <form
              onSubmit={handleMarkLeft}
              className="bg-light-surface border border-light-outline-variant rounded-xl max-w-md w-full p-6 flex flex-col gap-4"
            >
              <h3 className="font-headline text-title-lg text-midnight-navy">
                Mark Student as Left ({selectedStudent.fullName})
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Historical fee receipts, attendance, and test scores remain preserved for audit integrity. A reason is required.
              </p>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="leave-reason" className="font-label text-label-md text-midnight-navy">
                  Reason for Leaving
                </label>
                <textarea
                  id="leave-reason"
                  required
                  rows={3}
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="e.g., Completed semester / relocated city"
                  className="rounded-lg border border-light-outline-variant p-3 font-body text-body-sm text-midnight-navy"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLeaveModal(false)}
                  className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant font-label text-label-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-lg bg-danger text-pure-white font-label text-label-sm"
                >
                  Confirm Left Status
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Standardized Professional Fee Receipt Modal (9:16 Mobile / 8.5:11 Desktop) */}
        {adminSelectedReceipt && selectedStudent && studentSummary && (
          <FeeReceiptModal
            receipt={adminSelectedReceipt}
            student={selectedStudent}
            totalFee={selectedStudent.totalFee}
            paidTotal={studentSummary.paid}
            remainingBalance={studentSummary.remaining}
            onClose={() => setAdminSelectedReceipt(null)}
          />
        )}

        {/* Badge Preview / Print Modal (9:16 Mobile / 8.5:11 Desktop) */}
        {previewBadge && selectedStudent && (
          <PrintableBadgeModal
            student={selectedStudent}
            title={previewBadge.title}
            subtitle={previewBadge.badgeType.replace(/_/g, ' ')}
            criteria={previewBadge.description}
            issuedAt={previewBadge.awardedAt}
            accent={
              previewBadge.badgeType === 'typing_star'
                ? 'indigo'
                : previewBadge.badgeType === 'attendance_excellence'
                ? 'teal'
                : 'gold'
            }
            onClose={() => setPreviewBadge(null)}
          />
        )}

        {/* Certificate Preview / Print Modal (9:16 Mobile / 8.5:11 Desktop) */}
        {previewCert && selectedStudent && studentSummary && (
          <PrintableCertificateModal
            student={selectedStudent}
            credentialTitle={previewCert.credentialTitle}
            certificateNumber={previewCert.certificateNumber}
            verificationNonce={previewCert.verificationNonce}
            metricsSummary={previewCert.metricsSummary}
            issuedAt={previewCert.issuedAt}
            onClose={() => setPreviewCert(null)}
          />
        )}

        {/* Portfolio Lightbox Preview Modal (Photo + Video) */}
        {previewProject && selectedStudent && studentSummary && (
          <PortfolioLightboxModal
            project={previewProject}
            allProjects={studentSummary.myProjects}
            onSelectProject={(proj) => setPreviewProject(proj)}
            onClose={() => setPreviewProject(null)}
            onEdit={() => setPreviewProject(null)}
            onToggleVisibility={(proj) => {
              const nextVis = proj.visibility === 'public' ? 'private' : 'public';
              moderatePortfolioVisibility(proj.id, nextVis);
              setPreviewProject({ ...proj, visibility: nextVis });
              setActionBanner(`Updated showcase visibility for "${proj.title}".`);
            }}
            onDelete={() => setPreviewProject(null)}
            moderationOnly
          />
        )}

        {/* Diary Photo Inspection Lightbox */}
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
      </div>
    </AdminShell>
  );
};
