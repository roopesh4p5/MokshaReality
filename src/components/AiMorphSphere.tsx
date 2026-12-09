"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";

const VS_SOURCE = `
  attribute vec2 a_pos;
  void main() {
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FS_SOURCE = `
  precision highp float;

  uniform vec2 u_res;
  uniform float u_time;
  uniform float u_morph;
  uniform int u_shapeType; // 1 = house, 2 = villa, 3 = slim building
  uniform vec3 u_liquidColor;
  uniform vec2 u_pointer;
  uniform float u_proximity;
  uniform float u_uvScale;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = p * 2.07 + vec3(37.0, 17.0, 71.0);
      a *= 0.5;
    }
    return v;
  }

  float smin(float a, float b, float k) {
    if (k <= 0.0001) return min(a, b);
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  float sdRoundBox(vec3 p, vec3 b, float r) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
  }

  float sdPrism(vec3 p, vec2 h, float r) {
    vec3 q = abs(p);
    return max(q.z - h.y, max(q.x * 0.866025 + p.y * 0.5, -p.y) - h.x * 0.5) - r;
  }

  mat2 rot2(float a) {
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c);
  }

  vec2 intersectSphere(vec3 ro, vec3 rd, float r) {
    float b = dot(ro, rd);
    float c = dot(ro, ro) - r * r;
    float h = b * b - c;
    if (h < 0.0) return vec2(-1.0);
    h = sqrt(h);
    return vec2(-b - h, -b + h);
  }

  float sdArchitecture(vec3 q, float poolSurfaceY, float m) {
    float d = 1e5;
    float sinkDepth = mix(-0.88, 0.0, m);
    vec3 sq = q - vec3(0.0, sinkDepth, 0.0);

    float anchorBottom = min(poolSurfaceY - 0.14, -0.40);
    float anchorMidY = 0.5 * (anchorBottom + 0.10);
    float anchorHalfH = max(0.14, 0.5 * (0.10 - anchorBottom));

    float archJoinK = mix(0.065, 0.015, m);
    float rootJoinK = mix(0.085, 0.028, m);

    if (u_shapeType == 1) {
      float root = sdRoundBox(vec3(sq.x, sq.y - anchorMidY, sq.z), vec3(0.21, anchorHalfH, 0.16), 0.025);
      float body = sdRoundBox(sq - vec3(0.0, 0.14, 0.0), vec3(0.23, 0.13, 0.18), 0.016);
      vec3 rq = sq - vec3(0.0, 0.33, 0.0);
      rq.xy *= rot2(0.5236);
      float roof = sdPrism(rq, vec2(0.30, 0.20), 0.012);
      float chim = sdRoundBox(sq - vec3(0.13, 0.31, -0.04), vec3(0.038, 0.13, 0.038), 0.010);
      d = smin(root, body, rootJoinK);
      d = smin(d, roof, archJoinK);
      d = smin(d, chim, archJoinK);
    } else if (u_shapeType == 2) {
      float rootA = sdRoundBox(vec3(sq.x + 0.08, sq.y - anchorMidY, sq.z - 0.02), vec3(0.19, anchorHalfH, 0.15), 0.024);
      float rootB = sdRoundBox(vec3(sq.x - 0.17, sq.y - anchorMidY, sq.z + 0.03), vec3(0.105, anchorHalfH, 0.115), 0.024);
      float wingA = sdRoundBox(sq - vec3(-0.08, 0.14, 0.02), vec3(0.205, 0.115, 0.165), 0.014);
      float wingB = sdRoundBox(sq - vec3(0.17, 0.185, -0.03), vec3(0.11, 0.155, 0.13), 0.014);
      float canopyA = sdRoundBox(sq - vec3(-0.08, 0.275, 0.02), vec3(0.265, 0.016, 0.215), 0.009);
      float canopyB = sdRoundBox(sq - vec3(0.17, 0.365, -0.03), vec3(0.145, 0.016, 0.165), 0.009);
      float deck = sdRoundBox(sq - vec3(-0.02, 0.03, 0.17), vec3(0.28, 0.022, 0.095), 0.012);
      d = smin(rootA, rootB, rootJoinK);
      d = smin(d, wingA, rootJoinK);
      d = smin(d, wingB, rootJoinK);
      d = smin(d, canopyA, archJoinK);
      d = smin(d, canopyB, archJoinK);
      d = smin(d, deck, archJoinK * 1.15);
    } else {
      float root = sdRoundBox(vec3(sq.x, sq.y - anchorMidY, sq.z), vec3(0.115, anchorHalfH, 0.10), 0.020);
      float tier1 = sdRoundBox(sq - vec3(0.0, 0.11, 0.0), vec3(0.13, 0.12, 0.11), 0.012);
      float tier2 = sdRoundBox(sq - vec3(0.0, 0.28, 0.0), vec3(0.098, 0.105, 0.088), 0.011);
      float tier3 = sdRoundBox(sq - vec3(0.0, 0.435, 0.0), vec3(0.068, 0.088, 0.065), 0.010);
      float spire = sdRoundBox(sq - vec3(0.0, 0.565, 0.0), vec3(0.012, 0.062, 0.012), 0.006);
      d = smin(root, tier1, rootJoinK);
      d = smin(d, tier2, archJoinK);
      d = smin(d, tier3, archJoinK);
      d = smin(d, spire, archJoinK * 0.8);
    }

    return d;
  }

  float mapScene(vec3 p) {
    float innerR = 0.88;
    float safeR = innerR - 0.032;
    float dCavity = length(p) - safeR;

    vec3 q = p;
    q.xz *= rot2(sin(u_time * 0.45) * 0.52 + u_pointer.x * u_proximity * 0.68);
    q.yz *= rot2(u_pointer.y * u_proximity * 0.26);

    float m = clamp(u_morph, 0.0, 1.0);
    float baseY = mix(-0.14, -0.27, m);

    float waveAmp = mix(0.048, 0.020, m) + u_proximity * 0.016;
    float rippleAmp = mix(0.085, 0.030, m) + u_proximity * 0.028;
    float waveSpeed = 1.0 + u_proximity * 0.6;
    float wave = sin(q.x * 4.2 + u_time * 2.0 * waveSpeed) * cos(q.z * 3.8 - u_time * 1.6 * waveSpeed) * waveAmp;
    float alienRipples = (fbm(q * 3.4 + vec3(u_time * 0.7, -u_time * 0.5, u_time * 0.55)) - 0.5) * rippleAmp;

    float radialFade = 1.0 - smoothstep(0.52, 0.84, length(q.xz));
    float meniscus = smoothstep(0.52, 0.78, length(q.xz)) * radialFade * 0.022;

    float footprintDist = length(q.xz - vec2(0.0, 0.02));
    float collarPull = exp(-footprintDist * footprintDist * 10.0) * mix(0.0, 0.04, m);

    float poolSurfaceY = baseY + (wave + alienRipples) * radialFade + meniscus + collarPull;
    float dPool = q.y - poolSurfaceY;

    float riseOffset = (1.0 - m) * 0.52;
    vec3 archPos = q - vec3(0.0, -riseOffset, 0.0);
    float archScale = mix(0.55, 0.85, m);
    float dArch = sdArchitecture(archPos / archScale, poolSurfaceY, m) * archScale;

    float fluidSkin = (fbm(q * 5.5 - vec3(0.0, u_time * 1.3, u_time * 0.7)) - 0.5) * 0.022 * pow(1.0 - m, 1.5) * radialFade;
    dArch += fluidSkin;

    float dFluid = m < 0.015 ? dPool : smin(dPool, dArch, mix(0.04, 0.035, m));

    float dHardCavity = length(p) - innerR;
    return max(dHardCavity, max(dCavity, dFluid));
  }

  vec3 calcNormal(vec3 p) {
    vec2 e = vec2(0.0022, 0.0);
    return normalize(vec3(
      mapScene(p + e.xyy) - mapScene(p - e.xyy),
      mapScene(p + e.yxy) - mapScene(p - e.yxy),
      mapScene(p + e.yyx) - mapScene(p - e.yyx)
    ));
  }

  vec3 sampleEnv(vec3 dir) {
    vec3 col = mix(vec3(0.02, 0.04, 0.10), vec3(0.06, 0.14, 0.28), dir.y * 0.5 + 0.5);
    vec3 l1 = normalize(vec3(-0.65, 0.72, 0.55));
    float softbox = smoothstep(0.86, 0.95, dot(dir, l1));
    float spec = pow(max(dot(dir, l1), 0.0), 42.0);
    col += vec3(1.0, 0.99, 1.0) * (softbox * 1.45 + spec * 0.65);

    vec3 l2 = normalize(vec3(0.82, 0.20, 0.40));
    col += u_liquidColor * pow(max(dot(dir, l2), 0.0), 10.0) * 0.65;
    return col;
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_res.xy) / min(u_res.x, u_res.y);
    uv *= u_uvScale;

    vec3 ro = vec3(0.0, 0.06, 2.75);
    vec3 rd = normalize(vec3(uv, -1.55));

    vec2 hitGlass = intersectSphere(ro, rd, 1.0);
    if (hitGlass.x < 0.0) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec3 pFront = ro + rd * hitGlass.x;
    vec3 nFront = normalize(pFront);

    vec3 rdRefract = refract(rd, nFront, 1.0 / 1.48);
    if (length(rdRefract) < 0.001) rdRefract = reflect(rd, nFront);

    float t = 0.02;
    float maxT = hitGlass.y - hitGlass.x;
    bool hitFluid = false;
    vec3 pHit = pFront;

    for (int i = 0; i < 88; i++) {
      pHit = pFront + rdRefract * t;
      float d = mapScene(pHit);
      if (d < 0.0016) {
        hitFluid = true;
        break;
      }
      t += max(d * 0.65, 0.005);
      if (t > maxT) break;
    }

    vec3 pBack = ro + rd * hitGlass.y;
    vec3 rdExit = refract(rdRefract, -normalize(pBack), 1.35);
    if (length(rdExit) < 0.001) rdExit = rdRefract;
    // Deep obsidian-sapphire glass cavity so white/light page backgrounds never wash out contrast
    vec3 col = sampleEnv(rdExit) * 0.85 + vec3(0.015, 0.03, 0.08);
    float alpha = 0.92;

    if (hitFluid) {
      vec3 n = calcNormal(pHit);

      float flow = fbm(pHit * 2.5 + vec3(u_time * 0.45, -u_time * 0.3, u_time * 0.35));
      float depthShade = mix(0.68, 1.32, clamp(flow * 0.65 + (pHit.y + 0.5) * 0.28, 0.0, 1.0));
      vec3 liqBase = u_liquidColor * depthShade;

      vec3 keyDir = normalize(vec3(-0.55, 0.80, 0.55));
      float diff = max(dot(n, keyDir), 0.0);

      float ao = clamp(0.58 + 0.42 * n.y, 0.30, 1.0);
      float sss = pow(clamp(dot(-rdRefract, keyDir) * 0.5 + 0.5, 0.0, 1.0), 2.4);
      float heightGlow = smoothstep(-0.45, 0.65, pHit.y) * 0.28;

      vec3 halfVec = normalize(keyDir - rdRefract);
      float spec = pow(max(dot(n, halfVec), 0.0), 72.0);
      float fresnel = pow(1.0 - max(dot(-rdRefract, n), 0.0), 2.5);

      col = liqBase * ao * (0.28 + diff * 1.15 + sss * 0.45 + heightGlow);
      col += sampleEnv(reflect(rdRefract, n)) * fresnel * 0.72;
      col += vec3(0.92, 0.98, 1.0) * spec * 1.25;

      float veinStrength = mix(0.30, 0.12, u_morph);
      float veins = smoothstep(0.75, 0.91, fbm(pHit * 7.5 + vec3(0.0, -u_time * 1.1, u_time * 0.6)));
      col += mix(u_liquidColor, vec3(0.95, 0.99, 1.0), 0.55) * veins * veinStrength;

      alpha = 0.99;
    }

    float outerFresnel = pow(1.0 - max(dot(-rd, nFront), 0.0), 2.8);
    vec3 rimTint = mix(sampleEnv(reflect(rd, nFront)), vec3(0.45, 0.88, 1.0), 0.35);
    col = mix(col, rimTint * 1.25, clamp(outerFresnel * 0.85 + 0.06, 0.0, 0.92));

    float edgeMask = smoothstep(1.0, 0.962, length(pFront.xy));
    alpha = clamp(max(alpha, outerFresnel * 0.96), 0.0, 1.0) * edgeMask;

    col = col / (col + vec3(0.72));
    col = pow(col, vec3(0.94));

    gl_FragColor = vec4(col, alpha);
  }
