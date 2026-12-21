import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { CloseGlyph, CheckGlyph } from '../primitives/glyphs';

export function Modal({ title, children, footer }: { title: string; children?: React.ReactNode; footer?: React.ReactNode }) {
  const { tokens } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surface, borderRadius: tokens.radius.xl, borderWidth: 1, borderColor: tokens.color.line, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: tokens.space.xl, borderBottomWidth: 1, borderColor: tokens.color.lineSoft }}>
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.bodyLg, color: tokens.color.text }}>{title}</Text>
        <CloseGlyph size={12} color={tokens.color.textDim} />
      </View>
      <View style={{ padding: tokens.space.xl }}>{children}</View>
      {footer ? <View style={{ padding: tokens.space.xl, borderTopWidth: 1, borderColor: tokens.color.lineSoft }}>{footer}</View> : null}
    </View>
  );
}

export function BottomSheet({ title, children }: { title?: string; children?: React.ReactNode }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surfaceRaised, borderTopLeftRadius: tokens.radius.xl, borderTopRightRadius: tokens.radius.xl, padding: tokens.space.xl, gap: tokens.space.lg, ...tokens.elevation.sheet }}>
      <SheetHandle />
      {title ? (
        <View style={{ flexDirection: dirRow(direction), alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.text }}>{title}</Text>
          <CloseGlyph size={11} color={tokens.color.textDim} />
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function SheetHandle() {
  const { tokens } = useTheme();
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: tokens.color.lineStrong }} />
    </View>
  );
}

export function Dialog({ title, body, primary = 'موافق', secondary = 'إلغاء' }: { title: string; body: string; primary?: string; secondary?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surfaceRaised, borderRadius: tokens.radius.lg, padding: tokens.space.xxl, gap: tokens.space.lg, borderWidth: 1, borderColor: tokens.color.line }}>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.bodyLg, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>{title}</Text>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted, lineHeight: tokens.type.caption * tokens.leading.normal, textAlign: dirTextAlign(direction) }}>{body}</Text>
      <View style={{ flexDirection: dirRow(direction), gap: tokens.space.md, marginTop: 4 }}>
        <View style={{ flex: 1, height: 38, borderRadius: tokens.radius.pill, borderWidth: 1, borderColor: tokens.color.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.caption, color: tokens.color.textMuted }}>{secondary}</Text>
        </View>
        <View style={{ flex: 1, height: 38, borderRadius: tokens.radius.pill, backgroundColor: tokens.color.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: tokens.color.textInverse }}>{primary}</Text>
        </View>
      </View>
    </View>
  );
}

export function ConfirmDialog({ title, body, destructive = false }: { title: string; body: string; destructive?: boolean }) {
  const { tokens, direction } = useTheme();
  const fg = destructive ? tokens.color.danger : tokens.color.accent;
  const bg = destructive ? tokens.color.dangerSoft : tokens.color.accent;
  const label = destructive ? tokens.color.danger : tokens.color.textInverse;
  return (
    <View style={{ backgroundColor: tokens.color.surfaceRaised, borderRadius: tokens.radius.lg, padding: tokens.space.xxl, gap: tokens.space.lg }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: destructive ? tokens.color.dangerSoft : tokens.color.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <CheckGlyph size={14} color={fg} />
      </View>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>{title}</Text>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted, textAlign: dirTextAlign(direction) }}>{body}</Text>
      <View style={{ flexDirection: dirRow(direction), gap: tokens.space.md }}>
        <View style={{ flex: 1, height: 38, borderRadius: tokens.radius.pill, borderWidth: 1, borderColor: tokens.color.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.caption, color: tokens.color.textMuted }}>رجوع</Text>
        </View>
        <View style={{ flex: 1, height: 38, borderRadius: tokens.radius.pill, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: label }}>تأكيد</Text>
        </View>
      </View>
    </View>
  );
}

