import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ColorfulStatCard, TOP_BAR_GRADIENTS, type StatCardTone } from '../../components/ColorfulStatCard';
import { PublicShell } from '../../components/PublicShell';
import { SpotlightHonorShowcase } from '../../components/SpotlightHonorShowcase';
import { useAcademy } from '../../context/AcademyContext';
import { ACADEMY_ASSETS } from '../../lib/assets';
import { BATCHES } from '../../lib/domain';
import {
  evaluateStudentCompositeMetrics,
  resolveHomeSpotlights,
} from '../../lib/intelligence';

export const HomePage: React.FC = () => {
  const {
    t,
    language,
    students,
    attendance,
    typingSessions,
    testAttempts,
    diaryEntries,
    holidays,
    wpmConfig,
    spotlightOverride,
    hallOfFame,
  } = useAcademy();
  const [showEmptySpotlight, setShowEmptySpotlight] = useState(false);
  const [showHallOfFame, setShowHallOfFame] = useState(false);

  const activeStudents = students.filter((s) => s.status === 'active');
  const scoredStudents = activeStudents
    .map((s) => {
      const metrics = evaluateStudentCompositeMetrics({
        student: s,
        attendance,
        typingSessions,
        testAttempts,
        diaryEntries,
        holidays,
        wpmConfig,
      });
      return { student: s, metrics };
    })
    .sort((a, b) => b.metrics.compositeScore - a.metrics.compositeScore);

  const { weekWinners, monthWinners } = resolveHomeSpotlights({
    scoredStudents,
    spotlightOverride,
  });

  return (
    <PublicShell>
      {/* Hero Section */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-12 sm:pb-16">
        <div className="bg-midnight-navy rounded-2xl p-6 sm:p-10 lg:p-12 text-pure-white grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center overflow-hidden">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-dark-surface-container text-warm-amber">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">verified</span>
              <span className="font-label text-label-md">{t('heroBadge')}</span>
            </div>

            <h1
              className={`font-display text-pure-white text-balance ${
                language === 'ur'
                  ? 'font-urdu text-[30px] sm:text-[42px] leading-[1.9]'
                  : 'text-display-lg-mobile sm:text-display-lg'
              }`}
            >
              {t('heroTitle')}
            </h1>

            <p
              className={`text-dark-on-surface-variant max-w-prose ${
                language === 'ur' ? 'font-urdu text-[17px] leading-[2]' : 'font-body text-body-lg'
              }`}
            >
              {t('heroSub')}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/programs/all-in-one"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded bg-warm-amber text-midnight-navy font-label text-label-lg hover:bg-pure-white transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">auto_stories</span>
                <span>{t('exploreProgram')}</span>
              </Link>
              <Link
                to="/typing"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded border border-dark-outline-variant bg-dark-surface-container-low text-pure-white font-label text-label-lg hover:bg-dark-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">keyboard</span>
                <span>{t('tryFreeTyping')}</span>
              </Link>
            </div>
          </div>

        <div className="lg:col-span-5 relative">
            <div className="rounded-xl overflow-hidden border border-dark-outline-variant bg-dark-surface-container-low">
              <img
                src={ACADEMY_ASSETS.heroLab}
                alt="Student practicing digital skills in The Inspire Business Academy computer lab"
                referrerPolicy="no-referrer"
                className="w-full h-[260px] sm:h-[360px] object-cover"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="bg-dark-surface-container rounded-md p-3.5 border border-dark-outline-variant flex items-center gap-3">
                <span className="material-symbols-outlined text-inspire-teal text-[22px]" aria-hidden="true">brush</span>
                <div className="flex flex-col">
                  <span className="font-label text-label-md text-pure-white">Design &amp; Video</span>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">Rozana lab mashq</span>
                </div>
              </div>
              <div className="bg-dark-surface-container rounded-md p-3.5 border border-dark-outline-variant flex items-center gap-3">
                <span className="material-symbols-outlined text-warm-amber text-[22px]" aria-hidden="true">code</span>
                <div className="flex flex-col">
                  <span className="font-label text-label-md text-pure-white">Web, AI &amp; Apps</span>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">10-in-1 track</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Colorful Gradient Trust Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-6">
          {(
            [
              { icon: 'laptop_mac', label: t('trustPractical'), value: '100% Lab', desc: t('trustPracticalDesc'), tone: 'indigo' },
              { icon: 'school', label: t('trustGuided'), value: '4 Batches', desc: t('trustGuidedDesc'), tone: 'teal' },
              { icon: 'keyboard', label: t('trustTyping'), value: 'EN · UR', desc: t('trustTypingDesc'), tone: 'amber' },
              { icon: 'trending_up', label: t('trustProgress'), value: '10-in-1', desc: t('trustProgressDesc'), tone: 'blue' },
            ] as { icon: string; label: string; value: string; desc: string; tone: StatCardTone }[]
          ).map((item) => (
            <ColorfulStatCard
              key={item.label}
              label={item.label}
              value={item.value}
              subtext={item.desc}
              icon={item.icon}
              tone={item.tone}
            />
          ))}
        </div>
      </section>

      {/* Spotlights Section */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-headline text-headline-md sm:text-headline-lg text-midnight-navy">
              {t('spotlightsTitle')}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">{t('spotlightsSub')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowHallOfFame(true)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-sm bg-midnight-navy text-pure-white font-label text-label-md hover:bg-light-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">emoji_events</span>
              <span>Hall of Fame Archive</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEmptySpotlight((v) => !v)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-sm border border-light-outline-variant bg-light-surface text-midnight-navy font-label text-label-md hover:bg-light-surface-container transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">visibility</span>
              <span>{showEmptySpotlight ? 'Show Live Spotlights' : 'Preview Empty State'}</span>
            </button>
          </div>
        </div>

        <SpotlightHonorShowcase
          weekWinners={weekWinners}
          monthWinners={monthWinners}
          weekNote={spotlightOverride?.weekNote}
          monthNote={spotlightOverride?.monthNote}
          showEmptySpotlight={showEmptySpotlight}
        />

        {/* Hall of Fame Modal */}
        {showHallOfFame && (
          <div className="fixed inset-0 z-50 bg-midnight-navy/60 flex items-center justify-center p-4">
            <div className="bg-light-surface border border-light-outline-variant rounded-md max-w-2xl w-full p-6 flex flex-col gap-4 max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
                <div>
                  <h3 className="font-headline text-title-lg text-midnight-navy">Hall of Fame Archive</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Pichlay hafton aur mahinon ke kamyab students
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHallOfFame(false)}
                  className="w-9 h-9 rounded-full bg-mist flex items-center justify-center text-midnight-navy font-bold hover:bg-light-outline-variant"
                >
                  ✕
                </button>
              </div>

              <div className="flex flex-col gap-3">
                {hallOfFame.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant py-4 text-center">
                    Abhi tak koi Hall of Fame record shamil nahi hua.
                  </p>
                ) : (
                  hallOfFame.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-4 rounded bg-mist border border-light-outline-variant flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-sm text-light-primary uppercase">
                          {entry.cycleType} • {entry.cycleLabel}
                        </span>
                        <span className="font-label text-label-sm text-inspire-teal tabular-nums">
                          Score: {entry.compositeScore}%
                        </span>
                      </div>
                      <div className="font-headline text-title-md text-midnight-navy">
                        {entry.studentName} <span className="text-light-on-surface-variant text-body-sm">({entry.batchLabel})</span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{entry.highlightSummary}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Curriculum Preview */}
      <section className="bg-mist border-y border-light-outline-variant py-12 sm:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-headline text-headline-md sm:text-headline-lg text-midnight-navy">
                {t('curriculumTitle')}
              </h2>
              <p className="font-body text-body-md text-midnight-navy mt-1 max-w-2xl">{t('curriculumSub')}</p>
            </div>
            <Link
              to="/programs/all-in-one"
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:text-midnight-navy"
            >
              <span>{t('viewSyllabus')}</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {[
              {
                img: ACADEMY_ASSETS.officeTrack,
                alt: 'MS Office and Computer Basics workspace',
                title: 'Office & Basics',
                desc: 'Computer Basics aur mukammal MS Office (Word, Excel, PowerPoint) rozmarra daftar ke kaamon ke liye.',
                bar: TOP_BAR_GRADIENTS.blue,
              },
              {
                img: ACADEMY_ASSETS.creativeTrack,
                alt: 'Graphic Design and Video Editing studio',
                title: 'Design, Video & Social',
                desc: 'Graphic Design, Video Editing, YouTube channel growth aur Facebook page management.',
                bar: TOP_BAR_GRADIENTS.amber,
              },
              {
                img: ACADEMY_ASSETS.webAiTrack,
                alt: 'Web Development, AI Websites, and Android Apps',
                title: 'Web, AI & Android Apps',
                desc: 'Jadeed Web Development, AI Website Development aur Android App banana practical projects ke sath.',
                bar: TOP_BAR_GRADIENTS.indigo,
              },
              {
                img: ACADEMY_ASSETS.typingTrack,
                alt: 'Bilingual English and Urdu keyboard setup',
                title: 'Bilingual Typing',
                desc: 'Rozana English QWERTY aur Urdu Phonetic typing ki speed aur accuracy ki live mashq.',
                bar: TOP_BAR_GRADIENTS.teal,
              },
            ].map((card) => (
              <article
                key={card.title}
                className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col group"
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${card.bar}`} />
                <div className="overflow-hidden h-44 bg-soft-cream">
                  <img
                    src={card.img}
                    alt={card.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />
                </div>
                <div className="p-4 flex flex-col gap-1.5 flex-1">
                  <h3 className="font-headline text-title-md text-midnight-navy">{card.title}</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{card.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Batches & Free Typing CTA */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-md p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-headline text-headline-md text-midnight-navy">Chaar Alag Daily Batches</h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Larkiyon aur larkon ke liye alag timings — Peer se Juma (PKT), rozana 2 ghantay ki class.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
              {BATCHES.map((b, idx) => {
                const tones: StatCardTone[] = ['indigo', 'teal', 'amber', 'blue'];
                return (
                  <ColorfulStatCard
                    key={b.id}
                    label={b.groupType === 'girls' ? 'Girls Batch' : 'Boys Batch'}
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
          <div className="flex flex-wrap gap-3">
            <Link
              to="/admissions"
              className="min-h-[42px] px-5 rounded-sm bg-light-primary text-light-on-primary font-label text-label-lg inline-flex items-center justify-center hover:bg-midnight-navy transition-colors"
            >
              Submit Admission Inquiry
            </Link>
            <Link
              to="/about"
              className="min-h-[42px] px-5 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-label-lg inline-flex items-center justify-center hover:bg-mist transition-colors"
            >
              About Academy
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 bg-midnight-navy text-pure-white rounded-md p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-3">
            <span className="font-label text-label-sm text-warm-amber">Kisi Account ki Zaroorat Nahi</span>
            <h2 className="font-headline text-headline-md text-pure-white">{t('freeTypingCtaTitle')}</h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">{t('freeTypingCtaSub')}</p>
          </div>
          <Link
            to="/typing"
            className="min-h-[46px] px-6 rounded-sm bg-warm-amber text-midnight-navy font-label text-label-lg inline-flex items-center justify-center gap-2 hover:bg-pure-white transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">keyboard</span>
            <span>Open Free Typing Practice</span>
          </Link>
        </div>
      </section>
    </PublicShell>
  );
};
