import React, { useState } from 'react';
import { ColorfulStatCard, TOP_BAR_GRADIENTS } from '../../components/ColorfulStatCard';
import { PublicShell } from '../../components/PublicShell';
import { useAcademy } from '../../context/AcademyContext';
import { BATCHES, type BatchNumber } from '../../lib/domain';
import type { AdmissionInquiry } from '../../types/academy';

export const AdmissionsPage: React.FC = () => {
  const { submitAdmissionInquiry } = useAcademy();
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [phone, setPhone] = useState('');
  const [fatherPhone, setFatherPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'female' | 'male'>('female');
  const [preferredBatch, setPreferredBatch] = useState<BatchNumber>(1);
  const [courseTrack, setCourseTrack] = useState('6-Month All-in-One Business & Digital Skills');
  const [qualification, setQualification] = useState('');
  const [message, setMessage] = useState('');
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [website, setWebsite] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<AdmissionInquiry | null>(null);

  const selectedBatchDef = BATCHES.find((b) => b.batchNumber === preferredBatch);
  const expectedGroup = gender === 'female' ? 'girls' : 'boys';
  const genderMismatch = Boolean(selectedBatchDef && selectedBatchDef.groupType !== expectedGroup);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 3) {
      setError('Meharbani farma kar apna mukammal naam likhein (kam az kam 3 haroof).');
      return;
    }
    if (fatherName.trim().length < 3) {
      setError('Meharbani farma kar walid ka naam likhein (kam az kam 3 haroof).');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Meharbani farma kar durust Pakistani mobile / WhatsApp number likhein.');
      return;
    }
    if (fatherPhone.replace(/\D/g, '').length < 10) {
      setError('Meharbani farma kar walid ka durust phone / WhatsApp number likhein.');
      return;
    }
    if (genderMismatch) {
      setError('Meharbani farma kar apni gender ke mutabiq batch select karein.');
      return;
    }
    if (!consentConfirmed) {
      setError('Form jama karwanay se pehle tasdeeq walay checkbox par tick karein.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitAdmissionInquiry({
        fullName: fullName.trim(),
        fatherName: fatherName.trim(),
        phone: phone.trim(),
        fatherPhone: fatherPhone.trim(),
        email: email.trim() || undefined,
        gender,
        preferredBatch,
        courseTrack,
        qualification: qualification.trim() || 'Not specified',
        message: message.trim(),
      }, website);
      setSubmitted(res);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Inquiry submit nahi ho saki. Dobara koshish karein.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PublicShell>
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8 pb-2">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <ColorfulStatCard label="Admissions Status" value="Open" subtext="Dakhla inquiry bhejein" icon="how_to_reg" tone="teal" compact />
          <ColorfulStatCard label="Batch Schedule" value="4 Batches" subtext="Alag Girls aur Boys classes" icon="groups" tone="indigo" compact />
          <ColorfulStatCard label="All-in-One Fee" value="10 Modules" subtext="Koi chhupi fees nahi" icon="payments" tone="amber" compact />
          <ColorfulStatCard label="Free Support" value="WhatsApp" subtext="Mr Adeel Bhatti se rabta" icon="support_agent" tone="blue" compact />
        </div>
      </section>
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-md overflow-hidden shadow-xs">
          <div className={`h-1.5 w-full bg-gradient-to-r ${TOP_BAR_GRADIENTS.indigo}`} />
          <div className="p-5 sm:p-6">
          <h1 className="font-headline text-headline-lg text-midnight-navy">Admissions Inquiry</h1>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
            All-in-One Digital Skills Program ke liye apni maloomat bhejein. Note: Student accounts sirf academy administration dakhlay ke baad banati hai — public signup nahi hai.
          </p>

          {submitted ? (
            <div className="mt-5 rounded-md bg-light-secondary-container border border-inspire-teal/40 p-5 flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-light-secondary font-headline text-title-lg">
                <span className="material-symbols-outlined">check_circle</span>
                <span>Aap ki Inquiry Mosool Ho Gayi</span>
              </div>
              <p className="font-body text-body-md text-midnight-navy">
                Shukriya, <strong>{submitted.fullName}</strong>. Aap ka inquiry reference number hai:{' '}
                <strong className="tabular-nums ltr-isolate">{submitted.referenceCode}</strong>.
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Hamari team aap se <span className="ltr-isolate">{submitted.phone}</span> par Batch {submitted.preferredBatch} ke liye rabta karegi. Fee ki tasdeeq tak portal account activate nahi hota.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(null);
                  setFullName('');
                  setPhone('');
                  setEmail('');
                  setMessage('');
                  setConsentConfirmed(false);
                }}
                className="self-start min-h-[44px] px-4 rounded bg-midnight-navy text-pure-white font-label text-label-md mt-2"
              >
                Submit Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4" noValidate>
              <div className="hidden" aria-hidden="true">
                <label htmlFor="inq-website">Website</label>
                <input id="inq-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>
              {error && (
                <div role="alert" className="p-3.5 rounded-lg bg-danger-soft text-danger font-label text-label-md">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="inq-name" className="block font-label text-label-md text-midnight-navy mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="inq-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Bilal Ahmed"
                    className="w-full min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy"
                  />
                </div>
                <div>
                  <label htmlFor="inq-fname" className="block font-label text-label-md text-midnight-navy mb-1.5">
                    Father's Name *
                  </label>
                  <input
                    id="inq-fname"
                    type="text"
                    required
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="e.g., Muhammad Ahmed"
                    className="w-full min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="inq-phone" className="block font-label text-label-md text-midnight-navy mb-1.5">
                    Phone / WhatsApp *
                  </label>
                  <input
                    id="inq-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy ltr-isolate"
                  />
                </div>
                <div>
                  <label htmlFor="inq-fphone" className="block font-label text-label-md text-midnight-navy mb-1.5">
                    Father's Phone / WhatsApp *
                  </label>
                  <input
                    id="inq-fphone"
                    type="tel"
                    required
                    value={fatherPhone}
                    onChange={(e) => setFatherPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy ltr-isolate"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="inq-track" className="block font-label text-label-md text-midnight-navy mb-1.5">
                    Course Track *
                  </label>
                  <select
                    id="inq-track"
                    value={courseTrack}
                    onChange={(e) => setCourseTrack(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy bg-light-surface text-body-sm"
                  >
                    <option value="6-Month All-in-One Business & Digital Skills">6-Month All-in-One Business &amp; Digital Skills</option>
                    <option value="Graphic Design">Graphic Design</option>
                    <option value="Video Editing">Video Editing</option>
                    <option value="Web Development">Web Development</option>
                    <option value="AI Website Development & Web Design">AI Website Development &amp; Web Design</option>
                    <option value="Bilingual Typing & Office Automation">Bilingual Typing &amp; Office Automation</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="inq-email" className="block font-label text-label-md text-midnight-navy mb-1.5">
                    Email (Optional)
                  </label>
                  <input
                    id="inq-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy ltr-isolate"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="inq-gender" className="block font-label text-label-md text-midnight-navy mb-1.5">
                    Gender *
                  </label>
                  <select
                    id="inq-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'female' | 'male')}
                    className="w-full min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy bg-light-surface"
                  >
                    <option value="female">Female (Girls Batches 1 &amp; 3)</option>
                    <option value="male">Male (Boys Batches 2 &amp; 4)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="inq-batch" className="block font-label text-label-md text-midnight-navy mb-1.5">
                    Preferred Batch
                  </label>
                  <select
                    id="inq-batch"
                    value={preferredBatch}
                    onChange={(e) => setPreferredBatch(Number(e.target.value) as BatchNumber)}
                    className="w-full min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy bg-light-surface"
                  >
                    {BATCHES.map((b) => (
                      <option key={b.id} value={b.batchNumber}>
                        {b.label} ({b.displayWindow})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {genderMismatch && (
                <div className="p-3 rounded-lg bg-warning-soft text-midnight-navy font-body text-body-sm flex items-center gap-2 border border-warning/40">
                  <span className="material-symbols-outlined text-[18px] text-warning" aria-hidden="true">warning</span>
                  <span>
                    Selected batch ({selectedBatchDef?.label}) does not match the selected gender. Please verify your batch selection.
                  </span>
                </div>
              )}

              <div>
                <label htmlFor="inq-qual" className="block font-label text-label-md text-midnight-navy mb-1.5">
                  Current Qualification
                </label>
                <input
                  id="inq-qual"
                  type="text"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  placeholder="Matric / Intermediate / Bachelor"
                  className="w-full min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy"
                />
              </div>

              <div>
                <label htmlFor="inq-msg" className="block font-label text-label-md text-midnight-navy mb-1.5">
                  Message or Questions
                </label>
                <textarea
                  id="inq-msg"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your learning goals..."
                  className="w-full rounded-lg border border-light-outline-variant p-3.5 text-midnight-navy"
                />
              </div>

              <label className="flex items-center gap-3 p-3 rounded-lg bg-mist border border-light-outline-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentConfirmed}
                  onChange={(e) => setConsentConfirmed(e.target.checked)}
                  className="w-5 h-5 rounded text-light-primary"
                />
                <span className="font-body text-body-sm text-midnight-navy">
                  I confirm these details are accurate and agree to be contacted by the academy.
                </span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="min-h-[48px] px-6 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-midnight-navy transition-colors self-start disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Submitting…' : 'Submit Admission Inquiry'}
              </button>
            </form>
          )}
          </div>
        </div>

        <aside className="lg:col-span-5 flex flex-col gap-5">
          <div className="bg-gradient-to-br from-[#14213D] via-[#1E3261] to-[#0F766E] text-pure-white rounded-md p-6 sm:p-7 flex flex-col gap-4 shadow-md">
            <h2 className="font-headline text-headline-sm text-pure-white">Direct Contact</h2>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              Speak directly with Mr Adeel Bhatti (CEO & Lead Instructor) for admission counseling and batch availability in Sadiqabad, Punjab.
            </p>
            <div className="flex flex-col gap-3 pt-2 font-body text-body-md">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-warm-amber">call</span>
                <span className="ltr-isolate">+92 309 3534289</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-inspire-teal">mail</span>
                <span className="ltr-isolate break-all">theinspirebusinessacademy@gmail.com</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-warm-amber">schedule</span>
                <span>Mon–Fri · 10:00 AM – 07:00 PM PKT</span>
              </div>
            </div>
            <a
              href="https://wa.me/923093534289"
              target="_blank"
              rel="noreferrer"
              className="mt-2 min-h-[44px] px-5 rounded bg-warm-amber text-midnight-navy font-label text-label-md inline-flex items-center justify-center gap-2 hover:bg-pure-white transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">chat</span>
              <span>Message on WhatsApp</span>
            </a>
          </div>

          <div className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden shadow-xs">
            <div className={`h-1.5 w-full bg-gradient-to-r ${TOP_BAR_GRADIENTS.amber}`} />
            <div className="p-5 sm:p-6">
              <h3 className="font-headline text-title-md text-midnight-navy">All-in-One Program Included</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                Every admission includes all 10 integrated subjects (Computer Basics, MS Office, Graphic Design, Video Editing, Web Development, Bilingual Typing, YouTube, Facebook, AI Websites, and Android Apps).
              </p>
            </div>
          </div>
        </aside>
      </section>
    </PublicShell>
  );
};
