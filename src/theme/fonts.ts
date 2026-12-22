import { fonts } from './tokens';

/**
 * Font assets. Ship the two families in assets/fonts and register them once:
 *
 *   expo:  useFonts(fontAssets)
 *   bare:  react-native.config.js -> assets: ['./assets/fonts'], then `npx react-native-asset`
 *
 * Display + numerals are Alan Sans (OFL). Body is IBM Plex Sans Arabic (OFL).
 */
export const fontAssets = {
  AlanSans: require('../../assets/fonts/AlanSans-Variable.ttf'),
  JetBrainsMono: require('../../assets/fonts/JetBrainsMono-Medium.ttf'),
  IBMPlexSansArabic: require('../../assets/fonts/IBMPlexSansArabic-Regular.ttf'),
  'IBMPlexSansArabic-Medium': require('../../assets/fonts/IBMPlexSansArabic-Medium.ttf'),
  'IBMPlexSansArabic-SemiBold': require('../../assets/fonts/IBMPlexSansArabic-SemiBold.ttf'),
  'IBMPlexSansArabic-Bold': require('../../assets/fonts/IBMPlexSansArabic-Bold.ttf'),
} as const;

export const fontFamily = {
  display: fonts.display,
  numerals: fonts.numerals,
  body: fonts.body,
  bodyMedium: 'IBMPlexSansArabic-Medium',
  bodySemibold: 'IBMPlexSansArabic-SemiBold',
  bodyBold: 'IBMPlexSansArabic-Bold',
} as const;
