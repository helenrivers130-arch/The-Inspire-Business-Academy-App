import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface Props {
  variant?: 'light' | 'dark';
}

export const PWAInstallButton: React.FC<Props> = ({ variant = 'dark' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const btnStyle =
    variant === 'dark'
      ? 'border border-dark-outline-variant bg-dark-surface-container text-pure-white hover:bg-dark-surface-container-low'
      : 'border border-light-outline-variant bg-light-surface text-midnight-navy hover:bg-mist';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded font-label text-label-md transition-colors whitespace-nowrap shrink-0 ${btnStyle}`}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          install_mobile
        </span>
        <span>Install App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded font-label text-label-md transition-colors whitespace-nowrap shrink-0 ${btnStyle}`}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          install_mobile
        </span>
        <span>{isIOS ? 'Add to Home Screen' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight-navy/70 p-4"
        >
          <div className="w-full max-w-md rounded-xl bg-light-surface border border-light-outline-variant p-6 shadow-xl text-midnight-navy">
            <div className="flex items-start justify-between gap-4">
              <h2 id="pwa-guide-title" className="font-headline text-title-lg text-midnight-navy">
                Install The Inspire Business Academy
              </h2>
              <button
                type="button"
                aria-label="Close install instructions"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] rounded flex items-center justify-center text-light-on-surface-variant hover:bg-mist"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="mt-4 flex flex-col gap-3 font-body text-body-sm text-light-on-surface-variant">
              <p>
                <strong>iPhone / iPad (Safari):</strong> Neeche <strong>Share</strong> icon dabayein, phir{' '}
                <strong>Add to Home Screen</strong> chunein.
              </p>
              <p>
                <strong>Android / Desktop (Chrome / Edge):</strong> Browser menu khol kar{' '}
                <strong>Install App</strong> ya <strong>Add to Home Screen</strong> par click karein.
              </p>
              <p className="text-midnight-navy font-medium">
                Note: Private student records, tests, diary aur fees ke liye internet connection zaroori hai.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-midnight-navy transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
