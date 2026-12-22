// Procedural 3D topographic terrain for the hero, drawn with raw WebGL (no three.js):
// a displaced grid whose fragment shader draws animated contour lines, soft hill shading,
// a sunrise-coloured sweep line and a cursor "lamp". ~6 KB instead of a 150 KB engine.

type GL = WebGLRenderingContext | WebGL2RenderingContext;
type V3 = [number, number, number];

export interface TerrainHandle {
  setScroll(p: number): void;
  destroy(): void;
}

interface Opts {
  reduced: boolean;
  mobile: boolean;
  onReady?: () => void;
}

// ---------- noise ----------
function makeNoise(seed: number) {
  let s = seed >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const perm = new Uint8Array(512);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const g = (h: number, x: number, y: number) => {
    const a = (h & 15) * 0.392699;
    return Math.cos(a) * x + Math.sin(a) * y;
  };
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const X = xi & 255, Y = yi & 255;
    const xf = x - xi, yf = y - yi;
    const u = fade(xf), v = fade(yf);
    const aa = perm[perm[X] + Y], ab = perm[perm[X] + Y + 1], ba = perm[perm[X + 1] + Y], bb = perm[perm[X + 1] + Y + 1];
    const x1 = g(aa, xf, yf) + u * (g(ba, xf - 1, yf) - g(aa, xf, yf));
    const x2 = g(ab, xf, yf - 1) + u * (g(bb, xf - 1, yf - 1) - g(ab, xf, yf - 1));
    return x1 + v * (x2 - x1);
  };
}

const X0 = -14, X1 = 14, Z0 = -14, Z1 = 9;

function buildHeights(n: number) {
  const noise = makeNoise(1337);
  const gauss = (dx: number, dz: number, r: number) => Math.exp(-(dx * dx + dz * dz) / (r * r));
  const sstep = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const verts = new Float32Array((n + 1) * (n + 1) * 3);
  let k = 0;
  for (let j = 0; j <= n; j++) {
    // row 0 = far, so triangles are emitted far -> near (correct blending order)
    const z = Z0 + (j / n) * (Z1 - Z0);
    for (let i = 0; i <= n; i++) {
      const x = X0 + (i / n) * (X1 - X0);
      // domain warp keeps ridges from looking like perfect blobs
      const wx = x + 1.6 * noise(x * 0.11 + 3.1, z * 0.11 - 7.2);
      const wz = z + 1.6 * noise(x * 0.11 - 5.3, z * 0.11 + 1.9);
      let ridged = 0, amp = 1, f = 0.15;
      for (let o = 0; o < 3; o++) {
        const v = 1 - Math.abs(noise(wx * f + 11.3, wz * f - 4.7));
        ridged += v * v * amp;
        amp *= 0.45;
        f *= 2.1;
      }
      ridged /= 1.6525;
      const mass =
        6.0 * gauss(wx - 5.2, wz + 3.2, 4.2) +
        4.6 * gauss(wx - 10.5, wz + 8, 4.2) +
        3.4 * gauss(wx + 0.5, wz + 8.5, 4.4) +
        2.2 * gauss(wx + 8, wz + 9, 4) +
        1.6 * gauss(wx - 2.5, wz - 2.5, 3);
      let h = mass * (0.55 + 0.55 * ridged) + 0.45 * ridged;
      h *= 0.3 + 0.7 * sstep(9, 2, z); // flatter valley near the viewer
      verts[k++] = x;
      verts[k++] = h;
      verts[k++] = z;
    }
  }
  // Smooth per-vertex normals (central differences) for soft hill shading.
  const normals = new Float32Array(verts.length);
  const H = (i: number, j: number) => verts[(Math.min(n, Math.max(0, j)) * (n + 1) + Math.min(n, Math.max(0, i))) * 3 + 1];
  const dx = (X1 - X0) / n, dz = (Z1 - Z0) / n;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const nx = (H(i - 1, j) - H(i + 1, j)) / (2 * dx), nz = (H(i, j - 1) - H(i, j + 1)) / (2 * dz);
      const l = Math.hypot(nx, 1, nz);
      const o = (j * (n + 1) + i) * 3;
      normals[o] = nx / l;
      normals[o + 1] = 1 / l;
      normals[o + 2] = nz / l;
    }
  const idx = new Uint16Array(n * n * 6);
  let q = 0;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
      idx[q++] = a; idx[q++] = c; idx[q++] = b;
      idx[q++] = b; idx[q++] = c; idx[q++] = d;
    }
  }
  return { verts, normals, idx };
}

