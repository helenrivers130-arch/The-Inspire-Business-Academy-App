import React, { useState } from 'react';
import { ColorfulStatCard } from '../../components/ColorfulStatCard';
import { FeeReceiptModal } from '../../components/FeeReceiptModal';
import { StudentShell } from '../../components/StudentShell';
import { useAcademy } from '../../context/AcademyContext';
import { calculateMonthlyInstallment, formatPKR } from '../../lib/domain';
import type { FeePayment } from '../../types/academy';

export const StudentFeesPage: React.FC = () => {
  const { activeStudent, students, payments, installmentPlans } = useAcademy();
  const student = activeStudent ?? students[0];
  const [selectedReceipt, setSelectedReceipt] = useState<FeePayment | null>(null);

  const myPlan = installmentPlans.find((p) => p.studentId === student.id);

  const myPayments = payments
    .filter((p) => p.studentId === student.id)
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt));

  const validPaidTotal = myPayments
    .filter((p) => !p.reversedAt)
    .reduce((sum, p) => sum + p.amount, 0);

  const installmentInfo = calculateMonthlyInstallment({
    totalFee: student.totalFee,
    admissionFee: student.admissionFee,
    durationMonths: student.durationMonths,
    feeIncludesAdmission: student.feeIncludesAdmission,
  });

  const remainingBalance = Math.max(0, installmentInfo.totalPayable + (student.adjustmentTotal ?? 0) - validPaidTotal);

  const installmentTimeline = Array.from({ length: student.durationMonths }, (_, idx) => {
    const installmentNo = idx + 1;
    const cumulativeTarget =
      student.admissionFee + installmentNo * installmentInfo.monthlyInstallment;
    const isPaid = validPaidTotal >= cumulativeTarget;
    return {
      installmentNo,
      label: `Monthly Installment #${installmentNo}`,
      amount: installmentInfo.monthlyInstallment,
      isPaid,
    };
  });

  return (
    <StudentShell
      title="Private Fee Ledger & Receipts"
      subtitle={`${student.studentCode} • Aap ka zaati fees record sirf aap aur authorized admin dekh saktay hain`}
    >
      <div className="flex flex-col gap-5">
        <div className="bg-light-surface border border-light-outline-variant rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-light-primary text-[20px]" aria-hidden="true">
              lock
            </span>
            <p className="font-body text-body-sm text-midnight-navy">
              Aap ki fees schedule, payment references aur receipts mukammal mehfooz hain. Koi doosra talib-e-ilm yeh maloomat nahi dekh sakta.
            </p>
          </div>
          <span className="font-label text-label-sm text-light-on-surface-variant bg-mist px-2.5 py-1 rounded">
            {student.durationMonths}-Month All-in-One Package
          </span>
        </div>

        {/* 4 Colorful Gradient Fee Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 no-print">
          <ColorfulStatCard
            label="Total Fees"
            value={formatPKR(installmentInfo.totalPayable)}
            subtext="Kul package fees (Admission shamil)"
            icon="account_balance_wallet"
            tone="indigo"
          />
          <ColorfulStatCard
            label="Paid Fees"
            value={formatPKR(validPaidTotal)}
            subtext={`${myPayments.filter((p) => !p.reversedAt).length} verified receipt(s)`}
            icon="check_circle"
            tone="teal"
          />
          <ColorfulStatCard
            label="Remaining Fees"
            value={formatPKR(remainingBalance)}
            subtext={remainingBalance === 0 ? 'Mukammal ada ho chuki' : 'Agli aqsaat mein waja-ul-ada'}
            icon="pending_actions"
            tone={remainingBalance === 0 ? 'emerald' : 'amber'}
          />
          <ColorfulStatCard
            label="Monthly Installment"
            value={formatPKR(installmentInfo.monthlyInstallment)}
            subtext={installmentInfo.formulaDescription}
            icon="calendar_today"
            tone="blue"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 no-print">
          {/* Payment History */}
          <section className="lg:col-span-8 bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden">
            <div className="p-4 border-b border-light-outline-variant flex items-center justify-between">
              <div>
                <h2 className="font-headline text-title-md text-midnight-navy">Verified Payment History</h2>
                <p className="font-body text-[12px] text-light-on-surface-variant">
                  Ada shuda fees aur official receipts ka mukammal record
                </p>
              </div>
              <span className="font-label text-label-xs bg-mist text-light-on-surface-variant px-2.5 py-1 rounded">PKR Ledger</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-mist border-b border-light-outline-variant font-label text-label-xs text-light-on-surface-variant">
                    <th className="py-2.5 px-3.5">Receipt #</th>
                    <th className="py-2.5 px-3.5">Date</th>
                    <th className="py-2.5 px-3.5">Method</th>
                    <th className="py-2.5 px-3.5">Reference</th>
                    <th className="py-2.5 px-3.5">Amount</th>
                    <th className="py-2.5 px-3.5">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
                  {myPayments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 px-4 text-center text-light-on-surface-variant">
                        Abhi tak koi fee payment darj nahi hui.
                      </td>
                    </tr>
                  ) : (
                    myPayments.map((pay) => (
                      <tr key={pay.id} className={pay.reversedAt ? 'opacity-60' : ''}>
                        <td className="py-2.5 px-3.5 font-medium text-midnight-navy tabular-nums">
                          {pay.receiptNumber}
                        </td>
                        <td className="py-2.5 px-3.5 tabular-nums text-light-on-surface-variant">{pay.paidAt}</td>
                        <td className="py-2.5 px-3.5 capitalize">{pay.method.replace('_', ' ')}</td>
                        <td className="py-2.5 px-3.5 tabular-nums text-light-on-surface-variant">{pay.reference}</td>
                        <td className="py-2.5 px-3.5 font-medium text-midnight-navy tabular-nums">
                          {pay.reversedAt ? (
                            <span className="line-through">{formatPKR(pay.amount)}</span>
                          ) : (
                            formatPKR(pay.amount)
                          )}
                        </td>
                        <td className="py-2.5 px-3.5">
                          {pay.reversedAt ? (
                            <span className="font-label text-label-xs text-danger">Reversed</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedReceipt(pay)}
                              className="min-h-[32px] px-2.5 rounded border border-light-outline-variant text-midnight-navy font-label text-label-xs hover:bg-mist whitespace-nowrap inline-flex items-center gap-1"
                            >
                              <span className="material-symbols-outlined text-[14px]">receipt_long</span>
                              <span>View Receipt</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Installment Timeline */}
          <section className="lg:col-span-4 bg-light-surface border border-light-outline-variant rounded-xl p-4 flex flex-col gap-3">
            <div>
              <h2 className="font-headline text-title-md text-midnight-navy">
                {myPlan ? `Custom Installment Plan (${myPlan.presetType.replace(/_/g, ' ')})` : 'Installment Plan'}
              </h2>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                Aqsaat ka schedule aur payment status
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {myPlan ? (
                myPlan.rows.map((row) => (
                  <div
                    key={row.id}
                    className="p-3 rounded-lg bg-mist border border-light-outline-variant flex items-center justify-between"
                  >
                    <div>
                      <div className="font-label text-label-sm text-midnight-navy">{row.label}</div>
                      <div className="font-body text-[12px] text-light-on-surface-variant tabular-nums">
                        {formatPKR(row.amount)} • Due {row.dueDate}
                      </div>
                    </div>
                    <span
                      className={`font-label text-label-xs px-2 py-0.5 rounded ${
                        row.status === 'paid' ? 'bg-success-soft text-midnight-navy' : 'bg-warning-soft text-midnight-navy'
                      }`}
                    >
                      {row.status.toUpperCase()}
                    </span>
                  </div>
                ))
              ) : (
                <>
                  <div className="p-3 rounded-lg bg-mist border border-light-outline-variant flex items-center justify-between">
                    <div>
                      <div className="font-label text-label-sm text-midnight-navy">Admission Fee</div>
                      <div className="font-body text-[12px] text-light-on-surface-variant tabular-nums">
                        {formatPKR(student.admissionFee)}
                      </div>
                    </div>
                    <span
                      className={`font-label text-label-xs px-2 py-0.5 rounded ${
                        validPaidTotal >= student.admissionFee ? 'bg-success-soft text-midnight-navy' : 'bg-warning-soft text-midnight-navy'
                      }`}
                    >
                      {validPaidTotal >= student.admissionFee ? 'Paid' : 'Pending'}
                    </span>
                  </div>

                  {installmentTimeline.map((item) => (
                    <div
                      key={item.installmentNo}
                      className="p-3 rounded-lg bg-mist border border-light-outline-variant flex items-center justify-between"
                    >
                      <div>
                        <div className="font-label text-label-sm text-midnight-navy">{item.label}</div>
                        <div className="font-body text-[12px] text-light-on-surface-variant tabular-nums">
                          {formatPKR(item.amount)}
                        </div>
                      </div>
                      <span
                        className={`font-label text-label-xs px-2 py-0.5 rounded ${
                          item.isPaid ? 'bg-success-soft text-midnight-navy' : 'bg-light-surface text-light-on-surface-variant'
                        }`}
                      >
                        {item.isPaid ? 'Settled' : 'Scheduled'}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </section>
        </div>

        {/* Standardized Professional Fee Receipt Modal */}
        {selectedReceipt && (
          <FeeReceiptModal
            receipt={selectedReceipt}
            student={student}
            totalFee={installmentInfo.totalPayable}
            paidTotal={validPaidTotal}
            remainingBalance={remainingBalance}
            onClose={() => setSelectedReceipt(null)}
          />
        )}
      </div>
    </StudentShell>
  );
};
