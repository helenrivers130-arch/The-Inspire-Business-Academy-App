import type { PortfolioCategory, PortfolioProject } from '../types/academy';
import { ACADEMY_ASSETS } from './assets';

export const PORTFOLIO_CATEGORIES: PortfolioCategory[] = [
  'Web Development',
  'Graphic Design',
  'Video Editing',
  'MS Office',
  'AI & Apps',
  'Social Media',
  'Other',
];

export interface CoverPreset {
  id: string;
  label: string;
  type: 'image' | 'gradient';
  value: string;
  previewClass: string;
}

export const COVER_PRESETS: CoverPreset[] = [
  {
    id: 'midnight-royal',
    label: 'Midnight Royal',
    type: 'gradient',
    value: 'linear-gradient(135deg, #14213D 0%, #243A6B 48%, #3949AB 100%)',
    previewClass: 'bg-gradient-to-br from-[#14213D] via-[#243A6B] to-[#3949AB]',
  },
  {
    id: 'teal-horizon',
    label: 'Teal Aurora',
    type: 'gradient',
    value: 'linear-gradient(135deg, #0F2E3E 0%, #0F766E 55%, #14B8A6 100%)',
    previewClass: 'bg-gradient-to-br from-[#0F2E3E] via-[#0F766E] to-[#14B8A6]',
  },
  {
    id: 'golden-crest',
    label: 'Golden Crest',
    type: 'gradient',
    value: 'linear-gradient(135deg, #14213D 0%, #312E81 55%, #B45309 100%)',
    previewClass: 'bg-gradient-to-br from-[#14213D] via-[#312E81] to-[#B45309]',
  },
  {
    id: 'lab-hero',
    label: 'Academy Lab',
    type: 'image',
    value: ACADEMY_ASSETS.heroLab,
    previewClass: 'bg-[#14213D]',
  },
  {
    id: 'creative-studio',
    label: 'Creative Studio',
    type: 'image',
    value: ACADEMY_ASSETS.creativeTrack,
    previewClass: 'bg-[#14213D]',
  },
  {
    id: 'web-ai',
    label: 'Tech Workspace',
    type: 'image',
    value: ACADEMY_ASSETS.webAiTrack,
    previewClass: 'bg-[#14213D]',
  },
];

export const PORTFOLIO_IMAGE_PRESETS = [
  { label: 'Web & AI Lab', url: ACADEMY_ASSETS.webAiTrack },
  { label: 'Graphic & Video', url: ACADEMY_ASSETS.creativeTrack },
  { label: 'MS Office Desk', url: ACADEMY_ASSETS.officeTrack },
  { label: 'Typing Studio', url: ACADEMY_ASSETS.typingTrack },
  { label: 'Academy Classroom', url: ACADEMY_ASSETS.classroom },
];

export const CATEGORY_ACCENT: Record<
  PortfolioCategory,
  { text: string; bg: string; dot: string; gradient: string; icon: string }
> = {
  'Web Development': {
    text: 'text-[#3949AB]',
    bg: 'bg-[#EEF2FF]',
    dot: 'bg-[#3949AB]',
    gradient: 'from-[#14213D] to-[#3949AB]',
    icon: 'code',
  },
  'Graphic Design': {
    text: 'text-[#B45309]',
    bg: 'bg-[#FFFBEB]',
    dot: 'bg-[#F4B544]',
    gradient: 'from-[#78350F] to-[#F4B544]',
    icon: 'palette',
  },
  'Video Editing': {
    text: 'text-[#0F766E]',
    bg: 'bg-[#F0FDFA]',
    dot: 'bg-[#14B8A6]',
    gradient: 'from-[#134E4A] to-[#14B8A6]',
    icon: 'movie',
  },
  'MS Office': {
    text: 'text-[#1D4ED8]',
    bg: 'bg-[#EFF6FF]',
    dot: 'bg-[#4F7CFF]',
    gradient: 'from-[#1E3A8A] to-[#4F7CFF]',
    icon: 'table_chart',
  },
  'AI & Apps': {
    text: 'text-[#4338CA]',
    bg: 'bg-[#EEF2FF]',
    dot: 'bg-[#4F7CFF]',
    gradient: 'from-[#14213D] to-[#4F7CFF]',
    icon: 'smart_toy',
  },
  'Social Media': {
    text: 'text-[#9F1239]',
    bg: 'bg-[#FFF1F2]',
    dot: 'bg-[#E11D48]',
    gradient: 'from-[#4C0519] to-[#E11D48]',
    icon: 'campaign',
  },
  Other: {
    text: 'text-midnight-navy',
    bg: 'bg-mist',
    dot: 'bg-midnight-navy',
    gradient: 'from-[#14213D] to-[#334155]',
    icon: 'folder_special',
  },
};

