import React from 'react';
import { Link } from 'react-router-dom';
import { ColorfulStatCard, TOP_BAR_GRADIENTS, type StatCardTone } from '../../components/ColorfulStatCard';
import { PublicShell } from '../../components/PublicShell';
import { ACADEMY_ASSETS } from '../../lib/assets';
import { BATCHES, getClassTimelineForBatch } from '../../lib/domain';

export const AboutPage: React.FC = () => {
  const standardTimeline = getClassTimelineForBatch(1);

  return (
    <PublicShell>
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 flex flex-col gap-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <span className="font-label text-label-md text-light-primary">About The Academy • Sadiqabad, Punjab</span>
            <h1 className="font-headline text-display-md text-midnight-navy text-balance">
              Sadiqabad mein Asli Skills par Mabni Digital Taleem
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              The Inspire Business Academy students ko rozana practical lab mashq, English/Urdu typing, daily MCQ test aur asli project portfolios ke zariye tayar karti hai — sirf ratta nahi, asli kaam.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/programs/all-in-one"
                className="min-h-[42px] px-5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-lg inline-flex items-center"
              >
                Explore All-in-One Program
              </Link>
              <Link
                to="/admissions"
                className="min-h-[42px] px-5 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-label-lg inline-flex items-center hover:bg-mist"
              >
                Contact Admissions
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <img
              src={ACADEMY_ASSETS.classroom}
              alt="Instructor mentoring students inside The Inspire Business Academy lab"
              referrerPolicy="no-referrer"
              className="w-full h-[300px] object-cover rounded-md border border-light-outline-variant"
            />
          </div>
        </div>

        {/* Colorful Academy Snapshot Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <ColorfulStatCard label="Campus Location" value="Sadiqabad" subtext="Rahim Yar Khan, Punjab" icon="location_on" tone="indigo" />
          <ColorfulStatCard label="Daily Lab Rhythm" value="120 Min" subtext="Practical mashq & revision" icon="timer" tone="teal" />
          <ColorfulStatCard label="Separate Batches" value="4 Batches" subtext="Alag Girls aur Boys classes" icon="groups" tone="amber" />
          <ColorfulStatCard label="Complete Track" value="10-in-1" subtext="Office, Design, Web, AI & Apps" icon="auto_awesome" tone="violet" />
        </div>

        {/* Mission, Vision, Values */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {[
            {
              title: 'Our Mission',
              icon: 'flag',
              tone: 'indigo' as StatCardTone,
              body: 'Sadiqabad ke nojawano ko office automation, design, video editing, typing, web, AI aur mobile apps ki practical skills sikhana jo naukri aur freelancing mein fori kaam aayein.',
            },
            {
              title: 'Our Vision',
              icon: 'visibility',
              tone: 'teal' as StatCardTone,
              body: 'Aik aisi saaf suthri aur munazzam digital academy banana jahan rozana hazri, waqt ki pabandi aur karkardagi se pur-aitmaad professionals tayar hon.',
            },
            {
              title: 'Our Values',
              icon: 'verified',
              tone: 'amber' as StatCardTone,
              body: 'Nazm-o-zabt, larkiyon aur larkon ke liye alag batches, bina kisi chhupi fee ke shafaf system aur rozana zaati rehnumai.',
            },
          ].map((item) => (
            <div key={item.title} className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden shadow-xs hover:shadow-md transition-shadow">
              <div className={`h-1.5 w-full bg-gradient-to-r ${TOP_BAR_GRADIENTS[item.tone]}`} />
              <div className="p-5 flex flex-col gap-2">
                <div className={`w-10 h-10 rounded-md bg-gradient-to-br ${TOP_BAR_GRADIENTS[item.tone]} text-pure-white flex items-center justify-center shadow-xs`}>
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{item.icon}</span>
                </div>
                <h2 className="font-headline text-title-lg text-midnight-navy">{item.title}</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">{item.body}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Leadership */}
        <div className="bg-midnight-navy text-pure-white rounded-md p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-3">
            <img
              src={ACADEMY_ASSETS.instructorPortrait}
              alt="Mr Adeel Bhatti - CEO & Lead Instructor"
              referrerPolicy="no-referrer"
              className="w-28 h-28 rounded-md object-cover border-2 border-warm-amber shadow-md"
            />
          </div>
          <div className="md:col-span-5 flex flex-col gap-2">
            <span className="font-label text-label-sm text-warm-amber">CEO &amp; Lead Instructor</span>
            <h2 className="font-headline text-headline-md text-pure-white">Mr Adeel Bhatti</h2>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              Tamam chaar batches ki rozana taleem, nisab aur quality ki zaati nigrani kartay hain. Dakhlay ki rehnumai ke liye seedha rabta karein:{' '}
              <span className="ltr-isolate text-pure-white">+92 309 3534289</span>.
            </p>
          </div>
          <div className="md:col-span-4 flex md:justify-end">
            <Link
              to="/admissions"
              className="min-h-[42px] px-5 rounded-sm bg-warm-amber text-midnight-navy font-label text-label-lg inline-flex items-center"
            >
              Schedule a Visit / Call
            </Link>
          </div>
        </div>

        {/* 4 Batches & 2-Hour Rhythm */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-light-surface border border-light-outline-variant rounded-md p-5">
            <h2 className="font-headline text-headline-sm text-midnight-navy mb-3">Chaar Daily Batches (Mon–Fri)</h2>
            <div className="flex flex-col gap-2.5">
              {BATCHES.map((b, idx) => {
                const tones: StatCardTone[] = ['indigo', 'teal', 'amber', 'blue'];
                return (
                  <ColorfulStatCard
                    key={b.id}
                    label={b.batchNumber === 4 ? 'Is mein 25 min Namaz-e-Maghrib ka waqfa shamil hai' : 'Is mein 25 min Revision block shamil hai'}
                    value={b.label}
                    subtext={<span className="ltr-isolate">{b.displayWindow}</span>}
                    icon={b.groupType === 'girls' ? 'groups' : 'school'}
                    tone={tones[idx % tones.length]}
                    compact
                  />
                );
              })}
            </div>
          </div>

          <div className="bg-light-surface border border-light-outline-variant rounded-xl p-6">
            <h2 className="font-headline text-headline-sm text-midnight-navy mb-4">Daily 2-Hour Class Rhythm (120 Min)</h2>
            <div className="flex flex-col gap-3">
              {standardTimeline.map((block, idx) => (
                <div
                  key={block.code}
                  className="p-4 rounded-lg bg-soft-cream border border-light-outline-variant flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-midnight-navy text-pure-white font-label text-label-sm flex items-center justify-center tabular-nums">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-headline text-title-md text-midnight-navy">
                        {block.code === 'revision' ? 'Revision (Batch 4: Maghrib Prayer)' : block.label}
                      </div>
                    </div>
                  </div>
                  <span className="font-label text-label-md text-light-secondary tabular-nums">
                    {block.durationMinutes} min
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
};
