import React, { useMemo, useRef, useState } from 'react';
import { PortfolioEditorModal } from '../../components/PortfolioEditorModal';
import { PortfolioLightboxModal } from '../../components/PortfolioLightboxModal';
import { PrintableBadgeModal } from '../../components/PrintableBadgeModal';
import { PrintableCertificateModal } from '../../components/PrintableCertificateModal';
import { StudentShell } from '../../components/StudentShell';
import { useAcademy } from '../../context/AcademyContext';
import { ACADEMY_ASSETS } from '../../lib/assets';
import { BATCHES, validatePortfolioImageFile } from '../../lib/domain';
import {
  evaluateMasteryTierAndRoles,
  evaluateStudentCompositeMetrics,
} from '../../lib/intelligence';
import {
  CATEGORY_ACCENT,
  COVER_PRESETS,
  PORTFOLIO_CATEGORIES,
  inferMediaType,
  inferProjectCategory,
  parseVideoPreview,
} from '../../lib/mediaPreview';
import type { PortfolioCategory, PortfolioProject } from '../../types/academy';

type ActiveTab = 'portfolio' | 'awards' | 'details';
type MediaFilter = 'all' | 'photo' | 'video' | 'link';
type VisibilityFilter = 'all' | 'public' | 'private';
type SortOption = 'newest' | 'az';
type AwardsFilter = 'all' | 'certificates' | 'badges';

interface ProjectCardProps {
  project: PortfolioProject;
  viewMode: 'grid' | 'list';
  onPreview: (p: PortfolioProject) => void;
  onEdit: (p: PortfolioProject) => void;
  onToggleVisibility: (p: PortfolioProject) => void;
  onDelete: (id: string) => void;
}