export function ActionSheet({ items, title }: { items: { label: string; tone?: 'default' | 'danger' }[]; title?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surfaceRaised, borderRadius: tokens.radius.lg, overflow: 'hidden' }}>
      {title ? (
        <View style={{ padding: tokens.space.lg, borderBottomWidth: 1, borderColor: tokens.color.lineSoft }}>
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim, textAlign: 'center' }}>{title}</Text>
        </View>
      ) : null}
      {items.map((it, i) => (
        <Pressable key={it.label} style={{ height: 46, flexDirection: dirRow(direction), alignItems: 'center', paddingHorizontal: tokens.space.xl, borderTopWidth: i === 0 ? 0 : 1, borderColor: tokens.color.lineSoft }}>
          <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.body, color: it.tone === 'danger' ? tokens.color.danger : tokens.color.text }}>{it.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Drawer({ items, active }: { items: string[]; active: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ width: 210, backgroundColor: tokens.color.surface, borderRadius: tokens.radius.md, padding: tokens.space.lg, gap: 2, borderWidth: 1, borderColor: tokens.color.line }}>
      {items.map((it, i) => (
        <View
          key={it}
          style={{
            flexDirection: dirRow(direction),
            alignItems: 'center',
            gap: tokens.space.md,
            paddingVertical: tokens.space.md,
            paddingHorizontal: tokens.space.md,
            borderRadius: tokens.radius.xs,
            backgroundColor: i === active ? tokens.color.accentSoft : 'transparent',
          }}
        >
          <View style={{ width: 3, height: 14, borderRadius: 2, backgroundColor: i === active ? tokens.color.accent : 'transparent' }} />
          <Text style={{ fontFamily: i === active ? tokens.fonts.bodySemibold : tokens.fonts.body, fontSize: tokens.type.caption, color: i === active ? tokens.color.text : tokens.color.textMuted }}>{it}</Text>
        </View>
      ))}
    </View>
  );
}

export function Popover({ children }: { children: React.ReactNode }) {
  const { tokens } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surfaceRaised, borderRadius: tokens.radius.sm, padding: tokens.space.md, borderWidth: 1, borderColor: tokens.color.line, ...tokens.elevation.card }}>
      {children}
    </View>
  );
}

export function Toast({ message, tone = 'default' }: { message: string; tone?: 'default' | 'success' | 'danger' }) {
  const { tokens, direction } = useTheme();
  const fg = tone === 'success' ? tokens.color.success : tone === 'danger' ? tokens.color.danger : tokens.color.accent;
  return (
    <View
      style={{
        flexDirection: dirRow(direction),
        alignItems: 'center',
        gap: tokens.space.md,
        backgroundColor: tokens.color.surfaceRaised,
        borderRadius: tokens.radius.md,
        paddingHorizontal: tokens.space.lg,
        paddingVertical: tokens.space.md,
        borderWidth: 1,
        borderColor: tokens.color.line,
        ...tokens.elevation.card,
      }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fg }} />
      <Text style={{ flex: 1, fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>{message}</Text>
      <CloseGlyph size={9} color={tokens.color.textDim} />
    </View>
  );
}

export function ToastStack({ messages }: { messages: { message: string; tone?: 'default' | 'success' | 'danger' }[] }) {
  return (
    <View style={{ gap: 6 }}>
      {messages.map((m) => (
        <Toast key={m.message} message={m.message} tone={m.tone} />
      ))}
    </View>
  );
}

export function InlineBanner({ message, action }: { message: string; action?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.md, backgroundColor: tokens.color.accentSoft, borderRadius: tokens.radius.sm, paddingHorizontal: tokens.space.lg, paddingVertical: tokens.space.md, borderWidth: 1, borderColor: tokens.color.accentLine }}>
      <Text style={{ flex: 1, fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>{message}</Text>
      {action ? <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.micro, color: tokens.color.accent }}>{action}</Text> : null}
    </View>
  );
}

export function Snackbar({ message, action = 'تراجع' }: { message: string; action?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View
      style={{
        flexDirection: dirRow(direction),
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: tokens.color.surfaceRaised,
        borderRadius: tokens.radius.sm,
        borderWidth: 1,
        borderColor: tokens.color.line,
        paddingHorizontal: tokens.space.lg,
        paddingVertical: tokens.space.lg,
        gap: tokens.space.lg,
      }}
    >
      <Text style={{ flex: 1, fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.caption, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>{message}</Text>
      <Text style={{ fontFamily: tokens.fonts.bodyBold, fontSize: tokens.type.caption, color: tokens.color.accent }}>{action}</Text>
    </View>
  );
}

export function AlertToast({ title, body, tone = 'success' }: { title: string; body?: string; tone?: 'success' | 'danger' | 'warn' }) {
  const { tokens, direction } = useTheme();
  const fg = tone === 'success' ? tokens.color.success : tone === 'danger' ? tokens.color.danger : tokens.color.warn;
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'flex-start', gap: tokens.space.lg, backgroundColor: tokens.color.surface, borderRadius: tokens.radius.md, padding: tokens.space.lg, ...(direction === 'rtl' ? { borderRightWidth: 3 } : { borderLeftWidth: 3 }), borderColor: fg }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>{title}</Text>
        {body ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>{body}</Text> : null}
      </View>
    </View>
  );
}
