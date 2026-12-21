import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Body } from '../src/primitives/base';
import { useTokens } from '../src/theme/ThemeProvider';
import { CheckGlyph, PlusGlyph, SearchGlyph, CloseGlyph, ChevronGlyph } from '../src/primitives/glyphs';
import {
  PrimaryButton, SecondaryButton, GhostButton, OutlineButton, DangerButton,
  IconButton, FAB, SplitButton, LinkButton, LoadingButton, ButtonGroup, PillButton,
} from '../src/components/actions';
import {
  TextField, TextAreaField, PasswordField, NumberField, PhoneField, OTPInput,
  InlineEditField, FieldLabel, HelperText, Checkbox, RadioGroup, FormField,
  MetricInput, SuffixInput,
} from '../src/components/inputs';
import {
  Card, ElevatedCard, OutlineCard, MediaCard, ActionCard, ExerciseCard,
  PlanCard, CoachCard, AlertCard, GlassCard,
} from '../src/components/cards';
import {
  ListRow, ListRowSwitch, ListRowAvatar, SectionHeaderRow, CheckRow, NumberedRow,
  SwipeableRow, ExpandableRow, SelectRow, InfoRow, AddRow,
} from '../src/components/lists';
import {
  StatTile, StatTileTrend, MiniStat, KpiBlock, DeltaBadgeTile, RingStatTile,
  SplitStatTile, StatTileIcon, StreakTile, CompareTile,
} from '../src/components/stats';
import {
  ProgressBar, LabeledProgressBar, SegmentedProgress, ProgressRing, ProgressRingSmall,
  RadialGauge, GoalBar, MacroBar, CalorieRing, TimerBar,
} from '../src/components/progress';
import {
  Switch, ToggleRow, ChipToggle, CheckboxCard, RadioCard, SegmentedToggle,
  Stepper, CircularStepper, DualStepper, TimerStepper, InlineStepper,
  CounterStepper, UnitToggle, StepDots,
} from '../src/components/toggles';

const IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b2434"/><stop offset="1" stop-color="#0b1018"/></linearGradient></defs><rect width="400" height="240" fill="url(#g)"/><circle cx="300" cy="60" r="70" fill="#CDFF3A" opacity="0.10"/><circle cx="90" cy="200" r="90" fill="#6AA9FF" opacity="0.07"/></svg>',
  );

export interface GalleryItem {
  name: string;
  note?: string;
  node: React.ReactNode;
}
export interface GallerySection {
  title: string;
  en: string;
  items: GalleryItem[];
}

/* ---- tiny stateful harnesses so controlled demos are live on the page ---- */