const PortfolioCard: React.FC<ProjectCardProps> = ({
  project,
  viewMode,
  onPreview,
  onEdit,
  onToggleVisibility,
  onDelete,
}) => {
  const [thumbFailed, setThumbFailed] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const category = inferProjectCategory(project);
  const mediaType = inferMediaType(project);
  const accent = CATEGORY_ACCENT[category];
  const video = parseVideoPreview(project.externalVideoUrl);
  const isVideo = mediaType === 'video' || Boolean(project.externalVideoUrl?.trim());
  const displayThumb = thumbFailed
    ? project.imageUrl
    : (isVideo && video.thumbUrl) || project.imageUrl;

  const mediaIcon = isVideo ? 'play_circle' : mediaType === 'link' ? 'language' : 'image';
  const mediaLabel = isVideo ? 'Video' : mediaType === 'link' ? 'Link' : 'Photo';

  if (viewMode === 'list') {
    return (
      <article className="group bg-light-surface border border-light-outline-variant rounded-md overflow-hidden hover:shadow-md transition-all flex flex-col sm:flex-row">
        <div
          className={`h-1 sm:h-auto sm:w-1.5 bg-gradient-to-r sm:bg-gradient-to-b ${accent.gradient} shrink-0`}
        />
        <button
          type="button"
          onClick={() => onPreview(project)}
          className="relative w-full sm:w-52 shrink-0 aspect-[16/10] sm:aspect-auto sm:min-h-[132px] bg-midnight-navy overflow-hidden text-left"
        >
          <img
            src={displayThumb}
            alt={project.title}
            referrerPolicy="no-referrer"
            onError={() => setThumbFailed(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          {isVideo && (
            <span className="absolute inset-0 bg-[#0B1224]/30 flex items-center justify-center">
              <span className="w-11 h-11 rounded-full bg-pure-white/90 text-midnight-navy flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-[24px]">play_arrow</span>
              </span>
            </span>
          )}
        </button>

        <div className="p-3.5 sm:p-4 flex flex-col gap-2 flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 font-label text-[11.5px] text-light-on-surface-variant min-w-0">
              <span className={`w-2 h-2 rounded-full ${accent.dot} shrink-0`} />
              <span className={`font-semibold ${accent.text} truncate`}>{category}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 shrink-0">
                <span className="material-symbols-outlined text-[13px]">{mediaIcon}</span>
                {mediaLabel}
              </span>
              {project.createdAt && (
                <>
                  <span className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline tabular-nums">{project.createdAt}</span>
                </>
              )}
            </div>
            <span
              className={`font-label text-[11px] font-semibold shrink-0 ${
                project.visibility === 'public' ? 'text-inspire-teal' : 'text-light-on-surface-variant'
              }`}
            >
              {project.visibility === 'public' ? 'Public' : 'Private'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onPreview(project)}
            className="text-left font-headline text-[16px] font-bold text-midnight-navy hover:text-light-primary transition-colors line-clamp-1"
          >
            {project.title}
          </button>

          <p className="font-body text-[12.5px] text-light-on-surface-variant line-clamp-2 leading-relaxed">
            {project.description}
          </p>

          <div className="mt-auto pt-2 border-t border-light-outline-variant/60 flex items-center justify-between gap-2 flex-wrap">
            <span className="font-body text-[11.5px] text-light-on-surface-variant truncate max-w-[260px]">
              {project.skills.join(' · ')}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onPreview(project)}
                className="min-h-[34px] px-2.5 rounded-sm bg-midnight-navy text-pure-white font-label text-[11.5px] inline-flex items-center gap-1 hover:bg-light-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]">
                  {isVideo ? 'play_arrow' : 'zoom_in'}
                </span>
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={() => onEdit(project)}
                aria-label="Edit Project"
                className="w-9 h-9 rounded-sm bg-mist text-midnight-navy hover:bg-light-outline-variant/60 inline-flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]">edit</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleVisibility(project)}
                aria-label={project.visibility === 'public' ? 'Make Private' : 'Make Public'}
                className="w-9 h-9 rounded-sm bg-mist text-midnight-navy hover:bg-light-outline-variant/60 inline-flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]">
                  {project.visibility === 'public' ? 'visibility' : 'visibility_off'}
                </span>
              </button>
              {!confirmingDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  aria-label="Delete Project"
                  className="w-9 h-9 rounded-sm bg-danger/8 text-danger hover:bg-danger hover:text-pure-white inline-flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-[17px]">delete</span>
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDelete(project.id)}
                    className="min-h-[34px] px-2 rounded-sm bg-danger text-pure-white font-label text-[11px]"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="min-h-[34px] px-2 rounded-sm bg-mist text-midnight-navy font-label text-[11px]"
                  >
                    No
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group bg-light-surface border border-light-outline-variant rounded-md overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col">
      {/* Thin top category color bar */}
      <div className={`h-1 w-full bg-gradient-to-r ${accent.gradient}`} />

      {/* Preview Stage */}
      <button
        type="button"
        onClick={() => onPreview(project)}
        className="relative aspect-[16/10] w-full overflow-hidden bg-midnight-navy text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-inspire-teal"
      >
        <img
          src={displayThumb}
          alt={project.title}
          referrerPolicy="no-referrer"
          onError={() => setThumbFailed(true)}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1224]/70 via-[#0B1224]/10 to-transparent" />

        {/* Video play button overlay */}
        {isVideo && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-12 h-12 rounded-full bg-pure-white/92 text-midnight-navy flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[28px]">play_arrow</span>
            </span>
          </span>
        )}

        {/* Bottom stage text indicator */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-pure-white text-[11px] font-label">
          <span className="inline-flex items-center gap-1 bg-[#0B1224]/60 backdrop-blur-xs px-2 py-0.5 rounded-full">
            <span className="material-symbols-outlined text-[13px]">{mediaIcon}</span>
            <span>{mediaLabel}</span>
          </span>
          <span className="bg-[#0B1224]/60 backdrop-blur-xs px-2 py-0.5 rounded-full opacity-95 inline-flex items-center gap-1">
            <span className="material-symbols-outlined text-[13px]">
              {isVideo ? 'smart_display' : 'open_in_full'}
            </span>
            <span>Preview</span>
          </span>
        </div>
      </button>

      {/* Content */}
      <div className="p-3.5 sm:p-4 flex flex-col gap-2 flex-1">
        <div className="flex items-center justify-between gap-2 text-[11.5px] font-label">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${accent.text} truncate`}>
            <span className={`w-2 h-2 rounded-full ${accent.dot} shrink-0`} />
            <span className="truncate">{category}</span>
          </span>
          <span
            className={`shrink-0 ${
              project.visibility === 'public' ? 'text-inspire-teal font-semibold' : 'text-light-on-surface-variant'
            }`}
          >
            {project.visibility === 'public' ? 'Public' : 'Private'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onPreview(project)}
          className="text-left font-headline text-[15.5px] leading-snug font-bold text-midnight-navy hover:text-light-primary transition-colors line-clamp-1"
        >
          {project.title}
        </button>

        <p className="font-body text-[12.5px] leading-relaxed text-light-on-surface-variant line-clamp-2">
          {project.description}
        </p>

        <div className="font-body text-[11.5px] text-light-on-surface-variant truncate">
          {project.skills.join(' · ')}
          {project.createdAt ? ` · ${project.createdAt}` : ''}
        </div>

        {/* Action Row */}
        <div className="mt-auto pt-2.5 border-t border-light-outline-variant/70 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onPreview(project)}
            className={`min-h-[36px] px-3 rounded-sm ${accent.bg} ${accent.text} font-label text-[11.5px] font-semibold inline-flex items-center gap-1 hover:brightness-95 transition-all`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {isVideo ? 'play_arrow' : 'visibility'}
            </span>
            <span>{isVideo ? 'Watch' : 'Preview'}</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(project)}
              aria-label="Edit Project"
              title="Edit Project"
              className="w-9 h-9 rounded-sm bg-mist text-midnight-navy hover:bg-light-outline-variant/60 inline-flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">edit</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleVisibility(project)}
              aria-label={project.visibility === 'public' ? 'Make Private' : 'Make Public'}
              title={project.visibility === 'public' ? 'Make Private' : 'Make Public'}
              className="w-9 h-9 rounded-sm bg-mist text-midnight-navy hover:bg-light-outline-variant/60 inline-flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">
                {project.visibility === 'public' ? 'visibility' : 'visibility_off'}
              </span>
            </button>
            {!confirmingDelete ? (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                aria-label="Delete Project"
                title="Delete Project"
                className="w-9 h-9 rounded-sm bg-danger/8 text-danger hover:bg-danger hover:text-pure-white inline-flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">delete</span>
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onDelete(project.id)}
                  className="min-h-[34px] px-2 rounded-sm bg-danger text-pure-white font-label text-[11px]"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="min-h-[34px] px-2 rounded-sm bg-mist text-midnight-navy font-label text-[11px]"
                >
                  No
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

export const StudentProfilePage: React.FC = () => {
  const {
    activeStudent,
    students,
    attendance,
    typingSessions,
    testAttempts,
    diaryEntries,
    holidays,
    wpmConfig,
    portfolioProjects,
    studentBadges,
    certificates,
    addPortfolioProject,
    updatePortfolioProject,
    deletePortfolioProject,
    toggleStudentShowcaseConsent,
    updateStudentProfileMedia,
  } = useAcademy();

  const student = activeStudent ?? students[0];
  const batch = BATCHES.find((b) => b.batchNumber === student.batchNumber) ?? BATCHES[0];

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('portfolio');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | PortfolioCategory>('All');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [awardsSearch, setAwardsSearch] = useState('');
  const [awardsFilter, setAwardsFilter] = useState<AwardsFilter>('all');

  const [toastMsg, setToastMsg] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [bioEditorOpen, setBioEditorOpen] = useState(false);
  const [draftHeadline, setDraftHeadline] = useState(
    student.headline || `${student.courseTrack || 'Digital Skills'} Learner · Sadiqabad`
  );
  const [draftBio, setDraftBio] = useState(
    student.bio ||
      'Main The Inspire Business Academy mein practical digital skills, web design aur business tools seekh rahi/raha hoon.'
  );

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);
  const [lightboxProject, setLightboxProject] = useState<PortfolioProject | null>(null);

  const [profileBadgeToPrint, setProfileBadgeToPrint] = useState<{
    title: string;
    description: string;
    issuedAt?: string;
    accent?: 'gold' | 'teal' | 'indigo';
  } | null>(null);
  const [profileCertToPrint, setProfileCertToPrint] = useState<{
    title: string;
    certNumber?: string;
    nonce?: string;
    metrics?: string;
    issuedAt?: string;
  } | null>(null);

  const showToast = (text: string, tone: 'success' | 'error' = 'success') => {
    setToastMsg({ text, tone });
    window.setTimeout(() => {
      setToastMsg((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  };

  // Live composite evaluation for the 4th colorful stat card
  const evalMetrics = useMemo(
    () =>
      evaluateStudentCompositeMetrics({
        student,
        attendance,
        typingSessions,
        testAttempts,
        diaryEntries,
        holidays,
        wpmConfig,
      }),
    [student, attendance, typingSessions, testAttempts, diaryEntries, holidays, wpmConfig]
  );
  const mastery = useMemo(() => evaluateMasteryTierAndRoles(evalMetrics), [evalMetrics]);

  const myProjects = useMemo(
    () => portfolioProjects.filter((p) => p.studentId === student.id),
    [portfolioProjects, student.id]
  );
  const myBadges = useMemo(
    () => studentBadges.filter((b) => b.studentId === student.id),
    [studentBadges, student.id]
  );
  const myCerts = useMemo(
    () => certificates.filter((c) => c.studentId === student.id && c.status === 'valid'),
    [certificates, student.id]
  );

  // Portfolio filtering & sorting
  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = myProjects.filter((proj) => {
      const cat = inferProjectCategory(proj);
      const med = inferMediaType(proj);
      if (categoryFilter !== 'All' && cat !== categoryFilter) return false;
      if (mediaFilter !== 'all' && med !== mediaFilter) return false;
      if (visibilityFilter !== 'all' && proj.visibility !== visibilityFilter) return false;
      if (q) {
        const hay = `${proj.title} ${proj.description} ${proj.skills.join(' ')} ${cat}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'az') return a.title.localeCompare(b.title);
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }, [myProjects, searchQuery, categoryFilter, mediaFilter, visibilityFilter, sortBy]);

  // Awards filtering
  const filteredCerts = useMemo(() => {
    if (awardsFilter === 'badges') return [];
    const q = awardsSearch.trim().toLowerCase();
    if (!q) return myCerts;
    return myCerts.filter((c) =>
      `${c.credentialTitle} ${c.certificateNumber} ${c.metricsSummary || ''}`.toLowerCase().includes(q)
    );
  }, [myCerts, awardsFilter, awardsSearch]);

  const filteredBadges = useMemo(() => {
    if (awardsFilter === 'certificates') return [];
    const q = awardsSearch.trim().toLowerCase();
    if (!q) return myBadges;
    return myBadges.filter((b) =>
      `${b.title} ${b.description}`.toLowerCase().includes(q)
    );
  }, [myBadges, awardsFilter, awardsSearch]);

  // Portfolio summary counts
  const publicCount = myProjects.filter((p) => p.visibility === 'public').length;
  const videoCount = myProjects.filter(
    (p) => inferMediaType(p) === 'video' || Boolean(p.externalVideoUrl?.trim())
  ).length;
  const photoCount = myProjects.filter((p) => inferMediaType(p) === 'photo').length;

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    categoryFilter !== 'All' ||
    mediaFilter !== 'all' ||
    visibilityFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All');
    setMediaFilter('all');
    setVisibilityFilter('all');
    setSortBy('newest');
  };

  // Profile media upload handlers
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = validatePortfolioImageFile(file.size, file.type);
    if (!check.valid) {
      showToast(check.reason || 'Sirf JPG, PNG ya WebP (max 5 MB) upload karein.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateStudentProfileMedia(student.id, { photoUrl: reader.result });
        showToast('Aap ki Profile Photo update ho gayi.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = validatePortfolioImageFile(file.size, file.type);
    if (!check.valid) {
      showToast(check.reason || 'Sirf JPG, PNG ya WebP (max 5 MB) upload karein.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateStudentProfileMedia(student.id, { coverPhotoUrl: reader.result });
        setCoverPickerOpen(false);
        showToast('Aap ki Cover Photo update ho gayi.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBio = (e: React.FormEvent) => {
    e.preventDefault();
    updateStudentProfileMedia(student.id, {
      headline: draftHeadline.trim() || undefined,
      bio: draftBio.trim() || undefined,
    });
    setBioEditorOpen(false);
    showToast('Profile Headline aur Bio save ho gaye.');
  };

  const handleSaveProject = (payload: {
    id?: string;
    title: string;
    description: string;
    skills: string[];
    category: PortfolioCategory;
    mediaType: 'photo' | 'video' | 'link';
    imageUrl: string;
    liveUrl?: string;
    externalVideoUrl?: string;
    visibility: 'private' | 'public';
  }) => {
    if (payload.id) {
      updatePortfolioProject(payload.id, {
        title: payload.title,
        description: payload.description,
        skills: payload.skills,
        category: payload.category,
        mediaType: payload.mediaType,
        imageUrl: payload.imageUrl,
        liveUrl: payload.liveUrl,
        externalVideoUrl: payload.externalVideoUrl,
        visibility: payload.visibility,
      });
      if (lightboxProject?.id === payload.id) {
        setLightboxProject({
          ...lightboxProject,
          ...payload,
          id: payload.id,
        });
      }
      showToast('Project kamiyabi se update ho gaya.');
    } else {
      addPortfolioProject({
        studentId: student.id,
        title: payload.title,
        description: payload.description,
        skills: payload.skills,
        category: payload.category,
        mediaType: payload.mediaType,
        imageUrl: payload.imageUrl,
        liveUrl: payload.liveUrl,
        externalVideoUrl: payload.externalVideoUrl,
        visibility: payload.visibility,
      });
      showToast('Naya project aap ke portfolio mein shamil ho gaya.');
    }
    setEditorOpen(false);
    setEditingProject(null);
  };

  const handleToggleProjectVisibility = (proj: PortfolioProject) => {
    const next = proj.visibility === 'public' ? 'private' : 'public';
    updatePortfolioProject(proj.id, { visibility: next });
    if (lightboxProject?.id === proj.id) {
      setLightboxProject({ ...lightboxProject, visibility: next });
    }
    showToast(next === 'public' ? 'Project ab Public Showcase mein hai.' : 'Project Private kar diya gaya.');
  };

  const handleDeleteProject = (projectId: string) => {
    deletePortfolioProject(projectId);
    if (lightboxProject?.id === projectId) {
      setLightboxProject(null);
    }
    showToast('Project portfolio se delete kar diya gaya.');
  };

  // Resolve cover style (gradient vs image URL)
  const activeCover = student.coverPhotoUrl || COVER_PRESETS[0].value;
  const isGradientCover = activeCover.startsWith('linear-gradient');

  const displayHeadline =
    student.headline || `${student.courseTrack || 'Digital Skills'} Learner · Sadiqabad`;
  const displayBio =
    student.bio ||
    'Main The Inspire Business Academy mein practical digital skills, web design aur business tools seekh rahi/raha hoon.';

  return (
    <StudentShell
      title="Profile & Project Portfolio"
      subtitle={`${student.studentCode} · ${batch.label} · Apni pehchan, kaam aur achievements ek jagah`}
    >
      {/* Hidden File Inputs */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleAvatarUpload}
        className="sr-only"
      />
      <input
        ref={coverInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleCoverUpload}
        className="sr-only"
      />

      {/* Toast Feedback */}
      {toastMsg && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm px-4 py-3 rounded-md shadow-xl flex items-center gap-2 font-label text-[12.5px] ${
            toastMsg.tone === 'error'
              ? 'bg-danger text-pure-white'
              : 'bg-midnight-navy text-pure-white'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">
            {toastMsg.tone === 'error' ? 'error' : 'check_circle'}
          </span>
          <span>{toastMsg.text}</span>
        </div>
      )}

      <div className="flex flex-col gap-4 max-w-[1280px] mx-auto w-full">
        {/* ─── 1. HERO COVER & IDENTITY CARD ─── */}
        <section className="bg-light-surface border border-light-outline-variant rounded-lg overflow-hidden shadow-xs">
          {/* Cover Photo Banner */}
          <div className="relative h-36 sm:h-48 lg:h-56 w-full overflow-hidden bg-midnight-navy">
            {isGradientCover ? (
              <div
                className="absolute inset-0"
                style={{ background: activeCover }}
              />
            ) : (
              <img
                src={activeCover}
                alt="Profile Cover"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}

            {/* Subtle decorative mesh sheen */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1224]/75 via-[#0B1224]/15 to-transparent" />
            <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-inspire-teal/20 blur-2xl pointer-events-none" />
            <div className="absolute left-1/3 -bottom-16 w-64 h-40 rounded-full bg-warm-amber/15 blur-2xl pointer-events-none" />

            {/* Top-right Cover Studio Button */}
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCoverPickerOpen(true)}
                className="min-h-[38px] px-3 rounded-sm bg-[#0B1224]/65 backdrop-blur-xs text-pure-white border border-pure-white/25 font-label text-[12px] inline-flex items-center gap-1.5 hover:bg-[#0B1224]/85 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">wallpaper</span>
                <span>Change Cover</span>
              </button>
            </div>
          </div>

          {/* Identity Body: only avatar overlaps cover; text & buttons stay on crisp white surface */}
          <div className="px-4 sm:px-6 pb-5 pt-0">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 relative z-10">
              {/* Avatar + Name */}
              <div className="flex flex-col sm:flex-row sm:items-start gap-3.5 sm:gap-5 min-w-0">
                <div className="relative shrink-0 self-start -mt-12 sm:-mt-14">
                  <img
                    src={student.photoUrl || ACADEMY_ASSETS.avatarPortrait}
                    alt={student.fullName}
                    referrerPolicy="no-referrer"
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover ring-4 ring-light-surface shadow-lg bg-mist"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label="Change Profile Photo"
                    title="Change Profile Photo"
                    className="absolute bottom-0.5 right-0.5 w-9 h-9 rounded-full bg-midnight-navy text-pure-white ring-2 ring-light-surface shadow-md flex items-center justify-center hover:bg-inspire-teal transition-colors"
                  >
                    <span className="material-symbols-outlined text-[17px]">photo_camera</span>
                  </button>
                </div>

                <div className="flex flex-col gap-1 sm:pt-3 min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    <h2 className="font-headline text-[21px] sm:text-[24px] font-bold text-midnight-navy leading-tight">
                      {student.fullName}
                    </h2>
                    <span
                      className="material-symbols-outlined text-[19px] text-inspire-teal"
                      title="Verified Academy Student"
                    >
                      verified
                    </span>
                  </div>

                  <div className="font-label text-[12px] text-light-on-surface-variant flex items-center flex-wrap gap-x-2 gap-y-0.5">
                    <span className="font-semibold text-midnight-navy tabular-nums whitespace-nowrap">
                      {student.studentCode}
                    </span>
                    <span className="opacity-50">·</span>
                    <span className="text-inspire-teal font-semibold whitespace-nowrap">{batch.label}</span>
                    <span className="hidden sm:inline opacity-50">·</span>
                    <span className="w-full sm:w-auto text-light-on-surface-variant">
                      {student.courseTrack || 'All-in-One Digital Skills'}
                    </span>
                  </div>

                  <p className="font-label text-[12.5px] text-light-primary mt-0.5">
                    {displayHeadline}
                  </p>
                </div>
              </div>

              {/* Right Quick Actions */}
              <div className="flex items-center flex-wrap gap-2 shrink-0 md:pt-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(null);
                    setEditorOpen(true);
                  }}
                  className="min-h-[42px] px-4 rounded-sm bg-midnight-navy text-pure-white font-label text-[12.5px] inline-flex items-center gap-1.5 hover:bg-light-primary transition-colors shadow-xs"
                >
                  <span className="material-symbols-outlined text-[18px]">add_circle</span>
                  <span>Add Project</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftHeadline(displayHeadline);
                    setDraftBio(displayBio);
                    setBioEditorOpen(true);
                  }}
                  className="min-h-[42px] px-3.5 rounded-sm bg-mist text-midnight-navy font-label text-[12.5px] inline-flex items-center gap-1.5 hover:bg-light-outline-variant/60 transition-colors"
                >
                  <span className="material-symbols-outlined text-[17px]">edit</span>
                  <span>Edit Profile</span>
                </button>
              </div>
            </div>

            {/* Bio & Showcase Consent Bar */}
            <div className="mt-4 pt-3.5 border-t border-light-outline-variant/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <p className="font-body text-[13px] text-light-on-surface-variant leading-relaxed max-w-3xl">
                {displayBio}
              </p>

              <label className="flex items-center gap-2.5 shrink-0 cursor-pointer select-none self-start lg:self-center">
                <span className="font-label text-[12px] text-midnight-navy">
                  {student.publicShowcaseConsent ? 'Public Showcase On' : 'Showcase Private'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={student.publicShowcaseConsent}
                  onClick={() => {
                    const next = !student.publicShowcaseConsent;
                    toggleStudentShowcaseConsent(student.id, next);
                    showToast(
                      next
                        ? 'Public Showcase Consent on ho gaya.'
                        : 'Aap ka profile ab sirf private hai.'
                    );
                  }}
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    student.publicShowcaseConsent ? 'bg-inspire-teal' : 'bg-light-outline-variant'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-pure-white shadow transition-transform ${
                      student.publicShowcaseConsent ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </label>
            </div>
          </div>
        </section>

        {/* ─── 2. FOUR COLORFUL STAT CARDS ─── */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          <div className="relative overflow-hidden rounded-md p-3.5 sm:p-4 bg-gradient-to-br from-[#14213D] to-[#3949AB] text-pure-white shadow-sm">
            <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-pure-white/10" />
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[11.5px] text-pure-white/80">Total Projects</span>
              <span className="material-symbols-outlined text-[20px] text-warm-amber">deployed_code</span>
            </div>
            <div className="font-headline text-[26px] sm:text-[30px] font-bold leading-tight mt-1 tabular-nums">
              {myProjects.length}
            </div>
            <div className="font-body text-[11.5px] text-pure-white/80 mt-0.5">
              {publicCount} public · {myProjects.length - publicCount} private
            </div>
          </div>

          <div className="relative overflow-hidden rounded-md p-3.5 sm:p-4 bg-gradient-to-br from-[#0F766E] to-[#14B8A6] text-pure-white shadow-sm">
            <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-pure-white/10" />
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[11.5px] text-pure-white/85">Photos &amp; Videos</span>
              <span className="material-symbols-outlined text-[20px] text-pure-white">perm_media</span>
            </div>
            <div className="font-headline text-[26px] sm:text-[30px] font-bold leading-tight mt-1 tabular-nums">
              {photoCount + videoCount}
            </div>
            <div className="font-body text-[11.5px] text-pure-white/85 mt-0.5">
              {photoCount} photo · {videoCount} video
            </div>
          </div>

          <div className="relative overflow-hidden rounded-md p-3.5 sm:p-4 bg-gradient-to-br from-[#B45309] to-[#E69D28] text-pure-white shadow-sm">
            <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-pure-white/15" />
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[11.5px] text-pure-white/90">Badges &amp; Certs</span>
              <span className="material-symbols-outlined text-[20px] text-pure-white">military_tech</span>
            </div>
            <div className="font-headline text-[26px] sm:text-[30px] font-bold leading-tight mt-1 tabular-nums">
              {myBadges.length + myCerts.length}
            </div>
            <div className="font-body text-[11.5px] text-pure-white/90 mt-0.5">
              {myCerts.length} cert · {myBadges.length} badge
            </div>
          </div>

          <div className="relative overflow-hidden rounded-md p-3.5 sm:p-4 bg-gradient-to-br from-[#1E3A8A] to-[#4F7CFF] text-pure-white shadow-sm">
            <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-pure-white/10" />
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[11.5px] text-pure-white/85">Mastery Score</span>
              <span className="material-symbols-outlined text-[20px] text-warm-amber">workspace_premium</span>
            </div>
            <div className="font-headline text-[26px] sm:text-[30px] font-bold leading-tight mt-1 tabular-nums">
              {Math.round(evalMetrics.compositeScore)}%
            </div>
            <div className="font-body text-[11.5px] text-pure-white/85 mt-0.5">
              Tier: {mastery.tier}
            </div>
          </div>
        </section>

        {/* ─── 3. NAVIGATION TABS ─── */}
        <nav
          aria-label="Profile Sections"
          className="flex items-center gap-1.5 border-b border-light-outline-variant overflow-x-auto pb-0.5"
        >
          {(
            [
              {
                id: 'portfolio',
                label: 'Portfolio Showcase',
                icon: 'auto_awesome_mosaic',
                count: myProjects.length,
              },
              {
                id: 'awards',
                label: 'Badges & Certificates',
                icon: 'workspace_premium',
                count: myBadges.length + myCerts.length,
              },
              {
                id: 'details',
                label: 'Personal Details',
                icon: 'badge',
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-3.5 sm:px-4 font-label text-[13px] inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 transition-colors shrink-0 ${
                  active
                    ? 'border-midnight-navy text-midnight-navy font-bold'
                    : 'border-transparent text-light-on-surface-variant hover:text-midnight-navy'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
                <span>{tab.label}</span>
                {'count' in tab && (
                  <span className="text-[11px] tabular-nums opacity-70">({tab.count})</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* ─── 4. TAB: PORTFOLIO SHOWCASE ─── */}
        {activeTab === 'portfolio' && (
          <div className="flex flex-col gap-3.5">
            {/* Search & Filter Control Panel */}
            <section className="bg-light-surface border border-light-outline-variant rounded-md p-3 sm:p-4 flex flex-col gap-3">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                {/* Search */}
                <div className="relative md:col-span-5">
                  <span className="material-symbols-outlined text-[19px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    search
                  </span>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Project ya skill search karein..."
                    aria-label="Search Portfolio"
                    className="w-full min-h-[42px] pl-10 pr-3 rounded-sm border border-light-outline-variant bg-mist/40 font-body text-[13px] text-midnight-navy focus:bg-light-surface focus:outline-none focus:ring-2 focus:ring-inspire-teal/35"
                  />
                </div>

                {/* Selects Row */}
                <div className="md:col-span-7 grid grid-cols-2 sm:flex sm:items-center gap-2">
                  <select
                    value={mediaFilter}
                    onChange={(e) => setMediaFilter(e.target.value as MediaFilter)}
                    aria-label="Media Filter"
                    className="min-h-[42px] px-2.5 rounded-sm border border-light-outline-variant bg-light-surface font-label text-[12px] text-midnight-navy flex-1"
                  >
                    <option value="all">All Media</option>
                    <option value="photo">Photos</option>
                    <option value="video">Videos</option>
                    <option value="link">Project Links</option>
                  </select>

                  <select
                    value={visibilityFilter}
                    onChange={(e) => setVisibilityFilter(e.target.value as VisibilityFilter)}
                    aria-label="Visibility Filter"
                    className="min-h-[42px] px-2.5 rounded-sm border border-light-outline-variant bg-light-surface font-label text-[12px] text-midnight-navy flex-1"
                  >
                    <option value="all">All Status</option>
                    <option value="public">Public Only</option>
                    <option value="private">Private Only</option>
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    aria-label="Sort Projects"
                    className="min-h-[42px] px-2.5 rounded-sm border border-light-outline-variant bg-light-surface font-label text-[12px] text-midnight-navy flex-1"
                  >
                    <option value="newest">Newest First</option>
                    <option value="az">Name A–Z</option>
                  </select>

                  {/* Grid / List View Toggle */}
                  <div className="inline-flex rounded-sm border border-light-outline-variant overflow-hidden shrink-0 justify-self-end">
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      aria-label="Grid View"
                      className={`w-10 h-[40px] flex items-center justify-center transition-colors ${
                        viewMode === 'grid'
                          ? 'bg-midnight-navy text-pure-white'
                          : 'bg-light-surface text-midnight-navy hover:bg-mist'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[19px]">grid_view</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      aria-label="List View"
                      className={`w-10 h-[40px] flex items-center justify-center transition-colors ${
                        viewMode === 'list'
                          ? 'bg-midnight-navy text-pure-white'
                          : 'bg-light-surface text-midnight-navy hover:bg-mist'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[19px]">view_list</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Scrollable Category Filter Buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('All')}
                  className={`min-h-[34px] px-3 rounded-full font-label text-[11.5px] whitespace-nowrap transition-all shrink-0 ${
                    categoryFilter === 'All'
                      ? 'bg-midnight-navy text-pure-white shadow-xs'
                      : 'bg-mist text-midnight-navy hover:bg-light-outline-variant/60'
                  }`}
                >
                  All ({myProjects.length})
                </button>
                {PORTFOLIO_CATEGORIES.map((cat) => {
                  const count = myProjects.filter((p) => inferProjectCategory(p) === cat).length;
                  const active = categoryFilter === cat;
                  const acc = CATEGORY_ACCENT[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`min-h-[34px] px-3 rounded-full font-label text-[11.5px] whitespace-nowrap inline-flex items-center gap-1.5 transition-all shrink-0 ${
                        active
                          ? 'bg-midnight-navy text-pure-white shadow-xs'
                          : `${acc.bg} ${acc.text} hover:brightness-95`
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          active ? 'bg-warm-amber' : acc.dot
                        }`}
                      />
                      <span>{cat}</span>
                      {count > 0 && <span className="opacity-75 tabular-nums">({count})</span>}
                    </button>
                  );
                })}
              </div>

              {/* Result count line */}
              <div className="flex items-center justify-between gap-2 text-[11.5px] font-body text-light-on-surface-variant">
                <span>
                  <strong className="text-midnight-navy tabular-nums">
                    {filteredProjects.length}
                  </strong>{' '}
                  projects dikhaye ja rahay hain
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="font-label text-[11.5px] text-light-primary hover:underline"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </section>

            {/* Portfolio Grid / List */}
            {filteredProjects.length > 0 ? (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4'
                    : 'flex flex-col gap-3'
                }
              >
                {filteredProjects.map((proj) => (
                  <PortfolioCard
                    key={proj.id}
                    project={proj}
                    viewMode={viewMode}
                    onPreview={(p) => setLightboxProject(p)}
                    onEdit={(p) => {
                      setEditingProject(p);
                      setEditorOpen(true);
                    }}
                    onToggleVisibility={handleToggleProjectVisibility}
                    onDelete={handleDeleteProject}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-light-surface border border-dashed border-light-outline-variant rounded-lg p-8 sm:p-12 text-center flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-full bg-mist flex items-center justify-center text-midnight-navy">
                  <span className="material-symbols-outlined text-[28px]">folder_open</span>
                </div>
                <h3 className="font-headline text-[17px] font-bold text-midnight-navy">
                  {hasActiveFilters ? 'Is filter par koi project nahi mila' : 'Abhi koi project shamil nahi hai'}
                </h3>
                <p className="font-body text-[13px] text-light-on-surface-variant max-w-sm">
                  {hasActiveFilters
                    ? 'Search ya category filter tabdeel karke dubara check karein.'
                    : 'Apni photos, graphic designs ya YouTube/Google Drive video projects shamil karein.'}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="min-h-[40px] px-4 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-[12.5px] hover:bg-mist"
                    >
                      Reset Filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProject(null);
                      setEditorOpen(true);
                    }}
                    className="min-h-[40px] px-4 rounded-sm bg-midnight-navy text-pure-white font-label text-[12.5px] inline-flex items-center gap-1.5 hover:bg-light-primary"
                  >
                    <span className="material-symbols-outlined text-[17px]">add</span>
                    <span>Add Project</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── 5. TAB: BADGES & CERTIFICATES ─── */}
        {activeTab === 'awards' && (
          <div className="flex flex-col gap-3.5">
            <section className="bg-light-surface border border-light-outline-variant rounded-md p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1">
                <span className="material-symbols-outlined text-[19px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  search
                </span>
                <input
                  type="search"
                  value={awardsSearch}
                  onChange={(e) => setAwardsSearch(e.target.value)}
                  placeholder="Badge ya certificate talash karein..."
                  aria-label="Search Awards"
                  className="w-full min-h-[42px] pl-10 pr-3 rounded-sm border border-light-outline-variant bg-mist/40 font-body text-[13px] text-midnight-navy focus:bg-light-surface"
                />
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'certificates', label: `Certificates (${myCerts.length})` },
                    { id: 'badges', label: `Badges (${myBadges.length})` },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAwardsFilter(opt.id)}
                    className={`min-h-[38px] px-3 rounded-sm font-label text-[12px] transition-colors ${
                      awardsFilter === opt.id
                        ? 'bg-midnight-navy text-pure-white'
                        : 'bg-mist text-midnight-navy hover:bg-light-outline-variant/60'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Certificates Grid */}
            {filteredCerts.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <h2 className="font-headline text-[16px] font-bold text-midnight-navy">
                  Official Certificates ({filteredCerts.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredCerts.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-md overflow-hidden border border-warm-amber/60 bg-soft-cream shadow-xs flex flex-col"
                    >
                      <div className="h-1.5 bg-gradient-to-r from-[#14213D] via-[#F4B544] to-[#B45309]" />
                      <div className="p-4 flex flex-col gap-2.5 flex-1">
                        <div className="flex items-start gap-3">
                          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#F4B544] to-[#B45309] text-pure-white flex items-center justify-center shrink-0 shadow-sm">
                            <span className="material-symbols-outlined text-[24px]">workspace_premium</span>
                          </div>
                          <div className="min-w-0">
                            <div className="font-label text-[11px] uppercase tracking-wider text-[#B45309]">
                              Verified Certificate · {c.issuedAt}
                            </div>
                            <h3 className="font-headline text-[16px] font-bold text-midnight-navy leading-snug">
                              {c.credentialTitle}
                            </h3>
                            <div className="font-body text-[12px] text-light-on-surface-variant mt-0.5 tabular-nums">
                              No: <strong>{c.certificateNumber}</strong>
                            </div>
                          </div>
                        </div>
                        {c.metricsSummary && (
                          <p className="font-body text-[12px] text-light-on-surface-variant">
                            {c.metricsSummary}
                          </p>
                        )}
                        <div className="mt-auto pt-2 border-t border-warm-amber/30 flex items-center justify-between gap-2">
                          <span className="font-mono text-[10.5px] text-light-on-surface-variant ltr-isolate truncate">
                            Nonce: {c.verificationNonce ?? 'N/A'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setProfileCertToPrint({
                                title: c.credentialTitle,
                                certNumber: c.certificateNumber,
                                nonce: c.verificationNonce,
                                metrics: c.metricsSummary,
                                issuedAt: c.issuedAt,
                              })
                            }
                            className="min-h-[38px] px-3.5 rounded-sm bg-midnight-navy text-pure-white font-label text-[12px] inline-flex items-center gap-1.5 hover:bg-light-primary transition-colors shrink-0"
                          >
                            <span className="material-symbols-outlined text-[16px]">print</span>
                            <span>Print Certificate</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Earned Badges Grid */}
            {filteredBadges.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <h2 className="font-headline text-[16px] font-bold text-midnight-navy">
                  Earned Badges ({filteredBadges.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredBadges.map((b, idx) => {
                    const accentType = idx % 3 === 0 ? 'gold' : idx % 3 === 1 ? 'teal' : 'indigo';
                    const gradient =
                      accentType === 'gold'
                        ? 'from-[#B45309] to-[#F4B544]'
                        : accentType === 'teal'
                        ? 'from-[#0F766E] to-[#14B8A6]'
                        : 'from-[#14213D] to-[#3949AB]';
                    const softBg =
                      accentType === 'gold'
                        ? 'bg-[#FFFBEB]'
                        : accentType === 'teal'
                        ? 'bg-[#F0FDFA]'
                        : 'bg-[#EEF2FF]';
                    return (
                      <div
                        key={b.id}
                        className="rounded-md overflow-hidden border border-light-outline-variant bg-light-surface shadow-xs hover:shadow-md transition-shadow flex flex-col"
                      >
                        <div className={`h-1.5 bg-gradient-to-r ${gradient}`} />
                        <div className={`p-4 flex flex-col gap-2.5 flex-1 ${softBg}/50`}>
                          <div className="flex items-start gap-3">
                            <div
                              className={`w-11 h-11 rounded-full bg-gradient-to-br ${gradient} text-pure-white flex items-center justify-center shrink-0 shadow-sm`}
                            >
                              <span className="material-symbols-outlined text-[24px]">
                                military_tech
                              </span>
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-headline text-[15px] font-bold text-midnight-navy leading-snug">
                                {b.title}
                              </h3>
                              <div className="font-body text-[11px] text-light-on-surface-variant tabular-nums">
                                Awarded {b.awardedAt}
                              </div>
                            </div>
                          </div>
                          <p className="font-body text-[12px] text-light-on-surface-variant leading-relaxed">
                            {b.description}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setProfileBadgeToPrint({
                                title: b.title,
                                description: b.description,
                                issuedAt: b.awardedAt,
                                accent: accentType,
                              })
                            }
                            className="mt-auto min-h-[38px] px-3 rounded-sm bg-midnight-navy text-pure-white font-label text-[12px] inline-flex items-center justify-center gap-1.5 hover:bg-light-primary transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">print</span>
                            <span>Print Badge</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {filteredCerts.length === 0 && filteredBadges.length === 0 && (
              <div className="bg-light-surface border border-dashed border-light-outline-variant rounded-lg p-10 text-center flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-[32px] text-light-on-surface-variant">
                  workspace_premium
                </span>
                <p className="font-body text-[13px] text-light-on-surface-variant">
                  Is talash ke mutabiq koi badge ya certificate nahi mila.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ─── 6. TAB: PERSONAL DETAILS ─── */}
        {activeTab === 'details' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-md overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-[#14213D] to-[#14B8A6]" />
              <div className="p-4 sm:p-5 flex flex-col gap-3.5">
                <div>
                  <h2 className="font-headline text-[17px] font-bold text-midnight-navy">
                    Private Student Information
                  </h2>
                  <p className="font-body text-[12px] text-light-on-surface-variant">
                    Yeh maloomat hamesha private rehti hain — public showcase mein kabhi nazar nahi aatein.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                  {[
                    { label: 'Full Name', value: student.fullName },
                    { label: 'Student Roll Code', value: student.studentCode, mono: true },
                    { label: 'Walid ka Naam', value: student.fatherName },
                    { label: 'Walid ka Phone', value: student.guardianPhone || 'N/A', ltr: true },
                    { label: 'Admission Date', value: student.admissionDate, mono: true },
                    { label: 'Batch & Timing', value: `${batch.label} (${batch.displayWindow})` },
                    { label: 'Course Track', value: student.courseTrack || 'All-in-One Digital Skills' },
                    { label: 'CNIC (Private)', value: student.cnic, mono: true },
                    { label: 'Phone (Private)', value: student.phone, ltr: true },
                    { label: 'Email', value: student.email, breakAll: true },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-3 rounded-sm bg-mist/55 border border-light-outline-variant/60"
                    >
                      <div className="font-label text-[11px] text-light-on-surface-variant">
                        {item.label}
                      </div>
                      <div
                        className={`font-medium text-midnight-navy mt-0.5 ${
                          item.mono ? 'tabular-nums' : ''
                        } ${item.ltr ? 'ltr-isolate tabular-nums' : ''} ${
                          item.breakAll ? 'break-all' : ''
                        }`}
                      >
                        {item.value}
                      </div>
                    </div>
                  ))}
                  <div className="sm:col-span-2 p-3 rounded-sm bg-mist/55 border border-light-outline-variant/60">
                    <div className="font-label text-[11px] text-light-on-surface-variant">
                      Address (Private)
                    </div>
                    <div className="font-medium text-midnight-navy mt-0.5">{student.address}</div>
                  </div>
                </div>
              </div>
            </section>

            <div className="lg:col-span-5 flex flex-col gap-4">
              {/* Privacy & Public Showcase Consent */}
              <section className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden">
                <div className="h-1 bg-gradient-to-r from-[#0F766E] to-[#14B8A6]" />
                <div className="p-4 sm:p-5 flex flex-col gap-3">
                  <h2 className="font-headline text-[16px] font-bold text-midnight-navy">
                    Public Showcase Consent
                  </h2>
                  <p className="font-body text-[12.5px] text-light-on-surface-variant leading-relaxed">
                    Ijazat on honay par aap ka naam, batch aur sirf <strong>Public</strong> projects academy spotlights mein nazar aa saktay hain. Phone, CNIC, ghar ka pata aur fees kabhi public nahi hotay.
                  </p>
                  <label className="flex items-center justify-between gap-3 p-3 rounded-sm bg-mist border border-light-outline-variant cursor-pointer">
                    <span className="font-label text-[12.5px] text-midnight-navy">
                      {student.publicShowcaseConsent
                        ? 'Public Consent On Hai'
                        : 'Profile Private Hai'}
                    </span>
                    <input
                      type="checkbox"
                      checked={student.publicShowcaseConsent}
                      onChange={(e) => {
                        toggleStudentShowcaseConsent(student.id, e.target.checked);
                        showToast(
                          e.target.checked
                            ? 'Public Showcase Consent on ho gaya.'
                            : 'Aap ka profile ab private hai.'
                        );
                      }}
                      className="w-4 h-4 accent-inspire-teal"
                    />
                  </label>
                </div>
              </section>

              {/* Profile Headline & Bio Card */}
              <section className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden">
                <div className="h-1 bg-gradient-to-r from-[#B45309] to-[#F4B544]" />
                <div className="p-4 sm:p-5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-headline text-[16px] font-bold text-midnight-navy">
                      Headline &amp; Bio
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftHeadline(displayHeadline);
                        setDraftBio(displayBio);
                        setBioEditorOpen(true);
                      }}
                      className="min-h-[34px] px-3 rounded-sm bg-mist text-midnight-navy font-label text-[11.5px] inline-flex items-center gap-1 hover:bg-light-outline-variant/60"
                    >
                      <span className="material-symbols-outlined text-[15px]">edit</span>
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="font-label text-[12.5px] text-light-primary">{displayHeadline}</div>
                  <p className="font-body text-[12.5px] text-light-on-surface-variant leading-relaxed">
                    {displayBio}
                  </p>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>

      {/* ─── COVER PHOTO STUDIO MODAL ─── */}
      {coverPickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cover Photo Studio"
          className="fixed inset-0 z-50 bg-[#0B1224]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCoverPickerOpen(false);
          }}
        >
          <div className="w-full max-w-xl bg-light-surface rounded-t-xl sm:rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-light-outline-variant">
              <div>
                <h2 className="font-headline text-[17px] font-bold text-midnight-navy">
                  Cover Photo Studio
                </h2>
                <p className="font-body text-[12px] text-light-on-surface-variant">
                  Apni pasand ka theme chunein ya custom image upload karein
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCoverPickerOpen(false)}
                aria-label="Close"
                className="w-10 h-10 rounded-full hover:bg-mist flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex flex-col gap-4">
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="min-h-[48px] w-full rounded-md border-2 border-dashed border-inspire-teal/60 bg-inspire-teal/5 text-midnight-navy font-label text-[13px] inline-flex items-center justify-center gap-2 hover:bg-inspire-teal/12 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px] text-inspire-teal">
                  cloud_upload
                </span>
                <span>Upload Cover Photo (JPG / PNG / WebP, max 5 MB)</span>
              </button>

              <div className="flex flex-col gap-2">
                <span className="font-label text-[12px] text-midnight-navy">
                  Academy Preset Themes
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {COVER_PRESETS.map((preset) => {
                    const selected = activeCover === preset.value;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          updateStudentProfileMedia(student.id, { coverPhotoUrl: preset.value });
                          setCoverPickerOpen(false);
                          showToast(`Cover theme "${preset.label}" laga diya gaya.`);
                        }}
                        className={`relative rounded-md overflow-hidden h-20 border-2 text-left transition-all ${
                          selected
                            ? 'border-inspire-teal ring-2 ring-inspire-teal/35'
                            : 'border-light-outline-variant hover:border-midnight-navy/40'
                        }`}
                      >
                        {preset.type === 'gradient' ? (
                          <div
                            className="absolute inset-0"
                            style={{ background: preset.value }}
                          />
                        ) : (
                          <img
                            src={preset.value}
                            alt={preset.label}
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1224]/75 to-transparent flex items-end p-2">
                          <span className="font-label text-[11px] text-pure-white truncate">
                            {preset.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── EDIT HEADLINE & BIO MODAL ─── */}
      {bioEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Profile"
          className="fixed inset-0 z-50 bg-[#0B1224]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBioEditorOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveBio}
            className="w-full max-w-lg bg-light-surface rounded-t-xl sm:rounded-lg shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-light-outline-variant">
              <h2 className="font-headline text-[17px] font-bold text-midnight-navy">
                Edit Profile
              </h2>
              <button
                type="button"
                onClick={() => setBioEditorOpen(false)}
                aria-label="Close"
                className="w-10 h-10 rounded-full hover:bg-mist flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-5 flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label htmlFor="prof-headline" className="font-label text-[12px] text-midnight-navy">
                  Headline
                </label>
                <input
                  id="prof-headline"
                  value={draftHeadline}
                  onChange={(e) => setDraftHeadline(e.target.value)}
                  maxLength={90}
                  placeholder="Maslan: Web & Graphic Design Learner · Sadiqabad"
                  className="min-h-[42px] rounded-sm border border-light-outline-variant px-3 font-body text-[13.5px] text-midnight-navy"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="prof-bio" className="font-label text-[12px] text-midnight-navy">
                  Short Bio
                </label>
                <textarea
                  id="prof-bio"
                  rows={4}
                  maxLength={320}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  placeholder="Apne skills, goals aur pasandida kaam ke baray mein mukhtasar likhein..."
                  className="rounded-sm border border-light-outline-variant p-3 font-body text-[13.5px] text-midnight-navy"
                />
                <span className="font-body text-[11px] text-light-on-surface-variant text-right tabular-nums">
                  {draftBio.length}/320
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setBioEditorOpen(false)}
                  className="min-h-[40px] px-4 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-[12.5px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 rounded-sm bg-midnight-navy text-pure-white font-label text-[12.5px] hover:bg-light-primary"
                >
                  Save Profile
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ─── PORTFOLIO EDITOR MODAL (ADD / EDIT) ─── */}
      {editorOpen && (
        <PortfolioEditorModal
          initialProject={editingProject}
          onClose={() => {
            setEditorOpen(false);
            setEditingProject(null);
          }}
          onSave={handleSaveProject}
        />
      )}

      {/* ─── FULL-SCREEN PORTFOLIO LIGHTBOX MODAL ─── */}
      {lightboxProject && (
        <PortfolioLightboxModal
          project={lightboxProject}
          allProjects={filteredProjects.length > 0 ? filteredProjects : myProjects}
          onSelectProject={(p) => setLightboxProject(p)}
          onClose={() => setLightboxProject(null)}
          onEdit={(p) => {
            setEditingProject(p);
            setEditorOpen(true);
          }}
          onToggleVisibility={handleToggleProjectVisibility}
          onDelete={handleDeleteProject}
        />
      )}

      {/* ─── EXISTING PRINTABLE BADGE & CERTIFICATE MODALS ─── */}
      {profileBadgeToPrint && (
        <PrintableBadgeModal
          student={student}
          title={profileBadgeToPrint.title}
          subtitle="Earned Academy Achievement Badge"
          criteria={profileBadgeToPrint.description}
          icon="military_tech"
          tierLabel="Official Award"
          issuedAt={profileBadgeToPrint.issuedAt}
          unlocked={true}
          progressPercent={100}
          accent={profileBadgeToPrint.accent}
          onClose={() => setProfileBadgeToPrint(null)}
        />
      )}

      {profileCertToPrint && (
        <PrintableCertificateModal
          student={student}
          credentialTitle={profileCertToPrint.title}
          certificateNumber={profileCertToPrint.certNumber}
          verificationNonce={profileCertToPrint.nonce}
          metricsSummary={profileCertToPrint.metrics}
          issuedAt={profileCertToPrint.issuedAt}
          onClose={() => setProfileCertToPrint(null)}
        />
      )}
    </StudentShell>
  );
};
