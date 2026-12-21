import React, { useState } from 'react';
import { View, Text } from 'react-native';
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
  Switch, ToggleRow, ChipToggle, CheckboxCard, RadioCard, SegmentedToggle,
  Stepper, CircularStepper, DualStepper, TimerStepper, InlineStepper,
  CounterStepper, UnitToggle, StepDots,
} from '../src/components/toggles';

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
  return <ToggleRow title="تنبيهات التمرين" subtitle="إشعار قبل كل حصة بـ ٣٠ دقيقة" on={v} onChange={setV} />;
}
function DemoChip() {
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <ChipToggle label="٤ أيام" selected={a} onPress={() => setA(!a)} />
      <ChipToggle label="٥ أيام" selected={b} onPress={() => setB(!b)} />
      <ChipToggle label="٦ أيام" />
    </View>
  );
}
function DemoCheckCard() {
  const [v, setV] = useState(true);
  return <CheckboxCard title="تمرين الصدر" meta="٤ تمارين · ٤٥ دقيقة" checked={v} onPress={() => setV(!v)} />;
}
function DemoRadioCard() {
  const [v, setV] = useState('a');
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <RadioCard title="مبتدئ" meta="٠-٦ شهور" selected={v === 'a'} onPress={() => setV('a')} />
      <RadioCard title="متوسط" meta="٦-٢٤ شهر" selected={v === 'b'} onPress={() => setV('b')} />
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
            <TextField placeholder="٧٥ كجم" />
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
];
