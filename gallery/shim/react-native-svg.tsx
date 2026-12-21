/**
 * Web shim for react-native-svg, used only by the gallery preview.
 *
 * The library itself imports the real react-native-svg (MIT), which draws
 * natively on iOS and Android. This maps the same component names and props to
 * DOM SVG elements so the gallery can render the identical component code in a
 * browser. Props are passed through with camelCase converted to kebab-case.
 */
import React from 'react';

// Attributes whose DOM spelling is camelCase. Everything else maps
// camelCase -> kebab-case (strokeWidth -> stroke-width).
const KEEP_CAMEL = new Set([
  'viewBox', 'preserveAspectRatio', 'patternUnits', 'patternContentUnits', 'patternTransform',
  'gradientUnits', 'gradientTransform', 'clipPathUnits', 'maskUnits', 'startOffset', 'textLength',
  'markerWidth', 'markerHeight', 'refX', 'refY', 'spreadMethod', 'filterUnits', 'primitiveUnits',
]);

const toAttr = (key: string): string => {
  if (key === 'className') return 'class';
  if (KEEP_CAMEL.has(key)) return key;
  return key.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
};

function make(tag: string) {
  return React.forwardRef<unknown, Record<string, unknown>>((props, ref) => {
    const domProps: Record<string, unknown> = { ref };
    for (const [k, v] of Object.entries(props)) {
      if (k === 'children' || v === undefined) continue;
      domProps[toAttr(k)] = v;
    }
    return React.createElement(tag, domProps, props.children as React.ReactNode);
  });
}

export const Svg = make('svg');
export const Path = make('path');
export const Circle = make('circle');
export const Ellipse = make('ellipse');
export const Rect = make('rect');
export const Line = make('line');
export const G = make('g');
export const Text = make('text');
export const TSpan = make('tspan');
export const Defs = make('defs');
export const LinearGradient = make('linearGradient');
export const RadialGradient = make('radialGradient');
export const Stop = make('stop');
export const ClipPath = make('clipPath');
export const Pattern = make('pattern');
export const Polyline = make('polyline');
export const Polygon = make('polygon');
export const Mask = make('mask');
export const Use = make('use');

// react-native-svg's default export is the Svg component itself.
export default Svg;
