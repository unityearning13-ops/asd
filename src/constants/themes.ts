import { ThemeId } from '../types';

export interface ThemeTokens {
  id: ThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  bgClass: string;
  surfaceClass: string;
  surfaceElevatedClass: string;
  borderClass: string;
  textPrimaryClass: string;
  textSecondaryClass: string;
  textMutedClass: string;
  accentBgClass: string;
  accentTextClass: string;
  accentRingClass: string;
  progressTrackClass: string;
  progressFillClass: string;
  /** Hex values for ambient visual effects & theme swatches */
  previewBg: string;
  previewSurface: string;
  previewAccent: string;
  auraPrimary: string;
  auraSecondary: string;
  gridStroke: string;
}

export const THEMES: Record<ThemeId, ThemeTokens> = {
  'alabaster-white': {
    id: 'alabaster-white',
    name: 'Alabaster White',
    subtitle: 'Crisp gallery daylight',
    isDark: false,
    bgClass: 'bg-[#FAFAFB]',
    surfaceClass: 'bg-white',
    surfaceElevatedClass: 'bg-[#F4F5F7]',
    borderClass: 'border-[#E4E6EB]',
    textPrimaryClass: 'text-[#0F172A]',
    textSecondaryClass: 'text-[#334155]',
    textMutedClass: 'text-[#64748B]',
    accentBgClass: 'bg-[#1E40AF] text-white hover:bg-[#1E3A8A]',
    accentTextClass: 'text-[#1E40AF]',
    accentRingClass: 'focus-visible:ring-[#1E40AF]',
    progressTrackClass: 'bg-[#E2E8F0]',
    progressFillClass: 'bg-[#1E40AF]',
    previewBg: '#FAFAFB',
    previewSurface: '#FFFFFF',
    previewAccent: '#1E40AF',
    auraPrimary: 'rgba(30, 64, 175, 0.08)',
    auraSecondary: 'rgba(14, 165, 233, 0.06)',
    gridStroke: 'rgba(15, 23, 42, 0.045)',
  },
  'obsidian-black': {
    id: 'obsidian-black',
    name: 'Obsidian Black',
    subtitle: 'Deep broadcast studio',
    isDark: true,
    bgClass: 'bg-[#090A0D]',
    surfaceClass: 'bg-[#12141A]',
    surfaceElevatedClass: 'bg-[#191C24]',
    borderClass: 'border-white/10',
    textPrimaryClass: 'text-[#F8FAFC]',
    textSecondaryClass: 'text-[#CBD5E1]',
    textMutedClass: 'text-[#94A3B8]',
    accentBgClass: 'bg-[#F59E0B] text-[#090A0D] hover:bg-[#D97706]',
    accentTextClass: 'text-[#FBBF24]',
    accentRingClass: 'focus-visible:ring-[#F59E0B]',
    progressTrackClass: 'bg-white/10',
    progressFillClass: 'bg-[#F59E0B]',
    previewBg: '#090A0D',
    previewSurface: '#12141A',
    previewAccent: '#F59E0B',
    auraPrimary: 'rgba(245, 158, 11, 0.11)',
    auraSecondary: 'rgba(148, 163, 184, 0.08)',
    gridStroke: 'rgba(248, 250, 252, 0.045)',
  },
  'midnight-cobalt': {
    id: 'midnight-cobalt',
    name: 'Midnight Cobalt',
    subtitle: 'Executive keynote navy',
    isDark: true,
    bgClass: 'bg-[#070D19]',
    surfaceClass: 'bg-[#0F172A]',
    surfaceElevatedClass: 'bg-[#162036]',
    borderClass: 'border-[#1E293B]',
    textPrimaryClass: 'text-[#F1F5F9]',
    textSecondaryClass: 'text-[#CBD5E1]',
    textMutedClass: 'text-[#94A3B8]',
    accentBgClass: 'bg-[#38BDF8] text-[#070D19] hover:bg-[#0EA5E9]',
    accentTextClass: 'text-[#38BDF8]',
    accentRingClass: 'focus-visible:ring-[#38BDF8]',
    progressTrackClass: 'bg-[#1E293B]',
    progressFillClass: 'bg-[#38BDF8]',
    previewBg: '#070D19',
    previewSurface: '#0F172A',
    previewAccent: '#38BDF8',
    auraPrimary: 'rgba(56, 189, 248, 0.13)',
    auraSecondary: 'rgba(37, 99, 235, 0.12)',
    gridStroke: 'rgba(148, 163, 184, 0.06)',
  },
  'emerald-editorial': {
    id: 'emerald-editorial',
    name: 'Emerald Atelier',
    subtitle: 'Calm forest slate',
    isDark: true,
    bgClass: 'bg-[#061311]',
    surfaceClass: 'bg-[#0B1D1A]',
    surfaceElevatedClass: 'bg-[#112824]',
    borderClass: 'border-[#1B3A34]',
    textPrimaryClass: 'text-[#F3F7F6]',
    textSecondaryClass: 'text-[#C6D8D4]',
    textMutedClass: 'text-[#89A7A1]',
    accentBgClass: 'bg-[#10B981] text-[#04100E] hover:bg-[#059669]',
    accentTextClass: 'text-[#34D399]',
    accentRingClass: 'focus-visible:ring-[#10B981]',
    progressTrackClass: 'bg-[#16302B]',
    progressFillClass: 'bg-[#10B981]',
    previewBg: '#061311',
    previewSurface: '#0B1D1A',
    previewAccent: '#10B981',
    auraPrimary: 'rgba(16, 185, 129, 0.13)',
    auraSecondary: 'rgba(20, 184, 166, 0.09)',
    gridStroke: 'rgba(209, 250, 229, 0.045)',
  },
  'royal-ivory': {
    id: 'royal-ivory',
    name: 'Warm Linen',
    subtitle: 'Editorial ivory & bronze',
    isDark: false,
    bgClass: 'bg-[#F7F4EE]',
    surfaceClass: 'bg-[#FFFDF9]',
    surfaceElevatedClass: 'bg-[#EFEAE0]',
    borderClass: 'border-[#E2DBD0]',
    textPrimaryClass: 'text-[#1C1917]',
    textSecondaryClass: 'text-[#44403C]',
    textMutedClass: 'text-[#78716C]',
    accentBgClass: 'bg-[#9A3412] text-[#FFFDF9] hover:bg-[#7C2D12]',
    accentTextClass: 'text-[#9A3412]',
    accentRingClass: 'focus-visible:ring-[#9A3412]',
    progressTrackClass: 'bg-[#E5DFD5]',
    progressFillClass: 'bg-[#9A3412]',
    previewBg: '#F7F4EE',
    previewSurface: '#FFFDF9',
    previewAccent: '#9A3412',
    auraPrimary: 'rgba(154, 52, 18, 0.08)',
    auraSecondary: 'rgba(217, 119, 6, 0.07)',
    gridStroke: 'rgba(28, 25, 23, 0.045)',
  },
};

export const THEME_LIST = Object.values(THEMES);
