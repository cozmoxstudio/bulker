/**
 * Bulker design tokens — dark theme.
 *
 * Colours come from the Bulker Brand Style Guide (Google Doc, Bulker Drive folder,
 * read 21 Dec 2026): Cast Iron #1C1F22, Calibration Amber #E06D1F, Steel Slate
 * #3B4954, Chalk White #F4F5F6, Raw Concrete #B8BEC4. The intermediate surface
 * and line steps are derived from those five; nothing here is an invented hue.
 *
 * ONE ACCENT. Calibration Amber is the only accent. Semantic colours are muted
 * so they never read as a second accent, and the chart ramp is the accent plus
 * steel and concrete greys.
 */

export const color = {
  canvas: '#1C1F22',
  surface: '#23272B',
  surfaceRaised: '#2B3035',
  surfaceSunken: '#171A1C',
  surfaceGlass: 'rgba(35, 39, 43, 0.72)',

  line: '#33393F',
  lineSoft: '#282D31',
  lineStrong: '#3B4954',

  text: '#F4F5F6',
  textMuted: '#B8BEC4',
  /** Secondary text. Raised from #7C858C: it read 3.55:1 on surfaceRaised
   *  and 4.0:1 on surface, under the 4.5:1 floor for small text. */
  textDim: '#929BA3',
  textInverse: '#1C1F22',

  accent: '#E06D1F',
  accentPressed: '#C85E17',
  accentSoft: 'rgba(224, 109, 31, 0.14)',
  accentLine: 'rgba(224, 109, 31, 0.38)',

  // Surface depth. The gradient every screen sits on, and the glass used by
  // panels, chips and the tab bar. The gradient steps are Steel Slate #3B4954
  // darkened toward black - a darker step of the brand slate, not a new hue.
  canvasDeep: '#14171A',
  gradientTop: '#252B30',
  gradientMid: '#191D21',
  /** Gradient colour at 40% down the screen: the seam a full-bleed hero fades into. */
  gradientSeam: '#1C1F22',
  gradientBottom: '#15181B',
  /** Light glass: chips, small overlays, tab-bar buttons. Steel Slate, high alpha. */
  glassFill: 'rgba(59, 73, 84, 0.86)',
  /** Content panels: the same Steel Slate, low alpha, so they sit darker than chips. */
  glassFillPanel: 'rgba(59, 73, 84, 0.46)',
  glassBorder: 'rgba(184, 190, 196, 0.16)',
  /** Glass over the page field rather than over photography, e.g. the tab bar. */
  glassFillDark: 'rgba(28, 31, 34, 0.97)',
  glassHighlight: 'rgba(244, 245, 246, 0.14)',

  success: '#4F8A6B',
  successSoft: 'rgba(79, 138, 107, 0.16)',
  warn: '#C9A227',
  warnSoft: 'rgba(201, 162, 39, 0.16)',
  danger: '#C0453F',
  /** The red for text on dangerSoft: #C0453F reads 2.6:1 there, this 4.7:1. */
  dangerText: '#E87A72',
  dangerSoft: 'rgba(192, 69, 63, 0.16)',
  info: '#5B7FA6',
  infoSoft: 'rgba(91, 127, 166, 0.16)',

  chart1: '#E06D1F',
  chart2: '#9AA3AB',
  chart3: '#6B757D',
  chart4: '#C9CFD4',
  chart5: '#7F8B94',
  chart6: '#4E575E',

  scrim: 'rgba(15, 17, 19, 0.66)',
  overlay: 'rgba(15, 17, 19, 0.88)',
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
    shadowColor: '#0F1113',
    shadowOpacity: 0.4,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  sheet: {
    shadowColor: '#0F1113',
    shadowOpacity: 0.55,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: -8 },
    elevation: 14,
  },
  glow: {
    shadowColor: color.accent,
    shadowOpacity: 0.22,
    shadowRadius: 14,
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

/**
 * Numerals. Latin digits everywhere; `locl` off because in an Arabic-language
 * context the font would otherwise substitute Arabic-Indic digits for Latin
 * ones, which is what made the gallery look like it had two digit systems.
 */
export const numeralStyle = {
  fontFeatureSettings: '"locl" 0',
  fontVariant: ['tabular-nums'],
} as const;

export const fonts = {
  /** Alan Sans Black — headlines. */
  display: 'AlanSans',
  /** JetBrains Mono Medium (OFL) — every number, per the brand style guide. */
  numerals: 'JetBrainsMono',
  /** JetBrains Mono Medium, named explicitly where a number is set apart. */
  mono: 'JetBrainsMono',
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
