import React, { useMemo } from 'react';
import { ColorfulStatCard } from '../../components/ColorfulStatCard';
import { StudentShell } from '../../components/StudentShell';
import { useAcademy } from '../../context/AcademyContext';
import { BATCHES, getAcademyToday, getClassTimelineForBatch } from '../../lib/domain';

export const StudentAttendancePage: React.FC = () => {
  const { activeStudent, students, attendance, holidays } = useAcademy();
  const student = activeStudent ?? students[0];
  const batch = BATCHES.find((b) => b.batchNumber === student.batchNumber) ?? BATCHES[0];
  const timeline = getClassTimelineForBatch(student.batchNumber);

  const myRecords = useMemo(
    () =>
      attendance
        .filter((a) => a.studentId === student.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [attendance, student.id]
  );

  const presentDays = myRecords.filter((r) => r.status === 'present').length;
  const absentDays = myRecords.filter((r) => r.status === 'absent').length;
  const leaveDays = myRecords.filter((r) => r.status === 'leave').length;
  const totalLateMins = myRecords.reduce((acc, r) => acc + (r.lateMinutes || 0), 0);
  const attendanceRate = myRecords.length > 0 ? Math.round((presentDays / myRecords.length) * 100) : null;
  const punctualityScore = myRecords.length > 0 ? Math.max(0, 100 - totalLateMins * 2) : null;

  const academyToday = getAcademyToday();
  const [calendarYear, calendarMonth] = academyToday.split('-').map(Number);
  const monthDate = new Date(`${academyToday.slice(0, 7)}-01T12:00:00+05:00`);
  const monthLabel = new Intl.DateTimeFormat('en-PK', {
    timeZone: 'Asia/Karachi',
    month: 'long',
    year: 'numeric',
  }).format(monthDate);
  const firstWeekdayOffset = (monthDate.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(calendarYear, calendarMonth, 0).getDate();
  const calendarCells = Array.from({ length: firstWeekdayOffset + daysInMonth }, (_, index) => {
    if (index < firstWeekdayOffset) return { key: `blank-${index}`, day: null, dateStr: null, isWeekend: false, holiday: undefined, record: undefined };
    const day = index - firstWeekdayOffset + 1;
    const dateStr = `${academyToday.slice(0, 7)}-${String(day).padStart(2, '0')}`;
    const weekday = new Date(`${dateStr}T12:00:00+05:00`).getUTCDay();
    const isWeekend = weekday === 0 || weekday === 6;
    const holiday = holidays.find((item) => item.date === dateStr);
    const record = myRecords.find((item) => item.date === dateStr);
    return { key: dateStr, day, dateStr, isWeekend, holiday, record };
  });

  const statusTone = (status?: string) => {
    if (status === 'present') return 'bg-inspire-teal/15 text-inspire-teal border-inspire-teal/30';
    if (status === 'absent') return 'bg-danger/10 text-danger border-danger/30';
    if (status === 'leave') return 'bg-warm-amber/20 text-midnight-navy border-warm-amber/40';
    return 'bg-mist text-light-on-surface-variant border-light-outline-variant';
  };

  return (
    <StudentShell
      title="Attendance & Batch Schedule"
      subtitle={`${student.studentCode} • ${batch.label}`}
    >
      <div className="flex flex-col gap-3.5">
        <div className="bg-light-surface border border-light-outline-variant rounded p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-inspire-teal text-[20px] shrink-0" aria-hidden="true">
              verified_user
            </span>
            <p className="font-body text-[12.5px] text-midnight-navy">
              Hazri aur check-in/check-out record sirf academy staff darj karta hai — student portal se isay tabdeel nahi kiya ja sakta.
            </p>
          </div>
          <span className="font-label text-[12px] text-light-on-surface-variant tabular-nums ltr-isolate">
            {batch.displayWindow}
          </span>
        </div>

        {/* 4 Colorful Gradient Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          <ColorfulStatCard
            label="Attendance Rate"
            value={attendanceRate === null ? '—' : `${attendanceRate}%`}
            subtext={myRecords.length ? `${presentDays} Hazir · ${absentDays} Ghair Hazir · ${leaveDays} Chutti` : 'Abhi attendance record mojood nahi'}
            icon="fact_check"
            tone="teal"
          />
          <ColorfulStatCard
            label="Punctuality Score"
            value={punctualityScore === null ? '—' : `${punctualityScore}%`}
            subtext={`Kul ${totalLateMins} min late darj hua`}
            icon="schedule"
            tone="indigo"
          />
          <ColorfulStatCard
            label="Assigned Batch"
            value={batch.label}
            subtext={<span className="ltr-isolate">{batch.displayWindow}</span>}
            icon="groups"
            tone="blue"
          />
          <ColorfulStatCard
            label="Working Week"
            value="Mon – Fri"
            subtext="Hafta aur Itwar chutti hoti hai"
            icon="calendar_month"
            tone="amber"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Calendar & Check-In Log */}
          <div className="lg:col-span-8 flex flex-col gap-3.5">
            <section className="bg-light-surface border border-light-outline-variant rounded-md p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="font-headline text-title-md text-midnight-navy">{monthLabel} Attendance Calendar</h2>
                <div className="flex flex-wrap items-center gap-2 font-label text-[11px] text-light-on-surface-variant">
                  <span>Hazir</span>
                  <span>•</span>
                  <span>Chutti</span>
                  <span>•</span>
                  <span>Ghair Hazir</span>
                  <span>•</span>
                  <span>Sat/Sun Off</span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center font-label text-[11px] text-light-on-surface-variant mb-1.5">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d} className="py-0.5">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {calendarCells.map((cell) => {
                  if (!cell.day || !cell.dateStr) return <div key={cell.key} aria-hidden="true" />;
                  const tone = cell.holiday
                    ? 'bg-warm-amber/25 border-warm-amber text-midnight-navy'
                    : cell.record
                    ? statusTone(cell.record.status)
                    : cell.isWeekend
                    ? 'bg-mist/70 border-light-outline-variant/60 text-light-on-surface-variant'
                    : 'bg-light-surface border-light-outline-variant text-midnight-navy';
                  return (
                    <div
                      key={cell.key}
                      className={`min-h-[48px] rounded-sm border p-1.5 flex flex-col justify-between text-left ${tone}`}
                    >
                      <span className="font-label text-[11px] tabular-nums">{cell.day}</span>
                      <span className="text-[10.5px] font-label truncate">
                        {cell.holiday
                          ? 'Holiday'
                          : cell.record
                          ? cell.record.status.charAt(0).toUpperCase() + cell.record.status.slice(1)
                          : cell.isWeekend
                          ? 'Off'
                          : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-light-outline-variant">
                <h2 className="font-headline text-title-md text-midnight-navy">Check-In &amp; Check-Out Log</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-mist border-b border-light-outline-variant font-label text-[11px] text-light-on-surface-variant">
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Check-In</th>
                      <th className="py-2 px-3">Check-Out</th>
                      <th className="py-2 px-3">Late</th>
                      <th className="py-2 px-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant font-body text-[12.5px]">
                    {myRecords.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-5 px-3 text-center text-light-on-surface-variant">
                          Abhi tak koi hazri darj nahi hui.
                        </td>
                      </tr>
                    ) : (
                      myRecords.map((rec) => (
                        <tr key={rec.id}>
                          <td className="py-2 px-3 font-medium text-midnight-navy tabular-nums">{rec.date}</td>
                          <td className="py-2 px-3 capitalize text-midnight-navy">{rec.status}</td>
                          <td className="py-2 px-3 tabular-nums ltr-isolate">{rec.checkIn || '—'}</td>
                          <td className="py-2 px-3 tabular-nums ltr-isolate">{rec.checkOut || '—'}</td>
                          <td className="py-2 px-3 tabular-nums">
                            {rec.lateMinutes > 0 ? `${rec.lateMinutes} min` : 'Waqt par'}
                          </td>
                          <td className="py-2 px-3 text-light-on-surface-variant">{rec.reason || 'Tasdeeq shuda'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Daily Class Breakdown & Holidays */}
          <div className="lg:col-span-4 flex flex-col gap-3.5">
            <section className="bg-light-surface border border-light-outline-variant rounded-md p-3.5">
              <h2 className="font-headline text-title-md text-midnight-navy mb-2">
                Daily 2-Hour Block Order
              </h2>
              <div className="flex flex-col gap-2">
                {timeline.map((block, idx) => (
                  <div
                    key={block.code}
                    className="p-2.5 rounded bg-mist border border-light-outline-variant flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-label text-[12px] font-semibold text-midnight-navy">
                        {idx + 1}. {block.label}
                      </div>
                      <div className="font-body text-[11px] text-light-on-surface-variant">
                        {block.code === 'revision' && student.batchNumber === 4
                          ? 'Namaz-e-Maghrib ka waqfa'
                          : 'Rozana ka mamool block'}
                      </div>
                    </div>
                    <span className="font-label text-[11.5px] font-semibold text-midnight-navy tabular-nums shrink-0">
                      {block.durationMinutes} min
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-light-surface border border-light-outline-variant rounded-md p-3.5">
              <h2 className="font-headline text-title-md text-midnight-navy mb-2">Academy Holidays</h2>
              <div className="flex flex-col gap-2">
                {holidays.map((hol) => (
                  <div key={hol.id} className="p-2.5 rounded bg-soft-cream border border-light-outline-variant">
                    <div className="font-label text-[12px] font-bold text-midnight-navy">{hol.title}</div>
                    <div className="font-label text-[11px] text-light-primary tabular-nums mt-0.5">{hol.date}</div>
                    <p className="font-body text-[11.5px] text-light-on-surface-variant mt-0.5">{hol.description}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudentShell>
  );
};
