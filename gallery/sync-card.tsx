import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { GlassPanel, PrimaryButton, TextField, FieldLabel } from '../src/index';
import { useLang } from './lang';
import { t as tr } from '../src/i18n/strings';

/**
 * «احفظ بياناتك» — the one place that turns the anonymous device account into
 * something he can get back after a wipe.
 *
 * The app has no login and no password by design: the first run creates an
 * anonymous user and the data belongs to it. That account dies with the device.
 * This card is the only bridge: an email and a six-digit code, once, and the same
 * rows answer to that address on any phone afterwards.
 *
 * It is deliberately quiet — one panel, one field, one button — and it says the
 * cost of skipping it in one line instead of hiding it.
 */

export type SyncApi = {
  /** Email the six-digit code, creating the account if this address is new. */
  sendCode: (email: string) => Promise<{ ok: boolean; error?: string }>;
  /** Check the code; on success the session belongs to that email for good. */
  verifyCode: (email: string, code: string) => Promise<{ ok: boolean; error?: string }>;
  /** The address already linked to this device, if any. */
  savedTo: () => Promise<string | null>;
};

type Phase = 'idle' | 'sending' | 'sent' | 'checking' | 'saved';

const CODE_LENGTH = 6;

export function SaveCard({ api }: { api: SyncApi }) {
  const t = useTokens();
  const lang = useLang();

  const [phase, setPhase] = React.useState<Phase>('idle');
  const [email, setEmail] = React.useState('');
  const [code, setCode] = React.useState('');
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

  const send = async () => {
    const clean = email.trim();
    if (!clean.includes('@') || clean.length < 5) {
      setError(tr(lang, 'sync.badEmail'));
      return;
    }
    setError(null);
    setPhase('sending');
    const result = await api.sendCode(clean);
    if (result.ok) {
      setPhase('sent');
      return;
    }
    setPhase('idle');
    setError(result.error === 'offline' ? tr(lang, 'sync.offline') : tr(lang, 'sync.sendFailed'));
  };

  const confirm = async () => {
    const clean = code.replace(/[^0-9]/g, '');
    if (clean.length !== CODE_LENGTH) {
      setError(tr(lang, 'sync.badCode'));
      return;
    }
    setError(null);
    setPhase('checking');
    const result = await api.verifyCode(email.trim(), clean);
    if (result.ok) {
      setSaved(email.trim());
      setPhase('saved');
      return;
    }
    setPhase('sent');
    setError(result.error === 'offline' ? tr(lang, 'sync.offline') : tr(lang, 'sync.wrongCode'));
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

  return (
    <GlassPanel testID="sync-card" padding="lg" intensity={45}>
      <View style={{ gap: 10 }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>
            {tr(lang, 'sync.title')}
          </Text>
          {line(phase === 'sent' ? tr(lang, 'sync.sentBody', { email: email.trim() }) : tr(lang, 'sync.body'))}
        </View>

        {phase === 'sent' || phase === 'checking' ? (
          <View style={{ gap: 6 }}>
            <FieldLabel>{tr(lang, 'sync.codeLabel')}</FieldLabel>
            <TextField
              testID="sync-code"
              value={code}
              onChangeText={(v) => setCode(v.replace(/[^0-9]/g, '').slice(0, CODE_LENGTH))}
              placeholder="123456"
              keyboardType="number-pad"
              maxLength={CODE_LENGTH}
              style={{ textAlign: 'left', letterSpacing: 6 }}
            />
            <PrimaryButton
              label={phase === 'checking' ? tr(lang, 'sync.checking') : tr(lang, 'sync.confirm')}
              onPress={confirm}
              disabled={phase === 'checking'}
            />
            <Pressable onPress={() => { setPhase('idle'); setCode(''); setError(null); }}>
              <Text
                style={{
                  fontFamily: t.fonts.body,
                  fontSize: t.type.microSm,
                  color: t.color.textMuted,
                  textAlign: 'center',
                }}
              >
                {tr(lang, 'sync.changeEmail')}
              </Text>
            </Pressable>
          </View>
        ) : (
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
            <PrimaryButton
              label={phase === 'sending' ? tr(lang, 'sync.sending') : tr(lang, 'sync.send')}
              onPress={send}
              disabled={phase === 'sending'}
            />
          </View>
        )}

        {error ? (
          <Text testID="sync-error" style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.text }}>
            {error}
          </Text>
        ) : null}
      </View>
    </GlassPanel>
  );
}