export interface ParsedVideoPreview {
  provider: 'youtube' | 'drive' | 'external' | 'none';
  embedUrl?: string;
  thumbUrl?: string;
  externalUrl?: string;
  label: string;
}

export function parseVideoPreview(url?: string): ParsedVideoPreview {
  const raw = (url || '').trim();
  if (!raw) return { provider: 'none', label: 'No Video' };

  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase();

    // YouTube: watch?v=, youtu.be/, /shorts/, /embed/
    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      let videoId = '';
      if (host.includes('youtu.be')) {
        videoId = u.pathname.replace('/', '').split('/')[0] || '';
      } else if (u.pathname.startsWith('/shorts/')) {
        videoId = u.pathname.split('/shorts/')[1]?.split('/')[0] || '';
      } else if (u.pathname.startsWith('/embed/')) {
        videoId = u.pathname.split('/embed/')[1]?.split('/')[0] || '';
      } else {
        videoId = u.searchParams.get('v') || '';
      }

      if (videoId && /^[a-zA-Z0-9_-]{6,15}$/.test(videoId)) {
        return {
          provider: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${videoId}?rel=0`,
          thumbUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
          externalUrl: raw,
          label: 'YouTube Video',
        };
      }

      return {
        provider: 'external',
        externalUrl: raw,
        label: 'YouTube Link',
      };
    }

    // Google Drive: /file/d/{id}/view
    if (host.includes('drive.google.com')) {
      const match = u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const id = match?.[1] || u.searchParams.get('id');
      if (id) {
        return {
          provider: 'drive',
          embedUrl: `https://drive.google.com/file/d/${id}/preview`,
          externalUrl: raw,
          label: 'Google Drive Video',
        };
      }
      return {
        provider: 'external',
        externalUrl: raw,
        label: 'Google Drive Link',
      };
    }

    return { provider: 'external', externalUrl: raw, label: 'External Video' };
  } catch {
    return { provider: 'external', externalUrl: raw, label: 'External Video' };
  }
}

export function inferProjectCategory(project: PortfolioProject): PortfolioCategory {
  if (project.category) return project.category;
  const hay = `${project.title} ${project.description} ${project.skills.join(' ')}`.toLowerCase();
  if (hay.includes('video') || hay.includes('reel') || hay.includes('edit')) return 'Video Editing';
  if (hay.includes('graphic') || hay.includes('logo') || hay.includes('poster') || hay.includes('design') || hay.includes('thumbnail')) return 'Graphic Design';
  if (hay.includes('excel') || hay.includes('word') || hay.includes('powerpoint') || hay.includes('office') || hay.includes('invoice')) return 'MS Office';
  if (hay.includes('android') || hay.includes('app') || hay.includes('ai ')) return 'AI & Apps';
  if (hay.includes('youtube') || hay.includes('facebook') || hay.includes('social')) return 'Social Media';
  if (hay.includes('web') || hay.includes('html') || hay.includes('css') || hay.includes('website')) return 'Web Development';
  return 'Other';
}

export function inferMediaType(project: PortfolioProject): 'photo' | 'video' | 'link' {
  if (project.mediaType) return project.mediaType;
  if (project.externalVideoUrl?.trim()) return 'video';
  if (project.liveUrl?.trim()) return 'link';
  return 'photo';
}

export function isValidExternalVideoUrl(url: string): { valid: boolean; reason?: string } {
  const trimmed = url.trim();
  if (!trimmed) return { valid: true };
  const lower = trimmed.toLowerCase();
  const hasProhibitedExt = ['.mp4', '.mov', '.webm', '.avi', '.mkv'].some((ext) => lower.includes(ext));
  if (hasProhibitedExt) {
    return {
      valid: false,
      reason: 'Direct video file allowed nahi hai — YouTube ya Google Drive ka link lagayein.',
    };
  }
  const isAllowedHost =
    lower.includes('youtube.com') || lower.includes('youtu.be') || lower.includes('drive.google.com');
  if (!isAllowedHost) {
    return {
      valid: false,
      reason: 'Sirf YouTube ya Google Drive video link qabool kiya jata hai.',
    };
  }
  return { valid: true };
}
