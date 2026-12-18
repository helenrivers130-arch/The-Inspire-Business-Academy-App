import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAcademy } from '../../context/AcademyContext';
import { ACADEMY_ASSETS } from '../../lib/assets';

export const StudentLoginPage: React.FC = () => {
  const { loginAsStudent, completeStudentActivation, authLoading, toggleLanguage, language } = useAcademy();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activationToken = searchParams.get('token');
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const isInviteFlow = Boolean(activationToken) || searchParams.get('type') === 'invite' || hashParams.get('type') === 'invite';

  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [activationLoading, setActivationLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Meharbani farma kar registered student email aur password likhein.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await loginAsStudent(email, password);
      if (!res.ok) {
        setErrorMsg(res.error || 'Sign in nahi ho saka.');
        return;
      }
      navigate('/student/dashboard');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (newPass.length < 8 || newPass !== confirmPass) {
      setErrorMsg('Password kam az kam 8 characters ka ho aur dono fields aik jaisi hon.');
      return;
    }
    setActivationLoading(true);
    try {
      const result = await completeStudentActivation(newPass);
      if (!result.ok) {
        setErrorMsg(result.error || 'Account activation complete nahi ho saki.');
        return;
      }
      navigate('/student/dashboard');
    } finally {
      setActivationLoading(false);
    }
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
          {isInviteFlow ? (
            <div>
              <h2 className="font-headline text-headline-sm text-midnight-navy">Activate Student Account</h2>
              <p className="font-body text-[12.5px] text-light-on-surface-variant mt-1">
                Supabase invitation link verify ho chuka hai. Apna naya password set karein.
              </p>
              <form onSubmit={handleActivate} className="mt-4 flex flex-col gap-3">
                {errorMsg && (
                  <div role="alert" className="p-3 rounded-sm bg-danger-soft text-danger font-label text-[12px]">
                    {errorMsg}
                  </div>
                )}
                <div>
                  <label htmlFor="activation-password" className="block font-label text-[12px] text-midnight-navy mb-1">
                    New Password (at least 8 characters)
                  </label>
                  <input
                    id="activation-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPass}
                    onChange={(event) => setNewPass(event.target.value)}
                    className="w-full min-h-[42px] rounded-sm border border-light-outline-variant px-3"
                    required
                    minLength={8}
                  />
                </div>
                <div>
                  <label htmlFor="activation-password-confirm" className="block font-label text-[12px] text-midnight-navy mb-1">
                    Confirm Password
                  </label>
                  <input
                    id="activation-password-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPass}
                    onChange={(event) => setConfirmPass(event.target.value)}
                    className="w-full min-h-[42px] rounded-sm border border-light-outline-variant px-3"
                    required
                    minLength={8}
                  />
                </div>
                <button
                  type="submit"
                  disabled={activationLoading || authLoading}
                  className="min-h-[42px] rounded-sm bg-light-primary text-light-on-primary font-label text-[13px] disabled:opacity-60"
                >
                  {activationLoading ? 'Activating…' : 'Activate Account'}
                </button>
              </form>
            </div>
          ) : (
            <div>
              <h2 className="font-headline text-headline-sm text-midnight-navy">Student Login</h2>
              <p className="font-body text-[12.5px] text-light-on-surface-variant mt-0.5">
                Apna academy-registered email darj karein.
              </p>

              <form onSubmit={handleLogin} className="mt-5 flex flex-col gap-4" noValidate>
                {errorMsg && (
                  <div role="alert" className="p-3.5 rounded-lg bg-danger-soft text-danger font-label text-label-sm">
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label htmlFor="stu-email" className="block font-label text-label-md text-midnight-navy mb-1.5">
                    Student Email
                  </label>
                  <input
                    id="stu-email"
                    type="email"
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
                  disabled={isSubmitting}
                  className="min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-midnight-navy transition-colors"
                >
                  {isSubmitting ? 'Signing in…' : 'Sign In to Portal'}
                </button>
              </form>


            </div>
          )}
        </div>
      </main>
    </div>
  );
};
