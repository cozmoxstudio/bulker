/**
 * Navigation icons from Lucide (https://lucide.dev), ISC licence.
 *
 * Path data is taken from lucide-static v0.469.0 and drawn with the same
 * react-native-svg primitives as the rest of the library, so the geometry is
 * Lucide's while the stroke weight and colour stay ours. See CREDITS.md for the
 * licence notice. One set, one grid (24x24), one cap and join style.
 */
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Polyline, Rect } from 'react-native-svg';

export type NavIconProps = {
  size?: number;
  color: string;
  /** Stroke in the 24-unit grid. 2 is Lucide's default; we run slightly heavier. */
  strokeWidth?: number;
};

function Frame({
  size = 24,
  color,
  strokeWidth = 2.2,
  children,
}: NavIconProps & { children: React.ReactNode }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </Svg>
  );
}

/** الرئيسية — house. */
export function HouseIcon(props: NavIconProps) {
  return (
    <Frame {...props}>
      <Path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <Path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </Frame>
  );
}

/**
 * التمرين — dumbbell. The one icon that says what the app is for.
 *
 * Lucide draws it on the diagonal, which is fine at list size and reads as a
 * zigzag inside a filled 48pt circle. The path is ~27 units corner to corner,
 * longer than the 24-unit box, so it cannot be rotated inside the viewBox
 * without clipping; the whole icon is rotated instead, and the ink is allowed
 * to run past the box (it stays well inside the circle).
 */
export function DumbbellIcon({ rotate = -45, ...props }: NavIconProps & { rotate?: number }) {
  return (
    <View
      style={{
        width: props.size ?? 24,
        height: props.size ?? 24,
        alignItems: 'center',
        justifyContent: 'center',
        transform: rotate ? [{ rotate: `${rotate}deg` }] : undefined,
      }}
    >
      <Frame {...props}>
        <Path d="M14.4 14.4 9.6 9.6" />
        <Path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z" />
        <Path d="m21.5 21.5-1.4-1.4" />
        <Path d="M3.9 3.9 2.5 2.5" />
        <Path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z" />
      </Frame>
    </View>
  );
}

/** Calendar. No longer used in the tab bar (الخطة uses ClipboardIcon); kept for schedule surfaces. */
export function CalendarIcon(props: NavIconProps) {
  return (
    <Frame {...props}>
      <Path d="M8 2v4" />
      <Path d="M16 2v4" />
      <Rect width="18" height="18" x="3" y="4" rx="2" />
      <Path d="M3 10h18" />
      <Path d="M8 14h.01" />
      <Path d="M12 14h.01" />
      <Path d="M16 14h.01" />
      <Path d="M8 18h.01" />
      <Path d="M12 18h.01" />
      <Path d="M16 18h.01" />
    </Frame>
  );
}

/** الخطة — a clipboard with list lines. A plan you follow, not a day on a calendar. */
export function ClipboardIcon(props: NavIconProps) {
  return (
    <Frame {...props}>
      <Rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <Path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <Path d="M12 11h4" />
      <Path d="M12 16h4" />
      <Path d="M8 11h.01" />
      <Path d="M8 16h.01" />
    </Frame>
  );
}

/** التقدم — a line climbing to an arrow. */
export function TrendIcon(props: NavIconProps) {
  return (
    <Frame {...props}>
      <Polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <Polyline points="16 7 22 7 22 13" />
    </Frame>
  );
}

/** الحساب — person. */
export function PersonIcon(props: NavIconProps) {
  return (
    <Frame {...props}>
      <Path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <Circle cx="12" cy="7" r="4" />
    </Frame>
  );
}

/** الخطوات — Lucide `footprints`. */
export function FootprintsIcon(props: NavIconProps) {
  return (
    <Frame {...props}>
      <Path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z" />
      <Path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z" />
      <Path d="M16 17h4" />
      <Path d="M4 13h4" />
    </Frame>
  );
}

/** المياه — Lucide `droplets`. */
export function DropletsIcon(props: NavIconProps) {
  return (
    <Frame {...props}>
      <Path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z" />
      <Path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97" />
    </Frame>
  );
}

/** قائمة — a fork and a knife. Food, not a clipboard. */
export function UtensilsIcon(props: NavIconProps) {
  return (
    <Frame {...props}>
      <Path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
      <Path d="M7 2v20" />
      <Path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Z" />
      <Path d="M21 15v7" />
    </Frame>
  );
}

/** تقدم — three columns. The tab that draws charts. */
export function ChartColumnIcon(props: NavIconProps) {
  return (
    <Frame {...props}>
      <Path d="M6 20v-6" />
      <Path d="M12 20V4" />
      <Path d="M18 20v-9" />
    </Frame>
  );
}
