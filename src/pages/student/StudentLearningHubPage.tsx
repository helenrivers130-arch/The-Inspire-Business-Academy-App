import React, { useEffect, useMemo, useState } from 'react';
import { ColorfulStatCard } from '../../components/ColorfulStatCard';
import { StudentShell } from '../../components/StudentShell';
import { useAcademy } from '../../context/AcademyContext';
import { supabase } from '../../lib/supabase';
import type { AnnouncementItem, LearningResource, LectureArchiveEntry } from '../../types/academy';

type HubTab = 'sources' | 'lectures' | 'notices';
type FilterType = 'all' | LearningResource['resourceType'];
type NoticeCategoryFilter = 'all' | NonNullable<AnnouncementItem['category']>;

export const StudentLearningHubPage: React.FC = () => {
  const {
    activeStudent,
    students,
    session,
    resources,
    lectureArchive,
    announcements,
    attendance,
    toggleLectureWatched,
  } = useAcademy();
  const student = activeStudent ?? students.find((item) => item.id === session?.studentId) ?? null;

  const [hubTab, setHubTab] = useState<HubTab>('sources');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<FilterType>('all');
  const [watchedFilter, setWatchedFilter] = useState<'all' | 'watched' | 'unwatched'>('all');
  const [noticeCategory, setNoticeCategory] = useState<NoticeCategoryFilter>('all');
  const [readNoticeIds, setReadNoticeIds] = useState<string[]>([]);
  const [completedResourceIds, setCompletedResourceIds] = useState<string[]>([]);
  const [lectureActionError, setLectureActionError] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<LearningResource | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadReadReceipts = async () => {
      if (!supabase || session?.role !== 'student' || !session.userId) {
        setReadNoticeIds([]);
        return;
      }
      const { data, error } = await supabase.from('announcement_reads')
        .select('announcement_id')
        .eq('user_id', session.userId);
      if (active && !error) setReadNoticeIds((data ?? []).map((row) => row.announcement_id));
    };
    void loadReadReceipts();
    return () => { active = false; };
  }, [session?.userId, session?.role]);

  useEffect(() => {
    let active = true;
    const loadResourceProgress = async () => {
      if (!supabase || session?.role !== 'student' || !session.userId) {
        setCompletedResourceIds([]);
        return;
      }
      const { data, error } = await supabase.from('resource_progress')
        .select('resource_id,completed_at')
        .eq('user_id', session.userId);
      if (active && !error) setCompletedResourceIds((data ?? []).filter((row) => row.completed_at).map((row) => row.resource_id));
    };
    void loadResourceProgress();
    return () => { active = false; };
  }, [session?.userId, session?.role]);

  const markAnnouncementRead = async (announcementId: string) => {
    if (!supabase || session?.role !== 'student' || !session.userId) return;
    const { error } = await supabase.from('announcement_reads').upsert(
      { announcement_id: announcementId, user_id: session.userId },
      { onConflict: 'announcement_id,user_id', ignoreDuplicates: true }
    );
    if (!error) setReadNoticeIds((prev) => prev.includes(announcementId) ? prev : [...prev, announcementId]);
  };

  const markResourceOpened = async (resourceId: string) => {
    if (!supabase || session?.role !== 'student' || !session.userId) return;
    const now = new Date().toISOString();
    const { error } = await supabase.from('resource_progress').upsert({
      resource_id: resourceId,
      user_id: session.userId,
      opened_at: now,
      completed_at: completedResourceIds.includes(resourceId) ? now : null,
      updated_at: now,
    }, { onConflict: 'resource_id,user_id' });
    if (error) return;
  };

  const markResourceCompleted = async (resourceId: string) => {
    if (!supabase || session?.role !== 'student' || !session.userId) return;
    const now = new Date().toISOString();
    const { error } = await supabase.from('resource_progress').upsert({
      resource_id: resourceId,
      user_id: session.userId,
      opened_at: now,
      completed_at: now,
      updated_at: now,
    }, { onConflict: 'resource_id,user_id' });
    if (!error) setCompletedResourceIds((prev) => prev.includes(resourceId) ? prev : [...prev, resourceId]);
  };

  const visibleResources = useMemo(() => {
    const currentStudent = student;
    if (!currentStudent) return [];
    const q = search.trim().toLowerCase();
    return resources.filter((res) => {
      const inScope = res.batchScope === 'all' || res.batchScope === currentStudent.batchNumber;
      const matchesType = typeFilter === 'all' || res.resourceType === typeFilter;
      const matchesQuery =
        !q ||
        res.title.toLowerCase().includes(q) ||
        res.moduleName.toLowerCase().includes(q) ||
        res.description.toLowerCase().includes(q);
      return inScope && matchesType && matchesQuery;
    });
  }, [resources, student?.batchNumber, search, typeFilter]);

  const visibleLectures = useMemo(() => {
    const currentStudent = student;
    if (!currentStudent) return [];
    const q = search.trim().toLowerCase();
    return lectureArchive.filter((lec) => {
      const inScope = lec.batchScope === 'all' || lec.batchScope === currentStudent.batchNumber;
      const isWatched = lec.watchedByStudentIds.includes(currentStudent.id);
      const matchesWatched =
        watchedFilter === 'all' ||
        (watchedFilter === 'watched' && isWatched) ||
        (watchedFilter === 'unwatched' && !isWatched);
      const matchesQuery =
        !q ||
        lec.title.toLowerCase().includes(q) ||
        lec.moduleCode.toLowerCase().includes(q) ||
        lec.summary.toLowerCase().includes(q);
      return inScope && matchesWatched && matchesQuery;
    });
  }, [lectureArchive, student?.batchNumber, student?.id, search, watchedFilter]);

  const visibleNotices = useMemo(() => {
    const currentStudent = student;
    if (!currentStudent) return [];
    const q = search.trim().toLowerCase();
    return announcements
      .filter((a) => {
        const inScope = a.scope === 'academy' || a.batchNumber === currentStudent.batchNumber;
        const cat = a.category ?? 'General';
        const matchesCat = noticeCategory === 'all' || cat === noticeCategory;
        const matchesQuery = !q || a.title.toLowerCase().includes(q) || a.body.toLowerCase().includes(q);
        return inScope && matchesCat && matchesQuery;
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.publishAt.localeCompare(a.publishAt));
  }, [announcements, student?.batchNumber, noticeCategory, search]);

  const unreadNoticesCount = visibleNotices.filter((n) => !readNoticeIds.includes(n.id)).length;

  const typeLabel = (t: LearningResource['resourceType']) => {
    if (t === 'workbook') return 'Workbook';
    if (t === 'prompt_pack') return 'AI Prompt Pack';
    if (t === 'external_video') return 'External Video Link';
    return 'PDF Guide';
  };

  const typeIcon = (t: LearningResource['resourceType']) => {
    if (t === 'workbook') return 'table_chart';
    if (t === 'prompt_pack') return 'auto_awesome';
    if (t === 'external_video') return 'smart_display';
    return 'picture_as_pdf';
  };

  const handleExportStudyPack = (lecturesToExport: LectureArchiveEntry[]) => {
    const currentStudent = student;
    if (!currentStudent) return;
    const lines = [
      `The Inspire Business Academy — Offline Study Pack`,
      `Student: ${currentStudent.fullName} (${currentStudent.studentCode})`,
      ``,
      ...lecturesToExport.map(
        (l) =>
          `## ${l.title} (${l.date} · ${l.moduleCode})\nInstructor: ${l.instructorName}\nVideo: ${l.externalVideoUrl}\nSummary: ${l.summary}\nKey Takeaways:\n${l.keyTakeaways
            .map((k) => `- ${k}`)
            .join('\n')}\nRevision Prompt: ${l.revisionPrompt}\n`
      ),
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-pack-${currentStudent.studentCode}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!student) {
    return <StudentShell title="Learning Hub" subtitle="Student account required"><div className="rounded-xl border border-light-outline-variant bg-light-surface p-6 text-midnight-navy">Student profile load nahi ho saka. Please sign in again or contact academy administration.</div></StudentShell>;
  }

  return (
    <StudentShell
      title="24/7 Learning Hub, Lecture Archive & Notices"
      subtitle="Study notes, 35-minute lecture catch-ups, AI prompt packs aur academy notices har waqt dastyab"
    >
      <div className="flex flex-col gap-3.5">
        {/* 4 Colorful Hub Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          <ColorfulStatCard
            label="Study Sources"
            value={visibleResources.length}
            subtext="PDFs, workbooks & prompts"
            icon="menu_book"
            tone="indigo"
            onClick={() => setHubTab('sources')}
            compact
          />
          <ColorfulStatCard
            label="Recorded Lectures"
            value={visibleLectures.length}
            subtext="Daily class catch-ups"
            icon="smart_display"
            tone="teal"
            onClick={() => setHubTab('lectures')}
            compact
          />
          <ColorfulStatCard
            label="Watched Lectures"
            value={visibleLectures.filter((l) => l.watchedByStudentIds.includes(student.id)).length}
            subtext="Mukammal dekhay gaye"
            icon="check_circle"
            tone="emerald"
            onClick={() => setHubTab('lectures')}
            compact
          />
          <ColorfulStatCard
            label="Academy Notices"
            value={unreadNoticesCount > 0 ? `${unreadNoticesCount} Naye` : visibleNotices.length}
            subtext="Zaroori elanaat aur updates"
            icon="campaign"
            tone="amber"
            onClick={() => setHubTab('notices')}
            compact
          />
        </div>

        {/* Top Mode Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-2.5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setHubTab('sources')}
              className={`min-h-[36px] px-3.5 rounded-sm font-label text-[12px] transition-colors ${
                hubTab === 'sources'
                  ? 'bg-midnight-navy text-pure-white'
                  : 'bg-light-surface border border-light-outline-variant text-midnight-navy hover:bg-mist'
              }`}
            >
              24/7 Sources Library ({visibleResources.length})
            </button>
            <button
              type="button"
              onClick={() => setHubTab('lectures')}
              className={`min-h-[36px] px-3.5 rounded-sm font-label text-[12px] transition-colors ${
                hubTab === 'lectures'
                  ? 'bg-midnight-navy text-pure-white'
                  : 'bg-light-surface border border-light-outline-variant text-midnight-navy hover:bg-mist'
              }`}
            >
              Daily Lecture Archive ({visibleLectures.length})
            </button>
            <button
              type="button"
              onClick={() => setHubTab('notices')}
              className={`min-h-[36px] px-3.5 rounded-sm font-label text-[12px] transition-colors ${
                hubTab === 'notices'
                  ? 'bg-midnight-navy text-pure-white'
                  : 'bg-light-surface border border-light-outline-variant text-midnight-navy hover:bg-mist'
              }`}
            >
              Announcements &amp; Notices {unreadNoticesCount > 0 ? `(${unreadNoticesCount} Naye)` : ''}
            </button>
          </div>

          {hubTab === 'lectures' && (
            <div className="flex flex-wrap gap-2 no-print">
              <button
                type="button"
                onClick={() => handleExportStudyPack(visibleLectures)}
                className="min-h-[34px] px-3 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-[11.5px] hover:bg-mist"
              >
                Export Study Pack (.md)
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[34px] px-3 rounded-sm bg-light-primary text-light-on-primary font-label text-[11.5px]"
              >
                Print Study Guide
              </button>
            </div>
          )}
        </div>

        {/* Search & Tab-Specific Filters */}
        <section className="bg-light-surface border border-light-outline-variant rounded-md p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
          <div className="flex-1 max-w-md">
            <label htmlFor="hub-search" className="sr-only">
              Search Learning Hub
            </label>
            <input
              id="hub-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Topics, formulas, lectures ya notices talash karein..."
              className="w-full min-h-[38px] rounded-sm border border-light-outline-variant px-3 text-midnight-navy font-body text-[13px]"
            />
          </div>

          {hubTab === 'sources' && (
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: 'All Types' },
                  { id: 'workbook', label: 'Workbooks' },
                  { id: 'prompt_pack', label: 'AI Prompts' },
                  { id: 'pdf', label: 'PDF Guides' },
                  { id: 'external_video', label: 'External Videos' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`min-h-[40px] px-3.5 rounded-lg font-label text-label-sm whitespace-nowrap transition-colors ${
                    typeFilter === tab.id
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-mist border border-light-outline-variant text-midnight-navy hover:bg-soft-cream'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {hubTab === 'lectures' && (
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: 'All Lectures' },
                  { id: 'unwatched', label: 'Unwatched / Catch-Up' },
                  { id: 'watched', label: 'Watched' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWatchedFilter(tab.id)}
                  className={`min-h-[40px] px-3.5 rounded-lg font-label text-label-sm whitespace-nowrap transition-colors ${
                    watchedFilter === tab.id
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-mist border border-light-outline-variant text-midnight-navy hover:bg-soft-cream'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {hubTab === 'notices' && (
            <div className="flex flex-wrap gap-2">
              {(['all', 'General', 'Holidays', 'Schedule', 'Tests/Events'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNoticeCategory(cat)}
                  className={`min-h-[40px] px-3.5 rounded-lg font-label text-label-sm whitespace-nowrap transition-colors ${
                    noticeCategory === cat
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-mist border border-light-outline-variant text-midnight-navy hover:bg-soft-cream'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* TAB 1: SOURCES */}
        {hubTab === 'sources' && (
          <>
            {visibleResources.length === 0 ? (
              <div className="bg-light-surface border border-light-outline-variant rounded-xl p-8 text-center">
                <p className="font-headline text-title-md text-midnight-navy">No matching resources found</p>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  Try clearing your search or switching back to All Types.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {visibleResources.map((res) => (
                  <article
                    key={res.id}
                    className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary">
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            {typeIcon(res.resourceType)}
                          </span>
                          <span>{typeLabel(res.resourceType)}</span>
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                          {res.publishedAt}
                        </span>
                      </div>

                      <h2 className="font-headline text-title-md text-midnight-navy">{res.title}</h2>
                      <div className="font-label text-label-sm text-inspire-teal">{res.moduleName}</div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{res.description}</p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-light-outline-variant">
                      <button
                        type="button"
                        onClick={() => { setPreviewItem(res); void markResourceOpened(res.id); }}
                        className="min-h-[40px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm flex-1 hover:bg-midnight-navy transition-colors"
                      >
                        View Notes
                      </button>
                      {res.resourceType === 'prompt_pack' && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(res.description).catch(() => undefined);
                            setCopiedId(res.id);
                          }}
                          className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant font-label text-label-sm text-midnight-navy hover:bg-mist"
                        >
                          {copiedId === res.id ? 'Copied' : 'Copy'}
                        </button>
                      )}
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3.5 rounded-lg border border-light-outline-variant text-midnight-navy font-label text-label-sm inline-flex items-center gap-1 hover:bg-mist whitespace-nowrap"
                      >
                        <span>Open Link</span>
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">open_in_new</span>
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* TAB 2: DAILY LECTURE ARCHIVE */}
        {hubTab === 'lectures' && (
          <div className="flex flex-col gap-4">
        {lectureActionError && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
            {lectureActionError}
            <button type="button" onClick={() => setLectureActionError(null)} className="ml-3 underline">Dismiss</button>
          </div>
        )}
            {visibleLectures.length === 0 ? (
              <div className="bg-light-surface border border-light-outline-variant rounded-xl p-8 text-center">
                <p className="font-headline text-title-md text-midnight-navy">No matching lecture archive entries</p>
              </div>
            ) : (
              visibleLectures.map((lec) => {
                const isWatched = lec.watchedByStudentIds.includes(student.id);
                const missedDayAtt = attendance.find(
                  (a) => a.studentId === student.id && a.date === lec.date && (a.status === 'absent' || a.status === 'leave')
                );
                return (
                  <article
                    key={lec.id}
                    className="bg-light-surface border border-light-outline-variant rounded-xl p-6 flex flex-col gap-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-label text-label-sm text-light-primary tabular-nums">
                            {lec.date} · {lec.moduleCode}
                          </span>
                          {missedDayAtt && (
                            <span className="px-2.5 py-0.5 rounded bg-soft-cream border border-warm-amber text-midnight-navy font-label text-[11px]">
                              Absence Catch-Up Recommended
                            </span>
                          )}
                          <span
                            className={`px-2.5 py-0.5 rounded font-label text-[11px] ${
                              isWatched ? 'bg-success-soft text-success' : 'bg-mist text-light-on-surface-variant'
                            }`}
                          >
                            {isWatched ? 'Watched' : 'Pending Review'}
                          </span>
                        </div>
                        <h2 className="font-headline text-title-lg text-midnight-navy mt-1">{lec.title}</h2>
                        <div className="font-body text-body-sm text-light-on-surface-variant">
                          Instructor: {lec.instructorName}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 no-print">
                        <a
                          href={lec.externalVideoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] px-4 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm inline-flex items-center gap-1.5 hover:bg-midnight-navy"
                        >
                          <span className="material-symbols-outlined text-[18px]">smart_display</span>
                          <span>Watch External Video</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => { void toggleLectureWatched(lec.id, student.id).catch((error) => setLectureActionError(error instanceof Error ? error.message : 'Lecture receipt save nahi hua.')); }}
                          className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant font-label text-label-sm text-midnight-navy hover:bg-mist"
                        >
                          {isWatched ? 'Mark Unwatched' : 'Mark as Watched'}
                        </button>
                      </div>
                    </div>

                    <p className="font-body text-body-md text-midnight-navy">{lec.summary}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-mist border border-light-outline-variant">
                        <div className="font-label text-label-sm text-midnight-navy mb-1.5">Key Takeaways</div>
                        <ul className="font-body text-body-sm text-light-on-surface-variant flex flex-col gap-1">
                          {lec.keyTakeaways.map((kt, idx) => (
                            <li key={idx}>• {kt}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-4 rounded-lg bg-soft-cream border border-light-outline-variant">
                        <div className="font-label text-label-sm text-midnight-navy mb-1.5">
                          Revision &amp; Next-Day Prep Prompt
                        </div>
                        <p className="font-body text-body-sm text-midnight-navy">{lec.revisionPrompt}</p>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: ANNOUNCEMENTS & NOTICES */}
        {hubTab === 'notices' && (
          <div className="flex flex-col gap-4">
            {visibleNotices.map((ann) => {
              const isRead = readNoticeIds.includes(ann.id);
              return (
                <article
                  key={ann.id}
                  className={`p-5 rounded-xl border flex flex-wrap items-start justify-between gap-4 ${
                    ann.pinned ? 'bg-soft-cream border-warm-amber' : 'bg-light-surface border-light-outline-variant'
                  }`}
                >
                  <div className="flex flex-col gap-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {ann.pinned && (
                        <span className="px-2 py-0.5 rounded bg-warm-amber text-midnight-navy font-label text-[11px]">
                          PINNED PRIORITY
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-mist text-midnight-navy font-label text-[11px]">
                        {ann.category ?? 'General'}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                        {ann.publishAt} · {ann.scope === 'academy' ? 'All Batches' : `Batch ${ann.batchNumber}`}
                      </span>
                    </div>
                    <h2 className="font-headline text-title-md text-midnight-navy">{ann.title}</h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{ann.body}</p>
                  </div>

                  {!isRead && (
                    <button
                      type="button"
                      onClick={() => void markAnnouncementRead(ann.id)}
                      className="min-h-[38px] px-3.5 rounded-lg border border-light-outline-variant font-label text-label-sm text-midnight-navy hover:bg-mist"
                    >
                      Mark Read
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Resource Preview Drawer/Modal */}
        {previewItem && (
          <div className="fixed inset-0 z-50 bg-midnight-navy/60 flex items-center justify-center p-4">
            <div className="bg-light-surface border border-light-outline-variant rounded-xl max-w-lg w-full p-6 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-label text-label-sm text-inspire-teal">{previewItem.moduleName}</span>
                  <h3 className="font-headline text-title-lg text-midnight-navy mt-1">{previewItem.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="min-h-[36px] px-3 rounded border border-light-outline-variant font-label text-label-sm"
                >
                  Close
                </button>
              </div>
              <p className="font-body text-body-md text-midnight-navy">{previewItem.description}</p>
              <div className="p-4 rounded-lg bg-mist border border-light-outline-variant font-body text-body-sm text-light-on-surface-variant">
                Available 24/7 for enrolled All-in-One students. Use your academy workbook checklists during Revision and Home Practice.
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {completedResourceIds.includes(previewItem.id) ? 'Completed' : 'Progress not completed'}
                </span>
                {!completedResourceIds.includes(previewItem.id) && (
                  <button
                    type="button"
                    onClick={() => void markResourceCompleted(previewItem.id)}
                    className="min-h-[38px] px-3.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm"
                  >
                    Mark Complete
                  </button>
                )}
              </div>
              <div className="flex justify-end gap-3">
                <a
                  href={previewItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md inline-flex items-center gap-2"
                >
                  <span>Open External Resource</span>
                  <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
};
