/**
 * Web shim for expo-notifications, used only by the click-through harness.
 *
 * There is no notification centre in a browser, so this records what the app would
 * have scheduled on `globalThis.__BULKER_NOTIFS__` and reports the permission as
 * granted. That is enough to see the switches work and to count what a build would
 * schedule; it proves nothing about a real phone, and it is not part of a build.
 */

type Scheduled = { identifier: string; content?: { title?: string; body?: string; data?: unknown }; trigger?: unknown };

const scheduled: Scheduled[] = [];

const publish = () => {
  (globalThis as unknown as { __BULKER_NOTIFS__?: Scheduled[] }).__BULKER_NOTIFS__ = scheduled;
};

export default {
  setNotificationHandler: () => {},
  getPermissionsAsync: async () => ({ status: 'granted', granted: true }),
  requestPermissionsAsync: async () => ({ status: 'granted', granted: true }),
  setNotificationChannelAsync: async () => null,
  getAllScheduledNotificationsAsync: async () => {
    publish();
    return scheduled.slice();
  },
  cancelScheduledNotificationAsync: async (id: string) => {
    const at = scheduled.findIndex((s) => s.identifier === id);
    if (at >= 0) scheduled.splice(at, 1);
    publish();
    return null;
  },
  scheduleNotificationAsync: async (req: Scheduled) => {
    scheduled.push(req);
    publish();
    return req.identifier ?? `shim-${scheduled.length}`;
  },
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly', DATE: 'date' },
};
