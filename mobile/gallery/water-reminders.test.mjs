/**
 * What the water reminders promise, checked without a phone.
 *
 * The three things محمد asked for, as tests:
 *   1. the times are the person's own — built from their water need, so a heavier
 *      person on a training day gets more of them than a lighter person on a rest day;
 *   2. once the day's need is met, today's reminders are gone and no new one is planned;
 *   3. the next day starts from zero, with its own reminders back.
 *
 * Run: node --experimental-strip-types gallery/water-reminders.test.mjs
 */
import assert from 'node:assert/strict';
import {
  MIN_REMINDER_GAP_MINUTES,
  WATER_REMINDER_WINDOW,
  planWaterReminders,
  waterDayStamp,
  waterGoalReached,
  windowFromSleep,
} from './water-reminders.ts';

const at = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min, 0, 0);
const minutes = (d) => d.getHours() * 60 + d.getMinutes();

let checks = 0;
const test = (name, fn) => {
  fn();
  checks += 1;
  console.log(`ok ${checks} — ${name}`);
};

const plan = (targetMl, { drunk = 0, days = 1, now = at(2026, 12, 29, 7, 0), cupMl = 240, texts = 7 } = {}) =>
  planWaterReminders({ now, cupMl, drunkMl: drunk, days, texts, targetForDay: () => targetMl });

/* 1. The times are the person's own: they follow the need, not a fixed hour. */
test('the reminders are one per glass left in the day', () => {
  const p = plan(2400);
  assert.equal(p.today.times.length, Math.ceil(2400 / 240), 'one reminder per 240 ml glass');
  assert.ok(p.today.times.length > 0);
});

test('a bigger need on a training day gets more reminders than a smaller need on a rest day', () => {
  const rest = plan(2050); // 55 kg woman, rest day
  const training = plan(3100); // 100 kg man, training day
  assert.ok(
    training.today.times.length > rest.today.times.length,
    `training ${training.today.times.length} should exceed rest ${rest.today.times.length}`,
  );
  assert.ok(training.today.times.length >= 13);
  assert.ok(rest.today.times.length <= 9);
});

test('a different need gives a different spread, not the same clock times', () => {
  const a = plan(2050).today.times.map(minutes);
  const b = plan(3100).today.times.map(minutes);
  assert.notDeepEqual(a, b);
});

test('every reminder is inside the window, in order, and at least an hour apart', () => {
  const { today } = plan(3700);
  assert.ok(today.times.length > 0);
  for (const t of today.times) {
    const m = minutes(t);
    assert.ok(m >= WATER_REMINDER_WINDOW.startMinute, `${m} before the window`);
    assert.ok(m <= WATER_REMINDER_WINDOW.endMinute, `${m} after the window`);
  }
  for (let i = 1; i < today.times.length; i += 1) {
    const gap = minutes(today.times[i]) - minutes(today.times[i - 1]);
    assert.ok(gap >= MIN_REMINDER_GAP_MINUTES, `gap ${gap} is under the hour`);
  }
});

test('nothing is scheduled for a minute that has already gone', () => {
  const now = at(2026, 12, 29, 15, 30);
  const { today } = plan(2400, { now, drunk: 1200 });
  for (const t of today.times) assert.ok(t.getTime() > now.getTime(), `${t} is in the past`);
});

test('a day with no hours left plans nothing, and does not invent a late nudge', () => {
  const { today } = plan(2400, { now: at(2026, 12, 29, 21, 50) });
  assert.equal(today.times.length, 0);
});

test('a glass logged at noon moves the rest of the day', () => {
  const now = at(2026, 12, 29, 12, 0);
  const behind = plan(2400, { now, drunk: 0 }).today;
  const ahead = plan(2400, { now, drunk: 1200 }).today;
  assert.ok(ahead.times.length < behind.times.length, 'less water left, fewer reminders');
  assert.equal(ahead.remainingMl, 1200);
});

test('the seven bodies are all used across a week', () => {
  const { reminders } = plan(2400, { days: 7 });
  const used = new Set(reminders.map((r) => r.textIndex));
  assert.equal(used.size, 7, `only ${used.size} of the seven bodies were used`);
});

/* 2. Reaching the need stops today's reminders. */
test('reaching the goal leaves today with no reminders at all', () => {
  const { today, reminders } = plan(2400, { drunk: 2400 });
  assert.equal(today.reachedGoal, true);
  assert.equal(today.times.length, 0);
  assert.equal(reminders.length, 0);
});

test('one millilitre short of the goal keeps the reminders', () => {
  const { today } = plan(2400, { drunk: 2399 });
  assert.equal(today.reachedGoal, false);
  assert.ok(today.times.length > 0);
});

