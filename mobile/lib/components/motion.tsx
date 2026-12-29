import React from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, View, Text, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { textAlign as dirTextAlign } from '../rtl';
import { formatInt } from '../i18n/format';
import { Num } from '../primitives/base';

/**
 * Motion primitives. Timing and curves are Bulker's own, not copied from any
 * library: fast, short, no bounce except where a spring is named.
 */

/**
 * Reduce motion is a phone setting, not a preference of ours: when it is on the
 * chart arrives finished and nothing counts up. Read once per mount, and never
 * re-run on a re-render - a chart that re-animates every time the screen state
 * changes reads as a glitch.
 */
function useReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    const read = (v: boolean) => { if (alive) setReduced(v); };
    try {
      const sub = AccessibilityInfo.isReduceMotionEnabled();
      if (sub && typeof (sub as Promise<boolean>).then === 'function') {
        (sub as Promise<boolean>).then(read).catch(() => undefined);
      }
      const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', read);
      return () => { alive = false; listener?.remove?.(); };
    } catch {
      return () => { alive = false; };
    }
  }, []);
  return reduced;
}

export function useEnterProgress(duration = 320, delay = 0) {
  const v = React.useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  React.useEffect(() => {
    if (reduced) { v.setValue(1); return; }
    const anim = Animated.timing(v, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    anim.start();
    return () => anim.stop();
  }, [v, duration, delay, reduced]);
  return v;
}

function useEnter(initial: number, duration = 220, delay = 0) {
  const v = React.useRef(new Animated.Value(initial)).current;
  React.useEffect(() => {
    Animated.timing(v, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, duration, delay]);
  return v;
}

/**
 * One bar that grows from the baseline to its own height on mount. The delay is
 * the stagger: 28ms between neighbours reads as a sweep, not as a loading state.
 */
export function GrowBar({
  height,
  delay = 0,
  duration = 320,
  style,
  children,
}: {
  height: number;
  delay?: number;
  duration?: number;
  style?: ViewStyle;
  children?: React.ReactNode;
}) {
  const v = useEnterProgress(duration, delay);
  const animated = v.interpolate({ inputRange: [0, 1], outputRange: [2, height] });
  return <Animated.View style={[{ height: animated }, style]}>{children}</Animated.View>;
}

export function FadeInView({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: ViewStyle }) {
  const v = useEnter(0, 220, delay);
  return <Animated.View style={[{ opacity: v }, style]}>{children}</Animated.View>;
}

export function SlideUpView({ children, delay = 0, distance = 12, style }: { children: React.ReactNode; delay?: number; distance?: number; style?: ViewStyle }) {
  const v = useEnter(0, 260, delay);
  return (
    <Animated.View
      style={[
        { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }] },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

export function ScalePressable({ children, onPress }: { children: React.ReactNode; onPress?: () => void }) {
  const scale = React.useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.timing(scale, { toValue: v, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => to(0.96)} onPressOut={() => to(1)} style={{ alignSelf: 'flex-start' }}>
      <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
    </Pressable>
  );
}

export function StaggerList({ children, step = 60 }: { children: React.ReactNode[]; step?: number }) {
  return (
    <View style={{ gap: 8 }}>
      {React.Children.toArray(children).map((child, i) => (
        <SlideUpView key={i} delay={i * step}>
          {child}
        </SlideUpView>
      ))}
    </View>
  );
}

/** Counts up on mount. Same formatter as the rest of the app, so digits never drift. */
export function CountUpNumber({ to, duration = 700, size = 31 }: { to: number; duration?: number; size?: number }) {
  const { tokens, direction } = useTheme();
  const reduced = useReducedMotion();
  const [value, setValue] = React.useState(reduced ? to : 0);
  React.useEffect(() => {
    if (reduced) { setValue(to); return; }
    let raf = 0;
    const start = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / duration);
      setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration, reduced]);
  return (
    <Text style={{ fontFamily: tokens.fonts.display, fontSize: size, color: tokens.color.text, fontVariant: ['tabular-nums'], textAlign: dirTextAlign(direction) }}>
      {formatInt(value)}
    </Text>
  );
}

/**
 * The same type as Num, counting up from zero on mount. It keeps Num's face and
 * tabular figures so the value does not change shape while it moves, and it
 * finishes on exactly the number the screen would have printed anyway.
 */
export function CountingNum({
  value,
  format,
  size = 25,
  color,
  duration = 620,
}: {
  value: number;
  format?: (n: number) => string;
  size?: number;
  color?: string;
  duration?: number;
}) {
  const reduced = useReducedMotion();
  const [shown, setShown] = React.useState(reduced ? value : 0);
  React.useEffect(() => {
    if (reduced) { setShown(value); return; }
    let raf = 0;
    const start = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / duration);
      setShown(value * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, reduced]);
  return (
    <Num size={size} color={color}>
      {format ? format(shown) : formatInt(Math.round(shown))}
    </Num>
  );
}

/** Shimmer sweep for skeletons. Runs on a loop. */
export function ShimmerBlock({ width = '100%', height = 14, radius = 6 }: { width?: number | string; height?: number; radius?: number }) {
  const { tokens } = useTheme();
  const x = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(x, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [x]);
  return (
    <View style={{ width: width as never, height, borderRadius: radius, backgroundColor: tokens.color.surfaceRaised, overflow: 'hidden' }}>
      <Animated.View
        style={{
          width: '40%',
          height: '100%',
          backgroundColor: tokens.color.lineStrong,
          opacity: 0.45,
          transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-60, 260] }) }],
        }}
      />
    </View>
  );
}
