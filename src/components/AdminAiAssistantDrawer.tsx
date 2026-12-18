import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAcademy } from '../context/AcademyContext';
import { formatPKR, getPKTClockNow } from '../lib/domain';
import {
  calculatePredictiveRisk,
  generateMorningDigest,
  parseAdminChatOpsCommand,
  type ChatOpsActionProposal,
} from '../lib/intelligence';
import type { StudentRecord } from '../types/academy';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'admin' | 'assistant';
  text: string;
  candidates?: StudentRecord[];
  originalCommand?: string;
  proposal?: ChatOpsActionProposal;
  committed?: boolean;
}

export const AdminAiAssistantDrawer: React.FC<Props> = ({ open, onClose }) => {
  const {
    session,
    visibleStudents,
    attendance,
    payments,
    installmentPlans,
    typingSessions,
    testAttempts,
    diaryEntries,
    holidays,
    wpmConfig,
    markAttendance,
    recordFeePayment,
    addAnnouncement,
  } = useAcademy();

  const [activeTab, setActiveTab] = useState<'chatops' | 'digest' | 'risk'>('chatops');
  const [commandInput, setCommandInput] = useState('');
  const pktNow = useMemo(() => getPKTClockNow(), []);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'assistant',
      text: 'Admin ChatOps ready. Issue natural-language operational commands with Human-in-the-Loop confirmation, or review today’s Morning Digest and Predictive Risk Queue.',
    },
  ]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const digest = useMemo(
    () =>
      generateMorningDigest({
        dateStr: pktNow.dateStr,
        students: visibleStudents,
        payments,
        installmentPlans,
        attendance,
        typingSessions,
        testAttempts,
        diaryEntries,
        holidays,
        wpmConfig,
      }),
    [
      pktNow.dateStr,
      visibleStudents,
      payments,
      installmentPlans,
      attendance,
      typingSessions,
      testAttempts,
      diaryEntries,
      holidays,
      wpmConfig,
    ]
  );

  const riskQueue = useMemo(() => {
    return visibleStudents
      .filter((s) => s.status === 'active')
      .map((student) => ({
        student,
        assessment: calculatePredictiveRisk({
          student,
          attendance,
          typingSessions,
          testAttempts,
          wpmConfig,
        }),
      }))
      .sort((a, b) => b.assessment.riskScore - a.assessment.riskScore);
  }, [visibleStudents, attendance, typingSessions, testAttempts, wpmConfig]);

  const runCommand = (rawCmd: string, selectedStudentId?: string) => {
    const trimmed = rawCmd.trim();
    if (!trimmed) return;

    const result = parseAdminChatOpsCommand({
      command: trimmed,
      selectedStudentId,
      actorRole: session?.role ?? 'public',
      assignedBatchId: session?.assignedBatchId ?? null,
      students: visibleStudents,
      payments,
      attendance,
      todayStr: pktNow.dateStr,
    });

    const userMsg: ChatMessage | null = selectedStudentId
      ? null
      : {
          id: `adm-${Date.now()}`,
          sender: 'admin',
          text: trimmed,
        };

    const replyMsg: ChatMessage = {
      id: `bot-${Date.now() + 1}`,
      sender: 'assistant',
      text: result.message,
      candidates: result.candidates,
      originalCommand: result.originalCommand,
      proposal: result.proposal,
      committed: false,
    };

    setMessages((prev) => (userMsg ? [...prev, userMsg, replyMsg] : [...prev, replyMsg]));
    if (!selectedStudentId) setCommandInput('');
  };

  const handleConfirmProposal = (msgId: string, proposal: ChatOpsActionProposal) => {
    if (proposal.kind === 'attendance') {
      markAttendance({
        studentId: proposal.studentId,
        batchId: proposal.batchId,
        date: proposal.date,
        status: proposal.status,
        checkIn: proposal.checkIn,
        reason: 'Logged via Admin AI Assistant (ChatOps)',
      });
    } else if (proposal.kind === 'fee_payment') {
      recordFeePayment({
        studentId: proposal.studentId,
        amount: proposal.amount,
        paidAt: proposal.paidAt,
        method: proposal.method,
        reference: `CHATOPS-${Date.now().toString().slice(-4)}`,
        installmentLabel: proposal.installmentLabel,
        notes: 'Logged via Admin AI Assistant (ChatOps)',
      });
    } else if (proposal.kind === 'announcement') {
      addAnnouncement({
        title: proposal.title,
        body: proposal.body,
        scope: 'batch',
        batchNumber: proposal.batchNumber,
        category: 'General',
        publishAt: pktNow.dateStr,
      });
    }

    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, committed: true } : m))
    );
    setMessages((prev) => [
      ...prev,
      {
        id: `done-${Date.now()}`,
        sender: 'assistant',
        text: `Committed & logged to Audit Trail: ${proposal.summary}`,
      },
    ]);
  };

  const handleCancelProposal = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, proposal: undefined, text: `${m.text} (Cancelled by admin)` } : m))
    );
  };

  if (!open) return null;

  const sampleCommands = [
    'Mark Hira Present at 10:04 AM',
    'Mark Bilal on Leave today',
    'Add fee 5000 for Hira',
    'Who was absent today?',
    'Show pending fees for Batch 1',
    'Draft notice for Batch 1: Tomorrow extra Excel lab practice.',
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-midnight-navy/60 backdrop-blur-[1px] flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Admin AI Assistant"
      data-testid="admin-ai-drawer"
    >
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside className="w-full max-w-xl bg-light-background border-l border-light-outline-variant shadow-2xl flex flex-col h-full">
        {/* Header */}
        <div className="bg-midnight-navy text-pure-white p-5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-dark-surface-container flex items-center justify-center text-warm-amber">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">smart_toy</span>
            </div>
            <div>
              <h2 className="font-headline text-title-lg text-pure-white">Admin AI Assistant</h2>
              <div className="font-label text-label-sm text-dark-on-surface-variant">
                ChatOps • Morning Digest • Predictive Risk ({session?.role === 'super_admin' ? 'All 4 Batches' : `Batch ${session?.assignedBatchNumber ?? 1}`})
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Assistant"
            className="min-h-[40px] min-w-[40px] rounded-lg border border-dark-outline-variant text-pure-white flex items-center justify-center hover:bg-dark-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-5 py-3 bg-light-surface border-b border-light-outline-variant flex gap-2 shrink-0">
          {(
            [
              { id: 'chatops', label: 'ChatOps Console' },
              { id: 'digest', label: 'Morning Digest' },
              {
                id: 'risk',
                label: `Predictive Risk (${riskQueue.filter((r) => r.assessment.tier !== 'low').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[38px] px-3.5 rounded-lg font-label text-label-sm transition-colors ${
                activeTab === tab.id
                  ? 'bg-midnight-navy text-pure-white'
                  : 'bg-mist text-midnight-navy border border-light-outline-variant'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {activeTab === 'chatops' && (
            <>
              <div className="p-3.5 rounded-xl bg-soft-cream border border-light-outline-variant">
                <div className="font-label text-label-sm text-midnight-navy mb-2">
                  Quick ChatOps Commands (Click to test)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sampleCommands.map((cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      onClick={() => runCommand(cmd)}
                      className="text-left px-2.5 py-1.5 rounded-lg bg-light-surface border border-light-outline-variant font-label text-[12px] text-midnight-navy hover:bg-mist"
                    >
                      {cmd}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3 flex-1">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-4 rounded-xl border ${
                      msg.sender === 'admin'
                        ? 'bg-midnight-navy text-pure-white border-midnight-navy ml-8'
                        : 'bg-light-surface text-midnight-navy border-light-outline-variant mr-4'
                    }`}
                  >
                    <div className="font-label text-[11px] uppercase tracking-wider opacity-75 mb-1">
                      {msg.sender === 'admin' ? session?.displayName || 'Admin' : 'Academy AI Assistant'}
                    </div>
                    <p className="font-body text-body-sm">{msg.text}</p>

                    {msg.candidates && msg.candidates.length > 1 && msg.originalCommand && (
                      <div className="mt-3 flex flex-col gap-2">
                        {msg.candidates.map((cand) => (
                          <button
                            key={cand.id}
                            type="button"
                            onClick={() => runCommand(msg.originalCommand!, cand.id)}
                            className="p-2.5 rounded-lg bg-mist border border-light-outline-variant text-left hover:bg-soft-cream flex items-center justify-between gap-2"
                          >
                            <div>
                              <div className="font-label text-label-sm text-midnight-navy">
                                {cand.fullName}
                              </div>
                              <div className="font-body text-[12px] text-light-on-surface-variant">
                                S/O or D/O {cand.fatherName} • Batch {cand.batchNumber}
                              </div>
                            </div>
                            <span className="font-label text-label-sm text-light-primary">Select →</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {msg.proposal && (
                      <div
                        className="mt-3 p-3.5 rounded-lg bg-mist border border-light-outline-variant flex flex-col gap-2.5"
                        data-testid="chatops-confirm-card"
                      >
                        <div className="font-label text-label-sm text-midnight-navy">
                          Human-in-the-Loop Confirmation Required
                        </div>
                        <div className="font-body text-body-sm text-midnight-navy">
                          {msg.proposal.summary}
                        </div>
                        {msg.committed ? (
                          <span className="inline-flex items-center gap-1 font-label text-label-sm text-inspire-teal">
                            <span className="material-symbols-outlined text-[16px]">check_circle</span>
                            Action Committed &amp; Audited
                          </span>
                        ) : (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleConfirmProposal(msg.id, msg.proposal!)}
                              className="min-h-[36px] px-4 rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-sm"
                            >
                              Confirm &amp; Commit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelProposal(msg.id)}
                              className="min-h-[36px] px-3 rounded-lg border border-light-outline-variant bg-light-surface font-label text-label-sm text-midnight-navy"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === 'digest' && (
            <div className="flex flex-col gap-4">
              <div className="p-5 rounded-xl bg-midnight-navy text-pure-white flex flex-col gap-2">
                <span className="font-label text-label-sm text-warm-amber uppercase">
                  Morning Academy Digest • {digest.dateStr} (PKT)
                </span>
                <h3 className="font-headline text-title-lg text-pure-white">
                  Daily Operational Executive Briefing
                </h3>
                {!digest.isInstructionalDay && (
                  <div className="p-2.5 rounded-lg bg-dark-surface-container border border-dark-outline-variant font-body text-body-sm text-warm-amber">
                    Off-Day Notice: {digest.skipReason}. Regular typing &amp; test alerts paused automatically.
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-light-surface border border-light-outline-variant">
                  <div className="font-label text-label-sm text-light-on-surface-variant">Receivable Fees</div>
                  <div className="font-headline text-title-lg text-warm-amber tabular-nums mt-1">
                    {formatPKR(digest.totalReceivablePkr)}
                  </div>
                  <div className="font-body text-[12px] text-light-on-surface-variant">
                    {digest.overdueBalancesCount} active student(s) • {digest.upcomingDueCount} pending rows
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-light-surface border border-light-outline-variant">
                  <div className="font-label text-label-sm text-light-on-surface-variant">Attendance Alerts</div>
                  <div className="font-headline text-title-lg text-midnight-navy tabular-nums mt-1">
                    {digest.priorAbsencesCount} Absent • {digest.activeLeavesCount} Leave
                  </div>
                  <div className="font-body text-[12px] text-light-on-surface-variant">
                    {digest.highRiskCount} Moderate/High Risk flagged
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-light-surface border border-light-outline-variant flex items-center justify-between gap-3">
                <div>
                  <div className="font-label text-label-sm text-light-on-surface-variant">Top Composite Performer</div>
                  <div className="font-headline text-title-md text-midnight-navy">
                    {digest.topPerformerName}
                  </div>
                </div>
                <span className="font-headline text-title-lg text-inspire-teal tabular-nums">
                  {digest.topPerformerScore}%
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  to="/admin/fees"
                  onClick={onClose}
                  className="min-h-[40px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm inline-flex items-center"
                >
                  Open Fee Reminders →
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab('risk')}
                  className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant bg-light-surface font-label text-label-sm text-midnight-navy"
                >
                  View At-Risk Students
                </button>
              </div>
            </div>
          )}

          {activeTab === 'risk' && (
            <div className="flex flex-col gap-3">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Multi-signal early struggle detection across typing speed drops, test score trajectories, integrity flags, and attendance/late patterns.
              </p>
              {riskQueue.map(({ student, assessment }) => {
                const badgeClass =
                  assessment.tier === 'high'
                    ? 'bg-danger-soft text-danger border-danger/40'
                    : assessment.tier === 'moderate'
                    ? 'bg-warning-soft text-midnight-navy border-warning/40'
                    : 'bg-success-soft text-midnight-navy border-success/40';
                return (
                  <div
                    key={student.id}
                    className="p-4 rounded-xl bg-light-surface border border-light-outline-variant flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-headline text-title-md text-midnight-navy">
                          {student.fullName}
                        </div>
                        <div className="font-label text-label-sm text-light-on-surface-variant">
                          {student.studentCode} • Batch {student.batchNumber}
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded border font-label text-label-sm uppercase tabular-nums ${badgeClass}`}
                      >
                        {assessment.tier} Risk ({assessment.riskScore}/100)
                      </span>
                    </div>
                    <ul className="list-disc pl-5 font-body text-body-sm text-light-on-surface-variant">
                      {assessment.drivers.map((drv, idx) => (
                        <li key={idx}>{drv}</li>
                      ))}
                    </ul>
                    <div className="pt-1 flex justify-end">
                      <Link
                        to={`/admin/students/${student.id}`}
                        onClick={onClose}
                        className="font-label text-label-sm text-light-primary hover:underline"
                      >
                        Open 360° Profile &amp; Intervention →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Input for ChatOps */}
        {activeTab === 'chatops' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCommand(commandInput);
            }}
            className="p-4 bg-light-surface border-t border-light-outline-variant flex gap-2 shrink-0"
          >
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder='Type command (e.g. "Mark Hira Present at 10:04 AM")'
              aria-label="ChatOps command input"
              className="flex-1 min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-body-sm text-midnight-navy bg-light-background"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-midnight-navy transition-colors"
            >
              Execute
            </button>
          </form>
        )}
      </aside>
    </div>
  );
};
