/**
 * The chosen language, remembered on the device.
 *
 * Same storage as the profile (AsyncStorage on a phone, localStorage in the
 * browser preview), and the same rule: if the build cannot store it, the choice
 * lasts the session and nothing pretends otherwise.
 */
import { useEffect, useState } from 'react';
import type { Lang } from '../lib/i18n/strings';

const KEY = 'bulker.lang.v1';

let current: Lang = 'ar';
const listeners = new Set<(l: Lang) => void>();

function readSync(): Lang | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const v = localStorage.getItem(KEY);
    return v === 'en' || v === 'ar' ? v : null;
  } catch {
    return null;
  }
}

export const getLang = (): Lang => current;

export function setLang(next: Lang) {
  current = next;
  listeners.forEach((l) => l(next));
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, next);
  } catch {
    // session only
  }
  // the phone's own store, when this build carries it
  (async () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
      const mod = require('@react-native-async-storage/async-storage');
      const store = mod?.default ?? mod;
      await store?.setItem?.(KEY, next);
    } catch {
      // not in this build
    }
  })();
}

export function loadLang() {
  const v = readSync();
  if (v) {
    current = v;
    listeners.forEach((l) => l(v));
  }
  (async () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
      const mod = require('@react-native-async-storage/async-storage');
      const store = mod?.default ?? mod;
      const v2 = await store?.getItem?.(KEY);
      if ((v2 === 'ar' || v2 === 'en') && v2 !== current) {
        current = v2;
        listeners.forEach((l) => l(v2));
      }
    } catch {
      // not in this build
    }
  })();
}

export function useLang(): Lang {
  const [lang, set] = useState<Lang>(current);
  useEffect(() => {
    const fn = (l: Lang) => set(l);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return lang;
}
