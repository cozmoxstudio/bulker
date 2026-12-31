import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Mask, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { TOPO_PATH, TOPO_TILE } from './topo';
import { BlurView } from 'expo-blur';
import { useTheme, useTokens } from '../theme/ThemeProvider';
import { row, startSide } from '../rtl';

/**
 * Surface layer.
 *
 * These are the pieces that give a screen its depth: the gradient the screen
 * sits on, the frosted panel cards live in, the glow behind an accent ring, the
 * glass tab bar with its floating action button, and glass pill chips.
 *
 * Colours are tokens only. The gradient runs from a Steel Slate (#3B4954)
 * derived navy-black down to near-black, so the depth comes from the brand's own
 * slate rather than an invented hue, and the one accent stays Calibration Amber.
 *
 * Backdrop blur is real: expo-blur (MIT, Expo SDK) renders a native blur view on
 * iOS and Android and the package's own web build (CSS backdrop-filter) in the
 * gallery. Nothing here fakes blur with a flat fill.
 */

/**
 * Glow falloff under the ring's main stroke: four widening strokes with falling
 * opacity. Discrete layers, because a blurred copy of an arc is not available in
 * react-native-svg on both platforms. Kept low - the main stroke carries the
 * brightness, the bloom only bleeds it; the brand guide rules out neon.
 */
const GLOW_LAYERS = [
  { width: 1.45, opacity: 0.14 },
  { width: 1.9, opacity: 0.08 },
  { width: 2.4, opacity: 0.045 },
  { width: 3.0, opacity: 0.022 },
] as const;

