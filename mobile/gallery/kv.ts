/**
 * Where the app keeps its data on the phone.
 *
 * The screens read their day's meals, water, sets and plan while they render, so
 * those reads are synchronous - and AsyncStorage, the only store a React Native
 * build carries, is not. This module is the join between the two: a memory map
 * that every read comes from, filled once at launch from the device and written
 * back in the background as things change.
 *
 * Before this, each store reached for `localStorage` directly. That exists in the
 * browser preview and nowhere on a phone, so on a real device every write was a
 * no-op: the meals, the water, the sets, the chosen plan and the last weight he
 * lifted all came back empty the next time the app opened. Some stores wrote to
 * AsyncStorage *and* read from localStorage, which is the same loss with more code.
 *
 * The rules:
 *  - a read is synchronous and always answers from memory;
 *  - a write updates memory first, then queues the device write, so the screen
 *    never waits for the disk and two writes to one key keep their order;
 *  - the browser preview and the harness hydrate synchronously at import, so they
 *    behave exactly as they did;
 *  - a build with no store at all still works for the session, and `canPersist`
 *    says so instead of pretending.
 */

type Backend = {
  getAllKeys: () => Promise<string[]>;
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

/** Every key this app owns starts here; anything else on the device is left alone. */
const PREFIX = 'bulker.';

function nativeBackend(): Backend | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    const mod = require('@react-native-async-storage/async-storage');
    const s = mod?.default ?? mod;
    if (s?.getItem && s?.setItem && s?.getAllKeys) {
      return {
        getAllKeys: async () => (await s.getAllKeys()) ?? [],
        getItem: (k) => s.getItem(k),
        setItem: (k, v) => s.setItem(k, v),
        removeItem: (k) => s.removeItem(k),
      };
    }
  } catch {
    // not in this build
  }
  return null;
}

function webBackend(): Backend | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return {
      getAllKeys: async () => Object.keys(localStorage),
      getItem: async (k) => localStorage.getItem(k),
      setItem: async (k, v) => {
        localStorage.setItem(k, v);
      },
      removeItem: async (k) => {
        localStorage.removeItem(k);
      },
    };
  } catch {
    return null;
  }
}

/*
 * A browser (the preview, the harness) is answered by localStorage first, and the
 * map is filled below before any other module runs - so those entry points behave
 * exactly as they did. A phone has no localStorage and lands on AsyncStorage, whose
 * read is async: that is what `ready` is for.
 */
const web = webBackend();
const native = web ? null : nativeBackend();
const backend: Backend | null = web ?? native;

/** True when a restart will still find what was written. */
export const canPersist = backend !== null;

const data = new Map<string, string>();
/**
 * Keys the app has written or removed since launch.
 *
 * The device read is asynchronous, so a write can land while it is still running.
 * Whatever the app wrote is newer than what the read pulled off the disk, and a key
 * the app removed must stay removed - without this, a read that started a moment
 * earlier put the old value back and the write disappeared.
 */
const touched = new Set<string>();
let hydrated = false;
const hydrateCallbacks: (() => void)[] = [];

/** One chain for every device write: order within a key is what matters. */
let queue: Promise<void> = Promise.resolve();

/*
 * The browser fills the map here, synchronously, before any module that reads it
 * has run. That is what keeps the preview and the harness identical to before.
 */
if (web) {
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(PREFIX)) continue;
      const value = localStorage.getItem(key);
      if (value !== null) data.set(key, value);
    }
    hydrated = true;
  } catch {
    // no storage: the session-only path below
  }
}

/**
 * Read everything the app owns off the device, once.
 *
 * On a phone this is the first thing that happens at launch; the app waits for it
 * before it draws, so a screen never renders the empty state and then fills in.
 * Nothing here throws: a store that cannot be read is the same as a fresh phone.
 */
async function hydrate(): Promise<void> {
  if (!backend) return;
  try {
    const keys = (await backend.getAllKeys()).filter((k) => k.startsWith(PREFIX));
    for (const key of keys) {
      if (touched.has(key)) continue;
      const value = await backend.getItem(key);
      if (value !== null) data.set(key, value);
    }
  } catch {
    // unreadable store: keep whatever is in memory and carry on
  }
  hydrated = true;
  for (const cb of hydrateCallbacks) {
    try {
      cb();
    } catch {
      // a store that cannot reload itself must not stop the others
    }
  }
  hydrateCallbacks.length = 0;
}

/**
 * Resolves once the device has been read. On the web it is already done.
 *
 * Every module that keeps a copy in memory registers `afterHydrate`, so the copy
 * is refilled from the device before the first screen renders.
 */
export const ready: Promise<void> = native ? hydrate() : Promise.resolve();


/** Run this when the device has been read - now, if it already has been. */
export function afterHydrate(cb: () => void): void {
  if (hydrated) {
    cb();
    return;
  }
  hydrateCallbacks.push(cb);
}

/** The value for a key, from memory. Synchronous on purpose: screens read while rendering. */
export function get(key: string): string | null {
  return data.get(key) ?? null;
}

/** Write a key: memory now, the device in the background. */
export function set(key: string, value: string): void {
  touched.add(key);
  data.set(key, value);
  if (!backend) return;
  queue = queue
    .then(() => backend.setItem(key, value))
    .catch(() => {
      // a failed device write keeps the memory copy; the next write retries the chain
    });
}

/** Forget a key, on the device too. */
export function remove(key: string): void {
  touched.add(key);
  data.delete(key);
  if (!backend) return;
  queue = queue
    .then(() => backend.removeItem(key))
    .catch(() => {
      // same as set: memory is already right
    });
}

/** Every key the app holds, from memory. */
export function keys(): string[] {
  return [...data.keys()];
}

/**
 * Forget everything the app holds: memory and device.
 *
 * Not called by the app on its own - it is the primitive a "delete my data" action
 * and a test's clean phone both need, and it is the only way to get a store back to
 * the state of a fresh install without a second copy of it.
 */
export async function wipe(): Promise<void> {
  data.clear();
  touched.clear();
  if (!backend) return;
  try {
    const keys = (await backend.getAllKeys()).filter((k) => k.startsWith(PREFIX));
    for (const key of keys) await backend.removeItem(key);
  } catch {
    // nothing to remove, or a store that cannot be read: memory is already empty
  }
}

/** Resolves when every queued device write has landed. For tests and for sync. */
export function flush(): Promise<void> {
  return queue;
}
