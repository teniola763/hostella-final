/**
 * theme.ts
 * Centralized gender-aware theme tokens.
 *  - Girls: soft baby-pink, blush, dreamy & girly
 *  - Boys:  clean sky-blue / navy, sharp & aesthetic
 */
import { useTheme } from '@/contexts/ThemeContext';

export interface ThemeTokens {
  primary:      string;
  primary2:     string;
  primary3:     string;
  primaryDark:  string;

  primaryBg:    string;
  primaryBg2:   string;
  cardBg:       string;

  gradient:     string;
  pageBg:       string;
  buttonGrad:   string;
  ringGrad:     string;

  accent:       string;
  accent2:      string;
  tagColors:    string[];

  textPrimary:  string;
  textMuted:    string;
  border:       string;
  shadow:       string;

  emoji:        string;
  emojiSet:     string[];

  isGirls:      boolean;
  isBoys:       boolean;
}

export function useThemeTokens(): ThemeTokens {
  const { theme } = useTheme();
  const isGirls = theme === 'girls';
  const isBoys  = theme === 'boys';

  // ─── GIRLS — Soft baby pink, blush, dreamy ──────────────
  if (isGirls) return {
    primary:      '#f9a8d4',   // soft baby pink (pink-300)
    primary2:     '#fbcfe8',   // blush (pink-200)
    primary3:     '#fce7f3',   // cotton candy (pink-100)
    primaryDark:  '#ec4899',   // hot pink for accents/contrast (pink-500)

    primaryBg:    'rgba(249,168,212,0.10)',
    primaryBg2:   'rgba(251,207,232,0.18)',
    cardBg:       'rgba(255,255,255,0.85)',

    gradient:     'linear-gradient(135deg, #fbcfe8 0%, #f9a8d4 50%, #fde2e9 100%)',
    pageBg:       `
      radial-gradient(ellipse at 80% 0%,  rgba(249,168,212,0.45) 0%, transparent 55%),
      radial-gradient(ellipse at 0% 100%, rgba(251,207,232,0.55) 0%, transparent 55%),
      #fce7f3
    `,
    buttonGrad:   'linear-gradient(135deg, #f9a8d4 0%, #ec4899 100%)',
    ringGrad:     'linear-gradient(135deg, #fbcfe8 0%, #f9a8d4 50%, #ec4899 100%)',

    accent:       '#ec4899',
    accent2:      '#f9a8d4',
    tagColors:    ['#fdf2f8', '#fce7f3', '#fbcfe8', '#fdf2f8', '#fef7f9'],

    textPrimary:  '#831843',   // deep pink-rose for headings (pink-900)
    textMuted:    '#9d6b85',   // muted mauve
    border:       'rgba(249,168,212,0.18)',
    shadow:       'rgba(236,72,153,0.18)',

    emoji:        '🌸',
    emojiSet:     ['🌸', '💕', '🦋', '🌷', '🎀', '💐', '🌹', '🌺'],

    isGirls:      true,
    isBoys:       false,
  };

  // ─── BOYS — Clean sky blue, sharp, aesthetic ────────────
  if (isBoys) return {
    primary:      '#60a5fa',   // sky blue (blue-400)
    primary2:     '#93c5fd',   // soft blue (blue-300)
    primary3:     '#dbeafe',   // pale blue (blue-100)
    primaryDark:  '#2563eb',   // royal blue for contrast (blue-600)

    primaryBg:    'rgba(96,165,250,0.10)',
    primaryBg2:   'rgba(147,197,253,0.15)',
    cardBg:       'rgba(255,255,255,0.85)',

    gradient:     'linear-gradient(135deg, #60a5fa 0%, #3b82f6 50%, #2563eb 100%)',
    pageBg:       `
      radial-gradient(ellipse at 80% 0%,  rgba(147,197,253,0.55) 0%, transparent 55%),
      radial-gradient(ellipse at 0% 100%, rgba(219,234,254,0.7)  0%, transparent 55%),
      radial-gradient(ellipse at 50% 30%, rgba(186,230,253,0.35) 0%, transparent 60%),
      #f5faff
    `,
    buttonGrad:   'linear-gradient(135deg, #60a5fa 0%, #2563eb 100%)',
    ringGrad:     'linear-gradient(135deg, #93c5fd 0%, #3b82f6 50%, #1e40af 100%)',

    accent:       '#2563eb',
    accent2:      '#60a5fa',
    tagColors:    ['#eff6ff', '#dbeafe', '#bfdbfe', '#e0f2fe', '#f0f9ff'],

    textPrimary:  '#1e3a8a',   // deep navy for headings
    textMuted:    '#64748b',   // slate
    border:       'rgba(96,165,250,0.18)',
    shadow:       'rgba(37,99,235,0.20)',

    emoji:        '⚡',
    emojiSet:     ['⚡', '🌊', '🏀', '🎮', '🏆', '🌌', '⚽', '🚀'],

    isGirls:      false,
    isBoys:       true,
  };

  // ─── NEUTRAL (landing / auth pages only) ────────────────
  return {
    primary:      '#a855f7',
    primary2:     '#c084fc',
    primary3:     '#e9d5ff',
    primaryDark:  '#7c3aed',
    primaryBg:    'rgba(168,85,247,0.10)',
    primaryBg2:   'rgba(192,132,252,0.08)',
    cardBg:       'rgba(255,255,255,0.85)',
    gradient:     'linear-gradient(135deg, #a855f7, #c084fc)',
    pageBg:       'radial-gradient(ellipse at 80% 0%, rgba(233,213,255,0.4) 0%, transparent 55%), #fff',
    buttonGrad:   'linear-gradient(135deg, #a855f7, #c084fc)',
    ringGrad:     'linear-gradient(135deg, #7c3aed, #a855f7)',
    accent:       '#a855f7',
    accent2:      '#c084fc',
    tagColors:    ['#ede9fe', '#ddd6fe', '#c4b5fd', '#f5f3ff'],
    textPrimary:  '#1a1a2e',
    textMuted:    '#9ca3af',
    border:       'rgba(168,85,247,0.15)',
    shadow:       'rgba(168,85,247,0.25)',
    emoji:        '✨',
    emojiSet:     ['✨', '⭐', '🌟', '💫'],
    isGirls:      false,
    isBoys:       false,
  };
}