import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ColorfulStatCard, TOP_BAR_GRADIENTS, type StatCardTone } from '../../components/ColorfulStatCard';
import { PublicShell } from '../../components/PublicShell';
import { useAcademy } from '../../context/AcademyContext';
import { ACADEMY_ASSETS } from '../../lib/assets';
import { ALL_IN_ONE_MODULES } from '../../lib/domain';
import { supabase } from '../../lib/supabase';

type PublicCertificateVerification = {
  found: boolean;
  valid: boolean;
  status?: 'valid' | 'revoked';
  studentName?: string;
  credentialTitle?: string;
  issuedAt?: string;
};

export const ProgramPage: React.FC = () => {
  const { language } = useAcademy();
  const [certQuery, setCertQuery] = useState('');
  const [certToken, setCertToken] = useState('');
  const [verifyResult, setVerifyResult] = useState<PublicCertificateVerification | null>(null);
  const [verifyError, setVerifyError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const handleVerifyCert = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyResult(null);
    setVerifyError('');
    if (!supabase) {
      setVerifyError('Certificate verification service is unavailable.');
      return;
    }
    setIsVerifying(true);
    const { data, error } = await supabase.functions.invoke('verify-certificate', {
      body: { certificateNumber: certQuery.trim(), token: certToken.trim() },
    });
    setIsVerifying(false);
    if (error) {
      setVerifyError('Certificate verification service is temporarily unavailable. Please try again later.');
      return;
    }
    setVerifyResult(data as PublicCertificateVerification);
  };

  return (
    <PublicShell>
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-12 flex flex-col gap-12">
        {/* Hero Card */}
        <div className="bg-midnight-navy text-pure-white rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 flex flex-col gap-4">
            <span className="font-label text-label-sm text-warm-amber">Aik Dakhla • Tamam 10 Modules</span>
            <h1 className="font-headline text-display-md text-pure-white text-balance">
              All-in-One Digital Skills Program
            </h1>
            <p className="font-body text-body-lg text-dark-on-surface-variant max-w-2xl">
              Aik dakhlay mein har student ko tamam 10 digital modules khud-ba-khud mil jatay hain — alag alag mehngay courses ki fees dene ki bilkul zaroorat nahi.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/admissions"
                className="min-h-[44px] px-6 rounded-sm bg-warm-amber text-midnight-navy font-label text-label-lg inline-flex items-center hover:bg-pure-white transition-colors"
              >
                Inquire for Admission
              </Link>
              <Link
                to="/typing"
                className="min-h-[44px] px-6 rounded-sm border border-dark-outline-variant text-pure-white font-label text-label-lg inline-flex items-center hover:bg-dark-surface-container transition-colors"
              >
                Try Free Typing Practice
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 bg-dark-surface-container rounded-md p-5 border border-dark-outline-variant flex flex-col gap-3">
            <span className="font-headline text-title-md text-warm-amber">Program Schedule &amp; Fee</span>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              Rozana 2 ghantay ki class (Mon–Fri PKT), 4 alag Girls aur Boys batches mein. Course ka doraniya aur aasan qiston ki tafseel dakhlay ke waqt saaf batai jati hai.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <img
                src={ACADEMY_ASSETS.officeTrack}
                alt="MS Office Suite"
                referrerPolicy="no-referrer"
                className="w-full h-20 object-cover rounded-lg border border-dark-outline-variant"
              />
              <img
                src={ACADEMY_ASSETS.webAiTrack}
                alt="Web Development and AI Websites"
                referrerPolicy="no-referrer"
                className="w-full h-20 object-cover rounded-lg border border-dark-outline-variant"
              />
            </div>
          </div>
        </div>

        {/* Colorful Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <ColorfulStatCard label="Integrated Modules" value="10" subtext="Aik dakhlay mein sab shamil" icon="view_module" tone="indigo" />
          <ColorfulStatCard label="Daily Lab Class" value="2 Hours" subtext="Peer se Juma (PKT)" icon="schedule" tone="teal" />
          <ColorfulStatCard label="Separate Batches" value="4 Batches" subtext="Girls aur Boys alag timings" icon="groups" tone="amber" />
          <ColorfulStatCard label="Verified Award" value="Certificate" subtext="QR / ID online tasdeeq" icon="workspace_premium" tone="blue" />
        </div>

        {/* 10 Integrated Modules */}
        <div>
          <h2 className="font-headline text-headline-lg text-midnight-navy mb-2">
            What You Will Master (10 Integrated Modules)
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant mb-6">
            MS Word, Excel, and PowerPoint are grouped under one comprehensive MS Office module—included automatically for every student.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {ALL_IN_ONE_MODULES.map((mod, idx) => {
              const tones: StatCardTone[] = ['indigo', 'blue', 'amber', 'teal', 'emerald', 'rose', 'violet', 'indigo', 'teal', 'amber'];
              const tone = tones[idx % tones.length];
              return (
                <article
                  key={mod.code}
                  className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden flex flex-col shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <div className={`h-1.5 w-full bg-gradient-to-r ${TOP_BAR_GRADIENTS[tone]}`} />
                  <div className="p-5 flex flex-col gap-2.5 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-[11.5px] font-bold text-light-primary uppercase tracking-wide">
                        Module {String(mod.order).padStart(2, '0')}
                      </span>
                      <div className={`w-10 h-10 rounded-md bg-gradient-to-br ${TOP_BAR_GRADIENTS[tone]} text-pure-white flex items-center justify-center shadow-xs`}>
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          {mod.icon}
                        </span>
                      </div>
                    </div>
                    <h3 className="font-headline text-title-lg text-midnight-navy">
                      {language === 'ur' ? mod.nameUr : mod.name}
                    </h3>
                    {mod.submodules && (
                      <div className="font-label text-[11.5px] text-inspire-teal font-semibold">
                        {mod.submodules.join(' · ')}
                      </div>
                    )}
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {language === 'ur' ? mod.summaryUr : mod.summary}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Public Certificate Verification (Zero Private Info Exposed) */}
        <section
          id="verify-certificate"
          className="bg-light-surface border border-light-outline-variant rounded-2xl p-6 sm:p-8 flex flex-col gap-5 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="font-label text-label-sm text-inspire-teal">Public Credential Verification</span>
              <h2 className="font-headline text-headline-md text-midnight-navy mt-1">
                Verify an Academy Certificate
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-1 max-w-2xl">
                Employers and guardians can verify an official certificate using the ID printed on the document. Only credential validity, graduate name, credential title, and issue date are displayed—private student details remain hidden.
              </p>
            </div>
          </div>

          <form onSubmit={handleVerifyCert} className="flex flex-col sm:flex-row flex-wrap gap-3 max-w-2xl">
            <label htmlFor="cert-verify-input" className="sr-only">Certificate Number</label>
            <input
              id="cert-verify-input"
              required
              value={certQuery}
              onChange={(e) => setCertQuery(e.target.value)}
              placeholder="Certificate ID"
              className="flex-1 min-w-[220px] min-h-[44px] rounded-lg border border-light-outline-variant px-4 text-midnight-navy font-mono text-body-sm"
            />
            <label htmlFor="cert-token-input" className="sr-only">Verification Code</label>
            <input
              id="cert-token-input"
              required
              value={certToken}
              onChange={(e) => setCertToken(e.target.value)}
              placeholder="Verification code printed on certificate"
              className="flex-1 min-w-[220px] min-h-[44px] rounded-lg border border-light-outline-variant px-4 text-midnight-navy font-mono text-body-sm"
            />
            <button
              type="submit"
              disabled={isVerifying}
              className="min-h-[44px] px-5 rounded-lg bg-midnight-navy text-pure-white font-label text-label-md hover:bg-light-primary transition-colors disabled:opacity-50"
            >
              {isVerifying ? 'Verifying…' : 'Verify Certificate'}
            </button>
          </form>

          {verifyError && (
            <div role="alert" className="p-4 rounded-xl bg-danger-soft border border-danger/40 font-label text-label-md text-danger">
              {verifyError}
            </div>
          )}

          {verifyResult && (
            <div data-testid="certificate-verify-result">
              {verifyResult.found ? (
                <div className={`p-5 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
                  verifyResult.valid ? 'bg-success-soft/70 border-success/40' : 'bg-danger-soft border-danger/40'
                }`}>
                  <div>
                    <div className="font-headline text-title-md text-midnight-navy">
                      {verifyResult.valid ? 'Verified Valid Academy Credential' : 'Certificate Revoked by Administration'}
                    </div>
                    <div className="font-body text-body-sm text-midnight-navy mt-1">
                      Graduate: <strong>{verifyResult.studentName}</strong> • {verifyResult.credentialTitle}
                    </div>
                    <div className="font-label text-label-sm text-light-on-surface-variant tabular-nums mt-1">
                      Issued: {verifyResult.issuedAt ? new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeZone: 'Asia/Karachi' }).format(new Date(verifyResult.issuedAt)) : '—'}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded font-label text-label-sm ${
                    verifyResult.valid ? 'bg-success text-pure-white' : 'bg-danger text-pure-white'
                  }`}>
                    {verifyResult.valid ? 'VALID' : 'REVOKED'}
                  </span>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-danger-soft border border-danger/40 font-label text-label-md text-danger">
                  No matching certificate was found, or the verification code is incorrect.
                </div>
              )}
            </div>
          )}
        </section>
      </section>
    </PublicShell>
  );
};