function DemoPrimary() {
  const t = useTokens();
  return <PrimaryButton label="ابدأ التمرين" icon={<PlusGlyph size={13} color={t.color.textInverse} />} />;
}
function DemoLoading() {
  return <LoadingButton label="جاري الحفظ" />;
}
function DemoPill() {
  const [sel, setSel] = useState(true);
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <PillButton label="صدر" selected={sel} onPress={() => setSel(!sel)} />
      <PillButton label="ظهر" />
      <PillButton label="أرجل" />
    </View>
  );
}
function DemoNumber() {
  const [v, setV] = useState(12);
  return <NumberField value={v} onChange={setV} suffix="تكرار" />;
}
function DemoPassword() {
  return <PasswordField value="bulker2026" />;
}
function DemoCheck() {
  const [v, setV] = useState(true);
  return <Checkbox checked={v} onChange={setV} label="أتذكر تسجيل الدخول" />;
}
function DemoRadio() {
  const [v, setV] = useState('muscle');
  return (
    <RadioGroup
      value={v}
      onChange={setV}
      options={[
        { value: 'cut', label: 'تنشيف' },
        { value: 'muscle', label: 'تضخيم' },
        { value: 'keep', label: 'ثبات' },
      ]}
    />
  );
}
function DemoSwitch() {
  const [v, setV] = useState(true);
  return <Switch on={v} onChange={setV} />;
}
function DemoToggleRow() {
  const [v, setV] = useState(true);
  return <ToggleRow title="تنبيهات التمرين" subtitle="إشعار قبل كل حصة بـ 30 دقيقة" on={v} onChange={setV} />;
}
function DemoChip() {
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <ChipToggle label="4 أيام" selected={a} onPress={() => setA(!a)} />
      <ChipToggle label="5 أيام" selected={b} onPress={() => setB(!b)} />
      <ChipToggle label="6 أيام" />
    </View>
  );
}
function DemoCheckCard() {
  const [v, setV] = useState(true);
  return <CheckboxCard title="تمرين الصدر" meta="4 تمارين · 45 دقيقة" checked={v} onPress={() => setV(!v)} />;
}
function DemoRadioCard() {
  const [v, setV] = useState('a');
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <RadioCard title="مبتدئ" meta="0-6 شهور" selected={v === 'a'} onPress={() => setV('a')} />
      <RadioCard title="متوسط" meta="6-24 شهر" selected={v === 'b'} onPress={() => setV('b')} />
    </View>
  );
}
function DemoSegmented() {
  const [v, setV] = useState('w');
  return (
    <SegmentedToggle
      value={v}
      onChange={setV}
      options={[
        { value: 'd', label: 'يومي' },
        { value: 'w', label: 'أسبوعي' },
        { value: 'm', label: 'شهري' },
      ]}
    />
  );
}
function DemoStepper() {
  const [v, setV] = useState(4);
  return <Stepper value={v} unit="مجموعات" onDecrement={() => setV((n) => Math.max(1, n - 1))} onIncrement={() => setV((n) => n + 1)} />;
}

