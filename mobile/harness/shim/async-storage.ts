/**
 * Web shim for @react-native-async-storage/async-storage, used only by the harness.
 * In a browser the app persists through localStorage, so this store is inert.
 *
 * The app calls this module two ways: `mod.default` (persist.ts) and `mod.setItem`
 * straight off the module (logs.ts, lang.ts, plan-store.ts). Metro's require gives
 * the CommonJS object, so both work on the phone; esbuild's namespace only carries
 * what is exported, so the named exports below are what make the harness behave the
 * same way. They are not a second store: both shapes reach the same functions.
 */
const mem = new Map<string, string>();

export const getItem = async (k: string): Promise<string | null> =>
  typeof localStorage !== 'undefined' ? localStorage.getItem(k) : mem.get(k) ?? null;

export const setItem = async (k: string, v: string): Promise<void> => {
  if (typeof localStorage !== 'undefined') localStorage.setItem(k, v);
  else mem.set(k, v);
};

export const removeItem = async (k: string): Promise<void> => {
  if (typeof localStorage !== 'undefined') localStorage.removeItem(k);
  else mem.delete(k);
};

export default { getItem, setItem, removeItem };
