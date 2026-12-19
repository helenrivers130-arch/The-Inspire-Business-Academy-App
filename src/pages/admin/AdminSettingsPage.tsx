import React, { useState } from 'react';
import { AdminShell } from '../../components/AdminShell';
import { useAcademy } from '../../context/AcademyContext';
import { BATCHES, getAcademyToday, RANKING_WEIGHTS } from '../../lib/domain';

export const AdminSettingsPage: React.FC = () => {
  const {
    session,
    batchAdmins,
    inviteBatchAdmin,
    sendBatchAdminPasswordReset,
    revokeBatchAdminAssignment,
    holidays,
    auditLogs,
    addHoliday,
    exportBackupJson,
  } = useAcademy();
  const isSuperAdmin = session?.role === 'super_admin';

  const [holDate, setHolDate] = useState(getAcademyToday());
  const [holTitle, setHolTitle] = useState('');
  const [holDesc, setHolDesc] = useState('');
  const [backupMsg, setBackupMsg] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteBatchNumber, setInviteBatchNumber] = useState<number>(1);
  const [teamBusy, setTeamBusy] = useState(false);
  const [teamMsg, setTeamMsg] = useState('');

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!holTitle.trim()) return;
    addHoliday(holDate, holTitle.trim(), holDesc.trim() || 'Official academy holiday');
    setHolTitle('');
    setHolDesc('');
    setBackupMsg(`Published holiday on ${holDate}. Daily sessions suspended automatically on this date.`);
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inspire-academy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('Local JSON snapshot downloaded. Yeh complete Supabase database backup nahi hai; file mein private student/financial data ho sakta hai, isay secure rakhein.');
  };



  return (
    <AdminShell title="Team, Governance, Backups & Settings">
      <div className="flex flex-col gap-6">
        {backupMsg && (
          <div className="p-3.5 rounded-xl bg-success-soft border border-success/40 font-label text-label-md text-midnight-navy">
            {backupMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Live Batch Admin Assignments */}
          <section className="lg:col-span-6 bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4">
            <h2 className="font-headline text-title-lg text-midnight-navy">
              4 Isolated Batch Admin Assignments
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Live assignments Supabase se load hoti hain. Account invitation aur password reset ke liye Supabase Auth ka secure flow use hoga; browser-generated reset tokens issue nahi kiye jate.
            </p>

            {isSuperAdmin && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setTeamBusy(true);
                  setTeamMsg('');
                  try {
                    await inviteBatchAdmin(inviteName, inviteEmail, inviteBatchNumber as 1 | 2 | 3 | 4);
                    setInviteName('');
                    setInviteEmail('');
                    setTeamMsg('Staff invitation email send ho gayi aur Batch Admin assignment save ho gayi.');
                  } catch (error) {
                    setTeamMsg(error instanceof Error ? error.message : 'Staff invitation/assignment failed.');
                  } finally {
                    setTeamBusy(false);
                  }
                }}
                className="rounded-lg border border-light-outline-variant bg-mist p-3 flex flex-col gap-2"
              >
                <div className="font-label text-label-sm text-midnight-navy">Invite and assign a Batch Admin</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input required minLength={2} maxLength={100} value={inviteName} onChange={(e) => setInviteName(e.target.value)} placeholder="Staff full name" className="min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm" />
                  <input required type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="Staff email address" className="min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm" />
                  <select value={inviteBatchNumber} onChange={(e) => setInviteBatchNumber(Number(e.target.value))} className="min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm">
                    {BATCHES.map((batch) => <option key={batch.id} value={batch.batchNumber}>{batch.label}</option>)}
                  </select>
                </div>
                <p className="text-body-sm text-light-on-surface-variant">
                  Naya account invite email se activate hoga. Existing unassigned staff profile ho to usi ko assign kiya jayega. Password browser mein generate ya store nahi hota.
                </p>
                <button type="submit" disabled={teamBusy} className="min-h-[40px] px-4 rounded-lg bg-midnight-navy text-pure-white font-label text-label-sm disabled:opacity-50">
                  {teamBusy ? 'Sending…' : 'Send Invite & Assign'}
                </button>
                {teamMsg && <p role="status" className="text-body-sm text-midnight-navy">{teamMsg}</p>}
              </form>
            )}

            <div className="flex flex-col gap-3">
              {batchAdmins.length === 0 && (
                <p className="rounded-lg border border-dashed border-light-outline-variant p-4 font-body text-body-sm text-light-on-surface-variant">
                  Abhi koi active Batch Admin assignment database mein maujood nahi.
                </p>
              )}
              {batchAdmins.map((ba) => {
                const batch = BATCHES.find((b) => b.batchNumber === ba.batchNumber);
                return (
                  <div
                    key={ba.id}
                    className="p-4 rounded-lg bg-mist border border-light-outline-variant flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-label text-label-md text-midnight-navy">{ba.name}</div>
                      <div className="font-body text-body-sm text-light-on-surface-variant">
                        {ba.email} • {batch?.label}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-label text-label-sm text-inspire-teal uppercase">{ba.status}</span>
                      {isSuperAdmin && (
                        <>
                          <button
                            type="button"
                            disabled={teamBusy}
                            onClick={async () => {
                              setTeamBusy(true);
                              setTeamMsg('');
                              try {
                                await sendBatchAdminPasswordReset(ba.email);
                                setTeamMsg(`Password reset email ${ba.email} par bhej di gayi.`);
                              } catch (error) {
                                setTeamMsg(error instanceof Error ? error.message : 'Password reset email send nahi hui.');
                              } finally {
                                setTeamBusy(false);
                              }
                            }}
                            className="min-h-[34px] px-3 rounded-lg border border-light-outline-variant text-midnight-navy font-label text-label-xs disabled:opacity-50"
                          >
                            Send Reset Email
                          </button>
                          <button
                            type="button"
                            disabled={teamBusy}
                            onClick={async () => {
                              setTeamBusy(true);
                              setTeamMsg('');
                              try {
                                await revokeBatchAdminAssignment(ba.id);
                                setTeamMsg(`${ba.name} ki Batch Admin assignment revoke ho gayi.`);
                              } catch (error) {
                                setTeamMsg(error instanceof Error ? error.message : 'Assignment revoke nahi hui.');
                              } finally {
                                setTeamBusy(false);
                              }
                            }}
                            className="min-h-[34px] px-3 rounded-lg border border-red-300 text-red-700 font-label text-label-xs disabled:opacity-50"
                          >
                            Revoke
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Academy Profile, Holidays & Ranking Weights */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <section className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
              <h2 className="font-headline text-title-lg text-midnight-navy">Academy Profile &amp; Schedule</h2>
              <div className="grid grid-cols-2 gap-3 text-body-sm">
                <div>
                  <div className="text-light-on-surface-variant">Academy Name</div>
                  <div className="font-medium text-midnight-navy">The Inspire Business Academy</div>
                </div>
                <div>
                  <div className="text-light-on-surface-variant">CEO &amp; Lead Instructor</div>
                  <div className="font-medium text-midnight-navy">Mr Adeel Bhatti</div>
                </div>
                <div>
                  <div className="text-light-on-surface-variant">Campus City</div>
                  <div className="font-medium text-midnight-navy">Sadiqabad, Punjab, Pakistan</div>
                </div>
                <div>
                  <div className="text-light-on-surface-variant">Phone / WhatsApp</div>
                  <div className="font-medium text-midnight-navy tabular-nums ltr-isolate">+92 309 3534289</div>
                </div>
                <div>
                  <div className="text-light-on-surface-variant">Timezone &amp; Working Week</div>
                  <div className="font-medium text-midnight-navy">Asia/Karachi (PKT) • Mon–Fri</div>
                </div>
                <div>
                  <div className="text-light-on-surface-variant">Scheduled Holidays</div>
                  <div className="font-medium text-midnight-navy tabular-nums">{holidays.length} active</div>
                </div>
              </div>
            </section>

            {/* Holiday Quick-Add Form */}
            <form
              onSubmit={handleAddHoliday}
              className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3"
            >
              <h2 className="font-headline text-title-lg text-midnight-navy">Holiday Calendar Quick-Add</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="date"
                  required
                  value={holDate}
                  onChange={(e) => setHolDate(e.target.value)}
                  className="min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                />
                <input
                  required
                  value={holTitle}
                  onChange={(e) => setHolTitle(e.target.value)}
                  placeholder="Holiday Title (e.g., Quaid-e-Azam Day)"
                  className="min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                />
              </div>
              <div className="flex gap-2">
                <input
                  value={holDesc}
                  onChange={(e) => setHolDesc(e.target.value)}
                  placeholder="Short description..."
                  className="flex-1 min-h-[40px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm"
                >
                  Add Holiday
                </button>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {holidays.map((h) => (
                  <span
                    key={h.id}
                    className="px-2.5 py-1 rounded bg-mist border border-light-outline-variant font-label text-[12px] text-midnight-navy tabular-nums"
                  >
                    {h.date}: {h.title}
                  </span>
                ))}
              </div>
            </form>

            <section className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
              <h2 className="font-headline text-title-lg text-midnight-navy">Unified Ranking Formula (100%)</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-body-sm">
                <div className="p-3 rounded-lg bg-mist">
                  <div className="text-light-on-surface-variant">Bilingual Typing</div>
                  <div className="font-headline text-title-md text-midnight-navy tabular-nums">
                    {RANKING_WEIGHTS.typing * 100}% (50/50 EN &amp; UR)
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-mist">
                  <div className="text-light-on-surface-variant">Daily Tests</div>
                  <div className="font-headline text-title-md text-midnight-navy tabular-nums">
                    {RANKING_WEIGHTS.dailyTest * 100}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-mist">
                  <div className="text-light-on-surface-variant">Daily Diary</div>
                  <div className="font-headline text-title-md text-midnight-navy tabular-nums">
                    {RANKING_WEIGHTS.diary * 100}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-mist">
                  <div className="text-light-on-surface-variant">Attendance</div>
                  <div className="font-headline text-title-md text-midnight-navy tabular-nums">
                    {RANKING_WEIGHTS.attendance * 100}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-mist">
                  <div className="text-light-on-surface-variant">Punctuality</div>
                  <div className="font-headline text-title-md text-midnight-navy tabular-nums">
                    {RANKING_WEIGHTS.punctuality * 100}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-soft-cream">
                  <div className="text-light-on-surface-variant">PWA Offline Rule</div>
                  <div className="font-label text-label-sm text-midnight-navy">30s / 2 drops max</div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Comprehensive JSON Backup & Restore */}
        <section className="bg-light-surface border border-light-outline-variant rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 flex flex-col gap-3">
            <h2 className="font-headline text-title-lg text-midnight-navy">
              JSON Snapshot Export (Not a Database Backup)
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Loaded student, attendance, fee, expense, resource, lecture, syllabus and holiday context ka local JSON snapshot export karein. Yeh full database backup nahi hai aur is se database restore nahi hota.
            </p>
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="min-h-[44px] px-5 rounded-lg bg-midnight-navy text-pure-white font-label text-label-md inline-flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Download Backup JSON</span>
            </button>
          </div>
          <div className="lg:col-span-7 rounded-lg border border-warning/40 bg-soft-cream p-4">
            <h3 className="font-headline text-title-md text-midnight-navy">Restore is currently disabled</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-2">
              Browser-only JSON import database records restore nahi karta tha, is liye unsafe restore control hata diya gaya hai. Supabase Free plan par is JSON export ko full database backup na samjhein. Database recovery ke liye verified SQL export aur controlled restore procedure zaroori hai.
            </p>
          </div>
        </section>

        {/* Role & Permission Matrix */}
        <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
          <div className="p-5 border-b border-light-outline-variant">
            <h2 className="font-headline text-title-lg text-midnight-navy">Role &amp; Permission Matrix</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-mist border-b border-light-outline-variant font-label text-label-sm text-light-on-surface-variant">
                  <th className="py-3 px-4">Capability</th>
                  <th className="py-3 px-4">Super Admin</th>
                  <th className="py-3 px-4">Batch Admin (1–4)</th>
                  <th className="py-3 px-4">Student</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
                {[
                  ['Batch Access Scope', 'All 4 Batches', 'Assigned Batch Only', 'Own Record Only'],
                  ['Enroll Student & Activation Link', 'Allowed', 'Assigned Batch Only', 'Denied'],
                  ['Fee Payment Reversals', 'Allowed (with reason)', 'Denied', 'Denied'],
                  ['Operating Expenses Ledger', 'Full Access', 'Restricted', 'Denied'],
                  ['Mark Attendance / Bulk Present', 'All 4 Batches', 'Assigned Batch Only', 'Read-Only'],
                  ['Daily Typing & Daily Tests', 'Configure & View', 'Batch Scope', 'Timed Attempt Only'],
                ].map(([cap, sa, ba, st]) => (
                  <tr key={cap}>
                    <td className="py-3 px-4 font-medium text-midnight-navy">{cap}</td>
                    <td className="py-3 px-4 text-inspire-teal">{sa}</td>
                    <td className="py-3 px-4 text-midnight-navy">{ba}</td>
                    <td className="py-3 px-4 text-light-on-surface-variant">{st}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Audit Log Viewer */}
        <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
          <div className="p-5 border-b border-light-outline-variant flex items-center justify-between">
            <h2 className="font-headline text-title-lg text-midnight-navy">
              Immutable Audit Log ({auditLogs.length})
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {isSuperAdmin ? 'Academy-Wide Events' : 'Session Events'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-mist border-b border-light-outline-variant font-label text-label-sm text-light-on-surface-variant">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Reason / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
                {auditLogs.slice(0, 12).map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 px-4 tabular-nums">{log.timestamp}</td>
                    <td className="py-3 px-4 font-medium text-midnight-navy">{log.actorName}</td>
                    <td className="py-3 px-4 font-mono text-body-sm">{log.action}</td>
                    <td className="py-3 px-4">{log.entityType}:{log.entityId}</td>
                    <td className="py-3 px-4 text-light-on-surface-variant">{log.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminShell>
  );
};
