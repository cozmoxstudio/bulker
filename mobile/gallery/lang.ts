/**
 * The chosen language, remembered on the device.
 *
 * Same storage as the profile (AsyncStorage on a phone, localStorage in the
 * browser preview), and the same rule: if the build cannot store it, the choice
 * lasts the session and nothing pretends otherwise.
 */
import { useEffect, useState } from 'react';
import type { Lang } from '../lib/i18n/strings';
import * as kv from './kv';

const KEY = 'bulker.lang.v1';

let current: Lang = 'ar';
const listeners = new Set<(l: Lang) => void>();

function readSync(): Lang | null {
  try {
    const v = kv.get(KEY);
    return v === 'en' || v === 'ar' ? v : null;
  } catch {
    return null;
  }
}

export const getLang = (): Lang => current;

export function setLang(next: Lang) {
  current = next;
  listeners.forEach((l) => l(next));
  // one store, written the same way on the phone and in the browser
  kv.set(KEY, next);
}

export function loadLang() {
  const v = readSync();
  if (v && v !== current) {
    current = v;
    listeners.forEach((l) => l(v));
  }
}

/* the phone's store is read once at launch: pick the language up when it lands */
kv.afterHydrate(loadLang);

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