const SPACE = ['xxs', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl', 'xxxl', 'huge', 'giant'] as const;
const RADIUS = ['xs', 'sm', 'md', 'lg', 'xl', 'pill'] as const;

type SpaceKey = (typeof SPACE)[number];
type RadiusKey = (typeof RADIUS)[number];

function useGradientIds() {
  const raw = React.useId();
  const clean = raw.replace(/[^a-zA-Z0-9]/g, '');
  return { fill: `bgFill${clean}`, glow: `bgGlow${clean}`, cool: `bgCool${clean}` };
}

/**
 * Topographic contour texture, tiled from Muse's 400x400 path data.
 *
 * Rendered as an SVG <Pattern> rather than an image, so it stays crisp at any
 * density and ships no asset. It is meant to sit on the page background only:
 * over photography the same 1px lines read as dirt on skin, and the reference
 * shows the contours on the dark field, not on the athlete.
 */
export function TopoTexture({
  color = '#FFFFFF',
  opacity = 0.09,
  fade = true,
  style,
}: {
  color?: string;
  opacity?: number;
  /** Fade the contours out toward the bottom of the screen. */
  fade?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const raw = React.useId();
  const clean = raw.replace(/[^a-zA-Z0-9]/g, '');
  const id = `topo${clean}`;
  const fadeId = `topoFade${clean}`;
  const maskId = `topoMask${clean}`;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width={TOPO_TILE} height={TOPO_TILE} patternUnits="userSpaceOnUse">
            <Path d={TOPO_PATH} stroke={color} strokeWidth={1} strokeLinecap="round" fill="none" />
          </Pattern>
          {fade ? (
            <React.Fragment>
              <LinearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
                <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity="1" />
                <Stop offset="0.74" stopColor="#FFFFFF" stopOpacity="0.30" />
                <Stop offset="0.92" stopColor="#FFFFFF" stopOpacity="0.05" />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
              <Mask id={maskId}>
                <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${fadeId})`} />
              </Mask>
            </React.Fragment>
          ) : null}
        </Defs>
        <Rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill={`url(#${id})`}
          mask={fade ? `url(#${maskId})` : undefined}
        />
      </Svg>
    </View>
  );
}

/**
 * Full-screen vertical gradient every screen sits on. Renders its children on
 * top; the gradient itself is a non-interactive layer behind them.
 */
export function GradientBackground({
  children,
  style,
  accentGlow = true,
  texture = true,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Soft accent wash in the top corner, the warm bloom in the reference. */
  accentGlow?: boolean;
  /** Topographic contours on the page field, under the content. */
  texture?: boolean;
}) {
  const t = useTokens();
  const ids = useGradientIds();
  return (
    <View style={[{ flex: 1, backgroundColor: t.color.canvasDeep }, style]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={ids.fill} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={t.color.gradientTop} />
              <Stop offset="0.40" stopColor={t.color.gradientSeam} />
              <Stop offset="0.74" stopColor={t.color.gradientMid} />
              <Stop offset="1" stopColor={t.color.gradientBottom} />
            </LinearGradient>
            <RadialGradient id={ids.glow} cx="78%" cy="2%" r="70%">
              <Stop offset="0" stopColor={t.color.accent} stopOpacity="0.34" />
              <Stop offset="0.5" stopColor={t.color.accent} stopOpacity="0.10" />
              <Stop offset="1" stopColor={t.color.accent} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id={ids.cool} cx="8%" cy="58%" r="52%">
              <Stop offset="0" stopColor={t.color.lineStrong} stopOpacity="0.20" />
              <Stop offset="1" stopColor={t.color.lineStrong} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${ids.fill})`} />
          {accentGlow ? (
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${ids.glow})`} />
          ) : null}
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${ids.cool})`} />
        </Svg>
      </View>
      {/* the contours are a bed for the page, not a pattern to read through: at 0.09
          they competed with the numbers on the transparent screens */}
      {texture ? <TopoTexture opacity={0.05} /> : null}
      {children}
    </View>
  );
}

/**
 * Frosted panel: real backdrop blur, a light 1px border, a large radius and a
 * translucent fill. This is the card that replaces a flat charcoal one.
 */
export function GlassPanel({
  children,
  style,
  intensity = 55,
  padding = 'xl',
  radius = 'xl',
  tint = 'dark',
  tone = 'panel',
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Blur strength, 0-100. */
  intensity?: number;
  padding?: SpaceKey;
  radius?: RadiusKey;
  tint?: 'light' | 'dark' | 'default';
  /**
   * `panel` is the content card (0.08 white); `bright` is the light overlay used
   * for chips and small elements (0.14 white). In the reference the big cards
   * are darker than the chips - the chips are the light element, not the cards.
   */
  tone?: 'panel' | 'bright';
}) {
  const t = useTokens();
  const raw = React.useId();
  const gid = `glass${raw.replace(/[^a-zA-Z0-9]/g, '')}`;
  const base = tone === 'bright' ? t.color.glassFill : t.color.glassFillPanel;
  return (
    <BlurView
      intensity={intensity}
      tint={tint}
      style={[
        {
          borderRadius: t.radius[radius],
          padding: t.space[padding],
          borderWidth: t.border.hair,
          borderColor: t.color.glassBorder,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {/*
        The tint lives on its own layer: expo-blur sets its own background from
        the tint prop, so a background set on the BlurView style would be
        overwritten on web. The gradient inside that layer is the depth lever:
        one flat fill reads as a grey rectangle, a faint top-down wash plus a lit
        top edge reads as a surface.
      */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.10" />
              <Stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0.025" />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={base} />
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gid})`} />
        </Svg>
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 1,
          backgroundColor: t.color.glassHighlight,
        }}
      />
      {children}
    </BlurView>
  );
}

/**
 * Accent ring with a glow: two wider, low-opacity accent strokes sit under the
 * main stroke, so the light bleeds off the arc instead of stopping at a hard
 * edge. The glow follows the filled arc, not the whole ring.
 */
