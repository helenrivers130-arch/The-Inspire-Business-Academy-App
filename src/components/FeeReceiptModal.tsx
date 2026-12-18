import React, { useEffect } from 'react';
import { ACADEMY_ASSETS } from '../lib/assets';
import { formatPKR } from '../lib/domain';
import type { FeePayment, StudentRecord } from '../types/academy';

interface FeeReceiptModalProps {
  receipt: FeePayment;
  student: StudentRecord;
  totalFee: number;
  paidTotal: number;
  remainingBalance: number;
  onClose: () => void;
  whatsappUrl?: string;
}

export const FeeReceiptModal: React.FC<FeeReceiptModalProps> = ({
  receipt,
  student,
  totalFee,
  paidTotal,
  remainingBalance,
  onClose,
  whatsappUrl,
}) => {
  const nonce = receipt.verificationNonce || `nv-${receipt.receiptNumber}`;
  const verificationHash = receipt.verificationHash || 'Verification hash unavailable';
  const verificationUrl = typeof window !== 'undefined' && receipt.verificationHash
    ? `${window.location.origin}/verify-receipt?${new URLSearchParams({ receipt: receipt.receiptNumber, nonce, hash: receipt.verificationHash }).toString()}`
    : '';
  const isSettled = remainingBalance <= 0;
  const paidPercent = totalFee > 0 ? Math.min(100, Math.round((paidTotal / totalFee) * 100)) : 100;

  useEffect(() => {
    document.body.classList.add('modal-print-active');
    return () => {
      document.body.classList.remove('modal-print-active');
    };
  }, []);

  const methodLabel =
    receipt.method === 'bank_transfer'
      ? 'Bank Transfer'
      : receipt.method === 'jazzcash'
      ? 'JazzCash'
      : receipt.method === 'easypaisa'
      ? 'Easypaisa'
      : 'Cash';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Official Fee Receipt ${receipt.receiptNumber}`}
      className="fixed inset-0 z-[70] bg-midnight-navy/85 backdrop-blur-xs flex flex-col items-center justify-start p-2.5 sm:p-5 overflow-y-auto gap-2.5"
    >
      {/* Pure Document Canvas: Mobile 9:16 | Desktop 8.5:11 */}
      <div className="printable-document bg-[#FFFFFF] border-2 border-midnight-navy/25 rounded-xl sm:rounded-2xl w-full max-w-[360px] sm:max-w-[620px] aspect-[9/16] sm:aspect-[8.5/11] overflow-hidden shadow-2xl relative text-midnight-navy flex flex-col shrink-0">
        {/* Top Executive Navy Band */}
        <div className="bg-gradient-to-r from-[#14213D] via-[#1C2F57] to-[#0F766E] text-pure-white px-3 py-2.5 sm:px-6 sm:py-5 relative shrink-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={ACADEMY_ASSETS.logo}
                alt="The Inspire Business Academy Logo"
                referrerPolicy="no-referrer"
                className="w-10 h-10 sm:w-14 sm:h-14 object-contain rounded-md bg-pure-white p-0.5 sm:p-1 shrink-0 border border-warm-amber/60"
              />
              <div className="min-w-0">
                <div className="font-headline text-[12px] sm:text-[18px] text-pure-white leading-tight tracking-wide uppercase font-extrabold">
                  The Inspire Business Academy
                </div>
                <div className="font-body text-[9.5px] sm:text-[12px] text-pure-white/80 leading-tight mt-0.5">
                  Digital Skills Institute · Sadiqabad, Punjab
                </div>
                <div className="font-body text-[9px] sm:text-[11px] text-warm-amber leading-tight mt-0.5 ltr-isolate truncate">
                  +92 309 3534289 · theinspirebusinessacademy@gmail.com
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mt-1.5 pt-1.5 sm:mt-2.5 sm:pt-2 border-t border-pure-white/20">
            <span className="font-label text-[9.5px] sm:text-[11px] uppercase tracking-widest text-warm-amber font-extrabold">
              Official Fee Receipt
            </span>
            <div className="text-right leading-tight">
              <div className="font-mono text-[10.5px] sm:text-[13px] text-pure-white tabular-nums font-bold ltr-isolate">
                {receipt.receiptNumber}
              </div>
              <div className="font-body text-[8.5px] sm:text-[11px] text-pure-white/75 tabular-nums">
                Date: {receipt.paidAt}
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 px-2.5 py-2 sm:px-6 sm:py-5 flex flex-col justify-between gap-1.5 sm:gap-3.5 relative">
          {/* Subtle Center Watermark */}
          <img
            src={ACADEMY_ASSETS.logo}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 m-auto w-44 h-44 sm:w-64 sm:h-64 object-contain opacity-[0.03] pointer-events-none"
          />

          <div className="relative z-10 flex flex-col gap-1.5 sm:gap-3.5">
            {/* Status Strip + Payment Progress */}
            <div className="flex items-center justify-between gap-2 bg-mist border border-light-outline-variant rounded-lg px-2.5 py-1.5 sm:px-3.5 sm:py-2.5">
              <div className="min-w-0">
                <div
                  className={`font-label text-[9.5px] sm:text-[11px] uppercase font-extrabold tracking-wide ${
                    isSettled ? 'text-success' : 'text-light-tertiary'
                  }`}
                >
                  {isSettled ? 'FULL SETTLED · ADA' : `PARTIAL PAID · ${paidPercent}%`}
                </div>
                <div className="font-body text-[9.5px] sm:text-[11.5px] text-midnight-navy leading-tight truncate">
                  {isSettled ? 'Mukammal fees ada ho chuki hai.' : 'Baqaya fees schedule ke mutabiq ada karein.'}
                </div>
              </div>
              <div className="w-16 sm:w-28 h-2 rounded-full bg-light-outline-variant overflow-hidden shrink-0">
                <div
                  className={`h-full rounded-full ${isSettled ? 'bg-success' : 'bg-inspire-teal'}`}
                  style={{ width: `${paidPercent}%` }}
                />
              </div>
            </div>

            {/* Student & Course Particulars */}
            <div className="border border-light-outline-variant rounded-lg overflow-hidden">
              <div className="bg-soft-cream px-2.5 py-1 sm:px-3.5 sm:py-1.5 border-b border-light-outline-variant font-label text-[9px] sm:text-[10.5px] uppercase tracking-wider text-midnight-navy font-bold">
                Student Information · Talib-e-Ilm Ki Tafseelat
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-2.5 gap-y-1.5 sm:gap-y-2.5 px-2.5 py-2 sm:px-3.5 sm:py-3 text-[10px] sm:text-[12px]">
                <div className="min-w-0">
                  <div className="text-[8.5px] sm:text-[10px] text-light-on-surface-variant">Student Name</div>
                  <div className="font-headline text-[11px] sm:text-[13px] text-midnight-navy font-bold truncate">
                    {student.fullName}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[8.5px] sm:text-[10px] text-light-on-surface-variant">Father Name</div>
                  <div className="font-medium text-midnight-navy truncate">{student.fatherName}</div>
                </div>
                <div className="min-w-0">
                  <div className="text-[8.5px] sm:text-[10px] text-light-on-surface-variant">Roll No</div>
                  <div className="font-mono font-bold text-midnight-navy tabular-nums ltr-isolate whitespace-nowrap">
                    {student.studentCode}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[8.5px] sm:text-[10px] text-light-on-surface-variant">Assigned Batch</div>
                  <div className="font-medium text-midnight-navy whitespace-nowrap">
                    Batch {student.batchNumber} ({student.batchNumber % 2 === 1 ? 'Girls' : 'Boys'})
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[8.5px] sm:text-[10px] text-light-on-surface-variant">Method</div>
                  <div className="font-medium text-midnight-navy truncate">{methodLabel}</div>
                </div>
                <div className="min-w-0">
                  <div className="text-[8.5px] sm:text-[10px] text-light-on-surface-variant">Reference</div>
                  <div className="font-mono text-midnight-navy truncate ltr-isolate">{receipt.reference}</div>
                </div>
              </div>
            </div>

            {/* 4-Box Financial Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2.5 text-center">
              <div className="rounded-lg border border-light-outline-variant bg-light-surface py-1.5 px-1 sm:py-2.5 sm:px-2">
                <div className="font-label text-[8.5px] sm:text-[10px] uppercase text-light-on-surface-variant font-bold">
                  Total Fees
                </div>
                <div className="font-display text-[12.5px] sm:text-[15.5px] text-midnight-navy font-extrabold tabular-nums whitespace-nowrap">
                  {formatPKR(totalFee)}
                </div>
                <div className="text-[8px] sm:text-[9.5px] text-light-on-surface-variant">Kul Package</div>
              </div>

              <div className="rounded-lg border border-inspire-teal/40 bg-light-secondary-container/40 py-1.5 px-1 sm:py-2.5 sm:px-2">
                <div className="font-label text-[8.5px] sm:text-[10px] uppercase text-light-secondary font-bold">
                  Paid Fees
                </div>
                <div className="font-display text-[12.5px] sm:text-[15.5px] text-light-secondary font-extrabold tabular-nums whitespace-nowrap">
                  {formatPKR(paidTotal)}
                </div>
                <div className="text-[8px] sm:text-[9.5px] text-light-on-surface-variant">Kul Ada Shuda</div>
              </div>

              <div className="rounded-lg border-2 border-light-primary/60 bg-light-primary-container/45 py-1.5 px-1 sm:py-2.5 sm:px-2">
                <div className="font-label text-[8.5px] sm:text-[10px] uppercase text-light-primary font-bold">
                  This Receipt
                </div>
                <div className="font-display text-[12.5px] sm:text-[15.5px] text-light-primary font-extrabold tabular-nums whitespace-nowrap">
                  {formatPKR(receipt.amount)}
                </div>
                <div className="text-[8px] sm:text-[9.5px] text-midnight-navy font-medium">Wusool Raqam</div>
              </div>

              <div
                className={`rounded-lg border py-1.5 px-1 sm:py-2.5 sm:px-2 ${
                  isSettled ? 'border-success/40 bg-success-soft/50' : 'border-warm-amber/70 bg-warning-soft/50'
                }`}
              >
                <div className="font-label text-[8.5px] sm:text-[10px] uppercase text-midnight-navy font-bold">
                  Remaining
                </div>
                <div
                  className={`font-display text-[12.5px] sm:text-[15.5px] font-extrabold tabular-nums whitespace-nowrap ${
                    isSettled ? 'text-success' : 'text-light-tertiary'
                  }`}
                >
                  {formatPKR(remainingBalance)}
                </div>
                <div className="text-[8px] sm:text-[9.5px] text-midnight-navy/80">
                  {isSettled ? 'Clear (Nil)' : 'Baqaya Raqam'}
                </div>
              </div>
            </div>

            {/* Itemized Fee Statement Table */}
            <div className="border border-midnight-navy/20 rounded-lg overflow-hidden">
              <table className="w-full text-[9.5px] sm:text-[12px] border-collapse">
                <thead>
                  <tr className="bg-midnight-navy text-pure-white font-label text-[9px] sm:text-[11px]">
                    <th className="py-1.5 px-2.5 sm:py-2 sm:px-3.5 text-left">Tafseel (Description)</th>
                    <th className="py-1.5 px-2.5 sm:py-2 sm:px-3.5 text-right whitespace-nowrap">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant bg-light-surface">
                  <tr>
                    <td className="py-1 px-2 sm:py-2.5 sm:px-3.5 text-midnight-navy leading-tight">
                      Program Package ({student.durationMonths}-Month All-in-One)
                    </td>
                    <td className="py-1 px-2 sm:py-2.5 sm:px-3.5 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatPKR(totalFee)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 px-2 sm:py-2.5 sm:px-3.5 text-midnight-navy leading-tight">
                      Total Paid Fees (Kul Ada Shuda)
                    </td>
                    <td className="py-1 px-2 sm:py-2.5 sm:px-3.5 text-right font-semibold text-light-secondary tabular-nums whitespace-nowrap">
                      {formatPKR(paidTotal)}
                    </td>
                  </tr>
                  <tr className="bg-soft-cream/70">
                    <td className="py-1 px-2 sm:py-2.5 sm:px-3.5 font-bold text-midnight-navy leading-tight">
                      Is Receipt Mein Wusool ({receipt.installmentLabel || receipt.notes || 'Installment'})
                    </td>
                    <td className="py-1 px-2 sm:py-2.5 sm:px-3.5 text-right font-extrabold text-light-primary tabular-nums whitespace-nowrap">
                      {formatPKR(receipt.amount)}
                    </td>
                  </tr>
                  <tr className="bg-mist">
                    <td className="py-1 px-2 sm:py-2.5 sm:px-3.5 font-bold text-midnight-navy leading-tight">
                      Remaining Balance (Baqi Wajib-ul-Ada)
                    </td>
                    <td
                      className={`py-1 px-2 sm:py-2.5 sm:px-3.5 text-right font-extrabold tabular-nums whitespace-nowrap ${
                        isSettled ? 'text-success' : 'text-light-tertiary'
                      }`}
                    >
                      {formatPKR(remainingBalance)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {receipt.notes && (
              <div className="hidden sm:block rounded-lg bg-soft-cream/60 border border-light-outline-variant px-3.5 py-2 text-[11.5px] text-midnight-navy">
                <strong>Note:</strong> {receipt.notes}
              </div>
            )}
          </div>

          {/* Footer: Computer-Generated Note + Verification Nonce (No Signature Block) */}
          <div className="relative z-10 flex flex-col gap-1 sm:gap-2 pt-1.5 sm:pt-2 border-t border-dashed border-midnight-navy/20 shrink-0">
            <div className="flex items-center justify-between gap-2 px-2 py-1.5 sm:px-3.5 sm:py-2.5 rounded-lg bg-mist border border-light-outline-variant text-[8.5px] sm:text-[11px]">
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                <span className="material-symbols-outlined text-inspire-teal text-[15px] sm:text-[19px] shrink-0" aria-hidden="true">
                  verified
                </span>
                <span className="font-body text-midnight-navy leading-tight">
                  Computer-generated official receipt — academy ledger mein mehfooz.
                </span>
              </div>
              <div className="flex items-center gap-1.5 bg-pure-white px-1.5 py-1 sm:px-2.5 sm:py-1.5 rounded border border-light-outline-variant shrink-0">
                <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-7 sm:h-7 shrink-0" aria-hidden="true">
                  <rect x="1" y="1" width="9" height="9" fill="#14213D" />
                  <rect x="3" y="3" width="5" height="5" fill="#FFFFFF" />
                  <rect x="4" y="4" width="3" height="3" fill="#14213D" />
                  <rect x="14" y="1" width="9" height="9" fill="#14213D" />
                  <rect x="16" y="3" width="5" height="5" fill="#FFFFFF" />
                  <rect x="17" y="4" width="3" height="3" fill="#14213D" />
                  <rect x="1" y="14" width="9" height="9" fill="#14213D" />
                  <rect x="3" y="16" width="5" height="5" fill="#FFFFFF" />
                  <rect x="4" y="17" width="3" height="3" fill="#14213D" />
                  <rect x="14" y="14" width="3" height="3" fill="#14213D" />
                  <rect x="19" y="14" width="4" height="4" fill="#3949AB" />
                  <rect x="14" y="19" width="4" height="4" fill="#14B8A6" />
                  <rect x="20" y="20" width="3" height="3" fill="#14213D" />
                </svg>
                <div className="font-mono text-[7.5px] sm:text-[9px] leading-tight min-w-0">
                  <div className="text-light-on-surface-variant">Verify ID</div>
                  <div className="font-bold text-midnight-navy ltr-isolate whitespace-nowrap max-w-[82px] sm:max-w-[125px] truncate">
                    {nonce}
                  </div>
                  <div className="text-light-on-surface-variant mt-0.5">SHA-256</div>
                  <div className="font-bold text-midnight-navy ltr-isolate break-all max-w-[100px] sm:max-w-[160px]">
                    {verificationHash}
                  </div>
                  {verificationUrl && (
                    <a href={verificationUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block font-sans text-[8px] font-bold text-light-primary underline">
                      Verify online
                    </a>
                  )}
                </div>
              </div>
            </div>
            <div className="text-center font-body text-[8.5px] sm:text-[10.5px] text-light-on-surface-variant">
              Recorded by: {receipt.recordedBy} · The Inspire Business Academy, Sadiqabad
            </div>
          </div>
        </div>
      </div>

      {/* External Action Toolbar (Never overlaps document & hidden on print) */}
      <div className="no-print w-full max-w-[360px] sm:max-w-[620px] flex flex-wrap items-center justify-center sm:justify-end gap-2 shrink-0 pb-2">
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 sm:flex-initial min-h-[42px] px-4 rounded-lg bg-inspire-teal text-midnight-navy font-label text-label-sm inline-flex items-center justify-center gap-1.5 hover:opacity-90 font-bold shadow-md"
          >
            <span className="material-symbols-outlined text-[18px]">chat</span>
            <span>WhatsApp</span>
          </a>
        )}
        <button
          type="button"
          onClick={() => window.print()}
          className="flex-1 sm:flex-initial min-h-[42px] px-5 rounded-lg bg-pure-white text-midnight-navy font-label text-label-sm inline-flex items-center justify-center gap-1.5 hover:bg-soft-cream font-bold shadow-md"
        >
          <span className="material-symbols-outlined text-[18px]">print</span>
          <span>Print Receipt</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[42px] px-4 rounded-lg bg-pure-white/15 border border-pure-white/40 text-pure-white font-label text-label-sm inline-flex items-center justify-center hover:bg-pure-white/25"
        >
          Close
        </button>
      </div>
    </div>
  );
};
