/**
 * WebGL2 GLSL ES 3.00 port of AOSP RippleShader.java / SystemUI RippleShader.kt.
 * Provides organic touch ripples with sparkle turbulence and rounded-rect SDF masking.
 */

export type RippleMode = 'framework' | 'systemui';
export type SystemUiShape = 'circle' | 'rounded_box';

export interface RgbaFloat {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface RippleSessionConfig {
  mode: RippleMode;
  touchX: number;
  touchY: number;
  originX: number;
  originY: number;
  width: number;
  height: number;
  dpr: number;
  maxRadiusOverride?: number | null;
  color: RgbaFloat;
  sparkleColor: RgbaFloat;
  sparkleStrength: number;
  distortionStrength: number;
  systemUiShape: SystemUiShape;
  hasMask: boolean;
  maskRadius: number;
  maskRadii: [number, number, number, number];
  densityScale: number;
  speedMultiplier: number;
}

export class RippleSession {
  readonly id: number;
  config: RippleSessionConfig;
  readonly startTime: number;
  releaseTime: number | null = null;
  finished = false;

  constructor(id: number, config: RippleSessionConfig, now: number) {
    this.id = id;
    this.config = config;
    this.startTime = now;
  }

  release(now: number): void {
    if (this.releaseTime === null) {
      this.releaseTime = now;
    }
  }

  progress(now: number): { inProgress: number; fadeOut: number; elapsedSec: number } {
    const speed = Math.max(0.25, this.config.speedMultiplier || 1);
    const elapsedSec = Math.max(0, (now - this.startTime) / 1000) * speed;
    const enterDuration = 0.225;
    const rawIn = Math.min(1, elapsedSec / enterDuration);
    const inProgress = 1 - Math.pow(1 - rawIn, 3);

    let fadeOut = 1;
    if (this.releaseTime !== null) {
      const sinceRelease = Math.max(0, (now - this.releaseTime) / 1000) * speed;
      const exitDuration = 0.34;
      const t = Math.min(1, sinceRelease / exitDuration);
      fadeOut = Math.pow(1 - t, 2);
      if (t >= 1) {
        this.finished = true;
      }
    } else if (elapsedSec > 8) {
      this.finished = true;
    }

    return { inProgress, fadeOut, elapsedSec };
  }
}

export const RIPPLE_VERTEX_SHADER = `#version 300 es
precision highp float;
in vec2 a_position;
out vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

export const RIPPLE_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_resolution;
uniform vec2 u_origin;
uniform vec2 u_touch;
uniform float u_inProgress;
uniform float u_fadeOut;
uniform float u_time;
uniform float u_maxRadius;
uniform vec4 u_color;
uniform vec4 u_sparkleColor;
uniform float u_sparkleStrength;
uniform float u_distortion;
uniform float u_densityScale;
uniform int u_hasMask;
uniform vec4 u_maskRadii; // topLeft, topRight, bottomRight, bottomLeft
uniform int u_isSystemUi;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float sdRoundedBox(vec2 p, vec2 b, vec4 r) {
  vec2 rr = (p.x > 0.0) ? ((p.y > 0.0) ? r.zy : r.xy) : ((p.y > 0.0) ? r.zw : r.xw);
  float rad = (p.x > 0.0) ? ((p.y > 0.0) ? r.z : r.y) : ((p.y > 0.0) ? r.w : r.x);
  vec2 q = abs(p) - b + rad;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - rad;
}

void main() {
  vec2 fragPx = vec2(v_uv.x * u_resolution.x, (1.0 - v_uv.y) * u_resolution.y);

  float maskAlpha = 1.0;
  if (u_hasMask == 1) {
    vec2 halfSize = u_resolution * 0.5;
    float d = sdRoundedBox(fragPx - halfSize, halfSize, u_maskRadii);
    maskAlpha = 1.0 - smoothstep(-1.0, 1.0, d);
  }
  if (maskAlpha <= 0.001) {
    discard;
  }

  vec2 center = mix(u_touch, u_origin, smoothstep(0.0, 1.0, u_inProgress));
  float n = noise(fragPx * 0.08 * u_densityScale + vec2(u_time * 1.4, -u_time * 1.1));
  float dist = length(fragPx - center) + (n - 0.5) * 14.0 * u_distortion;

  float radius = u_maxRadius * (0.28 + 0.72 * u_inProgress);
  float edgeWidth = max(14.0, u_maxRadius * 0.28);
  float ring = 1.0 - smoothstep(radius - edgeWidth, radius, dist);

  float sparkleNoise = noise(fragPx * 0.26 * u_densityScale + vec2(u_time * 2.2, u_time * 1.7));
  float sparkleMask = smoothstep(0.64, 0.92, sparkleNoise) * u_sparkleStrength;
  float ringBand = smoothstep(radius - edgeWidth * 1.1, radius - edgeWidth * 0.25, dist) *
                   (1.0 - smoothstep(radius - 4.0, radius + 4.0, dist));

  float baseAlpha = u_color.a * ring * u_fadeOut * maskAlpha;
  float sparkleAlpha = u_sparkleColor.a * sparkleMask * (0.45 + 0.55 * ringBand) * ring * u_fadeOut * maskAlpha;
  if (u_isSystemUi == 1) {
    baseAlpha *= 1.12;
  }

  vec3 col = mix(u_color.rgb, u_sparkleColor.rgb, clamp(sparkleAlpha / max(baseAlpha + sparkleAlpha, 0.0001), 0.0, 1.0));
  float totalAlpha = clamp(baseAlpha + sparkleAlpha * 0.65, 0.0, 0.65);
  outColor = vec4(col * totalAlpha, totalAlpha);
}
`;

class WebGL2RippleEngine {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private supported = false;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  constructor() {
    this.canvas = typeof document !== 'undefined' ? document.createElement('canvas') : ({} as HTMLCanvasElement);
    if (typeof document !== 'undefined') {
      this.init();
    }
  }

