import React, { useEffect, useMemo, useState } from 'react';
import { AdminShell } from '../../components/AdminShell';
import { ColorfulStatCard } from '../../components/ColorfulStatCard';
import { FeeReceiptModal } from '../../components/FeeReceiptModal';
import { useAcademy } from '../../context/AcademyContext';
import { buildWhatsAppReportDraftUrl, formatPKR, getAcademyToday } from '../../lib/domain';
import { buildInstallmentSchedule, validateInstallmentPlanSum } from '../../lib/intelligence';
import type { FeePayment, InstallmentRow, StudentRecord } from '../../types/academy';

export const AdminFeesPage: React.FC = () => {
  const {
    session,
    visibleStudents,
    payments,
    installmentPlans,
    recordFeePayment,
    reverseFeePayment,
    saveInstallmentPlan,
  } = useAcademy();

  const isSuperAdmin = session?.role === 'super_admin';
  const [search, setSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(visibleStudents[0]?.id ?? '');
  const [selectedInstallmentId, setSelectedInstallmentId] = useState('');
  const [amount, setAmount] = useState(5000);
  const [paidAt, setPaidAt] = useState(getAcademyToday());
  const [method, setMethod] = useState<FeePayment['method']>('cash');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [latestReceipt, setLatestReceipt] = useState<FeePayment | null>(null);
  const [paymentMsg, setPaymentMsg] = useState('');
  const [paymentBusy, setPaymentBusy] = useState(false);

  const [reverseTarget, setReverseTarget] = useState<FeePayment | null>(null);
  const [reverseReason, setReverseReason] = useState('');

  // Custom Installment Plan Builder (3-Step)
  const [showPlanBuilder, setShowPlanBuilder] = useState(false);
  const [grossFeeInput, setGrossFeeInput] = useState(30000);
  const [discountInput, setDiscountInput] = useState(0);
  const [discountNote, setDiscountNote] = useState('');
  const [presetType, setPresetType] = useState<'6_month_monthly' | '2_part_split' | '3_part_split' | 'custom'>('6_month_monthly');
  const [planRows, setPlanRows] = useState<InstallmentRow[]>([]);
  const [planMsg, setPlanMsg] = useState('');

  const totalDueForStudent = (student: StudentRecord) =>
    student.totalFee
    + (student.feeIncludesAdmission ? 0 : student.admissionFee)
    + (student.adjustmentTotal ?? 0);

  const visibleIds = useMemo(() => new Set(visibleStudents.map((s) => s.id)), [visibleStudents]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleStudents.filter(
      (s) =>
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q)
    );
  }, [visibleStudents, search]);

  const selectedStudent =
    visibleStudents.find((s) => s.id === selectedStudentId) || filteredStudents[0] || visibleStudents[0];

  const existingPlan = useMemo(
    () => (selectedStudent ? installmentPlans.find((pl) => pl.studentId === selectedStudent.id) ?? null : null),
    [selectedStudent, installmentPlans]
  );

  useEffect(() => {
    setSelectedInstallmentId('');
  }, [selectedStudent?.id]);

  const selectedInstallment = existingPlan?.rows.find((row) => row.id === selectedInstallmentId);
  const availableInstallments = (existingPlan?.rows ?? []).filter((row) =>
    row.status !== 'paid' && row.status !== 'waived' && (row.paidAmount ?? 0) + 0.005 < row.amount
  );

  useEffect(() => {
    if (!selectedStudent) return;
    if (existingPlan) {
      setGrossFeeInput(existingPlan.grossFee);
      setDiscountInput(existingPlan.discountAmount);
      setDiscountNote(existingPlan.discountNote ?? '');
      setPresetType(existingPlan.presetType);
      setPlanRows(existingPlan.rows);
    } else {
      const tuitionNet = selectedStudent.totalFee - (selectedStudent.feeIncludesAdmission ? selectedStudent.admissionFee : 0);
      const gross = tuitionNet + (selectedStudent.discountAmount ?? 0);
      setGrossFeeInput(gross);
      setDiscountInput(selectedStudent.discountAmount ?? 0);
      setDiscountNote(selectedStudent.discountNote ?? '');
      setPresetType('6_month_monthly');
      setPlanRows(
        buildInstallmentSchedule({
          grossFee: gross,
          discountAmount: selectedStudent.discountAmount ?? 0,
          presetType: '6_month_monthly',
          startDateStr: selectedStudent.admissionDate,
        })
      );
    }
    setPlanMsg('');
  }, [selectedStudent?.id, existingPlan]);

  const netPayable = Math.max(0, Math.round(grossFeeInput - discountInput));
  const sumValidation = useMemo(
    () => validateInstallmentPlanSum(netPayable, planRows),
    [netPayable, planRows]
  );

  const scopedPayments = payments.filter((p) => visibleIds.has(p.studentId));
  const expectedFees = visibleStudents
    .filter((s) => s.status === 'active')
    .reduce((sum, s) => sum + totalDueForStudent(s), 0);
  const collectedFees = scopedPayments
    .filter((p) => !p.reversedAt)
    .reduce((sum, p) => sum + p.amount, 0);
  const remainingFees = Math.max(0, expectedFees - collectedFees);

  const studentPayments = selectedStudent
    ? payments
        .filter((p) => p.studentId === selectedStudent.id)
        .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
    : [];
  const studentPaid = studentPayments
    .filter((p) => !p.reversedAt)
    .reduce((sum, p) => sum + p.amount, 0);
  const studentRemaining = selectedStudent ? Math.max(0, totalDueForStudent(selectedStudent) - studentPaid) : 0;

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || amount <= 0 || paymentBusy) return;
    setPaymentBusy(true);
    setPaymentMsg('');
    try {
      const payment = await recordFeePayment({
        studentId: selectedStudent.id,
        amount,
        paidAt,
        method,
        reference: reference.trim() || `IBA-${Date.now().toString().slice(-5)}`,
        installmentId: selectedInstallmentId || undefined,
        installmentLabel: selectedInstallment?.label || notes.trim() || 'General payment',
        notes: notes.trim() || 'Fee payment',
      });
      setLatestReceipt(payment);
      setReference('');
      setNotes('');
      setPaymentMsg('Payment Supabase mein save ho gayi aur receipt issue ho gayi.');
    } catch (error) {
      setPaymentMsg(error instanceof Error ? error.message : 'Payment save nahi ho saki. Dobara koshish karein.');
    } finally {
      setPaymentBusy(false);
    }
  };

  const handleReverseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reverseTarget || !reverseReason.trim()) return;
    try {
      await reverseFeePayment(reverseTarget.id, reverseReason.trim());
      setReverseTarget(null);
      setReverseReason('');
      setPaymentMsg('Payment reversal database mein record ho gayi.');
    } catch (error) {
      setPaymentMsg(error instanceof Error ? error.message : 'Payment reverse nahi ho saki.');
    }
  };

  const applyPreset = (preset: '6_month_monthly' | '2_part_split' | '3_part_split') => {
    if (!selectedStudent) return;
    setPresetType(preset);
    setPlanRows(
      buildInstallmentSchedule({
        grossFee: grossFeeInput,
        discountAmount: discountInput,
        presetType: preset,
        startDateStr: selectedStudent.admissionDate,
      })
    );
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !sumValidation.valid) return;
    setPlanMsg('');
    try {
      await saveInstallmentPlan({
        studentId: selectedStudent.id,
        grossFee: grossFeeInput,
        discountAmount: discountInput,
        discountNote: discountNote.trim() || undefined,
        netPayable,
        presetType,
        remindersActive: false,
        rows: planRows,
      });
      setPlanMsg('Custom installment plan Supabase mein save ho gaya. Reminder automation abhi connect nahi hai.');
    } catch (error) {
      setPlanMsg(error instanceof Error ? error.message : 'Installment plan save nahi ho saka.');
    }
  };

  const buildReceiptWhatsAppUrl = (pay: FeePayment) => {
    if (!selectedStudent) return '#';
    const text = `The Inspire Business Academy — Official Fee Receipt\nReceipt #: ${pay.receiptNumber}\nStudent: ${selectedStudent.fullName} (S/O or D/O ${selectedStudent.fatherName})\nBatch: Batch ${selectedStudent.batchNumber}\nAmount Paid: ${formatPKR(pay.amount)} (${pay.method.toUpperCase()})\nCumulative Paid: ${formatPKR(studentPaid)}\nRemaining Balance: ${formatPKR(studentRemaining)}\nQR Verification Nonce: ${pay.verificationNonce || pay.reference}`;
    return buildWhatsAppReportDraftUrl(selectedStudent.guardianPhone || selectedStudent.phone, text);
  };

  return (
    <AdminShell
      title="Fee Collection, Installment Plans & Receipts"
      searchQuery={search}
      onSearchChange={setSearch}
    >
      <div className="flex flex-col gap-3.5">
        {/* 3 Separate Colorful Gradient Fee Cards */}
        <section aria-label="Fee summary cards" className="grid grid-cols-1 md:grid-cols-3 gap-3 no-print">
          <ColorfulStatCard
            label="Expected Fees"
            value={formatPKR(expectedFees)}
            subtext="Kul mutawaqqe fees (All-in-One students)"
            icon="account_balance_wallet"
            tone="indigo"
          />
          <ColorfulStatCard
            label="Collected Fees"
            value={formatPKR(collectedFees)}
            subtext="Ada shuda aur verified receipts ka total"
            icon="check_circle"
            tone="teal"
          />
          <ColorfulStatCard
            label="Remaining Fees"
            value={formatPKR(remainingFees)}
            subtext="Baqi waja-ul-ada balance (Receivable)"
            icon="pending_actions"
            tone="amber"
          />
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 no-print">
          {/* Student Selector & Record Payment */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <form
              onSubmit={handlePaymentSubmit}
              className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4"
            >
              <h2 className="font-headline text-title-lg text-midnight-navy">Record Fee Payment</h2>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="fee-student" className="font-label text-label-sm text-midnight-navy">
                  Select Student ({filteredStudents.length})
                </label>
                <select
                  id="fee-student"
                  value={selectedStudent?.id ?? ''}
                  onChange={(e) => { setSelectedStudentId(e.target.value); setSelectedInstallmentId(''); }}
                  className="min-h-[44px] rounded-lg border border-light-outline-variant bg-light-surface px-3 font-body text-body-sm text-midnight-navy"
                >
                  {filteredStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.studentCode} — {s.fullName} (Batch {s.batchNumber})
                    </option>
                  ))}
                </select>
              </div>

              {selectedStudent && (
                <div className="p-3.5 rounded-lg bg-mist border border-light-outline-variant text-body-sm flex justify-between">
                  <div>
                    <div className="text-light-on-surface-variant">Remaining Balance</div>
                    <div className="font-headline text-title-md text-warm-amber tabular-nums">
                      {formatPKR(studentRemaining)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-light-on-surface-variant">Monthly Plan</div>
                    <div className="font-headline text-title-md text-midnight-navy tabular-nums">
                      {formatPKR(selectedStudent.monthlyInstallment)}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="fee-installment" className="font-label text-label-sm text-midnight-navy">
                  Apply Payment To
                </label>
                <select
                  id="fee-installment"
                  value={selectedInstallmentId}
                  onChange={(e) => setSelectedInstallmentId(e.target.value)}
                  className="min-h-[44px] rounded-lg border border-light-outline-variant bg-light-surface px-3 font-body text-body-sm text-midnight-navy"
                >
                  <option value="">General / Admission Fee</option>
                  {availableInstallments.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.label} — {formatPKR(Math.max(0, row.amount - (row.paidAmount ?? 0)))} remaining · due {row.dueDate}
                    </option>
                  ))}
                </select>
                <p className="text-label-sm text-light-on-surface-variant">
                  Select an installment to update its paid balance automatically; otherwise the payment is recorded as a general fee payment.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="fee-amt" className="font-label text-label-sm text-midnight-navy">
                    Amount (PKR)
                  </label>
                  <input
                    id="fee-amt"
                    type="number"
                    min={100}
                    step={100}
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value) || 0)}
                    className="min-h-[44px] rounded-lg border border-light-outline-variant px-3 text-midnight-navy tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="fee-date" className="font-label text-label-sm text-midnight-navy">
                    Payment Date
                  </label>
                  <input
                    id="fee-date"
                    type="date"
                    required
                    value={paidAt}
                    onChange={(e) => setPaidAt(e.target.value)}
                    className="min-h-[44px] rounded-lg border border-light-outline-variant px-3 text-midnight-navy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="fee-method" className="font-label text-label-sm text-midnight-navy">
                    Method
                  </label>
                  <select
                    id="fee-method"
                    value={method}
                    onChange={(e) => setMethod(e.target.value as FeePayment['method'])}
                    className="min-h-[44px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-midnight-navy"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="jazzcash">JazzCash</option>
                    <option value="easypaisa">Easypaisa</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="fee-ref" className="font-label text-label-sm text-midnight-navy">
                    Reference #
                  </label>
                  <input
                    id="fee-ref"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="e.g., JC-89320"
                    className="min-h-[44px] rounded-lg border border-light-outline-variant px-3 text-midnight-navy"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="fee-notes" className="font-label text-label-sm text-midnight-navy">
                  Payment Notes
                </label>
                <input
                  id="fee-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Cash receipt or bank reference notes"
                  className="min-h-[44px] rounded-lg border border-light-outline-variant px-3 text-midnight-navy"
                />
              </div>

              {paymentMsg && (
                <p role="status" className="text-body-sm text-light-on-surface-variant">{paymentMsg}</p>
              )}
              <button
                type="submit"
                disabled={paymentBusy || !selectedStudent}
                className="min-h-[44px] rounded-lg bg-light-primary text-light-on-primary font-label text-label-md hover:bg-midnight-navy transition-colors disabled:opacity-60"
              >
                {paymentBusy ? 'Saving Payment…' : 'Record Payment &amp; Issue Receipt'}
              </button>
            </form>
          </div>

          {/* Selected Student Ledger + Custom Installment Plan Builder */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <section className="bg-light-surface border border-light-outline-variant rounded-xl overflow-hidden flex flex-col">
              <div className="p-5 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-headline text-title-lg text-midnight-navy">
                    {selectedStudent ? `${selectedStudent.fullName} — Fee Receipts` : 'Fee Receipts'}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {isSuperAdmin
                      ? 'Super Admin ghalat receipt ko waja darj kar ke reverse kar sakta hai.'
                      : 'Batch Admin sirf receipt jari kar sakta hai; reversal ke liye Super Admin ki manzoori zaroori hai.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPlanBuilder((v) => !v)}
                  data-testid="toggle-installment-builder"
                  className="min-h-[38px] px-3.5 rounded-sm bg-midnight-navy text-pure-white font-label text-label-sm"
                >
                  {showPlanBuilder ? 'Hide Plan Builder' : 'Custom Installment Plan Builder'}
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-mist border-b border-light-outline-variant font-label text-[11px] text-light-on-surface-variant whitespace-nowrap">
                      <th className="py-2 px-2.5">Receipt #</th>
                      <th className="py-2 px-2">Date</th>
                      <th className="py-2 px-2">Method</th>
                      <th className="py-2 px-2">Amount</th>
                      <th className="py-2 px-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant font-body text-[11.5px]">
                    {studentPayments.map((pay) => (
                      <tr key={pay.id} className={pay.reversedAt ? 'opacity-60' : ''}>
                        <td className="py-2 px-2.5 font-medium text-midnight-navy tabular-nums whitespace-nowrap">
                          {pay.receiptNumber}
                        </td>
                        <td className="py-2 px-2 tabular-nums whitespace-nowrap">{pay.paidAt}</td>
                        <td className="py-2 px-2 capitalize whitespace-nowrap">{pay.method.replace('_', ' ')}</td>
                        <td className="py-2 px-2 font-semibold tabular-nums whitespace-nowrap">
                          {pay.reversedAt ? (
                            <span className="line-through">{formatPKR(pay.amount)}</span>
                          ) : (
                            formatPKR(pay.amount)
                          )}
                        </td>
                        <td className="py-2 px-2.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setLatestReceipt(pay)}
                              className="min-h-[30px] px-2.5 rounded-sm border border-light-outline-variant font-label text-[11px] text-midnight-navy hover:bg-mist"
                            >
                              Receipt
                            </button>
                            {isSuperAdmin && !pay.reversedAt && (
                              <button
                                type="button"
                                onClick={() => setReverseTarget(pay)}
                                className="min-h-[30px] px-2.5 rounded-sm border border-danger text-danger font-label text-[11px] hover:bg-danger/5"
                              >
                                Reverse
                              </button>
                            )}
                            {pay.reversedAt && (
                              <span className="font-label text-[11px] text-danger">Reversed</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 3-Step Custom Installment Plan Builder */}
            {showPlanBuilder && selectedStudent && (
              <form
                onSubmit={handleSavePlan}
                className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-5"
                data-testid="installment-plan-builder"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-headline text-title-lg text-midnight-navy">
                      3-Step Custom Installment Plan Builder ({selectedStudent.fullName})
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Configure discounts, presets or custom rows, and activate pre-due WhatsApp reminders.
                    </p>
                  </div>
                </div>

                {/* Step 1: Net Payable & Scholarship Discount */}
                <div className="p-4 rounded-xl bg-mist border border-light-outline-variant grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-label text-label-sm text-midnight-navy mb-1">
                      Step 1: Gross Course Fee (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={grossFeeInput}
                      onChange={(e) => setGrossFeeInput(Number(e.target.value) || 0)}
                      className="w-full min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-sm text-midnight-navy mb-1">
                      Scholarship / Sibling Discount (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={discountInput}
                      onChange={(e) => setDiscountInput(Number(e.target.value) || 0)}
                      className="w-full min-h-[40px] rounded-lg border border-light-outline-variant bg-light-surface px-3 text-body-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <div className="font-label text-label-sm text-light-on-surface-variant mb-1">Net Payable Total</div>
                    <div className="font-headline text-title-lg text-inspire-teal tabular-nums">
                      {formatPKR(netPayable)}
                    </div>
                    <input
                      value={discountNote}
                      onChange={(e) => setDiscountNote(e.target.value)}
                      placeholder="Discount note (optional)"
                      className="w-full mt-1 min-h-[34px] rounded border border-light-outline-variant bg-light-surface px-2.5 text-[12px]"
                    />
                  </div>
                </div>

                {/* Step 2: Presets & Editable Rows */}
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-midnight-navy">
                      Step 2: Define Installment Rows &amp; Due Dates
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => applyPreset('6_month_monthly')}
                        className="min-h-[34px] px-3 rounded-lg border border-light-outline-variant bg-mist font-label text-label-sm text-midnight-navy"
                      >
                        Monthly 6-Part
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPreset('2_part_split')}
                        className="min-h-[34px] px-3 rounded-lg border border-light-outline-variant bg-mist font-label text-label-sm text-midnight-navy"
                      >
                        2-Part Split
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPreset('3_part_split')}
                        className="min-h-[34px] px-3 rounded-lg border border-light-outline-variant bg-mist font-label text-label-sm text-midnight-navy"
                      >
                        3-Part Split
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPresetType('custom');
                          setPlanRows((prev) => [
                            ...prev,
                            {
                              id: `inst-row-${Date.now()}`,
                              label: `Installment ${prev.length + 1}`,
                              amount: Math.max(0, sumValidation.diff),
                              dueDate: getAcademyToday(),
                              status: 'pending',
                            },
                          ]);
                        }}
                        className="min-h-[34px] px-3 rounded-lg bg-soft-cream border border-light-outline-variant font-label text-label-sm text-midnight-navy"
                      >
                        + Add Row
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {planRows.map((row, idx) => (
                      <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          value={row.label}
                          onChange={(e) =>
                            setPlanRows((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r))
                            )
                          }
                          className="sm:col-span-5 min-h-[38px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                        />
                        <input
                          type="number"
                          min={0}
                          value={row.amount}
                          onChange={(e) =>
                            setPlanRows((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, amount: Number(e.target.value) || 0 } : r
                              )
                            )
                          }
                          className="sm:col-span-3 min-h-[38px] rounded-lg border border-light-outline-variant px-3 text-body-sm tabular-nums"
                        />
                        <input
                          type="date"
                          value={row.dueDate}
                          onChange={(e) =>
                            setPlanRows((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, dueDate: e.target.value } : r))
                            )
                          }
                          className="sm:col-span-3 min-h-[38px] rounded-lg border border-light-outline-variant px-3 text-body-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setPlanRows((prev) => prev.filter((_, i) => i !== idx))}
                          className="sm:col-span-1 min-h-[38px] rounded border border-danger text-danger font-label text-label-sm"
                          aria-label={`Remove ${row.label}`}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {!sumValidation.valid && (
                  <div className="p-3 rounded-lg bg-danger-soft border border-danger/40 font-body text-body-sm text-danger">
                    Balance Validation Error: Installment rows must sum to {formatPKR(netPayable)} (difference:{' '}
                    {formatPKR(sumValidation.diff)}).
                  </div>
                )}
                {planMsg && (
                  <div className="p-3 rounded-lg bg-success-soft border border-success/40 font-body text-body-sm text-midnight-navy">
                    {planMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!sumValidation.valid}
                  className="min-h-[44px] rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-md disabled:opacity-50"
                >
                  Step 3: Save &amp; Activate Installment Plan
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Standardized Professional Fee Receipt Modal */}
        {latestReceipt && selectedStudent && (
          <FeeReceiptModal
            receipt={latestReceipt}
            student={selectedStudent}
            totalFee={totalDueForStudent(selectedStudent)}
            paidTotal={studentPaid}
            remainingBalance={studentRemaining}
            whatsappUrl={buildReceiptWhatsAppUrl(latestReceipt)}
            onClose={() => setLatestReceipt(null)}
          />
        )}

        {/* Super Admin Reversal Modal */}
        {reverseTarget && isSuperAdmin && (
          <div className="fixed inset-0 z-50 bg-midnight-navy/60 flex items-center justify-center p-4">
            <form
              onSubmit={handleReverseSubmit}
              className="bg-light-surface border border-light-outline-variant rounded-xl max-w-md w-full p-6 flex flex-col gap-4"
            >
              <h3 className="font-headline text-title-lg text-midnight-navy">
                Reverse Payment {reverseTarget.receiptNumber}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Original receipt ({formatPKR(reverseTarget.amount)}) remains in the audit log marked as reversed. Enter mandatory reason:
              </p>
              <textarea
                required
                rows={3}
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
                placeholder="e.g., Duplicate bank entry corrected"
                className="rounded-lg border border-light-outline-variant p-3 text-body-sm text-midnight-navy"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReverseTarget(null)}
                  className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant font-label text-label-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-lg bg-danger text-pure-white font-label text-label-sm"
                >
                  Confirm Reversal
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AdminShell>
  );
};
