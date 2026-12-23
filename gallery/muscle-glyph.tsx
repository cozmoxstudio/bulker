import React from 'react';
import { View } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';

/**
 * A muscle-group mark, drawn from Views.
 *
 * The exercise pictures this app shipped were commercial stock (Gym visual, via a
 * dataset whose licence explicitly excludes the artwork), so they were removed.
 * What replaces them is not a drawing of a body: it is a plain geometric mark for
 * the group the exercise trains — two plates for chest, a wide block with a spine
 * for back, a bar with two ends for shoulders, and so on. Nothing here pretends to
 * be anatomy, and nothing here carries a licence.
 */
const GROUPS: Record<string, 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core' | 'other'> = {
  pectorals: 'chest',
  chest: 'chest',
  'upper back': 'back',
  lats: 'back',
  back: 'back',
  traps: 'back',
  delts: 'shoulders',
  shoulders: 'shoulders',
  biceps: 'arms',
  triceps: 'arms',
  forearms: 'arms',
  'upper arms': 'arms',
  quads: 'legs',
  hamstrings: 'legs',
  glutes: 'legs',
  calves: 'legs',
  'upper legs': 'legs',
  abs: 'core',
  waist: 'core',
  core: 'core',
};

export function MuscleGlyph({ target, size = 132 }: { target: string; size?: number }) {
  const t = useTokens();
  const group = GROUPS[(target ?? '').toLowerCase()] ?? 'other';
  const accent = t.color.accent;
  const dim = 'rgba(244,245,246,0.14)';
  const s = size;
  const bar = (w: number, h: number, color = accent, extra: object = {}) => ({
    width: s * w,
    height: s * h,
    borderRadius: s * 0.04,
    backgroundColor: color,
    ...extra,
  });
  const tile = {
    width: s,
    height: s,
    borderRadius: t.radius.md,
    backgroundColor: '#2B3035',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };
  const row = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: s * 0.05 };

  return (
    <View testID="exercise-glyph" style={tile}>
      {group === 'chest' ? (
        <View style={row}>
          <View style={bar(0.3, 0.34, accent, { transform: [{ rotate: '-8deg' }] })} />
          <View style={bar(0.3, 0.34, accent, { transform: [{ rotate: '8deg' }] })} />
        </View>
      ) : null}

      {group === 'back' ? (
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <View style={bar(0.56, 0.3, accent, { borderRadius: s * 0.08 })} />
          <View style={{ position: 'absolute', ...bar(0.05, 0.44, dim) }} />
        </View>
      ) : null}

      {group === 'shoulders' ? (
        <View style={row}>
          <View style={{ width: s * 0.2, height: s * 0.2, borderRadius: s * 0.1, backgroundColor: accent }} />
          <View style={bar(0.26, 0.07, accent)} />
          <View style={{ width: s * 0.2, height: s * 0.2, borderRadius: s * 0.1, backgroundColor: accent }} />
        </View>
      ) : null}

      {group === 'arms' ? (
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <View style={bar(0.5, 0.16, accent, { transform: [{ rotate: '-35deg' }] })} />
          <View style={{ position: 'absolute', width: s * 0.22, height: s * 0.22, borderRadius: s * 0.11, backgroundColor: dim }} />
        </View>
      ) : null}

      {group === 'legs' ? (
        <View style={row}>
          <View style={bar(0.16, 0.56, accent, { borderRadius: s * 0.08 })} />
          <View style={bar(0.16, 0.56, accent, { borderRadius: s * 0.08 })} />
        </View>
      ) : null}

      {group === 'core' ? (
        <View style={{ gap: s * 0.05, alignItems: 'center' }}>
          <View style={bar(0.42, 0.1, accent)} />
          <View style={bar(0.5, 0.1, accent)} />
          <View style={bar(0.34, 0.1, accent)} />
        </View>
      ) : null}

      {group === 'other' ? (
        <View style={row}>
          <View style={bar(0.08, 0.3, dim)} />
          <View style={bar(0.34, 0.1, accent)} />
          <View style={bar(0.08, 0.3, dim)} />
        </View>
      ) : null}
    </View>
  );
}