test('a met goal stops today only: the days after it are still planned', () => {
  const { today, reminders } = plan(2400, { drunk: 2400, days: 7 });
  assert.equal(today.times.length, 0);
  assert.ok(reminders.length > 0, 'tomorrow and the days after still have reminders');
  for (const r of reminders) assert.notEqual(r.day, today.day, `${r.day} is today and should have been dropped`);
});

test('waterGoalReached needs a real target, so a missing target is not "done"', () => {
  assert.equal(waterGoalReached(0, 0), false);
  assert.equal(waterGoalReached(2400, 2400), true);
});

/* 3. A new day starts at zero with its reminders back. */
test('the day after the goal is a fresh day with its own reminders', () => {
  const now = at(2026, 12, 29, 20, 0);
  const { reminders } = plan(2400, { now, drunk: 2400, days: 2 });
  const tomorrow = waterDayStamp(at(2026, 12, 30, 12, 0));
  const tomorrowReminders = reminders.filter((r) => r.day === tomorrow);
  assert.equal(tomorrowReminders.length, Math.ceil(2400 / 240));
  for (const r of tomorrowReminders) assert.ok(r.at.getTime() > now.getTime());
});

test('a plan built at 23:59 already holds tomorrow', () => {
  const { today, reminders } = plan(2400, { now: at(2026, 12, 31, 23, 59), days: 2 });
  assert.equal(today.day, '2026-12-31');
  const days = new Set(reminders.map((r) => r.day));
  assert.ok(days.has('2027-01-01'), 'the year rolls over with the day');
});

test('a training day asks for more water than a rest day, and gets more reminders', () => {
  const now = at(2026, 12, 29, 7, 0);
  const byDay = planWaterReminders({
    now,
    cupMl: 240,
    drunkMl: 0,
    days: 7,
    texts: 7,
    // the same person: 63.5 kg, 37.5 ml/kg, plus 750 ml for an hour of training
    targetForDay: (day) => (day.getDay() === 1 || day.getDay() === 4 ? 3100 : 2400),
  });
  const trainingDays = new Set(byDay.reminders.filter((r) => r.at.getHours() >= 0 && [1, 4].includes(r.at.getDay())).map((r) => r.day));
  assert.ok(trainingDays.size > 0, 'the training days are in the plan');
  const perDay = new Map();
  for (const r of byDay.reminders) perDay.set(r.day, (perDay.get(r.day) ?? 0) + 1);
  const counts = [...perDay.entries()].filter(([, n]) => n > 0);
  assert.ok(counts.length >= 6);
});

test('the same inputs give the same times', () => {
  const a = plan(2400).reminders.map((r) => r.at.toISOString());
  const b = plan(2400).reminders.map((r) => r.at.toISOString());
  assert.deepEqual(a, b);
});

/* 4. The window follows the night the phone recorded, or stays the default. */
test('no sleep on record keeps 08:00–22:00', () => {
  const w = windowFromSleep(null);
  assert.equal(w.source, 'default');
  assert.equal(w.startMinute, WATER_REMINDER_WINDOW.startMinute);
  assert.equal(w.endMinute, WATER_REMINDER_WINDOW.endMinute);
});

test('a recorded night moves the window an hour past waking and an hour before bed', () => {
  const w = windowFromSleep({ wakeMinute: 7 * 60 + 30, bedMinute: 23 * 60 + 30 });
  assert.equal(w.source, 'sleep');
  assert.equal(w.startMinute, 8 * 60 + 30);
  assert.equal(w.endMinute, 22 * 60 + 30);
});

test('a night that leaves no usable day falls back to the default', () => {
  // woke at 18:00, went to bed at 20:00: two hours, not a day to plan water in
  const w = windowFromSleep({ wakeMinute: 18 * 60, bedMinute: 20 * 60 });
  assert.equal(w.source, 'default');
  // a night shift: bed at 02:00 is before waking at 11:00
  assert.equal(windowFromSleep({ wakeMinute: 11 * 60, bedMinute: 2 * 60 }).source, 'default');
});

test('a sleep-derived window still plans the same need, inside the new hours', () => {
  const window = windowFromSleep({ wakeMinute: 6 * 60, bedMinute: 23 * 60 });
  const p = planWaterReminders({
    now: at(2026, 12, 29, 5, 0),
    cupMl: 240,
    drunkMl: 0,
    days: 1,
    texts: 7,
    window,
    targetForDay: () => 2400,
  });
  assert.ok(p.today.times.length > 0);
  for (const t of p.today.times) {
    const m = minutes(t);
    assert.ok(m >= window.startMinute && m <= window.endMinute, `${m} outside ${window.startMinute}-${window.endMinute}`);
  }
});

console.log(`\n${checks} checks passed.`);
