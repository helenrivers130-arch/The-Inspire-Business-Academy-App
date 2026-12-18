import React, { useEffect, useState } from 'react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 inset-x-4 md:inset-x-auto md:end-4 z-50 rounded-xl bg-midnight-navy text-pure-white border border-warm-amber px-4 py-3 shadow-lg flex items-center gap-3 max-w-md"
    >
      <span className="material-symbols-outlined text-warm-amber text-[20px] shrink-0" aria-hidden="true">
        wifi_off
      </span>
      <div className="font-body text-body-sm">
        <strong className="font-label text-warm-amber">Offline Mode:</strong> Public pages saved hain. Test, diary upload, hazri aur fees ke liye internet connection zaroori hai.
      </div>
    </div>
  );
};
