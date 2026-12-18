import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAcademy } from '../context/AcademyContext';
import { ACADEMY_ASSETS } from '../lib/assets';
import { PWAInstallButton } from './PWAInstallButton';

export const PublicShell: React.FC<{ children: React.ReactNode; compact?: boolean }> = ({
  children,
  compact = false,
}) => {
  const { t, toggleLanguage, language } = useAcademy();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { to: '/', label: t('navHome'), end: true },
    { to: '/about', label: t('navAbout') },
    { to: '/programs/all-in-one', label: t('navProgram') },
    { to: '/typing', label: t('navTyping') },
    { to: '/admissions', label: t('navContact') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-background">
      {/* Shared Public Header */}
      <header className="sticky top-0 z-40 bg-light-surface border-b border-light-outline-variant no-print">
        <div
          className={`max-w-[1280px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 lg:gap-6 ${
            compact ? 'h-14' : 'h-16 sm:h-18'
          }`}
        >
          <Link
            to="/"
            className="flex items-center gap-2 sm:gap-2.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-blue rounded"
          >
            <img
              src={ACADEMY_ASSETS.logo}
              alt="The Inspire Business Academy Logo"
              referrerPolicy="no-referrer"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded object-cover border border-light-outline-variant shrink-0"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-[12.5px] sm:text-title-md text-midnight-navy leading-tight whitespace-nowrap sm:truncate">
                <span className="sm:hidden">Inspire Business Academy</span>
                <span className="hidden sm:inline">{t('brandName')}</span>
              </span>
              <span className="font-label text-[10.5px] sm:text-label-sm text-light-on-surface-variant truncate">
                {t('brandLocation')}
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-5 shrink-0">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `font-label text-label-lg py-1 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-light-primary border-b-2 border-light-primary'
                      : 'text-light-on-surface-variant hover:text-midnight-navy'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-midnight-navy font-label text-label-md hover:bg-light-surface-container transition-colors whitespace-nowrap shrink-0"
              aria-label="Switch language between English and Urdu"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                translate
              </span>
              <span>{language === 'en' ? 'اردو' : 'English'}</span>
            </button>

            <Link
              to="/student/login"
              className="inline-flex items-center justify-center min-h-[44px] px-3.5 py-2 rounded text-light-primary font-label text-label-lg hover:bg-light-primary-container transition-colors whitespace-nowrap shrink-0"
            >
              {t('studentLogin')}
            </Link>

            <Link
              to="/admissions"
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-midnight-navy transition-colors whitespace-nowrap shrink-0"
            >
              {t('applyAdmission')}
            </Link>
          </div>

          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              className="min-h-[44px] min-w-[44px] px-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-midnight-navy font-label text-label-md"
              aria-label="Switch language"
            >
              {language === 'en' ? 'اردو' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="min-h-[44px] min-w-[44px] rounded border border-light-outline-variant flex items-center justify-center text-midnight-navy"
            >
              <span className="material-symbols-outlined text-[24px]">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-light-outline-variant bg-light-surface px-4 py-4 flex flex-col gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `min-h-[44px] px-3 rounded flex items-center font-label text-label-lg ${
                    isActive
                      ? 'bg-light-primary-container text-light-primary'
                      : 'text-midnight-navy hover:bg-mist'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-light-outline-variant">
              <Link
                to="/student/login"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] rounded border border-light-outline-variant flex items-center justify-center font-label text-label-md text-light-primary"
              >
                {t('studentLogin')}
              </Link>
              <Link
                to="/admissions"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] rounded bg-light-primary text-light-on-primary flex items-center justify-center font-label text-label-md"
              >
                {t('applyAdmission')}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-midnight-navy text-pure-white border-t border-dark-outline-variant mt-auto no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="font-headline text-title-lg text-pure-white">{t('brandName')}</div>
            <p className="font-body text-body-sm text-dark-on-surface-variant max-w-md">
              {language === 'ur'
                ? 'صادق آباد، پنجاب میں عملی کمپیوٹر، آفس آٹومیشن، دو لسانی ٹائپنگ، گرافک ڈیزائن، ویڈیو ایڈیٹنگ، ویب، اے آئی اور اینڈرائیڈ ایپ سکلز کی تربیت۔ زیرِ نگرانی جناب عدیل بھٹی۔'
                : 'Sadiqabad, Punjab mein practical computer, office automation, bilingual typing, design, video editing, web, AI aur Android app skills ki behtareen tarbiyat. Zair-e-nigrani Mr Adeel Bhatti.'}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <PWAInstallButton variant="dark" />
            </div>
          </div>

          <div className="md:col-span-3 flex flex-col gap-2 font-body text-body-sm">
            <div className="font-label text-label-md text-warm-amber mb-1">Explore</div>
            <Link to="/about" className="text-dark-on-surface-variant hover:text-pure-white">About the Academy</Link>
            <Link to="/programs/all-in-one" className="text-dark-on-surface-variant hover:text-pure-white">All-in-One Program</Link>
            <Link to="/programs/all-in-one#verify-certificate" className="text-dark-on-surface-variant hover:text-pure-white">Verify Certificate</Link>
            <Link to="/typing" className="text-dark-on-surface-variant hover:text-pure-white">Free Public Typing Practice</Link>
            <Link to="/admissions" className="text-dark-on-surface-variant hover:text-pure-white">Admissions & Contact</Link>
          </div>

          <div className="md:col-span-4 flex flex-col gap-2 font-body text-body-sm">
            <div className="font-label text-label-md text-warm-amber mb-1">Official Contact & Portals</div>
            <span className="text-dark-on-surface-variant ltr-isolate">WhatsApp / Call: +92 309 3534289</span>
            <span className="text-dark-on-surface-variant ltr-isolate">theinspirebusinessacademy@gmail.com</span>
            <span className="text-dark-on-surface-variant">{t('footerDays')}</span>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link to="/student/login" className="font-label text-label-md text-inspire-teal hover:underline">
                Student Portal
              </Link>
              <Link to="/admin/login" className="font-label text-label-md text-warm-amber hover:underline">
                Admin Console
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