export function GlowRing({
  percent,
  progress,
  size = 168,
  stroke = 10,
  color,
  trackColor,
  glowWidth,
  glowOpacity,
  label,
  showValue = true,
  children,
}: {
  /** 0-100. Use either this or `progress`. */
  percent?: number;
  /** 0-1, the shape DeepSeek's version of this component used. */
  progress?: number;
  size?: number;
  stroke?: number;
  /** Arc colour. Defaults to the one accent. */
  color?: string;
  trackColor?: string;
  /** Widest glow stroke as a multiple of `stroke`. Default 3. */
  glowWidth?: number;
  /** Peak glow opacity. Default 0.14; the brand guide rules out neon. */
  glowOpacity?: number;
  label?: string;
  showValue?: boolean;
  children?: React.ReactNode;
}) {
  const t = useTokens();
  const p = Math.min(100, Math.max(0, progress !== undefined ? progress * 100 : percent ?? 0));
  const arc = color ?? t.color.accent;
  const track = trackColor ?? t.color.lineSoft;
  // No bloom by default: the style guide forbids glow outright. The accent
  // stroke carries the ring; a caller that wants the old bloom passes
  // glowOpacity explicitly.
  const layers =
    glowWidth === undefined && glowOpacity === undefined
      ? []
      : [1.45, 1.9, 2.4, glowWidth ?? 3].map((w, i) => ({
          width: w,
          opacity: (glowOpacity ?? 0.14) * [1, 0.57, 0.32, 0.16][i],
        }));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const filled = `${(c * p) / 100} ${c}`;
  const rotate = `rotate(-90 ${size / 2} ${size / 2})`;
  const cx = size / 2;
  const cy = size / 2;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cy} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {layers.map((g, i) => (
          <Circle
            key={i}
            cx={cx}
            cy={cy}
            r={r}
            stroke={arc}
            strokeOpacity={g.opacity}
            strokeWidth={stroke * g.width}
            fill="none"
            strokeDasharray={filled}
            strokeLinecap="round"
            transform={rotate}
          />
        ))}
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          stroke={arc}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={filled}
          strokeLinecap="round"
          transform={rotate}
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
        }}
      >
        {children}
        {showValue ? (
          <Text
            style={{
              fontFamily: t.fonts.numerals,
              fontSize: size / 4,
              color: t.color.text,
              fontVariant: ['tabular-nums'],
            }}
          >
            {Math.round(p)}
          </Text>
        ) : null}
        {label ? (
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
            {label}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Glass pill: small, translucent, one icon and one label. */
export function GlassChip({
  label,
  icon,
  active = false,
  onPress,
  testID,
}: {
  label: string;
  icon?: React.ReactNode;
  active?: boolean;
  onPress?: () => void;
  testID?: string;
}) {
  const t = useTokens();
  const { direction } = useTheme();
  return (
    <BlurView
      intensity={45}
      tint="dark"
      style={{
        borderRadius: t.radius.pill,
        borderWidth: t.border.hair,
        borderColor: active ? t.color.accentLine : t.color.glassBorder,
        overflow: 'hidden',
      }}
    >
      <Pressable
        testID={testID}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          {
            flexDirection: row(direction),
            alignItems: 'center',
            gap: t.space.sm,
            paddingHorizontal: t.space.lg,
            // 44dp: a chip is a tap target, not a label
            height: 44,
          },
          active ? { backgroundColor: t.color.accentSoft } : { backgroundColor: t.color.glassFill },
        ]}
      >
        {icon}
        <Text
          style={{
            fontFamily: t.fonts.bodyMedium,
            fontSize: t.type.label,
            color: active ? t.color.accent : t.color.textMuted,
          }}
        >
          {label}
        </Text>
      </Pressable>
    </BlurView>
  );
}

/**
 * Glass tab bar: rounded icon buttons on a frosted bar, one accent active state,
 * and a floating accent action button sitting above the bar with a soft glow.
 */
/**
 * The bar's primary action: an accent circle. Exported so the gallery can show
 * exactly the circle the bar draws, rather than a copy of its styles.
 */
export function ActionCircle({
  icon,
  label,
  onPress,
  size = 48,
  style,
  tone = 'accent',
  testID,
}: {
  icon: React.ReactNode;
  label: string;
  onPress?: () => void;
  size?: number;
  style?: StyleProp<ViewStyle>;
  /** accent is for the one action a screen is asking for; neutral sits beside navigation. */
  tone?: 'accent' | 'neutral';
  testID?: string;
}) {
  const t = useTokens();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: tone === 'accent' ? t.color.accent : t.color.surfaceRaised,
          borderWidth: tone === 'accent' ? 0 : 1,
          borderColor: t.color.lineStrong,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}

