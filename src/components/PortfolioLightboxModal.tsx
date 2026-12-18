import React, { useEffect, useState } from 'react';
import {
  CATEGORY_ACCENT,
  inferMediaType,
  inferProjectCategory,
  parseVideoPreview,
} from '../lib/mediaPreview';
import type { PortfolioProject } from '../types/academy';

interface PortfolioLightboxModalProps {
  project: PortfolioProject;
  allProjects: PortfolioProject[];
  onSelectProject: (project: PortfolioProject) => void;
  onClose: () => void;
  onEdit: (project: PortfolioProject) => void;
  onToggleVisibility: (project: PortfolioProject) => void;
  onDelete: (projectId: string) => void;
  moderationOnly?: boolean;
}

export const PortfolioLightboxModal: React.FC<PortfolioLightboxModalProps> = ({
  project,
  allProjects,
  onSelectProject,
  onClose,
  onEdit,
  onToggleVisibility,
  onDelete,
  moderationOnly = false,
}) => {
  const [zoomed, setZoomed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const currentIdx = allProjects.findIndex((p) => p.id === project.id);
  const hasPrev = currentIdx > 0;
  const hasNext = currentIdx >= 0 && currentIdx < allProjects.length - 1;

  const category = inferProjectCategory(project);
  const mediaType = inferMediaType(project);
  const accent = CATEGORY_ACCENT[category];
  const video = parseVideoPreview(project.externalVideoUrl);

  const isVideoView = mediaType === 'video' || Boolean(project.externalVideoUrl?.trim());
  const mediaLabel = isVideoView ? 'Video' : mediaType === 'link' ? 'Project Link' : 'Photo';

  useEffect(() => {
    setZoomed(false);
    setConfirmDelete(false);
    setImgFailed(false);
  }, [project.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && hasPrev) {
        onSelectProject(allProjects[currentIdx - 1]);
      } else if (e.key === 'ArrowRight' && hasNext) {
        onSelectProject(allProjects[currentIdx + 1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [allProjects, currentIdx, hasNext, hasPrev, onClose, onSelectProject]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const heroImage = imgFailed
    ? project.imageUrl
    : (isVideoView && video.thumbUrl) || project.imageUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      className="fixed inset-0 z-50 bg-[#0B1224]/92 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 lg:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-6xl max-h-[94vh] bg-light-surface rounded-lg overflow-hidden shadow-2xl flex flex-col lg:flex-row">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Preview"
          className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-[#0B1224]/80 text-pure-white hover:bg-[#0B1224] flex items-center justify-center transition-colors shadow-lg"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>

        {/* Left / Top Media Stage */}
        <div className="relative flex-1 min-h-[240px] sm:min-h-[340px] lg:min-h-[520px] bg-[#0B1224] flex flex-col justify-center overflow-hidden">
          {/* Top Stage Counter */}
          <div className="absolute top-3 left-3 z-10 flex items-center gap-2 text-pure-white/90 bg-[#0B1224]/70 backdrop-blur-xs px-3 py-1.5 rounded-full text-[11.5px] font-label">
            <span className={`w-2 h-2 rounded-full ${accent.dot}`} />
            <span>{category}</span>
            <span className="opacity-50">·</span>
            <span>{mediaLabel}</span>
            {allProjects.length > 1 && (
              <>
                <span className="opacity-50">·</span>
                <span className="tabular-nums">
                  {currentIdx + 1}/{allProjects.length}
                </span>
              </>
            )}
          </div>

          {/* Media Body */}
          {isVideoView && video.embedUrl ? (
            <div className="w-full h-full flex items-center justify-center p-2 sm:p-4 pt-14 lg:pt-12">
              <div className="w-full max-w-4xl aspect-video rounded-md overflow-hidden bg-black shadow-2xl">
                <iframe
                  src={video.embedUrl}
                  title={project.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          ) : isVideoView && video.externalUrl ? (
            <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center gap-4">
              <img
                src={heroImage}
                alt={project.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full max-w-2xl aspect-video object-cover rounded-md opacity-70"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B1224]/55 p-4 gap-3">
                <div className="w-16 h-16 rounded-full bg-pure-white/20 backdrop-blur-xs flex items-center justify-center text-pure-white border border-pure-white/40">
                  <span className="material-symbols-outlined text-[34px]">play_arrow</span>
                </div>
                <p className="font-body text-[13px] text-pure-white max-w-sm">
                  Yeh external video link direct preview support nahi karta. Neche button se dekhein.
                </p>
                <a
                  href={video.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-5 rounded-md bg-inspire-teal text-pure-white font-label text-[13px] inline-flex items-center gap-2 hover:bg-pure-white hover:text-midnight-navy transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                  <span>Open Video</span>
                </a>
              </div>
            </div>
          ) : (
            <div
              className={`w-full h-full flex items-center justify-center ${
                zoomed ? 'overflow-auto cursor-zoom-out p-2' : 'overflow-hidden cursor-zoom-in p-3 sm:p-6 pt-14'
              }`}
              onClick={() => setZoomed((z) => !z)}
            >
              <img
                src={project.imageUrl}
                alt={project.title}
                referrerPolicy="no-referrer"
                className={
                  zoomed
                    ? 'max-w-none w-[150%] sm:w-[135%] rounded shadow-2xl'
                    : 'max-h-[46vh] lg:max-h-[76vh] w-auto max-w-full object-contain rounded shadow-2xl transition-transform duration-200'
                }
              />
            </div>
          )}

          {/* Bottom Stage Controls: Prev / Zoom / Next */}
          <div className="flex items-center justify-between px-3 py-2.5 bg-[#0B1224]/85 border-t border-pure-white/10">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => hasPrev && onSelectProject(allProjects[currentIdx - 1])}
              className="min-h-[38px] px-3 rounded-sm bg-pure-white/10 text-pure-white font-label text-[12px] inline-flex items-center gap-1 hover:bg-pure-white/20 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              <span className="hidden sm:inline">Previous</span>
            </button>

            {!isVideoView ? (
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="min-h-[38px] px-3 rounded-sm bg-pure-white/10 text-pure-white font-label text-[12px] inline-flex items-center gap-1.5 hover:bg-pure-white/20 transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]">
                  {zoomed ? 'zoom_out' : 'zoom_in'}
                </span>
                <span>{zoomed ? 'Fit' : 'Full'}</span>
              </button>
            ) : (
              <span className="font-label text-[11.5px] text-pure-white/80 inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-inspire-teal">
                  smart_display
                </span>
                <span>{video.label}</span>
              </span>
            )}

            <button
              type="button"
              disabled={!hasNext}
              onClick={() => hasNext && onSelectProject(allProjects[currentIdx + 1])}
              className="min-h-[38px] px-3 rounded-sm bg-pure-white/10 text-pure-white font-label text-[12px] inline-flex items-center gap-1 hover:bg-pure-white/20 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            >
              <span className="hidden sm:inline">Next</span>
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>
        </div>

        {/* Right / Bottom Metadata Panel */}
        <aside className="w-full lg:w-[340px] shrink-0 max-h-[50vh] lg:max-h-[94vh] overflow-y-auto bg-light-surface border-t lg:border-t-0 lg:border-l border-light-outline-variant p-3.5 sm:p-5 flex flex-col gap-3 sm:gap-4">
          <div className="flex flex-col gap-1.5 pr-8 lg:pr-10">
            <div className="flex items-center flex-wrap gap-1.5 font-label text-[11.5px] text-light-on-surface-variant">
              <span className={`w-2 h-2 rounded-full ${accent.dot}`} />
              <span className={`font-semibold ${accent.text}`}>{category}</span>
              <span>·</span>
              <span>{project.visibility === 'public' ? 'Public' : 'Private'}</span>
              {project.createdAt && (
                <>
                  <span>·</span>
                  <span className="tabular-nums">{project.createdAt}</span>
                </>
              )}
            </div>
            <h2 className="font-headline text-[19px] leading-snug font-bold text-midnight-navy">
              {project.title}
            </h2>
          </div>

          <p className="font-body text-[13.5px] leading-relaxed text-light-on-surface-variant">
            {project.description}
          </p>

          {project.skills.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <div className="font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                Skills
              </div>
              <div className="font-body text-[12.5px] text-midnight-navy leading-relaxed">
                {project.skills.join(' · ')}
              </div>
            </div>
          )}

          {/* External Action Links */}
          {(project.liveUrl || video.externalUrl) && (
            <div className="flex flex-col gap-2">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 rounded-sm bg-midnight-navy text-pure-white font-label text-[12.5px] inline-flex items-center justify-center gap-2 hover:bg-light-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">language</span>
                  <span>Open Live Demo</span>
                </a>
              )}
              {video.externalUrl && (
                <a
                  href={video.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 rounded-sm bg-inspire-teal/12 text-inspire-teal font-label text-[12.5px] inline-flex items-center justify-center gap-2 hover:bg-inspire-teal hover:text-pure-white transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                  <span>Open on {video.provider === 'youtube' ? 'YouTube' : video.provider === 'drive' ? 'Drive' : 'Web'}</span>
                </a>
              )}
            </div>
          )}

          {/* Management Actions */}
          <div className="mt-auto pt-3 border-t border-light-outline-variant flex flex-col gap-2">
            {moderationOnly ? (
              <button
                type="button"
                onClick={() => onToggleVisibility(project)}
                className="min-h-[42px] px-3 rounded-sm bg-midnight-navy text-pure-white font-label text-[12px] inline-flex items-center justify-center gap-1.5 hover:bg-light-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {project.visibility === 'public' ? 'visibility_off' : 'visibility'}
                </span>
                <span>{project.visibility === 'public' ? 'Make Private' : 'Make Public'}</span>
              </button>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(project)}
                    className="min-h-[40px] px-3 rounded-sm bg-mist text-midnight-navy font-label text-[12px] inline-flex items-center justify-center gap-1.5 hover:bg-light-outline-variant/50 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleVisibility(project)}
                    className="min-h-[40px] px-3 rounded-sm bg-mist text-midnight-navy font-label text-[12px] inline-flex items-center justify-center gap-1.5 hover:bg-light-outline-variant/50 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {project.visibility === 'public' ? 'visibility_off' : 'visibility'}
                    </span>
                    <span>{project.visibility === 'public' ? 'Make Private' : 'Make Public'}</span>
                  </button>
                </div>

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="min-h-[40px] px-3 rounded-sm border border-danger/30 text-danger font-label text-[12px] inline-flex items-center justify-center gap-1.5 hover:bg-danger/8 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                    <span>Delete Project</span>
                  </button>
                ) : (
                  <div className="p-2.5 rounded-sm bg-danger/8 border border-danger/30 flex flex-col gap-2">
                    <p className="font-body text-[12px] text-midnight-navy text-center">
                      Kya aap yeh project hamesha ke liye delete karna chahtay hain?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[38px] rounded-sm bg-light-surface border border-light-outline-variant font-label text-[12px] text-midnight-navy"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(project.id)}
                        className="min-h-[38px] rounded-sm bg-danger text-pure-white font-label text-[12px]"
                      >
                        Confirm Delete
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
