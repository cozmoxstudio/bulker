/**
 * Web shim for @shopify/react-native-skia, used only by the gallery preview.
 *
 * The library itself imports the real Skia (MIT), which compiles the shader as a
 * runtime effect and draws it on the GPU natively. This maps the three pieces
 * SloshGauge uses — Canvas, Fill, Shader — onto a DOM canvas with WebGL2, running
 * SLOSH_GLSL, which is generated from the same body as the SkSL: one source of
 * truth for the wave, two shader heads.
 *
 * It is not a general Skia shim and it is not the app: nothing in src/ imports it,
 * and no WebView is involved anywhere.
 */
import React from 'react';
import { SLOSH_GLSL } from '../../src/components/slosh';

type Water = {
  configure: (w: number, h: number, ratio: number) => void;
  draw: (size: number[], ink: number[], wave: number[], time: number) => void;
};

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const createWater = (canvas: HTMLCanvasElement): Water | null => {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  const attach = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      // eslint-disable-next-line no-console
      console.error('slosh shim:', gl.getShaderInfoLog(shader));
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  attach(gl.VERTEX_SHADER, VERTEX);
  attach(gl.FRAGMENT_SHADER, SLOSH_GLSL);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const uSize = gl.getUniformLocation(program, 'uSize');
  const uInk = gl.getUniformLocation(program, 'uInk');
  const uWave = gl.getUniformLocation(program, 'uWave');
  const uTime = gl.getUniformLocation(program, 'uTime');
  return {
    configure(w, h, ratio) {
      canvas.width = Math.max(1, Math.round(w * ratio));
      canvas.height = Math.max(1, Math.round(h * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    draw(size, ink, wave, time) {
      gl.uniform2f(uSize, size[0], size[1]);
      gl.uniform3f(uInk, ink[0], ink[1], ink[2]);
      gl.uniform4f(uWave, wave[0], wave[1], wave[2], wave[3]);
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
};

/** The only runtime effect the library makes: the water shader. */
export const Skia = {
  RuntimeEffect: {
    Make: (sksl: string) => ({ sksl }),
  },
};

type ShaderProps = { source?: unknown; uniforms?: unknown };

/** Children are declarative markers; Canvas reads the uniforms off them. */
const findShader = (node: React.ReactNode): ShaderProps | null => {
  let found: ShaderProps | null = null;
  React.Children.forEach(node, (child) => {
    if (found || !React.isValidElement(child)) return;
    const props = child.props as ShaderProps & { children?: React.ReactNode };
    if (props && props.uniforms !== undefined) {
      found = props;
      return;
    }
    if (props && props.children) found = findShader(props.children);
  });
  return found;
};

export function Fill({ children }: { children?: React.ReactNode }) {
  return <>{children}</>;
}

export function Shader(_props: ShaderProps) {
  return null;
}

export const Canvas = React.forwardRef<unknown, { style?: Record<string, unknown>; children?: React.ReactNode }>(
  function Canvas({ style, children }, _ref) {
    const el = React.useRef<HTMLCanvasElement | null>(null);
    const water = React.useRef<Water | null>(null);
    const props = findShader(children);
    const raw = props?.uniforms as { value?: unknown } | undefined;
    // a Reanimated derived value in the app; a lazy getter in this shim
    const uniforms = raw && typeof raw === 'object' && 'value' in raw ? (raw.value as Record<string, number[]>) : (raw as Record<string, number[]> | undefined);

    // no dependency list on purpose: every render is a frame, and the wave is read here
    React.useEffect(() => {
      const canvas = el.current;
      if (!canvas) return;
      const w = Math.round(canvas.clientWidth);
      const h = Math.round(canvas.clientHeight);
      if (!w || !h) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (!water.current) water.current = createWater(canvas);
      water.current?.configure(w, h, ratio);
      if (uniforms) {
        // the shader works in the canvas's own pixels, so the size it gets is the
        // backing store, not the CSS box (the app passes logical units, as Skia does)
        water.current?.draw([canvas.width, canvas.height], uniforms.uInk, uniforms.uWave, uniforms.uTime);
      }
    });

    return (
      <canvas
        ref={el}
        style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none', ...(style as object) }}
      />
    );
  },
);
