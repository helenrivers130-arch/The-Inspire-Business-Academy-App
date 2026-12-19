import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAcademy } from '../../context/AcademyContext';
export const AdminLoginPage: React.FC = () => {
  const { loginAsAdmin, completeAdminActivation } = useAcademy();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const isInviteFlow = ['invite','recovery'].includes(searchParams.get('type') || hashParams.get('type') || '');
  const [email, setEmail] = useState('theinspirebusinessacademy@gmail.com');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [activationLoading, setActivationLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const result = await loginAsAdmin(email, password);
      if (!result.ok) {
        setErrorMsg(result.error || 'Sign in nahi ho saka.');
        return;
      }
      navigate('/admin/dashboard');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (newPassword.length < 8 || newPassword !== confirmPassword) {
      setErrorMsg('Password kam az kam 8 characters ka ho aur dono fields match karein.');
      return;
    }
    setActivationLoading(true);
    try {
      const result = await completeAdminActivation(newPassword);
      if (!result.ok) {
        setErrorMsg(result.error || 'Staff account activation complete nahi hui.');
        return;
      }
      navigate('/admin/dashboard');
    } finally {
      setActivationLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-midnight-navy text-pure-white flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-light-surface text-midnight-navy rounded-2xl overflow-hidden border border-dark-outline-variant shadow-xl">
        {/* Left Brand Panel */}
        <div className="lg:col-span-5 bg-midnight-navy text-pure-white p-7 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-dark-outline-variant">
          <div className="flex flex-col gap-3">
            <Link to="/" className="font-label text-[12px] text-warm-amber hover:underline">
              ← Back to Home
            </Link>
            <h1 className="font-display text-headline-lg text-pure-white mt-1">
              Administration &amp; Batch Console
            </h1>
            <p className="font-body text-[13px] text-dark-on-surface-variant">
              The Inspire Business Academy, Sadiqabad ke liye mehfooz aur role-scoped staff console.
            </p>
          </div>

          <div className="mt-6 p-3.5 rounded bg-dark-surface-container border border-dark-outline-variant flex flex-col gap-1.5">
            <div className="font-label text-[12px] text-warm-amber font-bold">Strict Batch Isolation Policy</div>
            <p className="font-body text-[12px] text-dark-on-surface-variant">
              Aik Super Admin tamam 4 batches, akhrajat aur audit logs dekhta hai. Chaar Batch Admins sirf apnay batch ka record manage kartay hain.
            </p>
          </div>
        </div>

        {/* Right Form */}
        <div className="lg:col-span-7 p-7 flex flex-col gap-5">
          <div>
            <h2 className="font-headline text-title-lg text-midnight-navy">{isInviteFlow ? 'Set Staff Password' : 'Staff Sign In'}</h2>
            <p className="font-body text-[12.5px] text-light-on-surface-variant">
              {isInviteFlow ? 'Invitation ya recovery link verify ho gaya. Apna naya secure password set karein.' : 'Super Admin ya kisi aik Batch Admin ka role chun kar console open karein.'}
            </p>
          </div>

          {isInviteFlow ? (
            <form onSubmit={handleActivate} className="flex flex-col gap-4">
              {errorMsg && (
                <div role="alert" className="p-3 rounded-lg bg-danger-soft text-danger font-label text-label-sm">{errorMsg}</div>
              )}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="admin-new-password" className="font-label text-label-md text-midnight-navy">New Password (at least 8 characters)</label>
                <input id="admin-new-password" type="password" autoComplete="new-password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 font-body text-body-md text-midnight-navy" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="admin-confirm-password" className="font-label text-label-md text-midnight-navy">Confirm Password</label>
                <input id="admin-confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 font-body text-body-md text-midnight-navy" />
              </div>
              <button type="submit" disabled={activationLoading} className="min-h-[46px] px-6 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md disabled:opacity-50">
                {activationLoading ? 'Saving…' : 'Activate Staff Account'}
              </button>
            </form>
          ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {errorMsg && (
              <div role="alert" className="p-3 rounded-lg bg-danger-soft text-danger font-label text-label-sm">
                {errorMsg}
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="admin-email" className="font-label text-label-md text-midnight-navy">
                Staff Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 font-body text-body-md text-midnight-navy"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="admin-pass" className="font-label text-label-md text-midnight-navy">
                Password
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-[44px] rounded-lg border border-light-outline-variant px-3.5 font-body text-body-md text-midnight-navy"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[46px] px-6 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md hover:bg-midnight-navy transition-colors"
            >
              {isSubmitting ? 'Signing in…' : 'Sign In to Admin Console'}
            </button>
          </form>
          )}

          <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between text-body-sm text-light-on-surface-variant">
            <span>Looking for the Student Portal?</span>
            <Link to="/student/login" className="font-label text-label-md text-light-primary hover:underline">
              Student Login →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
