import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAcademy } from '../context/AcademyContext';
import { BATCHES } from '../lib/domain';
import { ACADEMY_ASSETS } from '../lib/assets';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  title: string;
  subtitle?: string;
  compact?: boolean;
  children: React.ReactNode;
}

export const StudentShell: React.FC<Props> = ({ title, subtitle, compact = false, children }) => {
  const { activeStudent, t, toggleLanguage, language, logout } = useAcademy();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const student = activeStudent;
  const batch = BATCHES.find((b) => b.batchNumber === (student?.batchNumber ?? 1)) ?? BATCHES[0];

  const handleLogout = () => {
    logout();
    navigate('/student/login');
  };

  const navContent = (
    <>
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-3 px-2">
          <img
            src={ACADEMY_ASSETS.logo}
            alt="The Inspire Business Academy Logo"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded object-cover border border-dark-outline-variant shrink-0"
          />
          <span className="font-headline text-title-md text-pure-white">Student Portal</span>
        </div>

        <nav aria-label="Student navigation" className="flex flex-col gap-1">
          <NavLink
            to="/student/dashboard"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `min-h-[44px] px-3.5 rounded font-label text-label-md flex items-center gap-3 transition-colors ${
                isActive
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-pure-white'
              }`
            }
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">dashboard</span>
            <span>{t('dashboard')}</span>
          </NavLink>

          <div className="pt-3 pb-1 px-3.5 font-label text-label-sm text-dark-on-surface-variant">
            {t('dailyClass')}
          </div>

          {/* EXACTLY ONE Student Daily Typing route & menu destination */}
          <NavLink
            to="/student/daily-typing"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `min-h-[44px] px-3.5 rounded font-label text-label-md flex items-center gap-3 transition-colors ${
                isActive
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-pure-white'
              }`
            }
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">keyboard</span>
            <span>{t('dailyTyping')}</span>
          </NavLink>

          <NavLink
            to="/student/daily-test"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `min-h-[44px] px-3.5 rounded font-label text-label-md flex items-center gap-3 transition-colors ${
                isActive
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-pure-white'
              }`
            }
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">quiz</span>
            <span>{t('dailyTest')}</span>
          </NavLink>

          <NavLink
            to="/student/daily-diary"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `min-h-[44px] px-3.5 rounded font-label text-label-md flex items-center gap-3 transition-colors ${
                isActive
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-pure-white'
              }`
            }
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">edit_note</span>
            <span>{t('dailyDiary')}</span>
          </NavLink>

          <div className="pt-3 pb-1 px-3.5 font-label text-label-sm text-dark-on-surface-variant">
            Academy Records
          </div>

          {[
            { to: '/student/attendance', icon: 'calendar_month', label: t('attendance') },
            { to: '/student/fees', icon: 'receipt_long', label: t('fees') },
            { to: '/student/learning', icon: 'menu_book', label: t('learningHub') },
            { to: '/student/progress', icon: 'emoji_events', label: t('progress') },
            { to: '/student/profile', icon: 'person', label: t('profile') },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `min-h-[44px] px-3.5 rounded font-label text-label-md flex items-center gap-3 transition-colors ${
                  isActive
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-pure-white'
                }`
              }
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-3 mt-6">
        <div className="p-3.5 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-body-sm">
          <div className="font-label text-label-md text-warm-amber">{batch.label}</div>
          <div className="text-dark-on-surface-variant tabular-nums ltr-isolate">{batch.displayWindow}</div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="min-h-[44px] px-3.5 rounded border border-dark-outline-variant text-dark-on-surface-variant hover:text-pure-white hover:bg-dark-surface-container font-label text-label-md flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-mist text-light-on-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-midnight-navy text-pure-white flex-col justify-between p-5 shrink-0 min-h-screen no-print">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 bg-midnight-navy text-pure-white flex flex-col justify-between p-5 overflow-y-auto">
            {navContent}
          </div>
          <button
            type="button"
            aria-label="Close navigation drawer"
            onClick={() => setDrawerOpen(false)}
            className="flex-1 bg-midnight-navy/60"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className={`bg-light-surface border-b border-light-outline-variant px-4 flex items-center justify-between gap-3 no-print ${
            compact ? 'h-14 lg:px-5' : 'h-16 lg:px-6'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[44px] min-w-[44px] rounded border border-light-outline-variant flex items-center justify-center text-midnight-navy shrink-0"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>
            <img
              src={student?.photoUrl || ACADEMY_ASSETS.avatarPortrait}
              alt={student?.fullName || 'Student'}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-light-outline-variant shrink-0"
            />
            <div className="min-w-0">
              <h1 className="font-headline text-title-md text-midnight-navy truncate">{title}</h1>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums block truncate">
                {subtitle || `ID: ${student?.studentCode || 'IBA-2026-104'} • All-in-One Program`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton variant="light" />
            </div>
            <button
              type="button"
              onClick={toggleLanguage}
              className="min-h-[40px] px-3 rounded border border-light-outline-variant font-label text-label-md text-midnight-navy hover:bg-mist whitespace-nowrap"
            >
              {language === 'en' ? 'اردو' : 'English'}
            </button>
            <Link
              to="/"
              className="hidden sm:inline-flex min-h-[40px] px-3 rounded border border-light-outline-variant font-label text-label-md text-light-on-surface-variant hover:text-midnight-navy items-center whitespace-nowrap"
            >
              Public Site
            </Link>
          </div>
        </header>

        <main
          className={`flex-1 pb-20 lg:pb-4 ${
            compact ? 'p-2.5 sm:p-3 lg:px-4 lg:py-2.5' : 'p-3.5 sm:p-4 lg:p-5'
          }`}
        >
          {children}
        </main>

        {/* Mobile Bottom Navigation (no duplicate typing links) */}
        <nav
          aria-label="Mobile student navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface border-t border-light-outline-variant grid grid-cols-5 h-16 no-print"
        >
          {[
            { to: '/student/dashboard', icon: 'dashboard', label: 'Home' },
            { to: '/student/daily-typing', icon: 'keyboard', label: 'Typing' },
            { to: '/student/daily-test', icon: 'quiz', label: 'Test' },
            { to: '/student/daily-diary', icon: 'edit_note', label: 'Diary' },
            { to: '/student/progress', icon: 'emoji_events', label: 'Progress' },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[11px] font-label ${
                  isActive ? 'text-light-primary' : 'text-light-on-surface-variant'
                }`
              }
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
};
