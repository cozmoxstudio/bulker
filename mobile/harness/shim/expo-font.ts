/** Web shim: the harness loads the same fonts through CSS, so nothing to wait for. */
export const useFonts = () => [true, null] as const;
export const loadAsync = async () => {};
export const isLoaded = () => true;
