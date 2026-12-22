/**
 * Web shim for @react-native-async-storage/async-storage, used only by the harness.
 * In a browser the app persists through localStorage, so this store is inert.
 */
const mem = new Map<string, string>();
export default {
  getItem: async (k: string) => (typeof localStorage !== 'undefined' ? localStorage.getItem(k) : mem.get(k) ?? null),
  setItem: async (k: string, v: string) => {
    if (typeof localStorage !== 'undefined') localStorage.setItem(k, v);
    else mem.set(k, v);
  },
};
