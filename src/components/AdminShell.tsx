import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAcademy } from '../context/AcademyContext';
import { ACADEMY_ASSETS } from '../lib/assets';
import { AdminAiAssistantDrawer } from './AdminAiAssistantDrawer';

interface Props {
  title: string;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  children: React.ReactNode;
}

export const AdminShell: React.FC<Props> = ({ title, searchQuery, onSearchChange, children }) => {
  const { session, t, toggleLanguage, language, logout } = useAcademy();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setAiOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isSuperAdmin = session?.role === 'super_admin';
  const scopeLabel = isSuperAdmin
    ? 'Scope: All 4 Batches'
    : `Scope: Batch ${session?.assignedBatchNumber ?? 1} Only`;

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const navItems = [
    { to: '/admin/dashboard', icon: 'analytics', label: t('overview') },
    { to: '/admin/students', icon: 'group', label: t('students') },
    { to: '/admin/attendance', icon: 'fact_check', label: t('attendance') },
    { to: '/admin/fees', icon: 'payments', label: t('fees') },
    { to: '/admin/expenses', icon: 'receipt_long', label: t('expenses') },
    { to: '/admin/reports', icon: 'summarize', label: t('reports') },
    { to: '/admin/learning-operations', icon: 'school', label: t('learningOps') },
    { to: '/admin/settings', icon: 'admin_panel_settings', label: t('teamSettings') },
  ];

  const sidebarBody = (
    <>
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3 px-2">
          <img
            src={ACADEMY_ASSETS.logo}
            alt="The Inspire Business Academy Logo"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded object-cover border border-dark-outline-variant shrink-0"
          />
          <div>
            <div className="font-headline text-title-md text-pure-white">Admin Console</div>
            <div className="font-label text-label-sm text-warm-amber">
              {isSuperAdmin ? 'Super Admin' : `Batch ${session?.assignedBatchNumber ?? 1} Admin`}
            </div>
          </div>
        </div>

        <nav aria-label="Admin navigation" className="flex flex-col gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `min-h-11 px-3.5 rounded font-label text-label-md flex items-center gap-3 transition-colors ${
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
        <div className="p-3 rounded bg-dark-surface-container border border-dark-outline-variant text-[12px]">
          <div className="font-label text-[12px] text-pure-white font-semibold">{scopeLabel}</div>
          <div className="text-dark-on-surface-variant mt-0.5">
            {isSuperAdmin
              ? 'Batch Admin sirf apna batch dekhta hai'
              : 'Doosre batch ka data band hai'}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="min-h-[40px] px-3.5 rounded-sm border border-dark-outline-variant text-dark-on-surface-variant hover:text-pure-white hover:bg-dark-surface-container font-label text-[12.5px] flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-mist text-light-on-background">
      <aside className="hidden lg:flex w-60 bg-midnight-navy text-pure-white flex-col justify-between p-4 shrink-0 min-h-screen no-print">
        {sidebarBody}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 bg-midnight-navy text-pure-white flex flex-col justify-between p-5 overflow-y-auto">
            {sidebarBody}
          </div>
          <button
            type="button"
            aria-label="Close navigation drawer"
            onClick={() => setDrawerOpen(false)}
            className="flex-1 bg-midnight-navy/60"
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-light-surface border-b border-light-outline-variant px-3 sm:px-4 lg:px-5 flex items-center justify-between gap-2 sm:gap-3 no-print">
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden min-h-[38px] min-w-[38px] rounded-sm border border-light-outline-variant flex items-center justify-center text-midnight-navy shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>
            {onSearchChange ? (
              <input
                type="search"
                value={searchQuery ?? ''}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Students, receipts ya batches..."
                aria-label="Search students, receipts, batches"
                className="w-full max-w-md min-h-[36px] rounded-sm border border-light-outline-variant px-2.5 sm:px-3 text-midnight-navy font-body text-[12.5px] sm:text-[13px]"
              />
            ) : (
              <h1 className="font-headline text-title-md text-midnight-navy truncate">{title}</h1>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              data-testid="open-admin-ai-btn"
              aria-label="AI Assistant"
              className="min-h-[36px] min-w-[36px] px-2 sm:px-3 rounded-sm bg-midnight-navy text-warm-amber font-label text-[12px] inline-flex items-center justify-center gap-1.5 hover:opacity-95 transition-opacity whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">smart_toy</span>
              <span className="hidden sm:inline">AI Assistant</span>
            </button>
            <Link
              to="/admin/students/new"
              className="hidden sm:inline-flex min-h-[36px] px-3.5 rounded-sm bg-light-primary text-light-on-primary font-label text-[12px] items-center gap-1.5 hover:bg-midnight-navy transition-colors whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">person_add</span>
              <span>Add Student</span>
            </Link>
            <button
              type="button"
              onClick={toggleLanguage}
              className="min-h-[36px] px-2.5 rounded-sm border border-light-outline-variant font-label text-[12px] text-midnight-navy hover:bg-mist whitespace-nowrap"
            >
              {language === 'en' ? 'اردو' : 'English'}
            </button>
            <img
              src={ACADEMY_ASSETS.avatarPortrait}
              alt={session?.displayName || 'Admin'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-light-outline-variant hidden sm:block"
            />
          </div>
        </header>

        <main className="p-3.5 sm:p-4 lg:p-5 flex-1">{children}</main>
      </div>

      <AdminAiAssistantDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
};