export function GlassTabBar({
  items,
  active,
  fab,
  fabInline = false,
  style,
}: {
  items: { label: string; icon: React.ReactNode; onPress?: () => void }[];
  active: number;
  fab?: { icon: React.ReactNode; label: string; onPress?: () => void };
  /**
   * Put the action inside the bar instead of floating it above. A floating
   * button overlaps whatever the screen has scrolled to that point; inline it
   * never covers content.
   */
  fabInline?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTokens();
  const { direction } = useTheme();
  const fabSide = startSide(direction);
  const fabSize = 56;
  return (
    <View
      testID="tabbar-wrap"
      /* the bar floats over the page, so the strip under it is painted the canvas colour:
         without it a card scrolling past shows in the gap between the pill and the edge */
      style={[{ paddingHorizontal: t.space.xl, paddingBottom: t.space.md, backgroundColor: t.color.canvas }, style]}
    >
      <View style={{ paddingTop: fab && !fabInline ? fabSize + 8 : 0 }}>
        {fab && !fabInline ? (
          <ActionCircle
            testID="fab"
            icon={fab.icon}
            label={fab.label}
            onPress={fab.onPress}
            size={fabSize}
            tone={fab.tone}
            style={{
              position: 'absolute',
              top: 0,
              [fabSide]: t.space.md,
              zIndex: 2,
              borderWidth: 2,
              borderColor: 'rgba(244, 245, 246, 0.14)',
            }}
          />
        ) : null}
        <BlurView
          intensity={70}
          tint="dark"
          style={{
            height: t.size.tabBar,
            borderRadius: t.radius.pill,
            borderWidth: t.border.hair,
            borderColor: t.color.glassBorder,
            overflow: 'hidden',
            flexDirection: row(direction),
            alignItems: 'center',
            paddingHorizontal: t.space.sm,
            gap: t.space.xs,
          }}
        >
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: t.color.glassFillDark }]}
          />
          {/*
            Inline, the action is a fifth destination, so it is drawn as one: the same
            48pt hit area and radius as the tabs, with the label's icon at the same
            size. As a filled circle it read as a floating button glued into the bar.
          */}
          {fab && fabInline ? (
            <Pressable
              testID="fab"
              onPress={fab.onPress}
              accessibilityRole="button"
              accessibilityLabel={fab.label}
              style={{
                flex: 1,
                height: 48,
                borderRadius: t.radius.lg,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'transparent',
                borderWidth: 0,
              }}
            >
              {fab.icon}
            </Pressable>
          ) : null}
          {items.map((it, i) => {
            const on = i === active;
            return (
              <Pressable
                key={it.label}
                testID={`tab-${i}`}
                onPress={it.onPress}
                accessibilityRole="tab"
                accessibilityLabel={it.label}
                accessibilityState={{ selected: on }}
                style={{
                  flex: 1,
                  height: 56,
                  borderRadius: t.radius.lg,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  backgroundColor: on ? t.color.accentSoft : 'transparent',
                  borderWidth: on ? t.border.hair : 0,
                  borderColor: on ? t.color.accentLine : 'transparent',
                }}
              >
                {it.icon}
                {/*
                  The design names the tabs. The label is the tab's own text, not a
                  second element: it was already the accessibility label, and now it
                  is on the bar too, in the accent colour when the tab is active.
                */}
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: on ? t.fonts.bodySemibold : t.fonts.body,
                    fontSize: t.type.microSm,
                    lineHeight: 12,
                    color: on ? t.color.accent : t.color.textMuted,
                  }}
                >
                  {it.label}
                </Text>
              </Pressable>
            );
          })}
        </BlurView>
      </View>
    </View>
  );
}
