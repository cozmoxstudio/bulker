/**
 * Bulker design tokens — dark theme.
 * Every component reads from here. No hardcoded hex anywhere else.
 */

export const color = {
  // Base surfaces, darkest to lightest
  canvas: '#070910',
  surface: '#0E121B',
  surfaceRaised: '#151A25',
  surfaceSunken: '#0A0D14',
  surfaceGlass: 'rgba(21, 26, 37, 0.72)',

  // Lines
  line: '#232A38',
  lineSoft: '#1A2029',
  lineStrong: '#333D50',

  // Text
  text: '#EEF2F7',
  textMuted: '#98A2B5',
  textDim: '#616B7E',
  textInverse: '#070910',

  // Brand
  accent: '#CDFF3A',
  accentPressed: '#B5E62B',
  accentSoft: 'rgba(205, 255, 58, 0.12)',
  accentLine: 'rgba(205, 255, 58, 0.32)',

  // Semantic
  success: '#35D07F',
  successSoft: 'rgba(53, 208, 127, 0.14)',
  warn: '#FFB020',
  warnSoft: 'rgba(255, 176, 32, 0.14)',
  danger: '#FF5A5F',
  dangerSoft: 'rgba(255, 90, 95, 0.14)',
  info: '#6AA9FF',
  infoSoft: 'rgba(106, 169, 255, 0.14)',

  // Data viz ramp (ordered, colour-blind safe)
  chart1: '#CDFF3A',
  chart2: '#6AA9FF',
  chart3: '#B78BFF',
  chart4: '#FF8A4C',
  chart5: '#35D07F',
  chart6: '#FF6FA5',

  // Overlays
  scrim: 'rgba(4, 6, 10, 0.66)',
  overlay: 'rgba(4, 6, 10, 0.86)',
  transparent: 'transparent',
} as const;

export const space = {
  xxs: 2,
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 20,
  xxxl: 24,
  huge: 32,
  giant: 40,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const border = {
  hair: 1,
  thin: 1.5,
  thick: 2,
  ring: 3,
} as const;

/** 1.25 scale, base 14. Display steps use Alan Sans 900. */
export const type = {
  micro: 11,
  caption: 12,
  label: 13,
  body: 14,
  bodyLg: 16,
  title: 20,
  titleLg: 25,
  display: 31,
  displayLg: 39,
  hero: 49,
} as const;

export const leading = {
  tight: 1.1,
  snug: 1.25,
  normal: 1.45,
  loose: 1.6,
} as const;

export const weight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  black: '900',
} as const;

export const motion = {
  instant: 90,
  fast: 140,
  base: 220,
  slow: 320,
  slower: 480,
  easeOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  easeInOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
} as const;

export const elevation = {
  none: {},
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  sheet: {
    shadowColor: '#000000',
    shadowOpacity: 0.5,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: -8 },
    elevation: 14,
  },
  glow: {
    shadowColor: color.accent,
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
} as const;

export const size = {
  controlSm: 32,
  controlMd: 40,
  controlLg: 48,
  controlXl: 56,
  tabBar: 64,
  navBar: 56,
  avatarSm: 28,
  avatarMd: 40,
  avatarLg: 56,
  avatarXl: 80,
  hitSlop: 8,
} as const;

export const fonts = {
  /** Alan Sans Black — headlines and hero numerals. */
  display: 'AlanSans',
  /** Alan Sans Bold — counters, scores, tabular figures. */
  numerals: 'AlanSans-Bold',
  body: 'IBMPlexSansArabic',
  bodyMedium: 'IBMPlexSansArabic-Medium',
  bodySemibold: 'IBMPlexSansArabic-SemiBold',
  bodyBold: 'IBMPlexSansArabic-Bold',
} as const;

export const tokens = {
  color,
  space,
  radius,
  border,
  type,
  leading,
  weight,
  motion,
  elevation,
  size,
  fonts,
} as const;

export type Tokens = typeof tokens;
