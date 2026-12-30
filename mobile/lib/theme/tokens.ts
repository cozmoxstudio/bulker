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
  /* The identity pass (30 Dec 2026): a flatter, calmer field than the first
     brand pass. Cards are solid surfaces with a hairline edge instead of frosted
     glass, so the depth comes from one step of grey and one 1px line rather than
     a blur and a heavy shadow. Calibration Amber is untouched - it is still the
     only accent - and every semantic colour keeps its role and its contrast. */
  canvas: '#101216',
  surface: '#1E232B',
  /** A tile: the card surface, no edge - one step of grey over the field is the whole separation. */
  surfaceTile: '#1E232B',
  surfaceRaised: '#272E37',
  surfaceSunken: '#161A21',
  surfaceGlass: 'rgba(30, 35, 43, 0.72)',

  line: '#2C333D',
  lineSoft: '#242A33',
  lineStrong: '#3A434E',

  text: '#F2F4F6',
  /** Secondary text: 5.4:1 on the card, 6.1:1 on the field. */
  textMuted: '#8D96A1',
  /** Tertiary text: 4.8:1 on the card. */
  textDim: '#868F9A',
  textInverse: '#101216',

  accent: '#E06D1F',
  accentPressed: '#C85E17',
  accentSoft: 'rgba(224, 109, 31, 0.16)',
  accentLine: 'rgba(224, 109, 31, 0.42)',

  canvasDeep: '#0A0C0F',
  gradientTop: '#15191F',
  gradientMid: '#12151A',
  /** Gradient colour at 40% down the screen: the seam a full-bleed hero fades into. */
  gradientSeam: '#101216',
  gradientBottom: '#0C0E11',
  /** Chips and small elements: one step above the card. */
  glassFill: '#222831',
  /** Content panels: the card surface itself. */
  glassFillPanel: '#1E232B',
  glassBorder: '#2C333D',
  /** The tab bar, which sits over the field rather than over photography. */
  glassFillDark: '#181C22',
  glassHighlight: 'rgba(242, 244, 246, 0.08)',

  success: '#4F8A6B',
  successSoft: 'rgba(79, 138, 107, 0.16)',
  warn: '#C9A227',
  warnSoft: 'rgba(201, 162, 39, 0.16)',
  danger: '#C0453F',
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

  scrim: 'rgba(8, 10, 12, 0.66)',
  overlay: 'rgba(8, 10, 12, 0.88)',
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
  xs: 8,
  sm: 12,
  /** chips and fields: the 14 the identity pass asks for */
  md: 14,
  lg: 18,
  /** cards: 22, the top of the 20-24 band */
  xl: 22,
  /** the identity pass's card corner */
  xxl: 24,
  pill: 999,
} as const;

export const border = {
  hair: 1,
  thin: 1.5,
  thick: 2,
  ring: 3,
} as const;

/**
 * Type scale, generated on typescale.com: Minor Third (1.200) from a 17 px body.
 *
 * The nine steps are the site's own px readout at font-size 17, scale 1.200
 * (https://typescale.com/?size=17&scale=1.2, PX tab):
 *   50.76 · 42.30 · 35.25 · 29.38 · 24.48 · 20.40 · 17 · 14.17 · 11.81
 *
 * Why a 17 px body: IBM Plex Sans Arabic sets Arabic optically smaller than
 * Latin on the same em, so a 16 px Latin body reads like a 15 px Arabic one.
 * 17 is the smallest body that gives an Arabic reader the same read a 16 px
 * Latin body gives, and it is the platform body size on iOS.
 *
 * Why 1.200 instead of the hand-written 1.25: at 1.25 the two steps below the
 * body fall to 12.8 and 10.24, and this app puts its most-used text there
 * (caption 115 uses, micro 108). At 1.200 they land on 14.17 and 11.81, which
 * Arabic can still carry at 390 pt.
 *
 * `label` sits on the caption step. Ten names, nine steps: the old scale had
 * caption 12 and label 13 one pixel apart, which was a rounding rather than a
 * step. On the body step the field labels in حسابي wrapped («هدف الوزن» broke
 * over two lines), so label takes the caption step and keeps its role through
 * semibold weight and full-contrast colour instead of 1 px of size.
 */
export const type = {
  /** One step below micro (11.81 / 1.2): badge counts, chart axis, avatar initials. */
  microSm: 9.84,
  micro: 11.81,
  caption: 14.17,
  label: 14.17,
  body: 17,
  bodyLg: 20.4,
  title: 24.48,
  titleLg: 29.38,
  display: 35.25,
  displayLg: 42.3,
  /** The one big number on a screen: home's stat tiles, the day's total. */
  num: 48,
  /** A stat tile's figure. */
  numTile: 56,
  /** The headline figure a screen is built around. */
  numHero: 64,
  hero: 50.76,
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
  /* The identity pass leans on the 1px edge, so the shadow is a hint under the
     card, not the thing that separates it from the field. */
  card: {
    shadowColor: '#05070A',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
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
  controlSm: 44,
  controlMd: 44,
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
