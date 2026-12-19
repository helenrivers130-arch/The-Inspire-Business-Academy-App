import React from 'react';
import { Link } from 'react-router-dom';
import { PublicShell } from '../../components/PublicShell';

export const ParentPortalPage: React.FC = () => (
  <PublicShell compact>
    <section className="max-w-2xl mx-auto px-4 py-16">
      <div className="rounded-2xl border border-light-outline-variant bg-light-surface p-8 flex flex-col gap-4 text-center">
        <div className="mx-auto h-14 w-14 rounded-full bg-mist flex items-center justify-center">
          <span className="material-symbols-outlined text-[28px] text-midnight-navy">lock</span>
        </div>
        <h1 className="font-headline text-title-xl text-midnight-navy">Parent View Is Not Enabled</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Parent accounts are not part of the currently approved academy scope. The previous browser-only magic-link preview and simulated OTP have been removed; this route does not display student, attendance or fee records.
        </p>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          A secure parent view can be considered later if the academy approves its scope and a server-backed identity verification provider.
        </p>
        <Link to="/" className="self-center min-h-[42px] px-5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md inline-flex items-center justify-center">
          Return to Academy Home
        </Link>
      </div>
    </section>
  </PublicShell>
);
