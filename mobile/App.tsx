/**
 * The Bulker app, on a phone.
 *
 * The design system lives one level up (this repo is the library, not the app), so
 * this file only wires it up: fonts, the theme provider, the error boundary, and the
 * screens that exist in this build.
 *
 * The first build shipped only اليوم and المياه, but Home navigates to eight screen
 * names — tapping the steps card asked for 'steps-gate', nothing matched, and React
 * unmounted the tree, which is the blank screen محمد saw. Every name is now either
 * rendered or deliberately ignored: an unbuilt screen leaves you where you are
 * instead of emptying the app.
 */
import React, { useEffect, useState } from 'react';
import { BackHandler, I18nManager, Platform, StatusBar, Text, View } from 'react-native';
import { useFonts } from 'expo-font';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeProvider, useTokens } from './lib/theme/ThemeProvider';
import { updateProfile, useProfile } from './gallery/store';
import { fontAssets } from './lib/theme/fonts';
import { GradientBackground, GlassTabBar } from './lib/index';
import { HouseIcon, UtensilsIcon, ChartColumnIcon, PersonIcon, DumbbellIcon } from './lib/index';
import { t as tr } from './lib/i18n/strings';
import { Home, ScreenName } from './gallery/home';
import { WaterLog } from './gallery/water-log';
import { StepsScreen, StepsGate } from './gallery/steps';
import { ProgressScreen } from './gallery/progress';
import { Onboarding, OnboardingValues } from './gallery/onboarding';
import { trainsToday } from './gallery/data';
import type { ActivityLevel } from './gallery/data';
import { ProfileScreen } from './gallery/profile';
import { AccountCard, AuthScreen } from './gallery/auth';
import type { AuthMode } from './gallery/auth';
import { signUpWithPassword, signInWithPassword, signInWithGoogle, storedAccount, signOut, syncNow, pullAll, previewRemote, backupLocal } from './sync';
import { PlanScreen } from './gallery/plan';
import { PlanBuilder } from './gallery/plan-builder';
import { GeneratedPlan } from './gallery/plan-generated';
import { loadPlan, useGeneratedPlan } from './gallery/plan-store';
import { ExerciseTracker } from './gallery/exercise';
import type { PlanExercise } from './gallery/data';
import { WorkoutScreen } from './gallery/workout';
import { NutritionScreen } from './gallery/nutrition';
import { clearAccountSkipped, loadAccountSkipped, loadProfile, saveAccountSkipped, saveProfile } from './gallery/persist';
import { loadLang, useLang } from './gallery/lang';
import { ready as storageReady } from './gallery/kv';
import { ErrorBoundary } from './ErrorBoundary';

// The screens are RTL-first; on a device that has never been told, RN lays text out
// LTR until this is set. It only takes effect on a fresh install, which is this build.
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

/** What this build can actually draw. Everything else keeps you where you are. */
const BUILT: ScreenName[] = ['home', 'water', 'steps', 'steps-gate', 'progress', 'profile', 'plan', 'workout', 'nutrition', 'plan-builder'];

/**
 * A tap that does nothing reads as a broken app. Four of the eight destinations are
 * still being built, so `go` keeps you on Home - and on the phone that looked like
 * "I have to tap twice and nothing opens". Every unbuilt screen now answers with its
 * name and says so, then the pill goes away by itself.
 */
const SCREEN_LABEL: Partial<Record<ScreenName, string>> = {
  water: 'المياه',
  steps: 'الخطوات',
  progress: 'تقدم',
  'steps-gate': 'الخطوات',
  workout: 'التمرين',
  plan: 'الخطة',
  nutrition: 'التغذية',
  profile: 'الحساب',
  picker: 'اختيار الخطة',
  'plan-builder': 'بناء الخطة',
};


/**
 * Signing in on this device replaces what it holds with the account's rows.
 *
 * Two guards: an account with nothing on it is not "safe to overwrite" - it means
 * the address was wrong, and wiping the phone for a typo is the worst thing this
 * flow can do - and whatever is here is copied aside before anything is replaced.
 */
