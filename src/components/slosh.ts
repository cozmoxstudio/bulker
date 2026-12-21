/**
 * The water behind SloshGauge: the spring, the three-wave surface, and the shader.
 *
 * Ported from the web component محمد sent (SloshGauge.tsx / SloshGauge.jsx + .css).
 * The equations are his, unchanged: a spring pulling the surface to the level, a
 * tanh-driven lean that grows with how fast the level moves, a curl term that
 * follows the lean, a swell that rolls while the water is moving, and a bounce off
 * the 0 and 100 walls. What changed is the renderer (Skia instead of WebGL2) and the
 * colours (Bulker's, not the reference's).
 *
 * Framework-free on purpose: the native view, the gallery preview and any test step
 * the identical code. The 'worklet' markers let Reanimated run the step on the UI
 * thread, where a weak phone can afford it; on the JS thread they are inert strings.
 */

/** Fixed substep. The spring is stiff enough that 1/60 s steps visibly overshoot. */
export const SLOSH_H = 1 / 120;
/** Longest frame we integrate in one go: a backgrounded tab must not fling the water. */
export const SLOSH_DT_MAX = 0.05;
/** Rest thresholds: under all of these the water is still and the loop can stop. */
export const SLOSH_REST_POS = 0.05;
export const SLOSH_REST_VEL = 2;
/** One arrow-key press, and one with shift held. Kept for the accessibility actions. */
export const SLOSH_STEP = 2;
export const SLOSH_BIG = 10;
/** How near the marker a touch counts as grabbing the surface instead of jumping to it. */
export const SLOSH_BAND = 14;

export type SloshState = {
  /** Where the surface is now, 0-100. */
  x: number;
  /** Where it is heading, 0-100. */
  L: number;
  /** Surface velocity. */
  v: number;
  /** Surface tilt and its rate. */
  slope: number;
  rate: number;
  /** Second-harmonic ripple and its rate. */
  curl: number;
  curlRate: number;
  /** -1 (finger at one edge) .. 1 (finger at the other): which way the water leans. */
  pull: number;
  /** Seconds the wave has been alive, the shader's clock. */
  seconds: number;
};

export type SloshConfig = {
  viscosity: number;
  tilt: number;
  splash: number;
  /** Reduced motion: no wave at all, the level jumps and sits flat. */
  reduced: boolean;
  /** A finger is on it: the spring is stiffer, so it tracks the drag without lag. */
  gripping: boolean;
  disabled: boolean;
};

export const sloshClamp = (v: number, a: number, b: number): number => {
  'worklet';
  return Math.min(b, Math.max(a, v));
};

export function createSlosh(level: number, pull = 0.84): SloshState {
  'worklet';
  const start = sloshClamp(level, 0, 100);
  return { x: start, L: start, v: 0, slope: 0, rate: 0, curl: 0, curlRate: 0, pull, seconds: 0 };
}

/** Move the target. The surface follows; it does not teleport. */
export function sloshTarget(s: SloshState, level: number): void {
  'worklet';
  s.L = sloshClamp(level, 0, 100);
}

/**
 * Advance the water by dt seconds. Mutates s.
 *
 * Two details carry the feel and must not be "cleaned up": the substep loop (the
 * spring diverges above ~1/90 s), and the rest snap, without which the surface
 * never quite arrives and the loop never stops drawing.
 */
export function sloshStep(s: SloshState, dt: number, c: SloshConfig): void {
  'worklet';
  if (c.reduced || c.viscosity <= 0) {
    s.x = s.L;
    s.v = 0;
    s.slope = 0;
    s.rate = 0;
    s.curl = 0;
    s.curlRate = 0;
    return;
  }
  const step = Math.min(dt, SLOSH_DT_MAX);
  s.seconds += step;

  const frequency = (c.gripping ? 44 : 23) - 13 * sloshClamp(c.viscosity, 0, 1);
  const k = frequency * frequency;
  const damping = 2 * (c.gripping ? 0.84 : 0.68) * frequency;
  const bounce = c.splash * 0.55;

  const n = Math.ceil(step / SLOSH_H);
  const h = step / n;
  for (let i = n; i > 0; i -= 1) {
    s.v += (k * (s.L - s.x) - damping * s.v) * h;
    const force = Math.tanh(s.v / 190) * c.tilt;
    const tiltTarget = force * 3.2 * s.pull;
    const curlTarget = force * (2 * s.pull * s.pull - 1) * (0.9 + c.splash);
    s.curlRate += (390 * (curlTarget - s.curl) - (10 + 8 * c.viscosity) * s.curlRate) * h;
    s.curl += s.curlRate * h;
    s.rate += (192 * (tiltTarget - s.slope) - (6 + 8 * c.viscosity) * s.rate) * h;
    s.slope += s.rate * h;
    s.x += s.v * h;
    if (s.x > 100) {
      s.x = 100;
      s.v = -s.v * bounce;
    } else if (s.x < 0) {
      s.x = 0;
      s.v = -s.v * bounce;
    }
  }

  if (
    Math.abs(s.L - s.x) < SLOSH_REST_POS &&
    Math.abs(s.v) < SLOSH_REST_VEL &&
    Math.abs(s.curlRate) < 0.05 &&
    Math.abs(s.curl) < 0.004 &&
    Math.abs(s.rate) < 0.05 &&
    Math.abs(s.slope) < 0.005
  ) {
    s.x = s.L;
    s.v = 0;
    s.slope = 0;
    s.rate = 0;
    s.curl = 0;
    s.curlRate = 0;
  }
}

