import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useTabBarInset } from '../lib/theme/insets';
import { PrimaryButton, DangerButton, GhostButton, SecondaryButton, TextField, NumberField, Num, FieldLabel, IconButton, BackGlyph, InfoRow, GlassChip } from '../lib/index';
import { num, formatInt, countUnit } from '../lib/i18n/format';
import { computeTargets, computeBmr, computeTdee, computeWater } from './data';
import { useProfile, waterTargetFor, subscribeWater } from './store';
import { MeasurePanel } from './measure-panel';
import { saveProfile } from './persist';
import { consumeFocus } from './focus';
import { useStepsGoal, setStepsGoal, suggestStepsGoal } from './goals';
import { useStepsAverage } from './progress-data';
import { useLang, setLang } from './lang';
import { t as tr } from '../lib/i18n/strings';
import { bmiOf, bmiBand } from './onboarding';
import {
  defaultNotifySettings, loadNotifySettings, notifyKinds, notificationsSupported, permissionState,
  reschedule, setNotifySetting, todayWaterPlan, waterPlanClock, waterWindowNow, type NotifyKind, type NotifySettings, type PermissionState,
} from './notify';
import { waterPlanLine, waterWindowLine } from '../lib/i18n/water-strings';
import { notifyKindLabel } from '../lib/i18n/weight-strings';
import { windowClock } from './water-reminders';

/**
 * حسابي — the numbers the whole app is computed from, and the only place that
 * changes them. Everything here is the profile object itself: edit the weight and
 * the calorie and water targets on the other screens move with it.
 */

/**
 * One card surface for this screen.
 *
 * حسابي used to draw its cards as glass: a translucent Steel Slate over a gradient,
 * which came out a blue-grey #232B35 while Home and تقدم draw a flat #1A1D20. Two
 * screens of the same app looked like two apps. This is the same card Home draws -
 * solid surface, one hairline of light along the top edge, 20 radius - and the
 * horizontal padding lives here, once, so no row inside can indent itself further.
 */
function Panel({ children, testID }: { children?: React.ReactNode; testID?: string }) {
  const t = useTokens();
  return (
    <View
      testID={testID}
      style={{
        backgroundColor: t.color.surface,
        borderRadius: t.radius.lg,
        padding: t.space.xl,
        borderTopWidth: 1,
        borderTopColor: 'rgba(244, 242, 239, 0.14)',
      }}
    >
      {children}
    </View>
  );
}

