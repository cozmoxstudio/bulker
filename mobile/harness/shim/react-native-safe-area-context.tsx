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

const ZERO: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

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
  return { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
}

export const initialWindowMetrics = { insets: ZERO, frame: { x: 0, y: 0, width: 0, height: 0 } };