// ---------- matrices (column-major) ----------
function perspective(fovy: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
function lookAt(eye: V3, c: V3) {
  const z = norm(sub(eye, c)), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
function mul(a: Float32Array, b: Float32Array) {
  const o = new Float32Array(16);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
      o[i * 4 + j] = s;
    }
  return o;
}

// ---------- shaders ----------
const VERT = `
attribute vec3 aPos;
attribute vec3 aNor;
varying vec3 vN;
uniform mat4 uMVP;
uniform vec3 uEye;
varying float vH;
varying vec3 vW;
varying float vDist;
void main() {
  vH = aPos.y;
  vW = aPos;
  vN = aNor;
  vDist = distance(aPos, uEye);
  gl_Position = uMVP * vec4(aPos, 1.0);
}`;

const FRAG = `
uniform float uTime;
uniform float uSweep;
uniform vec2 uMouse;
uniform vec2 uRes;
uniform float uMouseOn;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uSun;
varying float vH;
varying vec3 vW;
varying vec3 vN;
varying float vDist;

float iso(float v, float width) {
  float d = abs(fract(v - 0.5) - 0.5);
  float w = fwidth(v);
  return 1.0 - smoothstep(w * width, w * width + w * 1.1, d);
}

void main() {
  float v = vH * 4.2 - uTime * 0.16;
  float idx = floor(v + 0.5);
  float isMajor = 1.0 - step(0.5, mod(idx, 5.0));
  float minor = iso(v, 0.18);
  float major = iso(v, 0.75) * isMajor;
  float line = max(minor * 0.45, major * 0.9);

  vec3 n = normalize(vN);
  float sh = clamp(dot(n, normalize(vec3(-0.55, 0.62, 0.55))), 0.0, 1.0);
  vec3 fill = mix(uPaper * vec3(0.885, 0.89, 0.875), uPaper, smoothstep(0.05, 0.9, sh));

  float fog = smoothstep(40.0, 17.0, vDist);
  float edge = smoothstep(14.0, 9.5, abs(vW.x)) * smoothstep(-14.0, -9.5, vW.z);

  float md = length((gl_FragCoord.xy - uMouse) / uRes.y);
  float glow = exp(-md * md * 26.0) * uMouseOn;
  float sweep = 1.0 - smoothstep(0.0, 0.09, abs(vH - uSweep));

  vec3 lineCol = mix(uInk, uSun, clamp(glow * 1.3 + sweep * 0.95, 0.0, 1.0));
  float la = clamp(line * (0.78 + glow * 0.7 + sweep * 0.4), 0.0, 1.0) * (0.25 + 0.75 * fog);
  vec3 col = mix(uPaper, fill, fog);
  col = mix(col, lineCol, la);
  float a = edge;
  gl_FragColor = vec4(col * a, a);
}`;

function compile(gl: GL, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

function hex(h: string): V3 {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function mountTerrain(canvas: HTMLCanvasElement, opts: Opts): TerrainHandle | null {
  const attrs: WebGLContextAttributes = { antialias: false, alpha: true, premultipliedAlpha: true, depth: true, powerPreference: 'low-power' };
  let gl: GL | null = canvas.getContext('webgl2', attrs) as WebGL2RenderingContext | null;
  const isGL2 = !!gl;
  if (!gl) {
    gl = canvas.getContext('webgl', attrs) as WebGLRenderingContext | null;
    if (!gl || !gl.getExtension('OES_standard_derivatives')) return null;
  }
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const prec = hp && hp.precision > 0 ? 'highp' : 'mediump';

  let vsrc = VERT, fsrc = FRAG;
  if (isGL2) {
    vsrc = '#version 300 es\n' + VERT.replace(/attribute /g, 'in ').replace(/varying /g, 'out ');
    fsrc = `#version 300 es\nprecision ${prec} float;\nout vec4 outColor;\n` + FRAG.replace(/varying /g, 'in ').replace(/gl_FragColor/g, 'outColor');
  } else {
    fsrc = `#extension GL_OES_standard_derivatives : enable\nprecision ${prec} float;\n` + FRAG;
  }
  const vs = compile(gl, gl.VERTEX_SHADER, vsrc);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fsrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const N = opts.mobile ? 150 : 230;
  const { verts, normals, idx } = buildHeights(N);
  const vb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
  const nb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, nb);
  gl.bufferData(gl.ARRAY_BUFFER, normals, gl.STATIC_DRAW);
  const aNor = gl.getAttribLocation(prog, 'aNor');
  gl.enableVertexAttribArray(aNor);
  gl.vertexAttribPointer(aNor, 3, gl.FLOAT, false, 0, 0);

  const U = (n: string) => gl!.getUniformLocation(prog, n);
  const uMVP = U('uMVP'), uEye = U('uEye'), uTime = U('uTime'), uSweep = U('uSweep'), uMouse = U('uMouse'), uRes = U('uRes'), uMouseOn = U('uMouseOn');
  gl.uniform3fv(U('uPaper'), hex('#F2F0EA'));
  gl.uniform3fv(U('uInk'), hex('#1b2620'));
  gl.uniform3fv(U('uSun'), hex('#e8692c'));

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const dprCap = opts.mobile ? 1.25 : 1.75;
  let W = 1, H = 1, scroll = 0, visible = true, raf = 0, dead = false;
  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, on: 0, ton: 0 };
  const t0 = performance.now();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width * dpr));
    H = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    gl!.viewport(0, 0, W, H);
  }

  function frame(now: number) {
    if (dead) return;
    const t = opts.reduced ? 6 : (now - t0) / 1000;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    mouse.on += (mouse.ton - mouse.on) * 0.06;

    const aspect = W / H;
    const portrait = aspect < 1;
    const px = (mouse.x - 0.5) * 2, py = (mouse.y - 0.5) * 2;
    const drift = opts.reduced ? 0 : Math.sin(t * 0.06) * 0.9;
    const eye: V3 = portrait
      ? [5 + drift * 0.6, 9.5 - scroll * 2, 17 - scroll * 6]
      : [-1 + px * 1.4 + drift, 9.5 - py * 0.6 - scroll * 3, 15.5 - scroll * 7];
    const target: V3 = portrait ? [5, 0.6 - scroll * 0.6, -4] : [2.8, 2.2 - scroll * 0.8, -4];
    const fov = (portrait ? 56 : 34) * (Math.PI / 180);
    const mvp = mul(perspective(fov, aspect, 0.1, 80), lookAt(eye, target));

    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.uniformMatrix4fv(uMVP, false, mvp);
    gl!.uniform3fv(uEye, eye);
    gl!.uniform1f(uTime, t % 31.25); // 5 contour steps: seamless loop of the line flow
    gl!.uniform1f(uSweep, opts.reduced ? -10 : ((t * 0.55) % 9.5) - 0.8);
    gl!.uniform2f(uMouse, mouse.x * W, (1 - mouse.y) * H);
    gl!.uniform2f(uRes, W, H);
    gl!.uniform1f(uMouseOn, mouse.on);
    gl!.drawElements(gl!.TRIANGLES, idx.length, gl!.UNSIGNED_SHORT, 0);

    if (!opts.reduced && visible) raf = requestAnimationFrame(frame);
  }

  function kick() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  const ro = new ResizeObserver(() => {
    resize();
    if (opts.reduced) kick();
  });
  ro.observe(canvas);
  resize();

  const io = new IntersectionObserver(([en]) => {
    const was = visible;
    visible = en.isIntersecting && !document.hidden;
    if (visible && !was && !opts.reduced) kick();
  });
  io.observe(canvas);
  const onVis = () => {
    visible = !document.hidden;
    if (visible && !opts.reduced) kick();
  };
  document.addEventListener('visibilitychange', onVis);

  const host = canvas.closest('section') || canvas;
  const onMove = (ev: PointerEvent) => {
    if (ev.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    mouse.tx = (ev.clientX - r.left) / r.width;
    mouse.ty = (ev.clientY - r.top) / r.height;
    mouse.ton = 1;
  };
  const onLeave = () => (mouse.ton = 0);
  if (!opts.reduced) {
    host.addEventListener('pointermove', onMove as EventListener, { passive: true });
    host.addEventListener('pointerleave', onLeave);
  }

  canvas.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    dead = true;
    canvas.classList.remove('is-ready');
  });

  kick();
  requestAnimationFrame(() => {
    canvas.classList.add('is-ready');
    opts.onReady?.();
  });

  return {
    setScroll(p: number) {
      scroll = Math.min(1, Math.max(0, p));
      if (opts.reduced) kick();
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      host.removeEventListener('pointermove', onMove as EventListener);
      host.removeEventListener('pointerleave', onLeave);
    },
  };
}