async function restoreFromServer(): Promise<{ ok: boolean; error?: string }> {
  const preview = await previewRemote();
  /*
   * The password grant already proved the address, so a sign-in is a success even
   * when the account has nothing to hand back yet: a brand-new account is empty,
   * and so is a phone that signed in before its first sync. Only a real pull
   * failure is an error. The "do not overwrite" guard stays where it matters -
   * nothing is replaced unless the account actually has rows.
   */
  if (!preview.ok) return { ok: false, error: 'offline' };
  if (preview.count === 0) return { ok: true };
  await backupLocal();
  const pulled = await pullAll({ overwrite: true });
  if (!pulled.ok) return { ok: false, error: 'offline' };
  void syncNow();
  return { ok: true };
}

/** The address this phone is signed in with, for the row in حسابي. */
const storedAccountEmail = async (): Promise<string | null> => (await storedAccount()).email;

function Shell() {
  const [screen, setScreen] = useState<ScreenName>('home');
  /* the account screens open over the app, not as a tab: they are a door, not a place */
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  /* The chosen language also sets the layout direction: English copy in an RTL
     frame reads wrong even when the words are right. */
  const lang = useLang();
  const t = useTokens();
  /* The shell's bar carries the same fifth action Home's does, so the bar keeps
     one shape and the app's main action does not vanish on three of four tabs. */
  const [shellProfile] = useProfile();
  useEffect(() => {
    loadLang();
  }, []);
  /*
   * The tab bar sat under the Android back/home buttons: `edgeToEdgeEnabled: false`
   * keeps the window out of the system bars on most phones, but Android 15 forces
   * edge-to-edge anyway, so the setting alone is not a guarantee. One inset, applied
   * at the shell, moves every bottom-anchored thing (the bar, the water screen's
   * add row) clear of the system buttons on both kinds of device.
   */
  const insets = useSafeAreaInsets();
  const [notice, setNotice] = useState<string | null>(null);
  /* The tracker opens over the plan, from any exercise row: it is the one screen
     where a planned set becomes a recorded one. */
  const [openExercise, setOpenExercise] = useState<PlanExercise | null>(null);
  /* The plan the engine built on this phone. When it exists the plan tab shows
     it; when it does not, the tab is the programme document plus the way in. */
  const generatedPlan = useGeneratedPlan();
  /*
   * First run asks for the four numbers every target is computed from. It is read
   * from the device before anything renders, so a returning user never sees the
   * form flash. If the build cannot store it, the screen says so instead of
   * pretending the answer survived.
   */
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  /*
   * The account screen sits between onboarding and the tabs, because that is where
   * محمد put it: a new account with an email and a password first, login if he
   * wants it later. It is not a wall: «كمّل من غير حساب» opens the app anonymously
   * exactly as before, and حسابي keeps the door open.
   */
  const [accountGate, setAccountGate] = useState<'checking' | 'ask' | 'done'>('checking');
  const [prefill, setPrefill] = useState<{ name: string; age: number; heightCm: number; weightKg: number } | undefined>(undefined);

  useEffect(() => {
    loadPlan();
  }, []);

  useEffect(() => {
    let alive = true;
    /*
     * The device is read before anything is decided: on a phone that read is async,
     * and asking "is there a profile, is there a session" before it finishes answers
     * "no" to both - a returning user would see the first-run form and the door.
     */
    storageReady.then(() => loadProfile()).then((saved) => {
      if (!alive) return;
      /*
       * A profile saved before the activity question existed has no answer for it,
       * and the calorie target is computed from it. Ask once, prefilled with what
       * is already on the phone, so only the missing question is on screen.
       */
      if (saved?.onboarded && (!saved.activity || !saved.sex || !Array.isArray(saved.trainingDays) || typeof saved.daysAvailable !== 'number' || typeof saved.trainingExperienceMonths !== 'number')) {
        setPrefill({ name: saved.name, age: saved.age, heightCm: saved.heightCm, weightKg: saved.weightKg });
        setReady(true);
        return;
      }
      if (saved?.onboarded) {
        updateProfile({
          name: saved.name,
          age: saved.age,
          heightCm: saved.heightCm,
          weightKg: saved.weightKg,
          startWeightKg: saved.weightKg,
          ...(saved.activity ? { activity: saved.activity as ActivityLevel } : {}),
          ...(typeof saved.daysAvailable === 'number' ? { daysAvailable: saved.daysAvailable } : {}),
          ...(typeof saved.trainingExperienceMonths === 'number' ? { trainingExperienceMonths: saved.trainingExperienceMonths } : {}),
          ...(Array.isArray(saved.trainingDays) ? { trainingDays: saved.trainingDays } : {}),
          ...(saved.sex ? { sex: saved.sex as 'male' | 'female' } : {}),
          goalWeightKg: typeof saved.goalWeightKg === 'number' ? saved.goalWeightKg : null,
        });
        setOnboarded(true);
      }
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  /*
   * Where the account question stands on this phone: answered from the device, in
   * one read, with no network call to wait on.
   */
  useEffect(() => {
    let alive = true;
    (async () => {
      /*
       * Read from the device only: a stored account opens the app, a deliberate
       * sign-out opens the door on the sign-in side, and anything else is a first
       * run and asks him to create the account. No network here, so no 2.5s of
       * blank screen while a dead connection times out.
       */
      await storageReady;
      let account = { signedIn: false, email: null as string | null, signedOut: false };
      try {
        account = await storedAccount();
      } catch {
        account = { signedIn: false, email: null, signedOut: false };
      }
      if (!alive) return;
      if (account.signedIn) {
        setAccountGate('done');
        return;
      }
      if (account.signedOut) {
        setAuthMode('signin');
        setAccountGate('ask');
        return;
      }
      const skipped = await loadAccountSkipped();
      if (!alive) return;
      setAccountGate(skipped ? 'done' : 'ask');
    })();
    return () => {
      alive = false;
    };
  }, []);

  const finishOnboarding = (v: OnboardingValues) => {
    updateProfile({
      name: v.name,
      age: v.age,
      heightCm: v.heightCm,
      weightKg: v.weightKg,
      // where he starts is his own first weight, not the demo's
      startWeightKg: v.weightKg,
      activity: v.activity,
      daysAvailable: v.daysAvailable,
      trainingDays: v.trainingDays,
      trainingExperienceMonths: v.trainingExperienceMonths,
      sex: v.sex,
      goalWeightKg: v.goalWeightKg,
    });
    saveProfile({ ...v, onboarded: true });
    setOnboarded(true);
  };

  const go = (next: ScreenName) => {
    if (BUILT.includes(next)) {
      setScreen(next);
      return;
    }
    setNotice(SCREEN_LABEL[next] ?? 'الشاشة دي');
  };

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 1900);
    return () => clearTimeout(timer);
  }, [notice]);

  /*
   * Android's back button. It used to close the app from any screen, which reads as
   * a crash to whoever pressed it. Now it walks back to home first and only leaves
   * the app from home.
   */
  useEffect(() => {
    // Android only: on web the API is a no-op that warns, and iOS has no such button.
    if (Platform.OS !== 'android') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!onboarded) return false;
      if (screen !== 'home') {
        setScreen('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [screen, onboarded]);

  return (
    <ErrorBoundary>
      <ThemeProvider direction={lang === 'ar' ? 'rtl' : 'ltr'}>
        <StatusBar barStyle="light-content" />
        <GradientBackground style={{ flex: 1 }}>
          {!ready ? (
            <View style={{ flex: 1 }} />
          ) : !onboarded ? (
            <Onboarding onDone={finishOnboarding} initial={prefill} />
          ) : accountGate === 'checking' ? (
            <View style={{ flex: 1 }} />
          ) : accountGate === 'ask' ? (
            <View style={{ flex: 1, paddingTop: insets.top }}>
              <AuthScreen
                mode={authMode ?? 'signup'}
                onMode={setAuthMode}
                onDone={() => {
                  void clearAccountSkipped();
                  setAccountGate('done');
                }}
                onSkip={() => {
                  void saveAccountSkipped();
                  setAccountGate('done');
                }}
                api={{
                  signup: async (email, password) => {
                    const result = await signUpWithPassword(email, password);
                    // the account owns what is already on the phone: push it now
                    if (result.ok) void syncNow();
                    return result;
                  },
                  signin: async (email, password) => {
                    const result = await signInWithPassword(email, password);
                    if (!result.ok) return result;
                    const restored = await restoreFromServer();
                    return restored.ok ? result : { ok: false, error: restored.error };
                  },
                  google: signInWithGoogle,
                }}
              />
            </View>
          ) : (
          <View
            style={{
              flex: 1,
              paddingBottom: insets.bottom,
              /*
               * Every screen but home starts under the status bar, and home is the one
               * that wants to: its hero photo is meant to bleed behind it. The rest get
               * the inset here, once, so no screen can forget it and clip its title.
               */
              paddingTop: screen === 'home' ? 0 : insets.top,
            }}
          >
            {/* each screen gets its own boundary: one screen failing must not take
                the shell down with it, which is what a blank app looked like */}
            <ErrorBoundary key={screen} onReset={() => setScreen('home')}>
              {screen === 'home' ? <Home mode="training" live go={go} /> : null}
              {screen === 'water' ? <WaterLog onBack={() => go('home')} /> : null}
              {screen === 'steps-gate' ? <StepsGate onBack={() => go('home')} onAllow={() => go('steps')} /> : null}
              {screen === 'steps' ? <StepsScreen onBack={() => go('home')} /> : null}
              {screen === 'progress' ? <ProgressScreen onOpen={(next) => go(next)} /> : null}
              {screen === 'profile' ? (
                <ProfileScreen
                  onBack={() => go('home')}
                  syncCard={
                    <AccountCard
                      api={{
                        signin: async (email, password) => {
                          const result = await signInWithPassword(email, password);
                          // a new phone has nothing local, so the server is the source here
                          if (!result.ok) return result;
                          const restored = await restoreFromServer();
                          return restored.ok ? result : { ok: false, error: restored.error };
                        },
                        savedTo: storedAccountEmail,
                      }}
                      onOpen={setAuthMode}
                      onSignOut={async () => {
                        /*
                         * Sign out is a door, not a setting: the session goes, the
                         * "continue without an account" answer goes with it, and the
                         * app lands back on the sign-in screen instead of a shell that
                         * would sync under nobody.
                         */
                        await signOut();
                        await clearAccountSkipped();
                        setScreen('home');
                        setAuthMode('signin');
                        setAccountGate('ask');
                      }}
                    />
                  }
                />
              ) : null}
              {screen === 'plan' ? (
                generatedPlan
                  ? <GeneratedPlan plan={generatedPlan} onBack={() => go('home')} onNew={() => go('plan-builder')} />
                  : <PlanScreen onBack={() => go('home')} onOpenExercise={setOpenExercise} onBuild={() => go('plan-builder')} />
              ) : null}
              {screen === 'plan-builder' ? <PlanBuilder onBack={() => go('plan')} onDone={() => go('plan')} /> : null}
              {screen === 'workout' ? <WorkoutScreen onBack={() => go('home')} /> : null}
              {screen === 'nutrition' ? <NutritionScreen onBack={() => go('home')} /> : null}
            </ErrorBoundary>
            {/*
              * The tracker is an overlay on this shell, so it does not inherit the
              * inset padding above: without its own, its title was drawn under the
              * status bar and its log button under the navigation bar.
              */}
            {openExercise ? (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  // above the tab bar, which is a later sibling and would otherwise
                  // paint over the tracker's log button
                  zIndex: 10,
                  backgroundColor: '#1C1F22',
                }}
              >
                <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom }}>
                  <ExerciseTracker exercise={openExercise} onClose={() => setOpenExercise(null)} />
                </View>
              </View>
            ) : null}
            {/* The tab bar belongs to the shell, not to Home: it has to stay on
                every one of the four tabs, which is exactly what was missing. */}
            {screen !== 'home' && (screen === 'plan' || screen === 'nutrition' || screen === 'steps' || screen === 'progress' || screen === 'profile') ? (
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom }}>
                {/*
                  The five tabs the design names. Four of them already have a screen:
                  تمارين is the plan tab, قائمة is التغذية, تقدم is الخطوات until the
                  progress screen is built, شخصي is the account. Nothing became
                  unreachable when the bar changed shape.
                */}
                <GlassTabBar
                  active={screen === 'plan' ? 1 : screen === 'nutrition' ? 2 : screen === 'steps' || screen === 'progress' ? 3 : 4}
                  items={[
                    { label: tr(lang, 'tab.home'), icon: <HouseIcon size={22} strokeWidth={2} color={t.color.textMuted} />, onPress: () => go('home') },
                    { label: tr(lang, 'tab.plan'), icon: <DumbbellIcon size={22} strokeWidth={2} color={screen === 'plan' ? t.color.accent : t.color.textMuted} />, onPress: () => go('plan') },
                    { label: tr(lang, 'tab.food'), icon: <UtensilsIcon size={22} strokeWidth={2} color={screen === 'nutrition' ? t.color.accent : t.color.textMuted} />, onPress: () => go('nutrition') },
                    { label: tr(lang, 'tab.steps'), icon: <ChartColumnIcon size={22} strokeWidth={2} color={screen === 'steps' || screen === 'progress' ? t.color.accent : t.color.textMuted} />, onPress: () => go('progress') },
                    { label: tr(lang, 'tab.profile'), icon: <PersonIcon size={22} strokeWidth={2} color={screen === 'profile' ? t.color.accent : t.color.textMuted} />, onPress: () => go('profile') },
                  ]}
                />
              </View>
            ) : null}
            {notice ? (
              <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 92 + insets.bottom, alignItems: 'center' }}>
                <View
                  style={{
                    backgroundColor: 'rgba(28, 31, 34, 0.94)',
                    borderWidth: 1,
                    borderColor: 'rgba(244, 245, 246, 0.16)',
                    borderRadius: 999,
                    paddingHorizontal: 18,
                    paddingVertical: 10,
                  }}
                >
                  <Text style={{ color: '#F4F5F6', fontFamily: 'IBMPlexSansArabic', fontSize: 13 }}>
                    {`${notice} لسه بتتبني`}
                  </Text>
                </View>
              </View>
            ) : null}
            {authMode ? (
              <View style={{ position: 'absolute', left: 0, right: 0, top: insets.top, bottom: 0, backgroundColor: t.color.canvas }}>
                <AuthScreen
                  mode={authMode}
                  onMode={setAuthMode}
                  onBack={() => setAuthMode(null)}
                  onDone={() => {
                    void clearAccountSkipped();
                    setAuthMode(null);
                  }}
                  api={{
                    signup: async (email, password) => {
                      const result = await signUpWithPassword(email, password);
                      // the account owns what is already on the phone: push it now
                      if (result.ok) void syncNow();
                      return result;
                    },
                    signin: async (email, password) => {
                      const result = await signInWithPassword(email, password);
                      if (!result.ok) return result;
                      const restored = await restoreFromServer();
                      return restored.ok ? result : { ok: false, error: restored.error };
                    },
                    // Google needs an OAuth client on the project and the native
                    // sign-in module; until both exist the screen says so
                    google: signInWithGoogle,
                  }}
                />
              </View>
            ) : null}
          </View>
          )}
        </GradientBackground>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

function App() {
  const [fontsLoaded] = useFonts(fontAssets);
  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: '#1C1F22' }} />;
  return (
    <SafeAreaProvider>
      <Shell />
    </SafeAreaProvider>
  );
}

export default App;
