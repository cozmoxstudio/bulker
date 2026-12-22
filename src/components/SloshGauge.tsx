/**
 * SloshGauge, native.
 *
 * A glass of water that leans, ripples and bounces when the level moves. Ported
 * from the web component محمد sent: same physics (see ./slosh.ts), same shader
 * body, same gesture rule, same ticks. Three things had to change to be honest on
 * a phone:
 *
 * - The renderer is Skia. The web version draws a WebGL2 quad; this one compiles
 *   the same shader as a Skia runtime effect, so there is no WebView, no DOM and
 *   nothing for the RTL layout or the scroll to fight with.
 * - The wave runs on the UI thread. The level lives in Reanimated shared values
 *   and the frame callback steps it there, so a 60 Hz wave costs the JS thread
 *   nothing. It also stops completely: the callback parks the moment the water is
 *   still, and it never starts while the screen is behind another one, the app is
 *   in the background, or reduce-motion is on.
 * - Pointer events, keyboard and IntersectionObserver became one PanResponder, two
 *   accessibility actions and an `active` prop. The drag rule is the web one: near
 *   the water line a touch grabs the surface and moves it relatively, anywhere else
 *   the surface jumps to the finger.
 *
 * The readout and the ticks are cut by the water line with two clipped layers
 * instead of an animated text colour: the same trick the CSS did with clip-path,
 * and it keeps Num untouched so the numeral rules stay in one place.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  PanResponder,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
} from 'react-native';
import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';
// reanimated 4 dropped the named `Animated` export (lib/module/index.js: `import * as
// Animated ... export default Animated`), so `import { Animated }` was undefined and the
// first `Animated.View` threw "Cannot read property 'View' of undefined" on the phone.
// The namespace is the default export now; the hooks are still named.
import Animated, { runOnJS, useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { useTokens } from '../theme/ThemeProvider';
import { Num } from '../primitives/base';
import {
  SLOSH_BAND,
  SLOSH_SKSL,
  SLOSH_STEP,
  createSlosh,
  sloshClamp,
  sloshParked,
  sloshStep,
  sloshTarget,
  sloshWave,
  type SloshConfig,
  type SloshState,
} from './slosh';

export type SloshGaugeProps = {
  /** Level 0-100. Controlled when set. */
  value?: number;
  defaultValue?: number;
  /** Fires on every whole step while the finger moves. */
  onChange?: (value: number) => void;
  /** Fires once, when the finger lifts: the point to commit a level. */
  onChangeComplete?: (value: number) => void;
  interactive?: boolean;
  showValue?: boolean;
  disabled?: boolean;
  /** False while the screen is not on top: the wave stops and the last frame stays. */
  active?: boolean;
  liquidColor?: string;
  glassColor?: string;
  width?: number;
  height?: number;
  radius?: number;
  ticks?: number;
  viscosity?: number;
  tilt?: number;
  splash?: number;
  unit?: string;
  label?: string;
  testID?: string;
};

type Grip = { band: boolean; grab: number; at: number; sent: number };

