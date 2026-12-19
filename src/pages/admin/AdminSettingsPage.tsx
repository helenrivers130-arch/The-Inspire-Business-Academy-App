import React, { useState } from 'react';
import { AdminShell } from '../../components/AdminShell';
import { useAcademy } from '../../context/AcademyContext';
import { BATCHES, getAcademyToday, RANKING_WEIGHTS } from '../../lib/domain';

export const AdminSettingsPage: React.FC = () => {
  const {
    session,
    batchAdmins,
    holidays,
    auditLogs,
    addHoliday,
    issueBatchAdminResetToken,
    exportBackupJson,
    importBackupJson,
  } = useAcademy();
  const isSuperAdmin = session?.role === 'super_admin';

  const [holDate, setHolDate] = useState(getAcademyToday());
  const [holTitle, setHolTitle] = useState('');
  const [holDesc, setHolDesc] = useState('');
  const [issuedTokenInfo, setIssuedTokenInfo] = useState<{ adminName: string; token: string } | null>(null);
  const [restoreText, setRestoreText] = useState('');
  const [backupMsg, setBackupMsg] = useState('');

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
    setBackupMsg('Comprehensive JSON snapshot downloaded and logged to Audit Trail.');
  };

  const handleImportBackup = (e: React.FormEvent) => {
    e.preventDefault();
    const res = importBackupJson(restoreText);
    setBackupMsg(res.message);
    if (res.ok) setRestoreText('');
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
          {/* Four Isolated Batch Admins + Single-Use Reset Tokens */}
          <section className="lg:col-span-6 bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4">
            <h2 className="font-headline text-title-lg text-midnight-navy">
              4 Isolated Batch Admin Assignments
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Each Batch Admin is strictly confined to their assigned batch. Passwords use Argon2id/bcrypt hashing; Super Admins issue time-limited single-use activation/reset tokens with zero plaintext passwords.
            </p>

            {issuedTokenInfo && (
              <div
                className="p-3.5 rounded-xl bg-midnight-navy text-pure-white flex flex-col gap-1"
                data-testid="issued-reset-token-box"
              >
                <span className="font-label text-label-sm text-warm-amber">
                  Single-Use 2h Activation / Reset Token ({issuedTokenInfo.adminName})
                </span>
                <code className="font-mono text-body-sm text-inspire-teal break-all">
                  {issuedTokenInfo.token}
                </code>
              </div>
            )}

            <div className="flex flex-col gap-3">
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
                        <button
                          type="button"
                          onClick={() => {
                            const tok = issueBatchAdminResetToken(ba.id);
                            if (tok) setIssuedTokenInfo({ adminName: ba.name, token: tok });
                          }}
                          className="min-h-[34px] px-3 rounded-lg border border-light-outline-variant bg-light-surface font-label text-label-sm text-midnight-navy hover:bg-soft-cream"
                        >
                          Issue Reset Token
                        </button>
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
              Comprehensive JSON Backup &amp; Restore
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Export all students, attendance, fee ledgers, installment plans, lectures, syllabus, and holidays into a single JSON snapshot or restore from backup.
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
          <form onSubmit={handleImportBackup} className="lg:col-span-7 flex flex-col gap-3">
            <textarea
              rows={3}
              value={restoreText}
              onChange={(e) => setRestoreText(e.target.value)}
              placeholder='Paste exported JSON snapshot here to restore...'
              className="rounded-lg border border-light-outline-variant p-3 font-mono text-body-sm"
            />
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant bg-mist font-label text-label-sm text-midnight-navy self-start"
            >
              Restore JSON Snapshot
            </button>
          </form>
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
