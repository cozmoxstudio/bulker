/**
 * Web shim for react-native-reanimated, used only by the gallery preview.
 *
 * The app runs the wave on the UI thread: shared values written by a frame
 * callback, read by Skia's uniforms, never touching React. In a browser there is
 * no UI thread, so this shim makes a shared value a tiny store that re-renders the
 * one component holding it. That is more React work than the app does, and it is
 * exactly what a preview can afford: the numbers and the drawing stay the same.
 *
 * runOnJS is the identity function, and useAnimatedStyle simply evaluates the
 * style, because in the preview everything is already on the same thread.
 */
import React from 'react';
import { Image, ScrollView, Text, View } from 'react-native';

export function useSharedValue<T>(initial: T): { value: T } {
  const [, bump] = React.useReducer((n: number) => n + 1, 0);
  const box = React.useRef<{ v: T } | null>(null);
  if (!box.current) box.current = { v: initial };
  const api = React.useRef<{ value: T } | null>(null);
  if (!api.current) {
    api.current = {
      get value() {
        return box.current!.v;
      },
      set value(next: T) {
        box.current!.v = next;
        bump();
      },
    };
  }
  return api.current;
}

export function useDerivedValue<T>(fn: () => T): { readonly value: T } {
  const latest = React.useRef(fn);
  latest.current = fn;
  return React.useMemo(
    () => ({
      get value() {
        return latest.current();
      },
    }),
    [],
  );
}

export function useFrameCallback(
  cb: (info: { timeSincePreviousFrame: number | null }) => void,
  autostart = true,
): { setActive: (on: boolean) => void } {
  const [on, setOn] = React.useState(autostart);
  const latest = React.useRef(cb);
  latest.current = cb;
  const api = React.useMemo(() => ({ setActive: (next: boolean) => setOn(next) }), []);
  React.useEffect(() => {
    if (!on) return;
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      const dt = last ? now - last : 16;
      last = now;
      latest.current({ timeSincePreviousFrame: dt });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  return api;
}

export function runOnJS<T extends (...args: never[]) => unknown>(fn: T): T {
  return fn;
}

export function useAnimatedStyle<T>(fn: () => T): T {
  return fn();
}

/**
 * reanimated 4 exports the Animated namespace as the DEFAULT export only - its
 * lib/module/index.js does `import * as Animated ... export default Animated` and
 * never re-exports it by name. This shim used to expose it as a named export, so
 * `import { Animated }` looked fine in the browser preview and threw
 * "Cannot read property 'View' of undefined" on the phone. The shim now matches the
 * package's real shape: default only.
 */
const Animated = { View, Text, Image, ScrollView };
export default Animated;