export function ProfileScreen({
  onBack,
  syncCard,
}: {
  onBack?: () => void;
  /** «احفظ بياناتك», handed in by the app: the card needs the server, the screen does not. */
  syncCard?: React.ReactNode;
} = {}) {
  const t = useTokens();
  const [profile, setProfile] = useProfile();
  const lang = useLang();
  const tabBarInset = useTabBarInset();
  /* The home weight card asked for the weight field before navigating; the request is read once. */
  const [focusWeight, setFocusWeight] = React.useState(false);
  const [focusStepsGoal, setFocusStepsGoal] = React.useState(false);
  React.useEffect(() => { if (consumeFocus('weight')) setFocusWeight(true); }, []);
  const scrollRef = React.useRef<ScrollView | null>(null);
  /* The panel's y arrives from onLayout, after the first effect would have run, so it is state:
     the scroll re-runs once the layout is known. */
  const [panelY, setPanelY] = React.useState(0);
  const [goalsY, setGoalsY] = React.useState(0);
  /* «امسح الهدف» asks once before it clears: a destructive tap is not one tap */
  const [confirmClear, setConfirmClear] = React.useState(false);
  React.useEffect(() => {
    if (!focusWeight || !panelY) return undefined;
    const id = setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, panelY - 24), animated: false }), 80);
    return () => clearTimeout(id);
  }, [focusWeight, panelY]);
  /* «فعّل هدفك» on Home parks a request for the goals panel, the same way the weight card does */
  React.useEffect(() => {
    if (!focusStepsGoal || !goalsY) return undefined;
    const id = setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, goalsY - 24), animated: false }), 80);
    return () => clearTimeout(id);
  }, [focusStepsGoal, goalsY]);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(profile);
  /* the two goals: both closed by default, both edited here and nowhere else */
  const stepsGoal = useStepsGoal();
  const stepsAverage = useStepsAverage(30);
  const suggestion = suggestStepsGoal(stepsAverage.avg);
  const [stepsDraft, setStepsDraft] = React.useState<number | null>(null);
  const [weightDraft, setWeightDraft] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (consumeFocus('stepsGoal')) setFocusStepsGoal(true);
    if (consumeFocus('weightGoal')) setFocusWeight(true);
  }, []);
  /* the reminders live on the phone, so the switches read their state from there */
  const [notify, setNotify] = React.useState<NotifySettings>(defaultNotifySettings);
  const [permission, setPermission] = React.useState<PermissionState>('undetermined');
  const [notifyNote, setNotifyNote] = React.useState<string | null>(null);
  /* The water reminders are the day's own times, so the panel shows them: the proof
     that they follow this person's need is that they move when the day or the log does. */
  const [waterTimes, setWaterTimes] = React.useState<string>('');
  const [waterWindowText, setWaterWindowText] = React.useState<string>('');
  const supported = notificationsSupported();

  React.useEffect(() => {
    const read = () => {
      setWaterTimes(waterPlanLine(lang, todayWaterPlan(), waterPlanClock));
      setWaterWindowText(waterWindowLine(lang, waterWindowNow(), windowClock));
    };
    read();
    return subscribeWater(read);
  }, [lang]);

  React.useEffect(() => {
    let alive = true;
    (async () => {
      const [settings, state] = await Promise.all([loadNotifySettings(), permissionState()]);
      if (!alive) return;
      setNotify(settings);
      setPermission(state);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const toggleNotify = async (kind: NotifyKind) => {
    const next = !notify[kind];
    setNotify({ ...notify, [kind]: next });
    setNotifyNote(null);
    const result = await setNotifySetting(kind, next);
    setNotify(result.settings);
    setPermission(result.permission);
    if (next && !result.ok) setNotifyNote(tr(lang, result.permission === 'unsupported' ? 'notify.unsupported' : 'notify.denied'));
    setWaterTimes(waterPlanLine(lang, todayWaterPlan(), waterPlanClock));
    setWaterWindowText(waterWindowLine(lang, waterWindowNow(), windowClock));
  };

  const targets = computeTargets(profile);
  const bmi = bmiOf(profile.heightCm, profile.weightKg);

  const save = () => {
    setProfile(draft);
    /*
     * ...and to the device. This screen only ever updated the in-memory profile, so
     * an edited weight or age was gone at the next launch while the old numbers came
     * back - the one edit حسابي exists for.
     */
    void saveProfile({
      name: draft.name,
      age: draft.age,
      heightCm: draft.heightCm,
      weightKg: draft.weightKg,
      activity: draft.activity,
      daysAvailable: draft.daysAvailable,
      trainingDays: draft.trainingDays,
      trainingExperienceMonths: draft.trainingExperienceMonths,
      sex: draft.sex,
      goalWeightKg: draft.goalWeightKg ?? null,
      startWeightKg: draft.startWeightKg ?? profile.startWeightKg,
      onboarded: true,
    });
    setEditing(false);
    /* the workout reminder follows the training days, so a change here rewrites it */
    void reschedule(notify);
  };

  return (
    <ScrollView
      ref={scrollRef}
      testID="profile-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: tabBarInset + 16, gap: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label={tr(lang, 'action.back')} size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'account.title')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {profile.name ? profile.name : tr(lang, 'account.noName')}
          </Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <Panel>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'account.bmi')}</Text>
          <View style={{ flex: 1 }} />
          <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.textMuted }}>{bmiBand(bmi, lang)}</Text>
        </View>
      </Panel>

      {editing ? (
        <Panel>
          <View style={{ gap: 14 }}>
            <View style={{ gap: 6 }}>
              <FieldLabel>{tr(lang, 'account.name')}</FieldLabel>
              <TextField value={draft.name ?? ''} onChangeText={(v) => setDraft({ ...draft, name: v })} placeholder={tr(lang, 'account.namePlaceholder')} maxLength={24} />
            </View>
            <View style={{ gap: 6 }}>
              <FieldLabel>{tr(lang, 'account.age')}</FieldLabel>
              <NumberField value={draft.age} onChange={(n) => setDraft({ ...draft, age: n })} min={13} max={90} suffix={tr(lang, 'unit.year')} />
            </View>
            <View style={{ gap: 6 }}>
              <FieldLabel>{tr(lang, 'account.height')}</FieldLabel>
              <NumberField value={draft.heightCm} onChange={(n) => setDraft({ ...draft, heightCm: n })} min={120} max={230} suffix={tr(lang, 'unit.cm')} />
            </View>
            <View style={{ gap: 6 }}>
              <FieldLabel>{tr(lang, 'account.weight')}</FieldLabel>
              <NumberField value={draft.weightKg} onChange={(n) => setDraft({ ...draft, weightKg: n })} min={30} max={250} step={0.5} suffix={tr(lang, 'unit.kg')} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton label={tr(lang, 'account.save')} onPress={save} />
              </View>
              <View style={{ flex: 1 }}>
                <GhostButton label={tr(lang, 'account.cancel')} onPress={() => { setDraft(profile); setEditing(false); }} />
              </View>
            </View>
          </View>
        </Panel>
      ) : (
        <Panel>
          <InfoRow label={tr(lang, 'account.name')} value={profile.name || '—'} />
          <InfoRow label={tr(lang, 'account.age')} value={`${formatInt(profile.age)} ${tr(lang, 'unit.year')}`} />
          <InfoRow label={tr(lang, 'account.height')} value={`${formatInt(profile.heightCm)} ${tr(lang, 'unit.cm')}`} />
          <InfoRow label={tr(lang, 'account.weight')} value={`${num(profile.weightKg.toFixed(1))} ${tr(lang, 'unit.kg')}`} />
          <View style={{ marginTop: 12 }}>
            <PrimaryButton label={tr(lang, 'account.edit')} onPress={() => { setDraft(profile); setEditing(true); }} />
          </View>
        </Panel>
      )}

      {/*
        The two goals. Neither exists until he makes it: the step goal starts closed and
        the only number offered is his own 30-day average plus a tenth, and the weight bar
        is measured from the weight he was on the day he set the goal - not from today,
        which would show a full bar on the first day.
      */}
      <View onLayout={(e: any) => setGoalsY(e?.nativeEvent?.layout?.y ?? 0)}>
      <Panel>
        <View style={{ gap: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text }}>{tr(lang, 'goals.title')}</Text>

          {/*
            One line per goal. The card used to carry four grey paragraphs before the
            first control and read like an article about settings; the explanation
            that survives is the one that changes what he does next.
          */}
          <InfoRow
            label={tr(lang, 'goals.steps')}
            value={stepsGoal.enabled && stepsGoal.value !== null ? `${formatInt(stepsGoal.value)} ${tr(lang, 'progress.step')}` : tr(lang, 'goals.closed')}
          />
          {stepsGoal.enabled ? (
            <SecondaryButton testID="goals-steps-close" size="sm" label={tr(lang, 'goals.close')} onPress={() => setStepsGoal(null)} />
          ) : (
            <>
              {suggestion === null ? (
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                  {tr(lang, 'goals.noSuggestion')}
                </Text>
              ) : (
                <PrimaryButton
                  testID="goals-steps-suggest"
                  label={tr(lang, 'goals.useSuggestion', { n: formatInt(suggestion) })}
                  onPress={() => setStepsGoal({ enabled: true, value: suggestion })}
                />
              )}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <NumberField value={stepsDraft ?? suggestion ?? 0} onChange={(n) => setStepsDraft(n)} min={500} max={60000} step={500} suffix={tr(lang, 'progress.step')} />
                </View>
                <SecondaryButton
                  testID="goals-steps-enable"
                  size="sm"
                  disabled={!((stepsDraft ?? suggestion ?? 0) > 0)}
                  label={tr(lang, 'goals.enable')}
                  onPress={() => {
                    const value = stepsDraft ?? suggestion;
                    if (value !== null && value > 0) setStepsGoal({ enabled: true, value });
                  }}
                />
              </View>
            </>
          )}

          <View style={{ height: 1, backgroundColor: t.color.line, marginVertical: 2 }} />

          <InfoRow
            label={tr(lang, 'goals.weight')}
            value={profile.goalWeightKg === null ? tr(lang, 'goals.closed') : `${num(profile.goalWeightKg.toFixed(1))} ${tr(lang, 'unit.kg')}`}
          />
          {profile.goalWeightKg === null ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <NumberField value={weightDraft ?? Math.round(profile.weightKg * 2) / 2} onChange={(n) => setWeightDraft(n)} min={30} max={250} step={0.5} suffix={tr(lang, 'unit.kg')} />
              </View>
              <PrimaryButton
                testID="goals-weight-set"
                label={tr(lang, 'goals.saveWeight')}
                onPress={() => {
                  if (weightDraft === null || weightDraft <= 0) return;
                  /* the bar starts where he stands today, stored with the goal */
                  const next = { ...profile, goalWeightKg: weightDraft, startWeightKg: profile.weightKg };
                  setProfile({ goalWeightKg: weightDraft, startWeightKg: profile.weightKg });
                  void saveProfile({
                    name: next.name ?? '',
                    age: next.age,
                    heightCm: next.heightCm,
                    weightKg: next.weightKg,
                    activity: next.activity,
                    daysAvailable: next.daysAvailable,
                    trainingDays: next.trainingDays,
                    trainingExperienceMonths: next.trainingExperienceMonths,
                    sex: next.sex,
                    goalWeightKg: weightDraft,
                    startWeightKg: profile.weightKg,
                    onboarded: true,
                  });
                }}
              />
            </View>
          ) : (
            <>
              <InfoRow label={tr(lang, 'goals.startWeight')} value={`${num((profile.startWeightKg ?? profile.weightKg).toFixed(1))} ${tr(lang, 'unit.kg')}`} />
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                {tr(lang, 'goals.clearNote')}
              </Text>
              {/* clearing a goal cannot be undone by tapping again: it asks first, and
                  it does not look like the button that turns a goal off */}
              {confirmClear ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <DangerButton
                    testID="goals-weight-clear-yes"
                    size="sm"
                    label={tr(lang, 'goals.confirmClear')}
                    onPress={() => {
                      setConfirmClear(false);
                      setProfile({ goalWeightKg: null });
                      void saveProfile({
                        name: profile.name ?? '',
                        age: profile.age,
                        heightCm: profile.heightCm,
                        weightKg: profile.weightKg,
                        activity: profile.activity,
                        daysAvailable: profile.daysAvailable,
                        trainingDays: profile.trainingDays,
                        trainingExperienceMonths: profile.trainingExperienceMonths,
                        sex: profile.sex,
                        goalWeightKg: null,
                        startWeightKg: profile.startWeightKg,
                        onboarded: true,
                      });
                    }}
                  />
                  <SecondaryButton testID="goals-weight-clear-no" size="sm" label={tr(lang, 'action.cancel')} onPress={() => setConfirmClear(false)} />
                </View>
              ) : (
                <DangerButton
                  testID="goals-weight-clear"
                  size="sm"
                  label={tr(lang, 'goals.clearWeight')}
                  onPress={() => setConfirmClear(true)}
                />
              )}
            </>
          )}
        </View>
      </Panel>
      </View>

      <Panel>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text, marginBottom: 8 }}>{tr(lang, 'account.computed')}</Text>
        <InfoRow label={tr(lang, 'account.dailyKcal')} value={`${formatInt(Math.round(targets.kcal))} ${tr(lang, 'unit.kcal')}`} />
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, paddingHorizontal: t.space.xl, paddingBottom: t.space.md, lineHeight: t.type.microSm * t.leading.normal }}>
          {tr(lang, 'account.surplusNote', { n: formatInt(Math.round(targets.kcal - targets.tdee)), tdee: formatInt(targets.tdee), unit: countUnit(lang, Math.round(targets.kcal - targets.tdee), 'kcal') })}
        </Text>
        <InfoRow label={tr(lang, 'account.protein')} value={`${formatInt(Math.round(targets.proteinG))} ${tr(lang, 'unit.gram')}`} />
        <InfoRow label={tr(lang, 'account.water')} value={`${num((waterTargetFor(profile) / 1000).toFixed(1))} ${tr(lang, 'unit.liter')}`} />
        <InfoRow label={tr(lang, 'account.bmr')} value={`${formatInt(Math.round(computeBmr(profile)))} ${tr(lang, 'unit.kcal')}`} />
        <InfoRow label={tr(lang, 'account.tdee')} value={`${formatInt(Math.round(computeTdee(profile)))} ${tr(lang, 'unit.kcal')}`} />
      </Panel>

      {/* the language is a setting like any other: it changes the app now, and it
          survives a restart */}
      <Panel testID="lang-panel">
        <View style={{ gap: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>{tr(lang, 'profile.language')}</Text>
          {/* two halves of one control: a chip that sizes itself to its label gave «عربي»
              a circle and «English» a wide rectangle, which reads as two different things */}
          <View style={{ flexDirection: 'row', gap: 6, backgroundColor: t.color.surfaceSunken, borderRadius: t.radius.pill, padding: 4 }}>
            {([['ar', 'profile.arabic'], ['en', 'profile.english']] as const).map(([code, key]) => {
              const active = lang === code;
              return (
                <Pressable
                  key={code}
                  testID={`lang-${code}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setLang(code)}
                  style={{
                    flex: 1,
                    height: 36,
                    borderRadius: t.radius.pill,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: active ? t.color.accent : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontFamily: active ? t.fonts.bodySemibold : t.fonts.body,
                      fontSize: t.type.caption,
                      color: active ? t.color.textInverse : t.color.textMuted,
                    }}
                  >
                    {tr(lang, key)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'profile.languageHint')}</Text>
        </View>
      </Panel>

      {/* four reminders, each one a switch; nothing here is pushed from a server */}
      <Panel testID="notify-panel">
        <View style={{ gap: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>{tr(lang, 'notify.title')}</Text>
          {notifyKinds.map((kind) => (
            <View key={kind} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
                {kind === 'weight' ? notifyKindLabel(lang, kind) : tr(lang, `notify.${kind}`)}
              </Text>
              <GlassChip
                testID={`notify-${kind}`}
                label={tr(lang, notify[kind] ? 'notify.on' : 'notify.off')}
                active={notify[kind]}
                onPress={() => void toggleNotify(kind)}
              />
            </View>
          ))}
          {notify.water ? (
            <Text testID="notify-water-times" style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textMuted, lineHeight: t.type.microSm * t.leading.normal }}>
              {waterTimes}
            </Text>
          ) : null}
          {notify.water ? (
            <Text testID="notify-water-window" style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
              {waterWindowText}
            </Text>
          ) : null}
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
            {tr(lang, 'notify.hint')}
          </Text>
          {notifyNote ?? (!supported ? tr(lang, 'notify.unsupported') : permission === 'denied' ? tr(lang, 'notify.denied') : notifyKinds.some((k) => notify[k]) ? tr(lang, 'notify.granted') : null) ? (
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
              {notifyNote ?? (!supported ? tr(lang, 'notify.unsupported') : permission === 'denied' ? tr(lang, 'notify.denied') : tr(lang, 'notify.granted'))}
            </Text>
          ) : null}
        </View>
      </Panel>

      <View onLayout={(e) => setPanelY(e.nativeEvent.layout.y)}>
        <MeasurePanel focus={focusWeight ? 'weight' : null} />
      </View>

      {syncCard}


    </ScrollView>
  );
}
