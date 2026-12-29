import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { GlassPanel, PrimaryButton, TextField, FieldLabel } from '../lib/index';
import { useLang } from './lang';
import { t as tr } from '../lib/i18n/strings';

/**
 * «احفظ بياناتك» — the one place that turns the anonymous device account into
 * something he can get back after a wipe.
 *
 * The app has no login by design: the first run creates an anonymous user and the
 * data belongs to it, and that account dies with the device. This card is the only
 * bridge: an email and a password, once, and the same user id - with every row it
 * already owns - answers to them on any phone afterwards. The id does not change,
 * so nothing has to be migrated.
 *
 * No email is sent: the project has confirmation off, so the upgrade is instant.
 */

export type SyncApi = {
  /** Attach an email and password to the anonymous user on this device. */
  save: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  /** Sign in on a device that has nothing, and get the same rows back. */
  restore: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  /** The address already linked to this device, if any. */
  savedTo: () => Promise<string | null>;
};

type Mode = 'save' | 'restore';
type Phase = 'idle' | 'busy' | 'saved';

const MIN_PASSWORD = 8;

export function SaveCard({ api }: { api: SyncApi }) {
  const t = useTokens();
  const lang = useLang();

  const [mode, setMode] = React.useState<Mode>('save');
  const [phase, setPhase] = React.useState<Phase>('idle');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [shown, setShown] = React.useState(false);
  const [saved, setSaved] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let alive = true;
    void api
      .savedTo()
      .then((value) => {
        if (!alive || !value) return;
        setSaved(value);
        setPhase('saved');
      })
      .catch(() => {
        // no server, no session, or no answer: the card simply stays on the offer
      });
    return () => {
      alive = false;
    };
  }, [api]);

  const submit = async () => {
    const clean = email.trim();
    if (!clean.includes('@') || clean.length < 5) {
      setError(tr(lang, 'sync.badEmail'));
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError(tr(lang, 'sync.shortPassword'));
      return;
    }
    setError(null);
    setPhase('busy');
    const result = mode === 'save' ? await api.save(clean, password) : await api.restore(clean, password);
    if (result.ok) {
      setSaved(clean);
      setPassword('');
      setPhase('saved');
      return;
    }
    setPhase('idle');
    const code = result.error ?? '';
    setError(
      code === 'offline'
        ? tr(lang, 'sync.offline')
        : code === 'taken'
          ? tr(lang, 'sync.taken')
          : code === 'weak'
            ? tr(lang, 'sync.weak')
            : code === 'bad'
              ? tr(lang, 'sync.bad')
              : tr(lang, mode === 'save' ? 'sync.saveFailed' : 'sync.bad'),
    );
  };

  const line = (text: string) => (
    <Text
      style={{
        fontFamily: t.fonts.body,
        fontSize: t.type.microSm,
        color: t.color.textDim,
        lineHeight: t.type.microSm * t.leading.normal,
      }}
    >
      {text}
    </Text>
  );

  if (phase === 'saved') {
    return (
      <GlassPanel testID="sync-card-saved" padding="lg" intensity={45}>
        <View style={{ gap: 6 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>
            {tr(lang, 'sync.savedTitle')}
          </Text>
          {line(tr(lang, 'sync.savedBody', { email: saved ?? '' }))}
        </View>
      </GlassPanel>
    );
  }

  const busy = phase === 'busy';

  return (
    <GlassPanel testID="sync-card" padding="lg" intensity={45}>
      <View style={{ gap: 10 }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>
            {tr(lang, 'sync.title')}
          </Text>
          {line(tr(lang, 'sync.body'))}
        </View>

        <View style={{ gap: 6 }}>
          <FieldLabel>{tr(lang, 'sync.emailLabel')}</FieldLabel>
          <TextField
            testID="sync-email"
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            maxLength={120}
            style={{ textAlign: 'left' }}
          />
        </View>

        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <FieldLabel>{tr(lang, 'sync.passwordLabel')}</FieldLabel>
            <Pressable testID="sync-show" onPress={() => setShown((v) => !v)} hitSlop={8}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textMuted }}>
                {tr(lang, shown ? 'sync.hide' : 'sync.show')}
              </Text>
            </Pressable>
          </View>
          <TextField
            testID="sync-password"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry={!shown}
            autoCapitalize="none"
            maxLength={72}
            style={{ textAlign: 'left' }}
          />
        </View>

        <PrimaryButton
          label={
            busy
              ? tr(lang, mode === 'save' ? 'sync.saving' : 'sync.restoring')
              : tr(lang, mode === 'save' ? 'sync.save' : 'sync.restore')
          }
          onPress={submit}
          disabled={busy}
        />

        <Pressable
          testID="sync-switch-mode"
          onPress={() => {
            setMode((m) => (m === 'save' ? 'restore' : 'save'));
            setError(null);
          }}
          hitSlop={8}
        >
          <Text
            style={{
              fontFamily: t.fonts.body,
              fontSize: t.type.microSm,
              color: t.color.textMuted,
              textAlign: 'center',
            }}
          >
            {tr(lang, mode === 'save' ? 'sync.haveAccount' : 'sync.newAccount')}
          </Text>
        </Pressable>

        {error ? (
          <Text testID="sync-error" style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.text }}>
            {error}
          </Text>
        ) : null}
      </View>
    </GlassPanel>
  );
}
