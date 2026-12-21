import { I18nManager, type TextStyle, type ViewStyle } from 'react-native';
import { useTheme, type Direction } from './theme/ThemeProvider';

/**
 * RTL helpers. Every component in the library lays itself out through these,
 * so a single `direction` on ThemeProvider flips the whole app without
 * touching component code.
 */
/**
 * Row direction for flex containers. Always 'row'.
 *
 * RTL ordering is the platform's job: React Native flips `row` itself when
 * I18nManager.isRTL is on, and the web build flips it through CSS `direction`
 * on the document. Returning 'row-reverse' here flips a second time and undoes
 * the RTL layout - a bug we shipped once and caught in the gallery.
 */
export function row(_dir: Direction): 'row' {
  return 'row';
}

export function textAlign(dir: Direction): TextStyle['textAlign'] {
  return dir === 'rtl' ? 'right' : 'left';
}

export function startEnd(dir: Direction): Pick<ViewStyle, 'flexDirection'> {
  return { flexDirection: row(dir) };
}

/** Physical side of the logical start edge, for absolute positioning. */
export function startSide(dir: Direction): 'left' | 'right' {
  return dir === 'rtl' ? 'right' : 'left';
}

export function endSide(dir: Direction): 'left' | 'right' {
  return dir === 'rtl' ? 'left' : 'right';
}

export function useDirection(): Direction {
  return useTheme().direction;
}

/** Device-level RTL flag, for the rare case a native prop is needed. */
export const isNativeRTL = I18nManager.isRTL;
