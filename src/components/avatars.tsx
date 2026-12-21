import React from 'react';
import { View, Text, Image } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';

export function Avatar({ uri, initials, size = 40, ring }: { uri?: string; initials?: string; size?: number; ring?: boolean }) {
  const { tokens } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: tokens.color.surfaceRaised,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderWidth: ring ? 2 : 0,
        borderColor: tokens.color.accent,
      }}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
      ) : (
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: size / 3, color: tokens.color.textMuted }}>{initials}</Text>
      )}
    </View>
  );
}

export function AvatarGroup({ people, size = 32, max = 4 }: { people: { initials: string }[]; size?: number; max?: number }) {
  const { tokens } = useTheme();
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown.map((p, i) => (
        <View key={p.initials + i} style={{ marginStart: i === 0 ? 0 : -size / 3, borderWidth: 2, borderColor: tokens.color.canvas, borderRadius: size / 2 }}>
          <Avatar initials={p.initials} size={size} />
        </View>
      ))}
      {rest > 0 ? (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            marginStart: -size / 3,
            backgroundColor: tokens.color.surfaceRaised,
            borderWidth: 2,
            borderColor: tokens.color.canvas,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.textMuted }}>+{rest}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function AvatarWithStatus({ initials, tone = 'success' }: { initials: string; tone?: 'success' | 'neutral' }) {
  const { tokens } = useTheme();
  return (
    <View style={{ width: 44, height: 44 }}>
      <Avatar initials={initials} size={44} />
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: tone === 'success' ? tokens.color.success : tokens.color.textDim,
          borderWidth: 2,
          borderColor: tokens.color.canvas,
        }}
      />
    </View>
  );
}

export function InitialsAvatar({ initials, tone = 'accent' }: { initials: string; tone?: 'accent' | 'neutral' }) {
  const { tokens } = useTheme();
  return (
    <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: tone === 'accent' ? tokens.color.accentSoft : tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: tone === 'accent' ? tokens.color.accent : tokens.color.textMuted }}>{initials}</Text>
    </View>
  );
}

export function ProfileHeader({ name, meta, initials }: { name: string; meta: string; initials: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg }}>
      <Avatar initials={initials} size={52} ring />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.bodyLg, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>{name}</Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>{meta}</Text>
      </View>
    </View>
  );
}

export function PresenceDot({ online }: { online: boolean }) {
  const { tokens } = useTheme();
  return <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: online ? tokens.color.success : tokens.color.lineStrong }} />;
}