/** True when nothing is moving: the frame loop can stop instead of drawing a still. */
export function sloshParked(s: SloshState): boolean {
  'worklet';
  return (
    s.x === s.L &&
    s.v === 0 &&
    s.rate === 0 &&
    s.slope === 0 &&
    s.curl === 0 &&
    s.curlRate === 0
  );
}

export type SloshWave = {
  /** Surface height as a fraction of the gauge, from the bottom. */
  level: number;
  lean: number;
  kick: number;
  swell: number;
};

/**
 * What the shader gets. The edge term is what makes the wave calm down near 0 and
 * 100: there is no water above the surface to slosh, so the amplitude fades out.
 */
export function sloshWave(s: SloshState, width: number, height: number, c: SloshConfig): SloshWave {
  'worklet';
  const level = s.x / 100;
  const y = height * (1 - level);
  const edge = sloshClamp(Math.min(y, height - y) / (0.22 * width), 0, 1);
  const moving = !c.reduced && c.viscosity > 0 && c.tilt > 0;
  return {
    level,
    lean: moving ? edge * sloshClamp(s.slope * 0.15, -0.22, 0.22) : 0,
    kick: moving ? edge * sloshClamp(s.curl * 0.24, -0.1, 0.1) : 0,
    swell: moving && !c.disabled ? edge * Math.min(0.055, c.tilt * 0.12) : 0,
  };
}

/**
 * The wave itself, once. Two shader heads share this body so the Skia path and the
 * gallery preview cannot drift apart: it uses no vector constructors, only scalars,
 * so the same text is valid SkSL and GLSL ES 3.
 *
 * fragCoord is top-left (Skia's and the DOM's origin), the body works in a
 * bottom-left space because the water level is measured from the floor.
 */
const BODY = `
  float ux = fragCoord.x / uSize.x;
  float uy = 1.0 - fragCoord.y / uSize.y;
  float y = (uy - uWave.x) * uSize.y / uSize.x;
  float x = ux * 3.141593;
  float lean = uWave.y;
  float kick = uWave.z;
  float swell = uWave.w;
  float primary = cos(x);
  float second = cos(2.0 * x);
  float third = cos(3.0 * x);
  float rollLean = sin(uTime * 1.7 + 1.1);
  float rollKick = 0.57 * sin(uTime * 2.43);
  float driftAmp = 0.27 * cos(uTime * 3.11 + 0.4);
  float roll = rollLean * primary + rollKick * second;
  float drift = driftAmp * third;
  float crest = lean * primary + kick * second + swell * (roll + drift);
  float back = 0.52 * lean * primary - kick * third - swell * (roll - drift);
  float front = crest + 0.16 * lean * third;
  // Anti-aliasing width. The web original used fwidth(y - front); Skia's runtime
  // effects do not allow derivatives, so the same quantity is written out: the
  // gradient of the crest along x, plus the one-pixel-per-step gradient along y.
  float s1 = sin(x);
  float s2 = sin(2.0 * x);
  float s3 = sin(3.0 * x);
  float dCrest = lean * (-3.141593 * s1) + kick * (-6.283185 * s2)
    + swell * ((rollLean * -3.141593 * s1 + rollKick * -6.283185 * s2) + driftAmp * -9.424778 * s3);
  float dFront = dCrest + 0.16 * lean * -9.424778 * s3;
  float aa = max((abs(dFront) + 1.0) / uSize.x, 1.0 / uSize.x) * 0.55;
  float body = smoothstep(-aa, aa, front - y);
  float ripple = smoothstep(-aa, aa, back - y);
  float alpha = mix(0.42 * ripple, 1.0, body);
  if (uWave.x <= 0.0 || uWave.x >= 1.0) alpha = uWave.x;
`;

/** Skia runtime effect: this is what the native view draws. */
export const SLOSH_SKSL = `
uniform float2 uSize;
uniform float3 uInk;
uniform float4 uWave;
uniform float uTime;

half4 main(float2 fragCoord) {
${BODY}
  return half4(half3(uInk * alpha), half(alpha));
}
`;

/** GLSL ES 3 twin of the same body, for the gallery preview in a browser. */
export const SLOSH_GLSL = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec3 uInk;
uniform vec4 uWave;
uniform float uTime;
out vec4 color;
void main() {
  // gl_FragCoord counts from the bottom, Skia's fragCoord from the top: flip so
  // this shader and the SkSL see the same coordinate space.
  vec2 fragCoord = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
${BODY}
  color = vec4(uInk * alpha, alpha);
}
`;
