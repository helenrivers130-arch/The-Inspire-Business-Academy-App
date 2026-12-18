import React from 'react';
import { Link } from 'react-router-dom';
import { PublicShell } from '../../components/PublicShell';
import { TypingEngine } from '../../components/TypingEngine';

export const PublicTypingPage: React.FC = () => {
  return (
    <PublicShell compact>
      <section className="max-w-[1280px] mx-auto px-3 sm:px-5 py-2.5 flex flex-col gap-2">
        <div className="bg-light-surface border border-light-outline-variant rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h1 className="font-headline text-title-md sm:text-title-lg text-midnight-navy leading-tight font-bold">
              Free Public Typing Practice
            </h1>
            <span className="font-label text-[11px] text-light-secondary font-semibold">
              Login ki zaroorat nahi
            </span>
            <span className="font-body text-[11.5px] text-light-on-surface-variant hidden md:inline">
              • Yeh sirf free practice hai — is se student record, ranking ya certificate nahi banta.
            </span>
          </div>

          <Link
            to="/programs/all-in-one"
            className="font-label text-[12px] text-light-primary hover:text-midnight-navy inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>All-in-One Program</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
          </Link>
        </div>

        <TypingEngine mode="public" initialLanguage="en" />
      </section>
    </PublicShell>
  );
};
