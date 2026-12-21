/**
 * Does the water sit at the bottom?
 *
 * Draws the SkSL in CanvasKit — the same Skia the app runs — and reads the pixels
 * back: the bottom rows must be liquid and the top rows must be empty.
 */
import CanvasKitInit from 'canvaskit-wasm';
import { SLOSH_SKSL } from './src/components/slosh.ts';

const W = 112;
const H = 220;
const LEVEL = 0.25; // a quarter full: bottom 55 px wet, everything above dry
const CK = await CanvasKitInit();
const effect = CK.RuntimeEffect.Make(SLOSH_SKSL);
if (!effect) {
  console.error('SkSL did not compile:', CK.getLastError());
  process.exit(1);
}
const uniforms = [W, H, 224 / 255, 109 / 255, 31 / 255, LEVEL, 0, 0, 0, 1.2];
const surface = CK.MakeSurface(W, H);
const canvas = surface.getCanvas();
const paint = new CK.Paint();
paint.setShader(effect.makeShader(uniforms));
canvas.drawRect(CK.XYWHRect(0, 0, W, H), paint);
const pixels = surface.makeImageSnapshot().readPixels(0, 0, {
  width: W,
  height: H,
  colorType: CK.ColorType.RGBA_8888,
  alphaType: CK.AlphaType.Unpremul,
  colorSpace: CK.ColorSpace.SRGB,
});
const alpha = (x, y) => pixels[(y * W + x) * 4 + 3];
const band = (from, to) => {
  let sum = 0;
  let n = 0;
  for (let y = from; y < to; y += 1) for (let x = 0; x < W; x += 1) { sum += alpha(x, y); n += 1; }
  return sum / n;
};
const top = band(0, 10);
const bottom = band(H - 10, H);
console.log(`top rows alpha ${top.toFixed(1)}, bottom rows alpha ${bottom.toFixed(1)} (level ${LEVEL})`);
const ok = top < 5 && bottom > 240;
console.log(ok ? 'bottom-fill: PASS' : 'bottom-fill: FAIL');
if (!ok) process.exit(1);
