import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAcademy } from '../../context/AcademyContext';
import { ACADEMY_ASSETS } from '../../lib/assets';

type LoginPreviewState = 'default' | 'invalid' | 'inactive' | 'expired' | 'network';

export const StudentLoginPage: React.FC = () => {
  const { loginAsStudent, toggleLanguage, language } = useAcademy();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activationToken = searchParams.get('token');

  const [email, setEmail] = useState('hira.nawaz@demo.inspireacademy.pk');
  const [password, setPassword] = useState('DemoStudent@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [activated, setActivated] = useState(false);
  const [previewState, setPreviewState] = useState<LoginPreviewState>('default');
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (previewState === 'invalid') {
      setErrorMsg('Email ya password ghalat hai. Apna academy login record dobara check karein.');
      return;
    }
    if (previewState === 'inactive') {
      setErrorMsg('Aap ka student account band ya left mark hai. Academy administration se rabta karein.');
      return;
    }
    if (previewState === 'expired') {
      setErrorMsg('Yeh activation link expire ho chuka hai ya pehle istemal ho chuka hai.');
      return;
    }
    if (previewState === 'network') {
      setErrorMsg('Server se rabta nahi ho saka. Internet check kar ke dobara koshish karein.');
      return;
    }

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Meharbani farma kar student email/ID aur password dono likhein.');
      return;
    }

    const res = loginAsStudent(email);
    if (!res.ok) {
      setErrorMsg(res.error || 'Sign in nahi ho saka.');
      return;
    }
    navigate('/student/dashboard');
  };

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (newPass.length < 8 || newPass !== confirmPass) {
      setErrorMsg('Password kam az kam 8 haroof ka hona chahiye aur dono fields aik jesi hon.');
      return;
    }
    setActivated(true);
  };

  return (
    <div className="min-h-screen bg-light-background text-light-on-background flex flex-col">
      <header className="h-14 bg-light-surface border-b border-light-outline-variant px-6 flex items-center justify-between">
        <Link to="/" className="font-headline text-title-sm text-midnight-navy flex items-center gap-2">
          <span className="material-symbols-outlined text-light-primary text-[20px]">arrow_back</span>
          <span>Back to Home</span>
        </Link>
        <button
          type="button"
          onClick={toggleLanguage}
          className="min-h-[36px] px-3 rounded-sm border border-light-outline-variant font-label text-[12px] text-midnight-navy"
        >
          {language === 'en' ? 'اردو' : 'English'}
        </button>
      </header>

      <main className="flex-1 max-w-[1080px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 bg-midnight-navy text-pure-white rounded-md p-6 sm:p-7 flex flex-col gap-4">
          <span className="font-label text-[11.5px] text-warm-amber">Sirf Academy Admin se banaye gaye accounts</span>
          <h1 className="font-headline text-headline-lg text-pure-white">Student Learning Portal</h1>
          <p className="font-body text-[13.5px] text-dark-on-surface-variant">
            Yahan se apni rozana 2-ghantay ki class open karein: Daily Typing, Daily Test, Daily Diary, hazri calendar, fee receipts aur Learning Hub.
          </p>
          <img
            src={ACADEMY_ASSETS.heroLab}
            alt="Students working in The Inspire Business Academy lab"
            referrerPolicy="no-referrer"
            className="w-full h-48 object-cover rounded border border-dark-outline-variant"
          />
          <p className="font-body text-[12px] text-dark-on-surface-variant">
            Public signup band hai: Naye students apna account sirf academy ki taraf se diye gaye activation link se active kartay hain.
          </p>
        </div>

        <div className="lg:col-span-6 bg-light-surface border border-light-outline-variant rounded-md p-5 sm:p-6 shadow-sm">
          {activationToken ? (
            <div>
              <h2 className="font-headline text-headline-sm text-midnight-navy">Activate Student Account</h2>
              <p className="font-body text-[12.5px] text-light-on-surface-variant mt-1">
                Activation token mil gaya (<span className="ltr-isolate">{activationToken}</span>). Apna naya password set karein.
              </p>
              {activated ? (
                <div className="mt-4 p-3.5 rounded bg-light-secondary-container text-midnight-navy">
                  <div className="font-label text-[12.5px] text-light-secondary font-bold">Account Active Ho Gaya</div>
                  <p className="font-body text-[12px] mt-1">
                    Aap ka password mehfooz ho gaya hai. Ab aap portal mein sign in kar saktay hain.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/student/login')}
                    className="mt-3 min-h-[38px] px-4 rounded-sm bg-midnight-navy text-pure-white font-label text-[12.5px]"
                  >
                    Proceed to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleActivate} className="mt-4 flex flex-col gap-3">
                  {errorMsg && (
                    <div role="alert" className="p-2.5 rounded-sm bg-danger-soft text-danger font-label text-[12px]">
                      {errorMsg}
                    </div>
                  )}
                  <div>
                    <label htmlFor="act-pass" className="block font-label text-[12px] text-midnight-navy mb-1">
                      Create Password (kam az kam 8 haroof)
                    </label>
                    <input
                      id="act-pass"
                      type="password"
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      className="w-full min-h-[40px] rounded-sm border border-light-outline-variant px-3"
                    />
                  </div>
                  <div>
                    <label htmlFor="act-pass-2" className="block font-label text-[12px] text-midnight-navy mb-1">
                      Confirm Password
                    </label>
                    <input
                      id="act-pass-2"
                      type="password"
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      className="w-full min-h-[40px] rounded-sm border border-light-outline-variant px-3"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[42px] rounded-sm bg-light-primary text-light-on-primary font-label text-[13px]"
                  >
                    Complete Activation
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div>
              <h2 className="font-headline text-headline-sm text-midnight-navy">Student Login</h2>
              <p className="font-body text-[12.5px] text-light-on-surface-variant mt-0.5">
                Apna enrolled email ya student code darj karein (maslan IBA-2026-104).
              </p>

              {/* State Preview Bar matching Stitch Screen 06 */}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {(
                  [
                    ['default', 'Default'],
                    ['invalid', 'Invalid'],
                    ['inactive', 'Inactive'],
                    ['expired', 'Expired Link'],
                    ['network', 'Network'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setPreviewState(key);
                      setErrorMsg('');
                    }}
                    className={`px-2.5 py-1 rounded text-label-sm font-label border ${
                      previewState === key
                        ? 'bg-midnight-navy text-pure-white border-midnight-navy'
                        : 'bg-mist text-light-on-surface-variant border-light-outline-variant'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleLogin} className="mt-5 flex flex-col gap-4" noValidate>
                {errorMsg && (
                  <div role="alert" className="p-3.5 rounded-lg bg-danger-soft text-danger font-label text-label-sm">
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label htmlFor="stu-email" className="block font-label text-label-md text-midnight-navy mb-1.5">
                    Student Email or Code
                  </label>
                  <input
                    id="stu-email"
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 text-midnight-navy ltr-isolate"
                  />
                </div>

                <div>
                  <label htmlFor="stu-pass" className="block font-label text-label-md text-midnight-navy mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="stu-pass"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 pe-16 text-midnight-navy"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 end-2 px-2 font-label text-label-sm text-light-primary"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-midnight-navy transition-colors"
                >
                  Sign In to Portal
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2 text-body-sm">
                <span className="text-light-on-surface-variant">Demo Student Quick Switch:</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      loginAsStudent('IBA-2026-104');
                      navigate('/student/dashboard');
                    }}
                    className="px-3 py-1.5 rounded bg-mist border border-light-outline-variant font-label text-label-sm text-midnight-navy hover:bg-light-primary-container"
                  >
                    Hira (Batch 1)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      loginAsStudent('IBA-2026-119');
                      navigate('/student/dashboard');
                    }}
                    className="px-3 py-1.5 rounded bg-mist border border-light-outline-variant font-label text-label-sm text-midnight-navy hover:bg-light-primary-container"
                  >
                    Bilal (Batch 4)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
