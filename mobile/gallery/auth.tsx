import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { GlassPanel, PrimaryButton, GhostButton, OutlineButton, TextField, FieldLabel, IconButton, BackGlyph } from '../lib/index';
import { useLang } from './lang';
import { t as tr } from '../lib/i18n/strings';

/**
 * الحساب — sign up, sign in, or continue with Google.
 *
 * The app used to have one card that did both jobs behind a toggle, which read as
 * a setting rather than a door: محمد asked for a real new-account screen, a real
 * login screen, and a Google button next to them. So there are two screens, and
 * the only thing that changes between them is the words and which call is made.
 *
 * No "forgot password" link: there is no mail server behind this project, so a
 * link that cannot send anything is a dead end. When the password is wrong the
 * screen says so and stays put.
 */

export type AuthApi = {
  /** Create an account on this device's user, so the rows it already owns survive. */
  signup: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  /** Sign in on a device that has nothing and get those rows back. */
  signin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  /** Google, when the project has a client for it. */
  google: () => Promise<{ ok: boolean; error?: string }>;
};

export type AuthMode = 'signup' | 'signin';

const MIN_PASSWORD = 8;

export function AuthScreen({
  api,
  mode,
  onMode,
  onBack,
  onDone,
  onSkip,
}: {
  api: AuthApi;
  mode: AuthMode;
  onMode: (mode: AuthMode) => void;
  onBack?: () => void;
  onDone?: (email: string) => void;
  /** «كمّل من غير حساب»: no server, no account, and the app still opens. */
  onSkip?: () => void;
}) {
  const t = useTokens();
  const lang = useLang();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [shown, setShown] = React.useState(false);
  const [busy, setBusy] = React.useState<'email' | 'google' | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [note, setNote] = React.useState<string | null>(null);

  const signup = mode === 'signup';

  const message = (code: string) => {
    switch (code) {
      case 'offline':
        return tr(lang, 'sync.offline');
      case 'taken':
        return tr(lang, 'sync.taken');
      case 'weak':
        return tr(lang, 'sync.weak');
      case 'bad':
      case 'invalid_credentials':
        return tr(lang, 'sync.bad');
      case 'unavailable':
        return tr(lang, 'auth.googleUnavailable');
      default:
        return tr(lang, signup ? 'sync.saveFailed' : 'sync.bad');
    }
  };

  const submit = async () => {
    const clean = email.trim();
    setNote(null);
    if (!clean.includes('@') || clean.length < 5) {
      setError(tr(lang, 'sync.badEmail'));
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError(tr(lang, 'sync.shortPassword'));
      return;
    }
    setError(null);
    setBusy('email');
    const result = signup ? await api.signup(clean, password) : await api.signin(clean, password);
    setBusy(null);
    if (result.ok) {
      setPassword('');
      onDone?.(clean);
      return;
    }
    setError(message(result.error ?? ''));
  };

  const withGoogle = async () => {
    setError(null);
    setNote(null);
    setBusy('google');
    const result = await api.google();
    setBusy(null);
    if (result.ok) {
      onDone?.('');
      return;
    }
    if ((result.error ?? '') === 'unavailable') {
      /* not an error he caused: say what it is and leave the email door open */
      setNote(tr(lang, 'auth.googleUnavailable'));
      return;
    }
    setError(message(result.error ?? ''));
  };

  return (
    <ScrollView
      testID="auth-screen"
      style={{ flex: 1 }}
      /* No tab bar on this screen: it is the door before the shell, so the tab-bar
         inset only pushed the block off-centre. The shell pads the safe area. */
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton
          testID="auth-back"
          label={tr(lang, 'action.back')}
          size="sm"
          tone="ghost"
          icon={<BackGlyph size={14} color={t.color.textMuted} />}
          onPress={() => onBack?.()}
        />
        <View style={{ flex: 1 }} />
      </View>

      {/*
        One block, centred: the title, the card, the divider, Google and the two
        links under it. The links used to be pushed to the bottom by a flex spacer,
        which left ~400px of dead screen between Google and them on an 844pt phone.
        Now the whole door is one column with the same 12pt between every part.
      */}
      <View style={{ flexGrow: 1, justifyContent: 'center', gap: 12 }}>

      <View style={{ gap: 6, paddingHorizontal: 2, marginTop: 4 }}>
        <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.title, color: t.color.text }}>
          {tr(lang, signup ? 'auth.signupTitle' : 'auth.signinTitle')}
        </Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
          {tr(lang, signup ? 'auth.signupBody' : 'auth.signinBody')}
        </Text>
      </View>

      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 4 }}>
        <View style={{ gap: 12 }}>
          <View style={{ gap: 6 }}>
            <FieldLabel>{tr(lang, 'sync.emailLabel')}</FieldLabel>
            <TextField
              testID="auth-email"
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
              <Pressable testID="auth-show" onPress={() => setShown((v) => !v)} hitSlop={8}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textMuted }}>
                  {tr(lang, shown ? 'sync.hide' : 'sync.show')}
                </Text>
              </Pressable>
            </View>
            <TextField
              testID="auth-password"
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
            testID="auth-submit"
            label={
              busy === 'email'
                ? tr(lang, signup ? 'auth.busySignup' : 'auth.busySignin')
                : tr(lang, signup ? 'auth.signupCta' : 'auth.signinCta')
            }
            onPress={submit}
            disabled={busy !== null}
          />

          {error ? (
            <Text testID="auth-error" style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.text }}>
              {error}
            </Text>
          ) : null}
        </View>
      </GlassPanel>

      {/* one divider, then the other door: Google needs no password at all */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: t.color.line }} />
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'auth.or')}</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: t.color.line }} />
      </View>

      <OutlineButton
        testID="auth-google"
        label={busy === 'google' ? tr(lang, 'auth.googleBusy') : tr(lang, 'auth.google')}
        onPress={withGoogle}
        disabled={busy !== null}
      />

      {note ? (
        <Text testID="auth-note" style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal, paddingHorizontal: 4 }}>
          {note}
        </Text>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textMuted }}>
          {tr(lang, signup ? 'auth.haveAccount' : 'auth.newAccount')}
        </Text>
        <Pressable
          testID="auth-switch"
          onPress={() => {
            setError(null);
            setNote(null);
            onMode(signup ? 'signin' : 'signup');
          }}
          hitSlop={8}
        >
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.microSm, color: t.color.accent }}>
            {tr(lang, signup ? 'auth.signinCta' : 'auth.signupCta')}
          </Text>
        </Pressable>
      </View>

      {onSkip ? (
        <Pressable testID="auth-skip" onPress={onSkip} hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 6 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
            {tr(lang, 'auth.skip')}
          </Text>
        </Pressable>
      ) : null}
      </View>
    </ScrollView>
  );
}

