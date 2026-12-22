import React from 'react';
import { Animated, Easing, Pressable, View, Text, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { textAlign as dirTextAlign } from '../rtl';
import { formatInt } from '../i18n/format';

/**
 * Motion primitives. Timing and curves are Bulker's own, not copied from any
 * library: fast, short, no bounce except where a spring is named.
 */

function useEnter(initial: number, duration = 220, delay = 0) {
  const v = React.useRef(new Animated.Value(initial)).current;
  React.useEffect(() => {
    Animated.timing(v, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, duration, delay]);
  return v;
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
  const [value, setValue] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    const start = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / duration);
      setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration]);
  return (
    <Text style={{ fontFamily: tokens.fonts.display, fontSize: size, color: tokens.color.text, fontVariant: ['tabular-nums'], textAlign: dirTextAlign(direction) }}>
      {formatInt(value)}
    </Text>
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