`;

const HOLD_SEC = 3.0;
const TRANSITION_SEC = 2.0;
const CYCLE_STEPS = [
  { fromShape: 1, toShape: 2, mode: "hold", duration: HOLD_SEC },
  { fromShape: 1, toShape: 2, mode: "transition", duration: TRANSITION_SEC },
  { fromShape: 2, toShape: 3, mode: "hold", duration: HOLD_SEC },
  { fromShape: 2, toShape: 3, mode: "transition", duration: TRANSITION_SEC },
  { fromShape: 3, toShape: 1, mode: "hold", duration: HOLD_SEC },
  { fromShape: 3, toShape: 1, mode: "transition", duration: TRANSITION_SEC },
] as const;
const TOTAL_CYCLE = CYCLE_STEPS.reduce((acc, s) => acc + s.duration, 0);
const LIQUID_RGB: [number, number, number] = [0.06, 0.74, 1.0];

export function AiMorphSphere({
  size = 40,
  tight = false,
  className = "",
}: {
  size?: number;
  tight?: boolean;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
    });

    if (!gl) {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    function compileShader(type: number, src: string) {
      if (!gl) return null;
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("[AiMorphSphere] Shader error:", gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    const vs = compileShader(gl.VERTEX_SHADER, VS_SOURCE);
    const fs = compileShader(gl.FRAGMENT_SHADER, FS_SOURCE);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("[AiMorphSphere] Program link error:", gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    gl.useProgram(prog);

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uLoc = {
      res: gl.getUniformLocation(prog, "u_res"),
      time: gl.getUniformLocation(prog, "u_time"),
      morph: gl.getUniformLocation(prog, "u_morph"),
      shapeType: gl.getUniformLocation(prog, "u_shapeType"),
      liquidColor: gl.getUniformLocation(prog, "u_liquidColor"),
      pointer: gl.getUniformLocation(prog, "u_pointer"),
      proximity: gl.getUniformLocation(prog, "u_proximity"),
      uvScale: gl.getUniformLocation(prog, "u_uvScale"),
    };

    const pointerTarget = { x: 0, y: 0, prox: 0 };
    const pointerCurrent = { x: 0, y: 0, prox: 0 };

    function handlePointerMove(ev: PointerEvent) {
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = ev.clientX - cx;
      const dy = ev.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const radius = Math.max(190, rect.width * 2.2);
      const prox = Math.max(0, Math.min(1, 1 - dist / radius));
      pointerTarget.prox = prox;
      if (dist > 0.5) {
        const clamped = Math.min(dist, radius);
        pointerTarget.x = (dx / dist) * (clamped / radius);
        pointerTarget.y = (dy / dist) * (clamped / radius);
      } else {
        pointerTarget.x = 0;
        pointerTarget.y = 0;
      }
    }

    function handlePointerLeave() {
      pointerTarget.prox = 0;
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);

    function resizeCanvas() {
      if (!gl || !canvas || !wrap) return;
      const rect = wrap.getBoundingClientRect();
      const cssSize = Math.max(96, Math.round(Math.min(rect.width || size, rect.height || size)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssSize * dpr);
      canvas.height = Math.round(cssSize * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    resizeCanvas();
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resizeCanvas) : null;
    ro?.observe(wrap);
    window.addEventListener("resize", resizeCanvas);

    const start = performance.now();
    let rafId = 0;

    function render(now: number) {
      if (!gl || !canvas) return;
      const elapsed = Math.max(0, (now - start) * 0.001);

      let rem = elapsed % TOTAL_CYCLE;
      let step: (typeof CYCLE_STEPS)[number] = CYCLE_STEPS[0];
      let p = 0;

      for (let i = 0; i < CYCLE_STEPS.length; i++) {
        const s = CYCLE_STEPS[i];
        if (rem < s.duration || i === CYCLE_STEPS.length - 1) {
          step = s;
          p = Math.max(0, Math.min(1, rem / s.duration));
          break;
        }
        rem -= s.duration;
      }

      let activeShape: number = step.fromShape;
      let morph = 1.0;

      if (step.mode === "transition") {
        if (p < 0.5) {
          const dissolveP = p / 0.5;
          const dissolveEase = dissolveP * dissolveP * (3 - 2 * dissolveP);
          activeShape = step.fromShape;
          morph = 1.0 - dissolveEase;
        } else {
          const formP = (p - 0.5) / 0.5;
          const formEase = formP * formP * (3 - 2 * formP);
          activeShape = step.toShape;
          morph = formEase;
        }
      }

      // Smooth 60fps cursor proximity interpolation
      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.1;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.1;
      pointerCurrent.prox += (pointerTarget.prox - pointerCurrent.prox) * 0.1;

      if (wrap) {
        const pull = (tight ? 2 : 7) * pointerCurrent.prox;
        const scale = 1 + (tight ? 0.03 : 0.08) * pointerCurrent.prox;
        wrap.style.transform = `translate3d(${(pointerCurrent.x * pull).toFixed(2)}px, ${(
          pointerCurrent.y * pull
        ).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      }
      if (haloRef.current) {
        haloRef.current.style.opacity = (0.58 + pointerCurrent.prox * 0.38).toFixed(3);
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform2f(uLoc.res, canvas.width, canvas.height);
      gl.uniform1f(uLoc.time, elapsed);
      gl.uniform1f(uLoc.morph, morph);
      gl.uniform1i(uLoc.shapeType, activeShape);
      gl.uniform3fv(uLoc.liquidColor, LIQUID_RGB);
      gl.uniform2f(uLoc.pointer, pointerCurrent.x, pointerCurrent.y);
      gl.uniform1f(uLoc.proximity, pointerCurrent.prox);
      gl.uniform1f(uLoc.uvScale, tight ? 1.32 : 2.08);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(render);
    }

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
      if (quad) gl.deleteBuffer(quad);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [size, tight]);

  return (
    <div
      ref={wrapRef}
      style={{ width: size, height: size }}
      className={`relative shrink-0 flex items-center justify-center will-change-transform ${className}`}
    >
      {/* Tight 360° color-shifting rim halo hugging the sphere */}
      <div
        ref={haloRef}
        aria-hidden="true"
        className={`pointer-events-none absolute ${
          tight ? "inset-[3%] blur-[6px]" : "inset-[14%] blur-[8px]"
        } rounded-full opacity-60 animate-[spin_5s_linear_infinite]`}
        style={{
          background:
            "conic-gradient(from 0deg, rgba(56, 189, 248, 0.9), rgba(129, 140, 248, 0.85), rgba(192, 132, 252, 0.85), rgba(45, 212, 191, 0.85), rgba(200, 164, 107, 0.8), rgba(56, 189, 248, 0.9))",
        }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute ${
          tight ? "inset-[6%] blur-[3px]" : "inset-[17%] blur-[4px]"
        } rounded-full opacity-45 animate-[spin_8s_linear_infinite_reverse]`}
        style={{
          background:
            "conic-gradient(from 180deg, rgba(14, 165, 233, 0.75), rgba(168, 85, 247, 0.75), rgba(34, 211, 238, 0.75), rgba(14, 165, 233, 0.75))",
        }}
      />
      {webglFailed ? (
        <Sparkles className="relative z-10 w-5 h-5 text-[#38bdf8]" />
      ) : (
        <canvas ref={canvasRef} className="relative z-10 w-full h-full block" />
      )}
    </div>
  );
}