/**
 * The row inside حسابي that opens the door.
 *
 * Nothing about the account is decided here: it either says the data is saved to
 * an address, or it offers the two ways in. The forms live on their own screens.
 */
export function AccountCard({
  api,
  onOpen,
}: {
  api: Pick<AuthApi, 'signin'> & { savedTo: () => Promise<string | null> };
  onOpen: (mode: AuthMode) => void;
}) {
  const t = useTokens();
  const lang = useLang();
  const [saved, setSaved] = React.useState<string | null>(null);

  React.useEffect(() => {
    let alive = true;
    void api
      .savedTo()
      .then((value) => {
        if (alive && value) setSaved(value);
      })
      .catch(() => {
        // no server, no session: the card stays on the offer
      });
    return () => {
      alive = false;
    };
  }, [api]);

  if (saved) {
    return (
      <GlassPanel testID="account-card-saved" padding="lg" intensity={45}>
        <View style={{ gap: 6 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>
            {tr(lang, 'auth.savedTitle')}
          </Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
            {tr(lang, 'auth.savedBody', { email: saved })}
          </Text>
        </View>
      </GlassPanel>
    );
  }

  return (
    <GlassPanel testID="account-card" padding="lg" intensity={45}>
      <View style={{ gap: 10 }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>
            {tr(lang, 'auth.cardTitle')}
          </Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
            {tr(lang, 'auth.cardBody')}
          </Text>
        </View>
        <PrimaryButton testID="account-signup" label={tr(lang, 'auth.signupCta')} onPress={() => onOpen('signup')} />
        <GhostButton testID="account-signin" label={tr(lang, 'auth.haveAccount')} onPress={() => onOpen('signin')} />
      </View>
    </GlassPanel>
  );
}
