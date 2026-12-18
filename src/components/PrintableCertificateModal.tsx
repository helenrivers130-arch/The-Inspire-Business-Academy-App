import React, { useEffect } from 'react';
import { ACADEMY_ASSETS } from '../lib/assets';
import type { StudentRecord } from '../types/academy';

interface PrintableCertificateModalProps {
  student: StudentRecord;
  title?: string;
  credentialTitle?: string;
  certificateNumber?: string;
  verificationNonce?: string;
  compositeScore?: number;
  tier?: string;
  metricsSummary?: string;
  issuedAt?: string;
  onClose: () => void;
}

export const PrintableCertificateModal: React.FC<PrintableCertificateModalProps> = ({
  student,
  credentialTitle = 'Certificate of Digital Mastery',
  certificateNumber,
  verificationNonce,
  compositeScore,
  tier,
  metricsSummary,
  issuedAt,
  onClose,
}) => {
  const certId = certificateNumber || 'Certificate ID unavailable';
  const nonce = verificationNonce || 'Verification code unavailable';
  const canPrintVerifiedCertificate = Boolean(certificateNumber && verificationNonce);
  const verificationPageUrl = typeof window !== 'undefined' ? `${window.location.origin}/programs/all-in-one#verify-certificate` : '/programs/all-in-one#verify-certificate';

  useEffect(() => {
    document.body.classList.add('modal-print-active');
    return () => {
      document.body.classList.remove('modal-print-active');
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${credentialTitle} Certificate`}
      className="fixed inset-0 z-[70] bg-midnight-navy/85 backdrop-blur-xs flex flex-col items-center justify-start p-2.5 sm:p-5 overflow-y-auto gap-2.5"
    >
      {/* Pure Document Canvas: Mobile 9:16 | Desktop 8.5:11 */}
      <div className="printable-document bg-[#FFFDF9] border-[6px] sm:border-[10px] border-double border-warm-amber rounded-xl sm:rounded-2xl w-full max-w-[360px] sm:max-w-[620px] aspect-[9/16] sm:aspect-[8.5/11] flex flex-col items-center text-center shadow-2xl relative text-midnight-navy overflow-hidden shrink-0">
        {/* Top Navy & Gold Ornamental Header Band */}
        <div className="w-full h-2 sm:h-3 bg-gradient-to-r from-[#14213D] via-[#F4B544] to-[#0F766E] shrink-0" />

        {/* Corner Brackets */}
        <span aria-hidden="true" className="absolute top-4 left-3 sm:top-6 sm:left-5 w-7 h-7 sm:w-10 sm:h-10 border-t-[3px] border-l-[3px] border-midnight-navy/30 rounded-tl-sm pointer-events-none" />
        <span aria-hidden="true" className="absolute top-4 right-3 sm:top-6 sm:right-5 w-7 h-7 sm:w-10 sm:h-10 border-t-[3px] border-r-[3px] border-midnight-navy/30 rounded-tr-sm pointer-events-none" />
        <span aria-hidden="true" className="absolute bottom-4 left-3 sm:bottom-5 sm:left-5 w-7 h-7 sm:w-10 sm:h-10 border-b-[3px] border-l-[3px] border-midnight-navy/30 rounded-bl-sm pointer-events-none" />
        <span aria-hidden="true" className="absolute bottom-4 right-3 sm:bottom-5 sm:right-5 w-7 h-7 sm:w-10 sm:h-10 border-b-[3px] border-r-[3px] border-midnight-navy/30 rounded-br-sm pointer-events-none" />

        {/* Subtle Watermark */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.035]">
          <img
            src={ACADEMY_ASSETS.logo}
            alt=""
            referrerPolicy="no-referrer"
            className="w-60 h-60 sm:w-88 sm:h-88 object-contain"
          />
        </div>

        {/* Inner Content Container */}
        <div className="relative z-10 flex-1 min-h-0 w-full px-4 py-3.5 sm:px-9 sm:py-7 flex flex-col items-center justify-between">
          {/* Academy Header */}
          <div className="flex flex-col items-center border-b-2 border-warm-amber/35 pb-2.5 sm:pb-4 w-full">
            <img
              src={ACADEMY_ASSETS.logo}
              alt="The Inspire Business Academy Logo"
              referrerPolicy="no-referrer"
              className="w-11 h-11 sm:w-16 sm:h-16 object-contain rounded-lg border border-warm-amber/50 p-0.5 sm:p-1 bg-pure-white shadow-xs mb-1.5"
            />
            <div className="font-headline text-[13px] sm:text-[21px] text-midnight-navy uppercase tracking-wider font-extrabold leading-tight">
              The Inspire Business Academy
            </div>
            <div className="font-body text-[9px] sm:text-[11.5px] text-light-on-surface-variant mt-0.5 leading-tight">
              Professional IT &amp; Digital Skills Institute · Sadiqabad, Punjab
            </div>
            <div className="font-body text-[8.5px] sm:text-[10.5px] text-light-primary font-medium ltr-isolate mt-0.5">
              +92 309 3534289 · theinspirebusinessacademy@gmail.com
            </div>
          </div>

          {/* Certificate Title */}
          <div className="flex flex-col items-center gap-1 my-1">
            <span className="font-label text-[8.5px] sm:text-[11px] uppercase tracking-widest text-light-tertiary font-bold">
              Official Award of Achievement &amp; Distinction
            </span>
            <h2 className="font-headline text-[17px] sm:text-[27px] text-midnight-navy font-extrabold leading-tight max-w-md">
              {credentialTitle}
            </h2>
            <div className="w-16 sm:w-28 h-1 bg-gradient-to-r from-[#14213D] via-[#F4B544] to-[#0F766E] rounded-full mt-1" />
          </div>

          {/* Recipient Block */}
          <div className="w-full flex flex-col items-center gap-1.5 sm:gap-2.5">
            <p className="font-serif italic text-[10.5px] sm:text-[14px] text-light-on-surface-variant">
              This prestigious credential is proudly conferred upon
            </p>
            <div className="font-headline text-[21px] sm:text-[34px] text-midnight-navy font-extrabold tracking-tight underline decoration-warm-amber decoration-2 underline-offset-4 leading-tight">
              {student.fullName}
            </div>
            <p className="font-body text-[9.5px] sm:text-[12.5px] text-midnight-navy leading-snug">
              S/D of <strong className="font-semibold">{student.fatherName}</strong> · Roll:{' '}
              <strong className="font-mono tabular-nums ltr-isolate">{student.studentCode}</strong> · Batch{' '}
              {student.batchNumber}
            </p>

            <p className="mt-1 sm:mt-2 max-w-lg font-body text-[9.5px] sm:text-[12.5px] text-light-on-surface-variant leading-relaxed">
              For demonstrating proficiency, discipline, and practical mastery in the{' '}
              <strong className="text-midnight-navy">
                {student.courseTrack || 'All-in-One Professional IT & Digital Skills Program'}
              </strong>
              {compositeScore !== undefined && tier ? (
                <> , securing a Unified Composite Score of <strong className="text-midnight-navy tabular-nums">{compositeScore}%</strong> with <strong className="text-light-tertiary font-semibold">{tier} Mastery Tier</strong> honors.</>
              ) : '.'}
            </p>

            {metricsSummary && (
              <div className="mt-1 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-mist border border-warm-amber/40 max-w-md w-full text-center">
                <span className="font-body text-[9px] sm:text-[11.5px] text-midnight-navy font-medium">
                  Verified Performance: {metricsSummary}
                </span>
              </div>
            )}
          </div>

          {/* Seal, Verification & Signature (Normal flow — zero overlap!) */}
          <div className="w-full flex flex-col gap-2.5 sm:gap-3.5">
            <div className="grid grid-cols-3 items-end gap-2 sm:gap-4 border-t-2 border-warm-amber/35 pt-3 sm:pt-4">
              <div className="text-left leading-tight min-w-0">
                <div className="font-label text-[7.5px] sm:text-[9.5px] uppercase tracking-wider text-light-on-surface-variant">
                  Certificate ID
                </div>
                <div className="font-mono text-[8.5px] sm:text-[11.5px] font-bold text-midnight-navy tabular-nums break-all mt-0.5 ltr-isolate">
                  {certId}
                </div>
                <div className="font-mono text-[6px] sm:text-[8px] text-light-on-surface-variant break-all mt-0.5 ltr-isolate">
                  {nonce}
                </div>
                <div className="font-body text-[8px] sm:text-[10.5px] text-midnight-navy tabular-nums mt-0.5">
                  {issuedAt || 'Issue date unavailable'}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center">
                <div className="w-12 h-12 sm:w-18 sm:h-18 rounded-full border-2 border-dashed border-warm-amber bg-soft-cream flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[24px] sm:text-[36px] text-warm-amber">
                    workspace_premium
                  </span>
                </div>
                <span className="font-label text-[7px] sm:text-[9.5px] uppercase tracking-wider text-light-tertiary font-bold mt-1 leading-tight">
                  Official Seal
                </span>
              </div>

              <div className="text-right flex flex-col items-end leading-tight min-w-0">
                <div className="font-serif italic text-midnight-navy text-[12px] sm:text-[18px] whitespace-nowrap mb-0.5">
                  Adeel Bhatti
                </div>
                <div className="w-full max-w-[110px] sm:max-w-[155px] border-t-2 border-midnight-navy/60 pt-1">
                  <div className="font-headline text-[9px] sm:text-[12px] text-midnight-navy font-bold">
                    Mr. Adeel Bhatti
                  </div>
                  <div className="font-body text-[7.5px] sm:text-[10px] text-light-on-surface-variant">
                    CEO &amp; Lead Instructor
                  </div>
                </div>
              </div>
            </div>

            <div className="px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-soft-cream/80 border border-warm-amber/40 w-full text-center text-[8.5px] sm:text-[11px] text-midnight-navy leading-tight">
              Mubarak ho! Yeh verified digital certificate hai jo aap ki mehnat aur salahiyat ka aitraaf karta hai.
            </div>
            <div className="text-[7px] sm:text-[9px] text-light-on-surface-variant break-all">
              Online verification: {verificationPageUrl}
            </div>
          </div>
        </div>
      </div>

      {/* External Action Toolbar (Never overlaps certificate & hidden on print) */}
      <div className="no-print w-full max-w-[360px] sm:max-w-[620px] flex items-center justify-center sm:justify-end gap-2 shrink-0 pb-2">
        <button
          type="button"
          onClick={() => window.print()}
          disabled={!canPrintVerifiedCertificate}
          className="flex-1 sm:flex-initial min-h-[42px] px-5 rounded-lg bg-pure-white text-midnight-navy font-label text-label-sm inline-flex items-center justify-center gap-1.5 hover:bg-soft-cream font-bold shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <span className="material-symbols-outlined text-[18px]">print</span>
          <span>Print Certificate</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[42px] px-5 rounded-lg bg-pure-white/15 border border-pure-white/40 text-pure-white font-label text-label-sm hover:bg-pure-white/25"
        >
          Close
        </button>
      </div>
    </div>
  );
};
