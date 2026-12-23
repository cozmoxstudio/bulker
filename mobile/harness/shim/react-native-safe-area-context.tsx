/**
 * Web shim for react-native-safe-area-context, used only by the click-through harness.
 *
 * The package's JS entry imports its native spec modules, which esbuild cannot resolve
 * against react-native-web. In a browser there are no system bars, so the insets are
 * zero - the same value the app gets on a device where the window is already inset.
 * The API surface is the one App.tsx uses; anything else the app starts to use has to
 * be added here, and that failure is the reminder.
 */
import React from 'react';
import { View } from 'react-native';

export type EdgeInsets = { top: number; right: number; bottom: number; left: number };

/**
 * The insets are real, not zero.
 *
 * A browser has no system bars, so this shim used to return zeros - and that is
 * exactly why the exercise tracker shipped with its title under the status bar and
 * its log button under the navigation bar: no render in this harness could ever
 * show the collision. Default to a 360x800 phone with a 24dp status bar and a
 * 48dp three-button navigation bar, and let a page override it with
 * ?safeTop=28&safeBottom=24 for a tall phone with gesture navigation.
 */
function fromQuery(name: string, fallback: number): number {
  if (typeof window === 'undefined') return fallback;
  const raw = new URLSearchParams(window.location.search).get(name);
  if (raw === null) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

const INSETS: EdgeInsets = {
  top: fromQuery('safeTop', 24),
  right: 0,
  bottom: fromQuery('safeBottom', 48),
  left: 0,
};

const ZERO: EdgeInsets = INSETS;

export function SafeAreaProvider({ children }: { children?: React.ReactNode; initialMetrics?: unknown }) {
  return <>{children}</>;
}

export function SafeAreaView({ children, style }: { children?: React.ReactNode; style?: unknown }) {
  return <View style={style as never}>{children}</View>;
}

export function useSafeAreaInsets(): EdgeInsets {
  return ZERO;
}

export function useSafeAreaFrame() {
  return {
    x: 0,
    y: 0,
    width: window.innerWidth,
    height: Math.max(0, window.innerHeight - INSETS.top - INSETS.bottom),
  };
}

export const initialWindowMetrics = { insets: INSETS, frame: { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight } };
