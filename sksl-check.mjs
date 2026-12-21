/**
 * Compile the water shader the way the app does, without a phone.
 *
 * CanvasKit is Skia compiled to WebAssembly, so this is the same compiler the
 * native runtime effect goes through: if this prints a count, the SkSL is valid.
 */
import CanvasKitInit from 'canvaskit-wasm';
import { SLOSH_SKSL } from './src/components/slosh.ts';

const CK = await CanvasKitInit();
const effect = CK.RuntimeEffect.Make(SLOSH_SKSL);
if (!effect) {
  console.error('SkSL did not compile:', CK.getLastError());
  process.exit(1);
}
console.log('SkSL compiled,', effect.getUniformFloatCount(), 'uniform floats');
