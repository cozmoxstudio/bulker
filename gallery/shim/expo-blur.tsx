/**
 * Web shim for expo-blur, used only by the gallery preview.
 *
 * The library imports `BlurView` from expo-blur (MIT), which renders a native
 * blur view on iOS and Android. expo-blur ships its own web build, which sets
 * CSS backdrop-filter; this re-exports that build under the package's named
 * export so the gallery runs the package's real web implementation rather than
 * a hand-rolled substitute.
 */
export { default as BlurView } from '../../node_modules/expo-blur/build/BlurView.web.js';