const hexToRgb = (hex: string): [number, number, number] => {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? [...raw].map((c) => c + c).join('') : raw;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const channel = (v: number) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

/**
 * Which of Bulker's two text colours to draw on a given fill. The web component
 * guessed with a luminance cut-off; this compares real contrast, because the one
 * fill that matters here is the accent, and white on Calibration Amber is 3.2:1.
 */
const inkOn = (fill: string, dark: string, light: string) => {
  const l = luminance(fill);
  const onDark = (Math.max(l, luminance(dark)) + 0.05) / (Math.min(l, luminance(dark)) + 0.05);
  const onLight = (Math.max(l, luminance(light)) + 0.05) / (Math.min(l, luminance(light)) + 0.05);
  return onDark >= onLight ? dark : light;
};

export function SloshGauge({
  value,
  defaultValue = 60,
  onChange,
  onChangeComplete,
  interactive = false,
  showValue = true,
  disabled = false,
  active = true,
  liquidColor,
  glassColor,
  width = 112,
  height = 220,
  radius = 24,
  ticks = 5,
  viscosity = 0.35,
  tilt = 0.3,
  splash = 0.2,
  unit = '%',
  label = 'المستوى',
  testID,
}: SloshGaugeProps) {
  const t = useTokens();
  const liquid = liquidColor ?? t.color.accent;
  const glass = glassColor ?? t.color.surfaceSunken;

  const start = sloshClamp(value ?? defaultValue, 0, 100);
  const [shown, setShown] = useState(() => Math.round(start));
  const [reduced, setReduced] = useState(false);
  const [foreground, setForeground] = useState(true);

  const effect = useMemo(() => Skia.RuntimeEffect.Make(SLOSH_SKSL), []);

  const liquidRgb = useMemo(() => hexToRgb(liquid).map((v) => v / 255), [liquid]);
  const onGlass = inkOn(glass, t.color.textInverse, t.color.text);
  const onLiquid = inkOn(liquid, t.color.textInverse, t.color.text);

  const sim = useSharedValue<SloshState>(createSlosh(start));
  const cfg = useSharedValue<SloshConfig>({ viscosity, tilt, splash, reduced, gripping: false, disabled });
  const grip = useRef<Grip | null>(null);
  const shownRef = useRef(Math.round(start));
  const frameRef = useRef<{ setActive: (on: boolean) => void } | null>(null);
  const live = useRef({ value, onChange, onChangeComplete, reduced, interactive, disabled, foreground, active });
  live.current = { value, onChange, onChangeComplete, reduced, interactive, disabled, foreground, active };

  const uniforms = useDerivedValue(() => {
    const s = sim.value;
    const wave = sloshWave(s, width, height, cfg.value);
    return {
      uSize: [width, height],
      uInk: [liquidRgb[0], liquidRgb[1], liquidRgb[2]],
      uWave: [wave.level, wave.lean, wave.kick, wave.swell],
      uTime: s.seconds,
    };
  });

  /** Stop drawing: the surface is still, so there is nothing to animate. */
  const park = useCallback(() => {
    frameRef.current?.setActive(false);
  }, []);

  const frame = useFrameCallback((info) => {
    'worklet';
    const dt = info.timeSincePreviousFrame ? info.timeSincePreviousFrame / 1000 : 1 / 60;
    const next = { ...sim.value };
    sloshStep(next, dt, cfg.value);
    sim.value = next;
    if (sloshParked(next)) runOnJS(park)();
  }, false);

  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  const wake = useCallback(() => {
    if (live.current.reduced || !live.current.foreground || !live.current.active) return;
    frameRef.current?.setActive(true);
  }, []);

  const setLevel = useCallback(
    (next: number, pull?: number) => {
      const s = { ...sim.value };
      sloshTarget(s, next);
      if (pull !== undefined) s.pull = pull;
      sim.value = s;
      const n = Math.round(s.L);
      if (n !== shownRef.current) {
        shownRef.current = n;
        setShown(n);
      }
      wake();
    },
    [sim, wake],
  );

  // follow the prop, unless a finger is on it
  useEffect(() => {
    if (value === undefined || grip.current) return;
    if (Math.round(sim.value.L) === value) return;
    setLevel(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // config, and the flat state reduce-motion asks for
  useEffect(() => {
    cfg.value = { viscosity, tilt, splash, reduced, gripping: !!grip.current, disabled };
    if (reduced) {
      const s = { ...sim.value };
      s.x = s.L;
      s.v = 0;
      s.slope = 0;
      s.rate = 0;
      s.curl = 0;
      s.curlRate = 0;
      sim.value = s;
      frameRef.current?.setActive(false);
    } else {
      wake();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viscosity, tilt, splash, reduced, disabled]);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((on) => {
        if (alive) setReduced(on);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => setReduced(on));
    return () => {
      alive = false;
      sub?.remove?.();
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setForeground(state === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (active && foreground && !reduced) wake();
    else frameRef.current?.setActive(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, foreground, reduced]);

  const report = useCallback(
    (commit: boolean) => {
      const g = grip.current;
      const n = Math.round(sim.value.L);
      if (g && n !== g.sent) {
        g.sent = n;
        live.current.onChange?.(n);
      }
      if (commit) live.current.onChangeComplete?.(n);
    },
    [sim],
  );

  const levelAt = (y: number) => sloshClamp(((height - y) / height) * 100, 0, 100);
  const pullAt = (x: number) => Math.cos(Math.PI * sloshClamp(x / width, 0, 1));

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => live.current.interactive && !live.current.disabled,
        onMoveShouldSetPanResponder: () => live.current.interactive && !live.current.disabled,
        onPanResponderGrant: (e: GestureResponderEvent) => {
          if (!live.current.interactive || live.current.disabled || grip.current) return;
          const { locationX, locationY } = e.nativeEvent;
          const markerY = (1 - sim.value.L / 100) * height;
          grip.current = {
            band: Math.abs(locationY - markerY) <= SLOSH_BAND,
            grab: ((locationY - markerY) / height) * 100,
            at: sim.value.L,
            sent: NaN,
          };
          cfg.value = { ...cfg.value, gripping: true };
          if (grip.current.band) setLevel(sim.value.L, pullAt(locationX));
          else setLevel(levelAt(locationY), pullAt(locationX));
          report(false);
        },
        onPanResponderMove: (e: GestureResponderEvent) => {
          const g = grip.current;
          if (!g) return;
          const { locationX, locationY } = e.nativeEvent;
          const at = levelAt(locationY);
          setLevel(g.band && at > 0 && at < 100 ? at + g.grab : at, pullAt(locationX));
          report(false);
        },
        onPanResponderRelease: () => {
          const g = grip.current;
          if (!g) return;
          grip.current = null;
          cfg.value = { ...cfg.value, gripping: false };
          report(true);
          // a controlled gauge keeps its owner's value: if nothing accepted the
          // drag, the surface goes back to where the value says it belongs
          const v = live.current.value;
          if (v !== undefined && Math.round(sim.value.L) !== v) setLevel(v);
        },
        onPanResponderTerminate: () => {
          const g = grip.current;
          if (!g) return;
          grip.current = null;
          cfg.value = { ...cfg.value, gripping: false };
          setLevel(g.at);
          live.current.onChange?.(Math.round(g.at));
        },
      }),
    // the handlers read everything through live.current, so one responder is enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [height, width, setLevel, report],
  );

  const step = (delta: number) => {
    const next = sloshClamp(Math.round(sim.value.L) + delta, 0, 100);
    setLevel(next);
    live.current.onChange?.(next);
    live.current.onChangeComplete?.(next);
  };

  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    if (disabled) return;
    if (e.nativeEvent.actionName === 'increment') step(SLOSH_STEP);
    else if (e.nativeEvent.actionName === 'decrement') step(-SLOSH_STEP);
  };

  const r = Math.min(radius, width / 2, height / 2);
  const inset = Math.min(16, width * 0.13);
  const tickCount = ticks > 0 ? ticks * 5 - 1 : 0;
  const inner = Math.min(9, width * 0.1);

  const tickLayer = (color: string) => (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: tickCount }).map((_, i) => {
        const major = (i + 1) % 5 === 0;
        const len = Math.min(width * 0.21, major ? 21 : 14);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              end: inner,
              top: ((i + 1) * height) / (ticks * 5) - (major ? 1.5 : 1) / 2,
              width: Math.max(1, len - inner),
              height: major ? 1.5 : 1,
              borderRadius: 1,
              backgroundColor: color,
              opacity: major ? 0.58 : 0.25,
            }}
          />
        );
      })}
    </View>
  );

  // The water column, and everything that has to be cut by its surface: the tick
  // scale takes the liquid's ink under the line, the readout takes whichever ink
  // the line leaves it on.
  const waterPx = useAnimatedStyle(() => ({
    height: Math.max(0, Math.min(height, (sim.value.x / 100) * height)),
  }));
  const airPx = useAnimatedStyle(() => ({
    height: Math.max(0, Math.min(height, height - (sim.value.x / 100) * height)),
  }));

  const readout = (color: string) => (
    <View
      style={{
        position: 'absolute',
        bottom: inset,
        start: inset,
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 1,
      }}
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Num size={t.type.title} color={color}>
        {String(shown)}
      </Num>
      <Text
        style={{
          fontFamily: t.fonts.body,
          fontSize: t.type.label,
          lineHeight: t.type.title,
          color,
          opacity: 0.78,
        }}
      >
        {unit}
      </Text>
    </View>
  );

  return (
    <View
      testID={testID}
      style={{
        width,
        height,
        borderRadius: r,
        overflow: 'hidden',
        backgroundColor: glass,
        opacity: disabled ? 0.5 : 1,
      }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: shown, text: `${shown}${unit}` }}
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={onAccessibilityAction}
      {...(interactive && !disabled ? pan.panHandlers : {})}
    >
      {effect ? (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Fill>
            <Shader source={effect} uniforms={uniforms} />
          </Fill>
        </Canvas>
      ) : (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            start: 0,
            end: 0,
            bottom: 0,
            height: (height * shown) / 100,
            backgroundColor: liquid,
          }}
        />
      )}

      {tickCount > 0 ? tickLayer(onGlass) : null}

      {tickCount > 0 && onLiquid !== onGlass ? (
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', start: 0, end: 0, bottom: 0, overflow: 'hidden' }, waterPx]}
        >
          <View style={{ position: 'absolute', start: 0, end: 0, bottom: 0, height }}>
            {tickLayer(onLiquid)}
          </View>
        </Animated.View>
      ) : null}

      {showValue ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[{ position: 'absolute', start: 0, end: 0, bottom: 0, overflow: 'hidden' }, waterPx]}
          >
            <View style={{ position: 'absolute', start: 0, end: 0, bottom: 0, height }}>{readout(onLiquid)}</View>
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[{ position: 'absolute', start: 0, end: 0, top: 0, overflow: 'hidden' }, airPx]}
          >
            <View style={{ position: 'absolute', start: 0, end: 0, bottom: 0, height }}>{readout(onGlass)}</View>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}