  private init(): void {
    try {
      const gl = this.canvas.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      });
      if (!gl) return;

      const vs = gl.createShader(gl.VERTEX_SHADER);
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      if (!vs || !fs) return;

      gl.shaderSource(vs, RIPPLE_VERTEX_SHADER);
      gl.compileShader(vs);
      if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) return;

      gl.shaderSource(fs, RIPPLE_FRAGMENT_SHADER);
      gl.compileShader(fs);
      if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) return;

      const program = gl.createProgram();
      if (!program) return;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

      const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, 'a_position');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      const names = [
        'u_resolution',
        'u_origin',
        'u_touch',
        'u_inProgress',
        'u_fadeOut',
        'u_time',
        'u_maxRadius',
        'u_color',
        'u_sparkleColor',
        'u_sparkleStrength',
        'u_distortion',
        'u_densityScale',
        'u_hasMask',
        'u_maskRadii',
        'u_isSystemUi',
      ];
      for (const name of names) {
        this.uniforms[name] = gl.getUniformLocation(program, name);
      }

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      this.gl = gl;
      this.program = program;
      this.supported = true;
    } catch {
      this.supported = false;
    }
  }

  isSupported(): boolean {
    return this.supported;
  }

  renderSessions(
    sessions: RippleSession[],
    width: number,
    height: number,
    dpr: number,
    now: number
  ): void {
    if (!this.supported || !this.gl || !this.program) return;
    const gl = this.gl;
    const w = Math.max(1, Math.round(width * dpr));
    const h = Math.max(1, Math.round(height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);

    for (const s of sessions) {
      const { inProgress, fadeOut, elapsedSec } = s.progress(now);
      if (s.finished) continue;
      const cfg = s.config;
      const maxR =
        cfg.maxRadiusOverride && cfg.maxRadiusOverride > 0
          ? cfg.maxRadiusOverride
          : Math.hypot(width, height) * 0.65;

      gl.uniform2f(this.uniforms.u_resolution, width, height);
      gl.uniform2f(this.uniforms.u_origin, cfg.originX, cfg.originY);
      gl.uniform2f(this.uniforms.u_touch, cfg.touchX, cfg.touchY);
      gl.uniform1f(this.uniforms.u_inProgress, inProgress);
      gl.uniform1f(this.uniforms.u_fadeOut, fadeOut);
      gl.uniform1f(this.uniforms.u_time, elapsedSec);
      gl.uniform1f(this.uniforms.u_maxRadius, maxR);
      gl.uniform4f(this.uniforms.u_color, cfg.color.r, cfg.color.g, cfg.color.b, cfg.color.a);
      gl.uniform4f(
        this.uniforms.u_sparkleColor,
        cfg.sparkleColor.r,
        cfg.sparkleColor.g,
        cfg.sparkleColor.b,
        cfg.sparkleColor.a
      );
      gl.uniform1f(this.uniforms.u_sparkleStrength, cfg.sparkleStrength);
      gl.uniform1f(this.uniforms.u_distortion, cfg.distortionStrength);
      gl.uniform1f(this.uniforms.u_densityScale, cfg.densityScale);
      gl.uniform1i(this.uniforms.u_hasMask, cfg.hasMask ? 1 : 0);
      gl.uniform4f(
        this.uniforms.u_maskRadii,
        cfg.maskRadii[0],
        cfg.maskRadii[1],
        cfg.maskRadii[2],
        cfg.maskRadii[3]
      );
      gl.uniform1i(this.uniforms.u_isSystemUi, cfg.mode === 'systemui' ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
}

let sharedEngine: WebGL2RippleEngine | null = null;

export function getRippleEngine(): WebGL2RippleEngine {
  if (!sharedEngine) {
    sharedEngine = new WebGL2RippleEngine();
  }
  return sharedEngine;
}

export function getClampedDpr(max = 2): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(max, Math.max(1, window.devicePixelRatio || 1));
}