export const sections: GallerySection[] = [
  {
    title: 'أزرار وإجراءات',
    en: 'actions',
    items: [
      { name: 'PrimaryButton', node: <DemoPrimary /> },
      { name: 'SecondaryButton', node: <SecondaryButton label="تخطي اليوم" /> },
      { name: 'GhostButton', node: <GhostButton label="تعديل لاحقاً" /> },
      { name: 'OutlineButton', node: <OutlineButton label="استيراد خطة" /> },
      { name: 'DangerButton', node: <DangerButton label="حذف التمرين" /> },
      { name: 'IconButton', node: <IconButton label="إضافة" icon={<PlusGlyph size={14} />} /> },
      { name: 'FAB', node: <FAB label="تمرين جديد" icon={<PlusGlyph size={18} color="#070910" />} extended /> },
      { name: 'SplitButton', node: <SplitButton label="ابدأ الآن" /> },
      { name: 'LinkButton', node: <LinkButton label="نسيت كلمة المرور؟" /> },
      { name: 'LoadingButton', node: <DemoLoading />, note: 'حالة تحميل' },
      {
        name: 'ButtonGroup',
        node: (
          <ButtonGroup>
            <PrimaryButton label="حفظ" size="sm" />
            <SecondaryButton label="إلغاء" size="sm" />
          </ButtonGroup>
        ),
      },
      { name: 'PillButton', node: <DemoPill />, note: 'قابل للتحديد' },
    ],
  },
  {
    title: 'حقول ومُدخلات',
    en: 'inputs',
    items: [
      { name: 'TextField', node: <TextField placeholder="اسم التمرين" value="بنش برس" /> },
      { name: 'TextAreaField', node: <TextAreaField placeholder="ملاحظات الحصة" value="الكتف كان مشدود في المجموعة الأخيرة" /> },
      { name: 'PasswordField', node: <DemoPassword /> },
      { name: 'NumberField', node: <DemoNumber /> },
      { name: 'PhoneField', node: <PhoneField value="100 234 5678" onChange={() => {}} /> },
      { name: 'OTPInput', node: <OTPInput length={4} filled={2} /> },
      { name: 'InlineEditField', node: <InlineEditField label="الاسم" value="محمد إبراهيم" /> },
      { name: 'FieldLabel', node: <FieldLabel required>الوزن الحالي</FieldLabel> },
      { name: 'HelperText', node: <HelperText>الوزن يُحفظ تلقائياً كل أسبوع</HelperText> },
      { name: 'Checkbox', node: <DemoCheck /> },
      { name: 'RadioGroup', node: <DemoRadio /> },
      {
        name: 'FormField',
        node: (
          <FormField label="الهدف" hint="يُستخدم لحساب السعرات" required>
            <TextField placeholder="75 كجم" />
          </FormField>
        ),
      },
      {
        name: 'MetricInput',
        node: (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <MetricInput label="الوزن" value="62.5" unit="كجم" tone="accent" />
            <MetricInput label="التكرار" value="8" unit="عدة" />
          </View>
        ),
      },
      { name: 'SuffixInput', node: <SuffixInput value="180" suffix="سم" placeholder="الطول" /> },
    ],
  },
  {
    title: 'مفاتيح وعدّادات',
    en: 'toggles',
    items: [
      { name: 'Switch', node: <DemoSwitch /> },
      { name: 'ToggleRow', node: <DemoToggleRow /> },
      { name: 'ChipToggle', node: <DemoChip /> },
      { name: 'CheckboxCard', node: <DemoCheckCard /> },
      { name: 'RadioCard', node: <DemoRadioCard /> },
      { name: 'SegmentedToggle', node: <DemoSegmented /> },
      { name: 'Stepper', node: <DemoStepper /> },
      { name: 'CircularStepper', node: <CircularStepper value={62.5} /> },
      { name: 'DualStepper', node: <DualStepper weight={60} reps={10} /> },
      { name: 'TimerStepper', node: <TimerStepper seconds={90} /> },
      { name: 'InlineStepper', node: <InlineStepper value={3} suffix="مجموعات" /> },
      { name: 'CounterStepper', node: <CounterStepper value={2} total={4} /> },
      { name: 'UnitToggle', node: <UnitToggle options={['كجم', 'رطل']} active="كجم" /> },
      { name: 'StepDots', node: <StepDots count={4} current={1} /> },
    ],
  },
  {
    title: 'كروت',
    en: 'cards',
    items: [
      { name: 'Card', node: (<Card><Body>حصتك النهاردة جاهزة. ابدأ بالإحماء 5 دقايق.</Body></Card>) },
      { name: 'ElevatedCard', node: (<ElevatedCard><Body>أفضل أسبوع ليك حتى الآن</Body></ElevatedCard>) },
      { name: 'OutlineCard', node: (<OutlineCard><Body>خطة مخصصة — مسودة</Body></OutlineCard>) },
      { name: 'MediaCard', node: (<MediaCard title="تمرين الظهر الكامل" meta="45 دقيقة · 6 تمارين" badge="جديد" />) },
      { name: 'ActionCard', node: (<ActionCard title="سجل وزنك" subtitle="آخر تحديث: أمس" />) },
      { name: 'ExerciseCard', node: (<ExerciseCard name="بنش برس" sets={4} reps="8-10" muscle="صدر" />) },
      { name: 'PlanCard', node: (<PlanCard title="خطة التضخيم" week="الأسبوع 3" done={4} />) },
      { name: 'CoachCard', node: (<CoachCard name="كابتن أحمد" initials="أح" quote="شد في المجموعة الأخيرة وخد راحة 90 ثانية." />) },
      { name: 'AlertCard', node: (<AlertCard tone="warn" title="وزنك ثابت من أسبوعين" body="جرّب تزود السعرات 200 سعرة." />) },
      { name: 'GlassCard', node: (<GlassCard><Body>طبقة شفافة فوق الصورة</Body></GlassCard>) },
    ],
  },
  {
    title: 'صفوف قوائم',
    en: 'lists',
    items: [
      { name: 'ListRow', node: (<ListRow title="الإعدادات" subtitle="الحساب والخصوصية" chevron />) },
      { name: 'ListRowSwitch', node: (<ListRowSwitch title="وضع اللعب" subtitle="يبان في الملف" right={<Switch on onChange={() => {}} />} />) },
      { name: 'ListRowAvatar', node: (<ListRowAvatar title="كابتن أحمد" subtitle="مدربك" initials="أح" />) },
      { name: 'SectionHeaderRow', node: (<SectionHeaderRow title="تمارين النهاردة" action="الكل" />) },
      { name: 'CheckRow', node: (<CheckRow title="إحماء 5 دقايق" done subtitle="مكتمل" />) },
      { name: 'NumberedRow', node: (<NumberedRow index={1} title="بنش برس" meta="4 × 10" />) },
      { name: 'SwipeableRow', node: (<SwipeableRow title="تمرين القرفصاء" />) },
      { name: 'ExpandableRow', node: (<ExpandableRow title="إزاي أحسب احتياجي؟" body="وزنك × 33 سعرة تقريباً." open />) },
      { name: 'SelectRow', node: (<SelectRow title="تنشيف" meta="عجز 300 سعرة" selected />) },
      { name: 'InfoRow', node: (<InfoRow label="الطول" value="180 سم" />) },
      { name: 'AddRow', node: (<AddRow label="ضيف تمرين" />) },
    ],
  },
  {
    title: 'كروت أرقام',
    en: 'stats',
    items: [
      { name: 'StatTile', node: (<StatTile label="الوزن" value="62.5" unit="كجم" />) },
      { name: 'StatTileTrend', node: (<StatTileTrend label="قوة البنش" value="80" delta="2.5" up />) },
      { name: 'MiniStat', node: (<MiniStat label="تمارين" value="128" />) },
      { name: 'KpiBlock', node: (<KpiBlock label="إجمالي الحديد" value="12,480" caption="كجم هذا الشهر" />) },
      { name: 'DeltaBadgeTile', node: (<DeltaBadgeTile value="1,920 سعرة" delta="+8%" />) },
      { name: 'RingStatTile', node: (<RingStatTile label="بروتين" value="82" percent={70} />) },
      { name: 'SplitStatTile', node: (<SplitStatTile leftLabel="مجموعات" leftValue="24" rightLabel="دقايق" rightValue="52" />) },
      { name: 'StatTileIcon', node: (<StatTileIcon label="حصة مكتملة" value="4" icon={<PlusGlyph size={12} color="#CDFF3A" />} />) },
      { name: 'StreakTile', node: (<StreakTile days={12} />) },
      { name: 'CompareTile', node: (<CompareTile thisWeek="5" lastWeek="3" />) },
    ],
  },
  {
    title: 'مؤشرات تقدم',
    en: 'progress',
    items: [
      { name: 'ProgressBar', node: (<ProgressBar percent={64} />) },
      { name: 'LabeledProgressBar', node: (<LabeledProgressBar label="بروتين" percent={70} />) },
      { name: 'SegmentedProgress', node: (<SegmentedProgress segments={7} done={4} />) },
      { name: 'ProgressRing', node: (<ProgressRing percent={72} label="الهدف" />) },
      { name: 'ProgressRingSmall', node: (<ProgressRingSmall percent={40} />) },
      { name: 'RadialGauge', node: (<RadialGauge value={72} max={100} unit="نقطة" />) },
      { name: 'GoalBar', node: (<GoalBar label="سعرات" done={1800} total={2400} unit="سعرة" />) },
      { name: 'MacroBar', node: (<MacroBar protein={150} carbs={210} fat={60} />) },
      { name: 'CalorieRing', node: (<CalorieRing eaten={1800} target={2400} />) },
      { name: 'TimerBar', node: (<TimerBar elapsed={45} total={90} />) },
    ],
  },
];
