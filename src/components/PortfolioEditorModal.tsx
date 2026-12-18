import React, { useEffect, useState } from 'react';
import { ACADEMY_ASSETS } from '../lib/assets';
import { validatePortfolioImageFile } from '../lib/domain';
import {
  CATEGORY_ACCENT,
  PORTFOLIO_CATEGORIES,
  PORTFOLIO_IMAGE_PRESETS,
  inferMediaType,
  inferProjectCategory,
  isValidExternalVideoUrl,
  parseVideoPreview,
} from '../lib/mediaPreview';
import type { PortfolioCategory, PortfolioProject } from '../types/academy';

interface PortfolioEditorModalProps {
  initialProject?: PortfolioProject | null;
  onClose: () => void;
  onSave: (payload: {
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
  }) => void;
}

const MEDIA_OPTIONS: { id: 'photo' | 'video' | 'link'; label: string; icon: string; helper: string }[] = [
  { id: 'photo', label: 'Photo', icon: 'image', helper: 'Screenshot ya design' },
  { id: 'video', label: 'Video', icon: 'play_circle', helper: 'YouTube / Drive link' },
  { id: 'link', label: 'Project Link', icon: 'language', helper: 'Live website demo' },
];

export const PortfolioEditorModal: React.FC<PortfolioEditorModalProps> = ({
  initialProject,
  onClose,
  onSave,
}) => {
  const isEditing = Boolean(initialProject);

  const [mediaType, setMediaType] = useState<'photo' | 'video' | 'link'>(
    initialProject ? inferMediaType(initialProject) : 'photo'
  );
  const [category, setCategory] = useState<PortfolioCategory>(
    initialProject ? inferProjectCategory(initialProject) : 'Web Development'
  );
  const [title, setTitle] = useState(initialProject?.title ?? '');
  const [description, setDescription] = useState(initialProject?.description ?? '');
  const [skillsInput, setSkillsInput] = useState(
    initialProject?.skills.join(', ') ?? 'Web Development, Creative Skills'
  );
  const [visibility, setVisibility] = useState<'private' | 'public'>(
    initialProject?.visibility ?? 'public'
  );
  const [liveUrl, setLiveUrl] = useState(initialProject?.liveUrl ?? '');
  const [externalVideoUrl, setExternalVideoUrl] = useState(initialProject?.externalVideoUrl ?? '');
  const [imageUrl, setImageUrl] = useState(initialProject?.imageUrl ?? ACADEMY_ASSETS.webAiTrack);
  const [imageError, setImageError] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [onClose]);

  const videoPreview = parseVideoPreview(externalVideoUrl);
  const videoCheck = isValidExternalVideoUrl(externalVideoUrl);

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setImageError('');
    if (!file) return;
    const check = validatePortfolioImageFile(file.size, file.type);
    if (!check.valid) {
      setImageError(
        check.reason || 'Yeh tasweer durust nahi hai. JPG, PNG ya WebP (max 5 MB) chunein.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim() || !description.trim()) {
      setFormError('Project Title aur Summary dono likhna zaroori hai.');
      return;
    }

    if (mediaType === 'video' && !externalVideoUrl.trim()) {
      setFormError('Video project ke liye YouTube ya Google Drive link lagayein.');
      return;
    }

    if (externalVideoUrl.trim() && !videoCheck.valid) {
      setFormError(videoCheck.reason || 'Sirf YouTube ya Google Drive link lagayein.');
      return;
    }

    const parsedSkills = skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      id: initialProject?.id,
      title: title.trim(),
      description: description.trim(),
      skills: parsedSkills.length > 0 ? parsedSkills : [category],
      category,
      mediaType,
      imageUrl: imageUrl || videoPreview.thumbUrl || ACADEMY_ASSETS.webAiTrack,
      liveUrl: liveUrl.trim() || undefined,
      externalVideoUrl: externalVideoUrl.trim() || undefined,
      visibility,
    });
  };

  const previewBanner =
    mediaType === 'video' && videoPreview.thumbUrl ? videoPreview.thumbUrl : imageUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit Project' : 'Add Project'}
      className="fixed inset-0 z-50 bg-[#0B1224]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[92vh] bg-light-surface rounded-t-xl sm:rounded-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-light-outline-variant bg-soft-cream/70 shrink-0">
          <div>
            <h2 className="font-headline text-[18px] font-bold text-midnight-navy">
              {isEditing ? 'Edit Project' : 'Add Project to Portfolio'}
            </h2>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              Apna kaam Photo, YouTube/Drive Video ya Live Link ke sath showcase karein
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full hover:bg-mist flex items-center justify-center text-midnight-navy shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-6 flex flex-col gap-4">
          {/* Media Type Selector */}
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] text-midnight-navy">Media Type</span>
            <div className="grid grid-cols-3 gap-2">
              {MEDIA_OPTIONS.map((opt) => {
                const active = mediaType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMediaType(opt.id)}
                    className={`min-h-[58px] p-2.5 rounded-md border text-left flex flex-col gap-0.5 transition-all ${
                      active
                        ? 'border-midnight-navy bg-midnight-navy text-pure-white shadow-sm'
                        : 'border-light-outline-variant bg-light-surface text-midnight-navy hover:bg-mist'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-label text-[12.5px]">
                      <span className="material-symbols-outlined text-[18px]">{opt.icon}</span>
                      <span>{opt.label}</span>
                    </span>
                    <span
                      className={`text-[10.5px] leading-tight hidden sm:block ${
                        active ? 'text-pure-white/80' : 'text-light-on-surface-variant'
                      }`}
                    >
                      {opt.helper}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Media Preview */}
          <div className="relative rounded-md overflow-hidden border border-light-outline-variant bg-midnight-navy aspect-[16/8]">
            <img
              src={previewBanner}
              alt="Preview"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1224]/75 via-transparent to-transparent flex items-end justify-between p-3">
              <div className="text-pure-white text-[12px] font-label flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${CATEGORY_ACCENT[category].dot}`} />
                <span>{category}</span>
                <span className="opacity-60">·</span>
                <span className="capitalize">{visibility}</span>
              </div>
              {mediaType === 'video' && (
                <div className="w-9 h-9 rounded-full bg-pure-white/25 backdrop-blur-xs flex items-center justify-center text-pure-white">
                  <span className="material-symbols-outlined text-[20px]">play_arrow</span>
                </div>
              )}
            </div>
          </div>

          {/* Category + Visibility */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="flex flex-col gap-1">
              <label htmlFor="edit-cat" className="font-label text-[12px] text-midnight-navy">
                Category
              </label>
              <select
                id="edit-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as PortfolioCategory)}
                className="min-h-[42px] rounded-sm border border-light-outline-variant px-3 font-body text-[13px] text-midnight-navy bg-light-surface"
              >
                {PORTFOLIO_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="edit-vis" className="font-label text-[12px] text-midnight-navy">
                Visibility
              </label>
              <select
                id="edit-vis"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as 'private' | 'public')}
                className="min-h-[42px] rounded-sm border border-light-outline-variant px-3 font-body text-[13px] text-midnight-navy bg-light-surface"
              >
                <option value="public">Public Showcase (Sab ko nazar aye)</option>
                <option value="private">Private Only (Sirf mujhe aur admin ko)</option>
              </select>
            </div>
          </div>

          {/* Title & Description */}
          <div className="flex flex-col gap-1">
            <label htmlFor="edit-title" className="font-label text-[12px] text-midnight-navy">
              Project Title
            </label>
            <input
              id="edit-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Maslan: Sadiqabad Cafe Promo Video ya Brand Kit"
              className="min-h-[42px] rounded-sm border border-light-outline-variant px-3 font-body text-[13.5px] text-midnight-navy"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="edit-desc" className="font-label text-[12px] text-midnight-navy">
              Summary
            </label>
            <textarea
              id="edit-desc"
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Is project mein aap ne kya banaya aur kaun se tools istemal kiye..."
              className="rounded-sm border border-light-outline-variant p-3 font-body text-[13.5px] text-midnight-navy"
            />
          </div>

          {/* Video Link (highlighted when mediaType=video, optional otherwise) */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="edit-video" className="font-label text-[12px] text-midnight-navy">
              External Video URL (YouTube / Google Drive){mediaType === 'video' ? ' *' : ' (Optional)'}
            </label>
            <input
              id="edit-video"
              type="url"
              value={externalVideoUrl}
              onChange={(e) => setExternalVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... ya https://drive.google.com/file/d/..."
              className={`min-h-[42px] rounded-sm border px-3 font-body text-[13px] text-midnight-navy ${
                externalVideoUrl.trim() && !videoCheck.valid
                  ? 'border-danger bg-danger/5'
                  : 'border-light-outline-variant'
              }`}
            />
            {externalVideoUrl.trim() && !videoCheck.valid ? (
              <p className="font-body text-[11.5px] text-danger">{videoCheck.reason}</p>
            ) : externalVideoUrl.trim() && videoPreview.provider !== 'none' ? (
              <div className="flex items-center gap-2 text-[11.5px] text-inspire-teal font-label">
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                <span>{videoPreview.label} detected — Lightbox mein direct preview chalay ga</span>
              </div>
            ) : (
              <p className="font-body text-[11px] text-light-on-surface-variant">
                Direct video file upload allowed nahi — sirf YouTube ya Google Drive link lagayein.
              </p>
            )}
          </div>

          {/* Live URL + Skills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="flex flex-col gap-1">
              <label htmlFor="edit-live" className="font-label text-[12px] text-midnight-navy">
                Live URL (Optional)
              </label>
              <input
                id="edit-live"
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://..."
                className="min-h-[42px] rounded-sm border border-light-outline-variant px-3 font-body text-[13px] text-midnight-navy"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="edit-skills" className="font-label text-[12px] text-midnight-navy">
                Skills (comma se alag karein)
              </label>
              <input
                id="edit-skills"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="Canva, Logo Design, Reels"
                className="min-h-[42px] rounded-sm border border-light-outline-variant px-3 font-body text-[13px] text-midnight-navy"
              />
            </div>
          </div>

          {/* Photo Upload + Gallery Presets */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label htmlFor="edit-img" className="font-label text-[12px] text-midnight-navy">
                {mediaType === 'video' ? 'Cover Thumbnail (Optional)' : 'Project Photo / Screenshot'}
              </label>
              <label
                htmlFor="edit-img"
                className="min-h-[34px] px-3 rounded-sm bg-mist text-midnight-navy font-label text-[11.5px] inline-flex items-center gap-1.5 cursor-pointer hover:bg-light-outline-variant/50 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">upload</span>
                <span>Upload Image</span>
              </label>
              <input
                id="edit-img"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageFile}
                className="sr-only"
              />
            </div>
            {imageError && <p className="font-body text-[11.5px] text-danger">{imageError}</p>}
            <div className="flex flex-col gap-1">
              <span className="font-body text-[11px] text-light-on-surface-variant">
                Ya academy presets mein se koi tasweer chunein:
              </span>
              <div className="grid grid-cols-5 gap-2">
                {PORTFOLIO_IMAGE_PRESETS.map((preset) => {
                  const selected = imageUrl === preset.url;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setImageUrl(preset.url);
                        setImageError('');
                      }}
                      title={preset.label}
                      className={`relative rounded-sm overflow-hidden aspect-[4/3] border-2 transition-all ${
                        selected
                          ? 'border-inspire-teal ring-2 ring-inspire-teal/30'
                          : 'border-transparent hover:border-light-outline-variant'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {formError && (
            <div className="p-3 rounded-sm bg-danger/10 border border-danger/30 font-body text-[12.5px] text-danger">
              {formError}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-light-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-sm border border-light-outline-variant text-midnight-navy font-label text-[13px] hover:bg-mist transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 rounded-sm bg-midnight-navy text-pure-white font-label text-[13px] inline-flex items-center gap-1.5 hover:bg-light-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">check</span>
              <span>{isEditing ? 'Update Project' : 'Save Project'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
