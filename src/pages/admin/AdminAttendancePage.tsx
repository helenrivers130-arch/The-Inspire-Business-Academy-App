import React, { useMemo, useState } from 'react';
import { AdminShell } from '../../components/AdminShell';
import { ColorfulStatCard } from '../../components/ColorfulStatCard';
import { useAcademy } from '../../context/AcademyContext';
import { BATCHES, calculateLateMinutes, getAcademyToday, type AttendanceStatus, type BatchNumber } from '../../lib/domain';

export const AdminAttendancePage: React.FC = () => {
  const {
    session,
    visibleStudents,
    attendance,
    holidays,
    markAttendance,
    bulkMarkBatchPresent,
    addHoliday,
  } = useAcademy();

  const isSuperAdmin = session?.role === 'super_admin';
  const [selectedBatch, setSelectedBatch] = useState<BatchNumber>(
    (session?.assignedBatchNumber ?? 1) as BatchNumber
  );
  const [selectedDate, setSelectedDate] = useState(getAcademyToday());
  const [holidayTitle, setHolidayTitle] = useState('');
  const [holidayDesc, setHolidayDesc] = useState('');
  const [editReason, setEditReason] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const activeBatchNumber = isSuperAdmin
    ? selectedBatch
    : ((session?.assignedBatchNumber ?? 1) as BatchNumber);
  const activeBatch = BATCHES.find((b) => b.batchNumber === activeBatchNumber) ?? BATCHES[0];

  const batchStudents = useMemo(
    () => visibleStudents.filter((s) => s.batchNumber === activeBatchNumber && s.status === 'active'),
    [visibleStudents, activeBatchNumber]
  );

  const dayHoliday = holidays.find((h) => h.date === selectedDate);

  const handleHolidaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayTitle.trim()) return;
    try {
      await addHoliday(selectedDate, holidayTitle.trim(), holidayDesc.trim() || 'Academy closed for holiday');
      setHolidayTitle('');
      setHolidayDesc('');
      setActionMessage('Academy holiday saved successfully.');
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : 'Holiday could not be saved.');
    }
  };

  return (
    <AdminShell title="Attendance & Holiday Management">
      <div className="flex flex-col gap-4">
        {/* 4 Colorful Live Attendance Summary Cards */}
        {(() => {
          const presentN = batchStudents.filter((s) => (attendance.find((a) => a.studentId === s.id && a.date === selectedDate)?.status) === 'present').length;
          const absentN = batchStudents.filter((s) => attendance.find((a) => a.studentId === s.id && a.date === selectedDate)?.status === 'absent').length;
          const leaveN = batchStudents.filter((s) => attendance.find((a) => a.studentId === s.id && a.date === selectedDate)?.status === 'leave').length;
          return (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
              <ColorfulStatCard label="Batch Roster" value={batchStudents.length} subtext={activeBatch.label} icon="groups" tone="indigo" compact />
              <ColorfulStatCard label="Present Today" value={presentN} subtext={`${selectedDate}`} icon="check_circle" tone="teal" compact />
              <ColorfulStatCard label="Absent" value={absentN} subtext="Bina ittila ghair hazir" icon="cancel" tone="rose" compact />
              <ColorfulStatCard label="Approved Leave" value={leaveN} subtext="Manzoor shuda chutti" icon="event_busy" tone="amber" compact />
            </div>
          );
        })()}

        {/* Controls Bar */}
        <section className="bg-light-surface border border-light-outline-variant rounded-xl p-5 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="att-batch" className="font-label text-label-sm text-midnight-navy">
                Batch ({isSuperAdmin ? 'All 4 Accessible' : 'Assigned Only'})
              </label>
              <select
                id="att-batch"
                disabled={!isSuperAdmin}
                value={activeBatchNumber}
                onChange={(e) => setSelectedBatch(Number(e.target.value) as BatchNumber)}
                className="min-h-[42px] rounded-lg border border-light-outline-variant bg-light-surface px-3 font-label text-label-sm text-midnight-navy"
              >
                {BATCHES.map((b) => (
                  <option key={b.id} value={b.batchNumber}>
                    {b.label} ({b.displayWindow})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="att-date" className="font-label text-label-sm text-midnight-navy">
                Attendance Date (Mon–Fri)
              </label>
              <input
                id="att-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="min-h-[42px] rounded-lg border border-light-outline-variant px-3 font-body text-body-sm text-midnight-navy"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="att-reason" className="font-label text-label-sm text-midnight-navy">
                Audit Reason (Required for historical edits)
              </label>
              <input
                id="att-reason"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="Optional note or edit reason"
                className="min-h-[42px] rounded-lg border border-light-outline-variant px-3 font-body text-body-sm text-midnight-navy"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={Boolean(dayHoliday) || batchStudents.length === 0}
            onClick={() => void bulkMarkBatchPresent(batchStudents[0]?.batchId ?? '', selectedDate).then(() => setActionMessage('Batch attendance saved successfully.')).catch((error) => setActionMessage(error instanceof Error ? error.message : 'Batch attendance could not be saved.'))}
            className="min-h-[42px] px-5 rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-sm disabled:opacity-50"
          >
            Bulk Mark Batch Present ({activeBatch.startTime}–{activeBatch.endTime})
          </button>
        </section>

        {actionMessage && (
          <div role="status" className="p-3 rounded-lg bg-mist border border-light-outline-variant font-body text-body-sm text-midnight-navy">
            {actionMessage}
          </div>
        )}

        {dayHoliday && (
          <div className="p-4 rounded-xl bg-warm-amber/20 border border-warm-amber font-body text-body-sm text-midnight-navy">
            <strong>Holiday Marked on {selectedDate}:</strong> {dayHoliday.title} — {dayHoliday.description}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Student Attendance Roster */}
          <section className="lg:col-span-8 bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
            <div className="p-5 border-b border-light-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-midnight-navy">
                {activeBatch.label} Roster ({batchStudents.length})
              </h2>
              <span className="font-label text-label-sm text-light-on-surface-variant ltr-isolate">
                Start Baseline: {activeBatch.startTime} PKT
              </span>
            </div>

            <div className="divide-y divide-light-outline-variant">
              {batchStudents.length === 0 ? (
                <div className="p-6 font-body text-body-sm text-light-on-surface-variant">
                  No active students enrolled in this batch.
                </div>
              ) : (
                batchStudents.map((stu) => {
                  const rec = attendance.find(
                    (a) => a.studentId === stu.id && a.date === selectedDate
                  );
                  const currentStatus: AttendanceStatus = rec?.status ?? 'present';
                  const checkIn = rec?.checkIn ?? activeBatch.startTime;
                  const checkOut = rec?.checkOut ?? activeBatch.endTime;
                  const lateMins =
                    currentStatus === 'present'
                      ? calculateLateMinutes(activeBatch.startTime, checkIn)
                      : 0;

                  return (
                    <div
                      key={stu.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-label text-label-md text-midnight-navy">{stu.fullName}</div>
                        <div className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                          {stu.studentCode} •{' '}
                          {lateMins > 0 ? (
                            <span className="text-warm-amber font-medium">{lateMins} min late</span>
                          ) : (
                            <span>On time</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(['present', 'absent', 'leave'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              void markAttendance({
                                studentId: stu.id,
                                batchId: stu.batchId,
                                date: selectedDate,
                                status: st,
                                checkIn: st === 'present' ? checkIn : undefined,
                                checkOut: st === 'present' ? checkOut : undefined,
                                reason: editReason.trim() || undefined,
                              }).then(() => setActionMessage(`Attendance for ${stu.fullName} saved.`))
                                .catch((error) => setActionMessage(error instanceof Error ? error.message : 'Attendance could not be saved.'))
                            }
                            className={`min-h-[36px] px-3 rounded border font-label text-label-sm capitalize ${
                              rec?.status === st
                                ? st === 'present'
                                  ? 'bg-inspire-teal text-midnight-navy border-inspire-teal'
                                  : st === 'absent'
                                  ? 'bg-danger text-pure-white border-danger'
                                  : 'bg-warm-amber text-midnight-navy border-warm-amber'
                                : 'bg-mist border-light-outline-variant text-midnight-navy'
                            }`}
                          >
                            {st}
                          </button>
                        ))}

                        <input
                          type="time"
                          aria-label={`Check-in for ${stu.fullName}`}
                          value={checkIn}
                          onChange={(e) =>
                            markAttendance({
                              studentId: stu.id,
                              batchId: activeBatch.id,
                              date: selectedDate,
                              status: 'present',
                              checkIn: e.target.value,
                              checkOut,
                              reason: editReason.trim() || undefined,
                            })
                          }
                          className="min-h-[36px] rounded border border-light-outline-variant px-2 text-body-sm tabular-nums"
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Mark Holiday Card */}
          <section className="lg:col-span-4 flex flex-col gap-6">
            <form
              onSubmit={handleHolidaySubmit}
              className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4"
            >
              <h2 className="font-headline text-title-lg text-midnight-navy">Mark Academy Holiday</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Marking {selectedDate} as an official holiday protects student attendance averages and locks daily check-ins.
              </p>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="hol-title" className="font-label text-label-sm text-midnight-navy">
                  Holiday Title
                </label>
                <input
                  id="hol-title"
                  required
                  value={holidayTitle}
                  onChange={(e) => setHolidayTitle(e.target.value)}
                  placeholder="e.g., Quaid-e-Azam Day"
                  className="min-h-[42px] rounded-lg border border-light-outline-variant px-3 text-midnight-navy"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="hol-desc" className="font-label text-label-sm text-midnight-navy">
                  Description
                </label>
                <textarea
                  id="hol-desc"
                  rows={2}
                  value={holidayDesc}
                  onChange={(e) => setHolidayDesc(e.target.value)}
                  placeholder="All 4 batches closed"
                  className="rounded-lg border border-light-outline-variant p-3 text-midnight-navy text-body-sm"
                />
              </div>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-midnight-navy text-pure-white font-label text-label-sm"
              >
                Save Holiday for {selectedDate}
              </button>
            </form>

            <section className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-3">
              <h2 className="font-headline text-title-md text-midnight-navy">Scheduled Holidays</h2>
              {holidays.map((h) => (
                <div key={h.id} className="p-3 rounded-lg bg-mist border border-light-outline-variant text-body-sm">
                  <div className="font-label text-label-md text-midnight-navy">{h.title}</div>
                  <div className="text-light-primary tabular-nums">{h.date}</div>
                </div>
              ))}
            </section>
          </section>
        </div>
      </div>
    </AdminShell>
  );
};
