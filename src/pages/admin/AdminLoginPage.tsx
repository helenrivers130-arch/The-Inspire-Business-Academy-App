import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAcademy } from '../../context/AcademyContext';
import { BATCHES, type BatchNumber } from '../../lib/domain';

export const AdminLoginPage: React.FC = () => {
  const { loginAsAdmin, batchAdmins } = useAcademy();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<'super_admin' | 'batch_admin'>('super_admin');
  const [selectedBatch, setSelectedBatch] = useState<BatchNumber>(1);
  const [email, setEmail] = useState('theinspirebusinessacademy@gmail.com');
  const [password, setPassword] = useState('••••••••••••');

  const handleRolePick = (role: 'super_admin' | 'batch_admin', batchNum: BatchNumber = 1) => {
    setSelectedRole(role);
    setSelectedBatch(batchNum);
    if (role === 'super_admin') {
      setEmail('theinspirebusinessacademy@gmail.com');
    } else {
      const ba = batchAdmins.find((b) => b.batchNumber === batchNum);
      setEmail(ba?.email || `batch${batchNum}.admin@inspireacademy.pk`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginAsAdmin(selectedRole, selectedBatch);
    navigate('/admin/dashboard');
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
            <h2 className="font-headline text-title-lg text-midnight-navy">Staff Sign In</h2>
            <p className="font-body text-[12.5px] text-light-on-surface-variant">
              Super Admin ya kisi aik Batch Admin ka role chun kar console open karein.
            </p>
          </div>

          {/* Quick Role Preview Switcher */}
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Select Staff Role Scope
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleRolePick('super_admin')}
                className={`min-h-[44px] px-3.5 rounded-lg border text-left font-label text-label-sm transition-colors ${
                  selectedRole === 'super_admin'
                    ? 'bg-midnight-navy text-pure-white border-midnight-navy'
                    : 'bg-mist border-light-outline-variant text-midnight-navy hover:bg-soft-cream'
                }`}
              >
                Super Admin (All 4 Batches)
              </button>
              {BATCHES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleRolePick('batch_admin', b.batchNumber)}
                  className={`min-h-[44px] px-3.5 rounded-lg border text-left font-label text-label-sm transition-colors ${
                    selectedRole === 'batch_admin' && selectedBatch === b.batchNumber
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'bg-mist border-light-outline-variant text-midnight-navy hover:bg-soft-cream'
                  }`}
                >
                  Batch Admin {b.batchNumber} ({b.groupType === 'girls' ? 'Girls' : 'Boys'})
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
              className="min-h-[46px] px-6 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md hover:bg-midnight-navy transition-colors"
            >
              Sign In to Admin Console
            </button>
          </form>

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
