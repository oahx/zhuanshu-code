import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { AnimatePresence, motion } from "motion/react";
import { EnvelopeSimple, Sparkle, StarFour, X } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
  onRequestMusicStart?: () => void;
  replayToken?: number;
}

interface ThemePalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  nebula: string;
  foliageDark: string;
  foliageLight: string;
  foliageTip: string;
  ribbonA: string;
  ribbonB: string;
  ornaments: string[];
  starHex: number;
  accentText: string;
  bloomStrength: number;
}

const THEMES: Record<string, ThemePalette> = {
  champagne: {
    skyTop: "#02040a",
    skyMid: "#060b18",
    skyBottom: "#0e0a0c",
    nebula: "#8a6225",
    foliageDark: "#123828", // Deep luxury pine emerald shadow
    foliageLight: "#c8953c", // Warm antique champagne gold
    foliageTip: "#ffe6a3", // Sparkling gold tips
    ribbonA: "#ffd97d",
    ribbonB: "#f59e0b",
    ornaments: ["#ff3b5c", "#fbbf24", "#fff4d6", "#e11d48", "#f59e0b"],
    starHex: 0xffe29a,
    accentText: "#f3d99d",
    bloomStrength: 0.42,
  },
  ruby: {
    skyTop: "#050208",
    skyMid: "#110712",
    skyBottom: "#17090d",
    nebula: "#7a2335",
    foliageDark: "#3b1020",
    foliageLight: "#d97757",
    foliageTip: "#ffd8a8",
    ribbonA: "#ffd68a",
    ribbonB: "#fb7185",
    ornaments: ["#ff2e55", "#fde047", "#fff1f2", "#fb7185", "#f59e0b"],
    starHex: 0xffd584,
    accentText: "#fbcfe8",
    bloomStrength: 0.44,
  },
  aurora: {
    skyTop: "#02050e",
    skyMid: "#051024",
    skyBottom: "#07182c",
    nebula: "#1d5f8a",
    foliageDark: "#0c3559",
    foliageLight: "#38bdf8",
    foliageTip: "#e0f2fe",
    ribbonA: "#e0f2fe",
    ribbonB: "#67e8f9",
    ornaments: ["#ffffff", "#38bdf8", "#fde68a", "#818cf8", "#34d399"],
    starHex: 0xe0f2fe,
    accentText: "#bae6fd",
    bloomStrength: 0.45,
  },
};

function createSoftDiscTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.28, "rgba(255,255,255,0.75)");
  g.addColorStop(0.65, "rgba(255,255,255,0.18)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const TREE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uIgnite;
  uniform float uWaveY;

  attribute float aSize;
  attribute float aPhase;
  attribute float aKind; // 0=foliage, 1=ribbon, 2=ornament, 3=floor
  attribute float aHeightNorm;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  varying float vSparkle;

  void main() {
    vec3 pos = position;

    if (aKind < 2.5) {
      float sway = sin(uTime * 0.85 + aHeightNorm * 4.2 + aPhase) * 0.024 * aHeightNorm;
      pos.x += sway;
      pos.z += cos(uTime * 0.75 + aHeightNorm * 3.8 + aPhase) * 0.024 * aHeightNorm;
    } else {
      // Gentle rippling starlight floor
      pos.y += sin(length(pos.xz) * 2.2 - uTime * 1.3) * 0.035;
    }

    float ribbonPulse = 0.0;
    if (aKind > 0.5 && aKind < 1.5) {
      ribbonPulse = 0.5 + 0.5 * sin(aHeightNorm * 24.0 - uTime * 3.2 + aPhase);
    }

    // Traveling ascending gold shockwave on ignite
    float waveDist = abs(pos.y - uWaveY);
    float waveBoost = aKind < 2.5
      ? exp(-waveDist * waveDist * 1.6) * smoothstep(0.0, 0.2, uIgnite) * (1.0 - smoothstep(0.86, 1.0, uIgnite))
      : 0.0;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.52 + 0.48 * sin(uTime * (2.1 + mod(aPhase, 2.4)) + aPhase * 6.2831);
    float litFactor = mix(0.45, 1.0, uIgnite);

    float sizeScale = aSize * (0.85 + 0.3 * twinkle + ribbonPulse * 0.36 + waveBoost * 0.9);
    gl_PointSize = clamp(sizeScale * uPixelRatio * (18.0 / max(3.5, -mvPosition.z)), 1.4, 34.0);

    // Carefully controlled per-kind radiance so foliage keeps rich gold/pine contrast and never blows out to white
    float baseAlpha = 0.33;
    vec3 col = color * litFactor;

    if (aKind > 0.5 && aKind < 1.5) {
      // Liquid-gold spiral ribbon
      baseAlpha = 0.42 + ribbonPulse * 0.36;
      col *= (1.0 + ribbonPulse * 0.52);
    } else if (aKind > 1.5 && aKind < 2.5) {
      // Jewel ornaments (ruby, warm gold, pearl)
      baseAlpha = 0.88;
      col *= (1.18 + 0.32 * twinkle);
    } else if (aKind > 2.5) {
      // Floor reflection dust
      baseAlpha = 0.24;
      col *= 0.85;
    }

    col += vec3(1.0, 0.86, 0.52) * waveBoost * 0.85;
    vColor = col;
    vAlpha = clamp(baseAlpha * (0.55 + 0.45 * twinkle) + waveBoost * 0.45, 0.0, 1.0);
    vKind = aKind;
    vSparkle = twinkle;
  }
`;

const TREE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  varying float vSparkle;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp jewel core + tight velvety halo (prevents overlapping whiteout)
    float core = exp(-d * d * 34.0);
    float halo = exp(-d * d * 9.5) * 0.46;

    float flare = 0.0;
    if (vKind > 1.5 && vKind < 2.5) {
      // Delicate 4-point diamond glint on ornaments
      float ax = exp(-abs(uv.x) * 30.0) * exp(-abs(uv.y) * 5.5);
      float ay = exp(-abs(uv.y) * 30.0) * exp(-abs(uv.x) * 5.5);
      flare = (ax + ay) * 0.52 * vSparkle;
    }

    float intensity = core + halo + flare;
    // Keep color saturation rich instead of washing to white
    vec3 finalCol = mix(vColor, vec3(1.0, 0.96, 0.86), core * 0.28);
    gl_FragColor = vec4(finalCol, intensity * vAlpha);
  }
`;

const SNOW_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSpeedBoost;

  attribute float aSize;
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aIsEmber;

  varying float vAlpha;
  varying float vIsEmber;

  void main() {
    vec3 pos = position;
    float dir = aIsEmber > 0.5 ? 1.0 : -1.0;
    float span = 16.0;
    float travel = uTime * aSpeed * uSpeedBoost * dir;
    pos.y = mod(pos.y + travel + 7.5, span) - 7.5;
    pos.x += sin(uTime * 0.6 + aPhase + pos.y * 0.3) * (aIsEmber > 0.5 ? 0.3 : 0.48);
    pos.z += cos(uTime * 0.5 + aPhase * 1.3 + pos.y * 0.25) * 0.35;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float fadeY = smoothstep(-7.4, -5.0, pos.y) * (1.0 - smoothstep(6.0, 8.2, pos.y));
    float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + aPhase * 5.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (16.0 / max(3.0, -mvPosition.z)), 1.4, 24.0);
    vAlpha = fadeY * twinkle * (aIsEmber > 0.5 ? 0.58 : 0.45);
    vIsEmber = aIsEmber;
  }
`;

const SNOW_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uEmberColor;
  varying float vAlpha;
  varying float vIsEmber;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.08, d);
    float core = exp(-d * d * 20.0);
    vec3 col = vIsEmber > 0.5
      ? mix(uEmberColor, vec3(1.0, 0.96, 0.85), core * 0.45)
      : mix(vec3(0.82, 0.9, 1.0), vec3(1.0), core * 0.6);
    gl_FragColor = vec4(col, (soft * 0.42 + core * 0.52) * vAlpha);
  }
`;

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uBottom;
  uniform vec3 uNebula;
  uniform float uTime;
  uniform float uIgnite;
  varying vec2 vUv;

  void main() {
    vec3 col = mix(uBottom, uMid, smoothstep(0.0, 0.52, vUv.y));
    col = mix(col, uTop, smoothstep(0.46, 1.0, vUv.y));

    // Subtle deep atmospheric glow right behind the tree center
    vec2 center = vec2(0.5, 0.53 + sin(uTime * 0.22) * 0.01);
    float d = length((vUv - center) * vec2(1.1, 1.25));
    float halo = exp(-d * d * 5.8) * mix(0.12, 0.22, uIgnite);
    col += uNebula * halo;

    float vig = smoothstep(1.15, 0.3, length((vUv - 0.5) * vec2(1.1, 1.1)));
    col *= mix(0.62, 1.0, vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function createCandyCaneTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff7eb";
  ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = "#dc2638";
  for (let y = -64; y < 192; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(64, y + 32);
    ctx.lineTo(64, y + 44);
    ctx.lineTo(0, y + 12);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  return tex;
}

const GIFT_SURPRISES = [
  "🎁 拆出：今冬好运暴击 ✨",
  "🎁 拆出：烦恼自动清零护身符",
  "🎁 拆出：天天开心兑换券 ×1",
  "🎁 拆出：所有心愿都能悄悄实现",
  "🎁 拆出：冬夜里的一杯暖心热巧",
  "🎁 拆出：一整年的平安与偏爱",
];

function playPaperUnfoldSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!crunchAudioCtx) crunchAudioCtx = new AudioCtx();
    const ctx = crunchAudioCtx;
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;

    // Gentle crisp stationery paper rustle
    const len = Math.floor(ctx.sampleRate * 0.24);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(2800, now + 0.22);
    bp.Q.setValueAtTime(1.2, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);

    // Warm golden celesta bell note as seal opens
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(783.99, now + 0.06);
    og.gain.setValueAtTime(0.0001, now + 0.06);
    og.gain.exponentialRampToValueAtTime(0.065, now + 0.09);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now + 0.06);
    osc.stop(now + 0.75);
  } catch {
    // ignore audio errors
  }
}

function playGiftPopSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!crunchAudioCtx) {
      crunchAudioCtx = new AudioCtx();
    }
    const ctx = crunchAudioCtx;
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    const notes = [659.25, 880.0, 1318.5];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  } catch {
    // ignore audio restrictions
  }
}

interface LuxuryDecorationsHandle {
  group: THREE.Group;
  giftHitMeshes: THREE.Mesh[];
  popGift: (index: number) => THREE.Vector3 | null;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

function createLuxuryDecorations(
  treeBottom: number,
  treeHeight: number,
  themeVariant: string
): LuxuryDecorationsHandle {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const swayingBells: { mesh: THREE.Object3D; phase: number; baseRotZ: number }[] = [];
  const spinningStars: { mesh: THREE.Object3D; phase: number }[] = [];

  const baublePalette =
    themeVariant === "aurora"
      ? ["#e0f2fe", "#38bdf8", "#818cf8", "#34d399", "#fde68a"]
      : themeVariant === "ruby"
        ? ["#e11d48", "#f59e0b", "#fff1f2", "#be123c", "#fde047"]
        : ["#d92646", "#e6b34d", "#15805a", "#fff2d6", "#e5889e", "#c81e3a"];

  // 1. 46 Glossy Metallic 3D Christmas Baubles + Golden Caps (InstancedMesh)
  const baubleCount = 46;
  const baubleGeo = new THREE.SphereGeometry(1, 20, 16);
  const baubleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.58,
    emissive: 0x261208,
    emissiveIntensity: 0.24,
  });
  const baubleInst = new THREE.InstancedMesh(baubleGeo, baubleMat, baubleCount);

  const capGeo = new THREE.CylinderGeometry(0.24, 0.3, 0.26, 10);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xf3d485,
    roughness: 0.28,
    metalness: 0.82,
    emissive: 0x6b4d12,
    emissiveIntensity: 0.3,
  });
  const capInst = new THREE.InstancedMesh(capGeo, capMat, baubleCount);
  disposables.push(baubleGeo, baubleMat, capGeo, capMat);

  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  for (let i = 0; i < baubleCount; i++) {
    const u = 0.08 + (i / baubleCount) * 0.79;
    const angle = i * 2.3999632 + 0.5;
    const coneR = Math.pow(1 - u, 0.9) * 2.98;
    const tierFrac = ((1 - u) * 7.5) % 1;
    const tierFlare = 0.78 + 0.3 * Math.pow(tierFrac, 0.7);
    const r = coneR * tierFlare * 0.96;
    const rad = 0.115 + (i % 4) * 0.024;
    const x = Math.cos(angle) * r;
    const y = treeBottom + u * treeHeight;
    const z = Math.sin(angle) * r;

    dummy.position.set(x, y, z);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(rad);
    dummy.updateMatrix();
    baubleInst.setMatrixAt(i, dummy.matrix);

    tmpCol.set(baublePalette[i % baublePalette.length]);
    baubleInst.setColorAt(i, tmpCol);

    dummy.position.set(x, y + rad * 0.98, z);
    dummy.scale.setScalar(rad);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);
  }
  baubleInst.instanceMatrix.needsUpdate = true;
  if (baubleInst.instanceColor) baubleInst.instanceColor.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  group.add(baubleInst, capInst);

  // 2. Draped Pearl-Gold Swag Garlands (5 cascading scalloped tiers)
  const pearlPoints: { x: number; y: number; z: number; s: number }[] = [];
  const swagTiers = [0.16, 0.31, 0.46, 0.61, 0.75];
  swagTiers.forEach((u, tierIdx) => {
    const lobes = 5 + (tierIdx < 2 ? 1 : 0);
    const beadsInTier = Math.round(58 - tierIdx * 8);
    const baseR = Math.pow(1 - u, 0.9) * 3.08;
    const baseY = treeBottom + u * treeHeight;
    for (let k = 0; k < beadsInTier; k++) {
      const a = (k / beadsInTier) * Math.PI * 2 + tierIdx * 0.6;
      const dip = Math.abs(Math.sin(a * lobes * 0.5));
      const y = baseY - dip * (0.28 - tierIdx * 0.03);
      const r = baseR + dip * 0.14;
      pearlPoints.push({
        x: Math.cos(a) * r,
        y,
        z: Math.sin(a) * r,
        s: k % 4 === 0 ? 0.052 : 0.034,
      });
    }
  });
  const pearlGeo = new THREE.SphereGeometry(1, 10, 8);
  const pearlMat = new THREE.MeshStandardMaterial({
    color: themeVariant === "aurora" ? 0xe0f2fe : 0xffe8b0,
    emissive: themeVariant === "aurora" ? 0x38bdf8 : 0xb58124,
    emissiveIntensity: 0.48,
    roughness: 0.22,
    metalness: 0.68,
  });
  const pearlInst = new THREE.InstancedMesh(pearlGeo, pearlMat, pearlPoints.length);
  disposables.push(pearlGeo, pearlMat);
  pearlPoints.forEach((pt, idx) => {
    dummy.position.set(pt.x, pt.y, pt.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(pt.s);
    dummy.updateMatrix();
    pearlInst.setMatrixAt(idx, dummy.matrix);
  });
  pearlInst.instanceMatrix.needsUpdate = true;
  group.add(pearlInst);

  // 3. 12 Classic 3D Red-and-Cream Striped Candy Canes
  const caneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.26, 0),
    new THREE.Vector3(0, 0.06, 0),
    new THREE.Vector3(0.02, 0.18, 0),
    new THREE.Vector3(0.09, 0.23, 0),
    new THREE.Vector3(0.16, 0.18, 0),
    new THREE.Vector3(0.17, 0.1, 0),
  ]);
  const caneGeo = new THREE.TubeGeometry(caneCurve, 22, 0.032, 10, false);
  const caneTex = createCandyCaneTexture();
  const caneMat = new THREE.MeshStandardMaterial({
    map: caneTex,
    roughness: 0.25,
    metalness: 0.08,
    emissive: 0x3a0e14,
    emissiveIntensity: 0.26,
  });
  disposables.push(caneGeo, caneTex, caneMat);

  for (let i = 0; i < 12; i++) {
    const u = 0.14 + (i / 12) * 0.58;
    const angle = i * 2.65 + 1.1;
    const r = Math.pow(1 - u, 0.9) * 3.02;
    const cane = new THREE.Mesh(caneGeo, caneMat);
    cane.position.set(
      Math.cos(angle) * r,
      treeBottom + u * treeHeight,
      Math.sin(angle) * r
    );
    cane.rotation.set(0.14, -angle + Math.PI / 2, (i % 2 === 0 ? 1 : -1) * 0.26);
    cane.scale.setScalar(0.95 + (i % 3) * 0.12);
    group.add(cane);
  }

  // 4. 10 Gleaming 3D Golden Christmas Bells (with subtle swaying motion)
  const bellProfile = [
    new THREE.Vector2(0.01, 0.16),
    new THREE.Vector2(0.075, 0.12),
    new THREE.Vector2(0.095, 0.02),
    new THREE.Vector2(0.135, -0.11),
    new THREE.Vector2(0.155, -0.15),
    new THREE.Vector2(0.125, -0.15),
  ];
  const bellGeo = new THREE.LatheGeometry(bellProfile, 18);
  const clapperGeo = new THREE.SphereGeometry(0.038, 10, 8);
  const bellMat = new THREE.MeshStandardMaterial({
    color: 0xf7d683,
    emissive: 0x8c5e14,
    emissiveIntensity: 0.42,
    roughness: 0.2,
    metalness: 0.85,
  });
  disposables.push(bellGeo, clapperGeo, bellMat);

  for (let i = 0; i < 10; i++) {
    const u = 0.2 + (i / 10) * 0.56;
    const angle = i * 2.15 + 2.2;
    const r = Math.pow(1 - u, 0.9) * 3.04;
    const bellPivot = new THREE.Group();
    const bellMesh = new THREE.Mesh(bellGeo, bellMat);
    const clapper = new THREE.Mesh(clapperGeo, bellMat);
    clapper.position.y = -0.15;
    bellPivot.add(bellMesh, clapper);
    bellPivot.position.set(
      Math.cos(angle) * r,
      treeBottom + u * treeHeight,
      Math.sin(angle) * r
    );
    const baseRotZ = (i % 2 === 0 ? 1 : -1) * 0.12;
    bellPivot.rotation.set(0.08, -angle, baseRotZ);
    group.add(bellPivot);
    swayingBells.push({ mesh: bellPivot, phase: i * 1.1, baseRotZ });
  }

  // 5. 8 Delicate Spinning Crystal-Gold Filigree Stars along upper boughs
  const miniStarShape = new THREE.Shape();
  for (let i = 0; i < 12; i++) {
    const rad = i % 2 === 0 ? 0.16 : 0.065;
    const a = (i * Math.PI) / 6;
    const sx = Math.cos(a) * rad;
    const sy = Math.sin(a) * rad;
    if (i === 0) miniStarShape.moveTo(sx, sy);
    else miniStarShape.lineTo(sx, sy);
  }
  miniStarShape.closePath();
  const miniStarGeo = new THREE.ExtrudeGeometry(miniStarShape, {
    depth: 0.025,
    bevelEnabled: false,
  });
  miniStarGeo.center();
  const miniStarMat = new THREE.MeshStandardMaterial({
    color: themeVariant === "aurora" ? 0xe0f2fe : 0xfff0c2,
    emissive: themeVariant === "aurora" ? 0x38bdf8 : 0xc69232,
    emissiveIntensity: 0.62,
    roughness: 0.2,
    metalness: 0.75,
  });
  disposables.push(miniStarGeo, miniStarMat);

  for (let i = 0; i < 8; i++) {
    const u = 0.34 + (i / 8) * 0.52;
    const angle = i * 2.4 + 0.3;
    const r = Math.pow(1 - u, 0.9) * 3.08;
    const st = new THREE.Mesh(miniStarGeo, miniStarMat);
    st.position.set(
      Math.cos(angle) * r,
      treeBottom + u * treeHeight,
      Math.sin(angle) * r
    );
    group.add(st);
    spinningStars.push({ mesh: st, phase: i * 0.9 });
  }

  // 6. 6 Wrapped Luxury Gift Boxes Around the Tree Base (positioned clear of the 2 Peace Apples)
  const giftSpecs: {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    rotY: number;
    boxCol: number;
    ribCol: number;
  }[] = [
    { x: -0.92, z: 2.38, w: 0.72, h: 0.56, d: 0.72, rotY: 0.35, boxCol: 0x8f1530, ribCol: 0xf3d485 },
    { x: 0.98, z: 2.42, w: 0.64, h: 0.68, d: 0.62, rotY: -0.28, boxCol: 0x162b4d, ribCol: 0xf5d78c },
    { x: 2.75, z: -0.45, w: 0.78, h: 0.52, d: 0.68, rotY: 0.55, boxCol: 0x134e3a, ribCol: 0xf2cf7e },
    { x: -2.68, z: 0.12, w: 0.68, h: 0.62, d: 0.68, rotY: -0.48, boxCol: 0xf3e8d2, ribCol: 0xc81e3a },
    { x: 1.48, z: -2.28, w: 0.74, h: 0.58, d: 0.7, rotY: 0.22, boxCol: 0xc9963a, ribCol: 0x9f1239 },
    { x: -1.42, z: -2.18, w: 0.66, h: 0.52, d: 0.66, rotY: -0.62, boxCol: 0x6b1429, ribCol: 0xf5d78c },
  ];

  const bowLoopGeo = new THREE.TorusGeometry(0.11, 0.028, 8, 20);
  disposables.push(bowLoopGeo);

  const giftHitMeshes: THREE.Mesh[] = [];
  const giftHandles: {
    group: THREE.Group;
    lidGroup: THREE.Group;
    baseY: number;
    bounce: number;
    opened: boolean;
  }[] = [];

  giftSpecs.forEach((g, idx) => {
    const giftGroup = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(g.w, g.h, g.d);
    const lidGeo = new THREE.BoxGeometry(g.w + 0.05, 0.11, g.d + 0.05);
    const rib1Geo = new THREE.BoxGeometry(g.w + 0.065, g.h + 0.03, 0.095);
    const rib2Geo = new THREE.BoxGeometry(0.095, g.h + 0.03, g.d + 0.065);
    const hitGeo = new THREE.BoxGeometry(g.w + 0.22, g.h + 0.36, g.d + 0.22);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: g.boxCol,
      emissive: g.boxCol,
      emissiveIntensity: 0.16,
      roughness: 0.36,
      metalness: 0.15,
    });
    const ribMat = new THREE.MeshStandardMaterial({
      color: g.ribCol,
      emissive: g.ribCol,
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.72,
    });
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    disposables.push(bodyGeo, lidGeo, rib1Geo, rib2Geo, hitGeo, bodyMat, ribMat, hitMat);

    const body = new THREE.Mesh(bodyGeo, bodyMat);
    const rib1 = new THREE.Mesh(rib1Geo, ribMat);
    const rib2 = new THREE.Mesh(rib2Geo, ribMat);

    // Separate lid group so clicking pops the lid joyfully open!
    const lidGroup = new THREE.Group();
    const lid = new THREE.Mesh(lidGeo, bodyMat);
    const bow1 = new THREE.Mesh(bowLoopGeo, ribMat);
    bow1.position.set(-0.08, 0.12, 0);
    bow1.rotation.set(0.3, 0.25, 0.45);
    const bow2 = new THREE.Mesh(bowLoopGeo, ribMat);
    bow2.position.set(0.08, 0.12, 0);
    bow2.rotation.set(0.3, -0.25, -0.45);
    lidGroup.add(lid, bow1, bow2);
    lidGroup.position.y = g.h * 0.5 - 0.02;

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.userData.giftIndex = idx;
    giftHitMeshes.push(hitMesh);

    giftGroup.add(body, rib1, rib2, lidGroup, hitMesh);
    const baseY = treeBottom + g.h * 0.5 - 0.16;
    giftGroup.position.set(g.x, baseY, g.z);
    giftGroup.rotation.y = g.rotY;
    group.add(giftGroup);

    giftHandles.push({
      group: giftGroup,
      lidGroup,
      baseY,
      bounce: 0,
      opened: false,
    });
  });

  const popGift = (index: number): THREE.Vector3 | null => {
    const gh = giftHandles[index];
    if (!gh) return null;
    gh.bounce = 1.0;
    gh.opened = !gh.opened;
    const pos = new THREE.Vector3();
    gh.group.getWorldPosition(pos);
    pos.y += 0.35;
    return pos;
  };

  const update = (elapsed: number, dt: number) => {
    for (const b of swayingBells) {
      b.mesh.rotation.z = b.baseRotZ + Math.sin(elapsed * 1.9 + b.phase) * 0.09;
    }
    for (const s of spinningStars) {
      s.mesh.rotation.y = elapsed * 1.15 + s.phase;
    }
    for (const gh of giftHandles) {
      gh.bounce = Math.max(0, gh.bounce - dt * 2.8);
      const hop = Math.sin(gh.bounce * Math.PI) * 0.24;
      gh.group.position.y = gh.baseY + hop;
      const targetLidTilt = gh.opened ? -0.42 : 0;
      const targetLidY =
        (gh.group.children[0] as THREE.Mesh).geometry.boundingBox
          ? 0.32
          : gh.lidGroup.position.y;
      void targetLidY;
      gh.lidGroup.rotation.x += (targetLidTilt - gh.lidGroup.rotation.x) * Math.min(1, dt * 10);
      gh.lidGroup.rotation.z += ((gh.opened ? 0.18 : 0) - gh.lidGroup.rotation.z) * Math.min(1, dt * 10);
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, giftHitMeshes, popGift, update, dispose };
}

function createStarTopperMesh(hexColor: number): THREE.Group {
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  const points = 8;
  for (let i = 0; i < points * 2; i++) {
    const isOuter = i % 2 === 0;
    const isMainAxis = i % 4 === 0;
    const r = isOuter ? (isMainAxis ? 0.44 : 0.28) : 0.11;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  starGeo.center();

  const starMesh = new THREE.Mesh(
    starGeo,
    new THREE.MeshBasicMaterial({ color: hexColor })
  );
  group.add(starMesh);

  const coreMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  group.add(coreMesh);

  const ringMat = new THREE.MeshBasicMaterial({
    color: hexColor,
    transparent: true,
    opacity: 0.42,
  });
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.008, 10, 64),
    ringMat
  );
  ring1.rotation.x = Math.PI * 0.38;
  ring1.name = "ring1";
  group.add(ring1);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.66, 0.006, 10, 64),
    ringMat
  );
  ring2.rotation.y = Math.PI * 0.42;
  ring2.rotation.x = -Math.PI * 0.25;
  ring2.name = "ring2";
  group.add(ring2);

  return group;
}

let crunchAudioCtx: AudioContext | null = null;

function playAppleCrunchSound(biteStage: number) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!crunchAudioCtx) {
      crunchAudioCtx = new AudioCtx();
    }
    const ctx = crunchAudioCtx;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const now = ctx.currentTime;

    // Synthesize a crisp 2-stage juicy apple bite ("咔嚓!")
    const triggerCrunchBurst = (offset: number, dur: number, freq: number, vol: number) => {
      const sampleCount = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        const env = Math.pow(1 - i / sampleCount, 1.8);
        // Add micro-crackle grain for crisp apple cell snap
        const crackle = Math.random() < 0.18 ? 1.8 : 0.7;
        data[i] = (Math.random() * 2 - 1) * env * crackle;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(freq, now + offset);
      bp.Q.setValueAtTime(1.6, now + offset);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(vol, now + offset + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now + offset);
    };

    const pitchShift = 1 + (biteStage - 1) * 0.08;
    triggerCrunchBurst(0, 0.085, 2500 * pitchShift, 0.42);
    triggerCrunchBurst(0.012, 0.095, 760 * pitchShift, 0.3);
    triggerCrunchBurst(0.048, 0.065, 3200 * pitchShift, 0.24);

    // Magical sparkle bell arpeggio when finishing the last bite
    if (biteStage >= 4) {
      const chimeNotes = [1046.5, 1318.5, 1567.98, 2093.0];
      chimeNotes.forEach((f, idx) => {
        const t = now + 0.1 + idx * 0.075;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.08, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.6);
      });
    }
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

function buildBittenAppleGeometry(biteStage: number): THREE.BufferGeometry {
  const uSeg = 48;
  const vSeg = 30;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const skinColor = new THREE.Color(0xc81e3a);
  const skinEdgeColor = new THREE.Color(0xe86b7a);
  const fleshColor = new THREE.Color(0xfff1cc);
  const tmpColor = new THREE.Color();

  // Bite spheres carved into the apple cheeks as bites progress
  const bites: { cx: number; cy: number; cz: number; r: number }[] = [];
  if (biteStage >= 1) {
    bites.push({ cx: 0.34, cy: 0.02, cz: 0.16, r: biteStage >= 3 ? 0.33 : 0.27 });
  }
  if (biteStage >= 2) {
    bites.push({ cx: -0.34, cy: -0.02, cz: 0.14, r: biteStage >= 3 ? 0.33 : 0.28 });
  }
  if (biteStage >= 3) {
    bites.push({ cx: 0.0, cy: 0.0, cz: -0.34, r: 0.32 });
    bites.push({ cx: 0.0, cy: 0.0, cz: 0.35, r: 0.31 });
  }

  for (let iv = 0; iv <= vSeg; iv++) {
    const v = iv / vSeg;
    const t = v * Math.PI; // 0 (bottom) -> PI (top)
    const baseR = Math.sin(t) * (0.34 + 0.065 * Math.sin(t * 2 - 0.35));
    const dimple = Math.pow(Math.cos(t), 4) * 0.095;
    const baseY = -Math.cos(t) * 0.34 + (t < Math.PI / 2 ? dimple : -dimple);

    for (let iu = 0; iu <= uSeg; iu++) {
      const u = (iu / uSeg) * Math.PI * 2;
      let x = Math.cos(u) * baseR;
      let y = baseY;
      let z = Math.sin(u) * baseR;

      let bittenAmount = 0;

      for (const b of bites) {
        const dx = x - b.cx;
        const dy = y - b.cy;
        const dz = z - b.cz;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < b.r) {
          const depth = (b.r - dist) / b.r;
          // Carve inward cleanly toward the apple core waist
          const radialLen = Math.max(0.001, Math.sqrt(x * x + z * z));
          const targetR = Math.max(0.095, radialLen - depth * 0.27);
          const ratio = targetR / radialLen;
          x *= ratio;
          z *= ratio;
          bittenAmount = Math.max(bittenAmount, Math.min(1, depth * 3.4));
        }
      }

      positions.push(x, y, z);

      if (bittenAmount > 0.18) {
        tmpColor.copy(skinEdgeColor).lerp(fleshColor, Math.min(1, (bittenAmount - 0.18) * 2.2));
      } else if (bittenAmount > 0.01) {
        tmpColor.copy(skinColor).lerp(skinEdgeColor, bittenAmount * 4.5);
      } else {
        // Subtle natural shading gradient on ruby skin
        const topLight = 0.85 + Math.sin(t) * 0.15;
        tmpColor.copy(skinColor).multiplyScalar(topLight);
      }
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  for (let iv = 0; iv < vSeg; iv++) {
    for (let iu = 0; iu < uSeg; iu++) {
      const a = iv * (uSeg + 1) + iu;
      const b = a + uSeg + 1;
      indices.push(a, a + 1, b);
      indices.push(b, a + 1, b + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

interface InteractiveAppleHandle {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  setStage: (stage: number) => void;
  dispose: () => void;
}

function createPeaceAppleMesh(): InteractiveAppleHandle {
  const group = new THREE.Group();

  // Pre-build 4 bite stages (0: whole, 1: 1 bite, 2: 2 bites, 3: core) for instant zero-stutter biting
  const stageGeos = [
    buildBittenAppleGeometry(0),
    buildBittenAppleGeometry(1),
    buildBittenAppleGeometry(2),
    buildBittenAppleGeometry(3),
  ];

  const appleMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    emissive: 0x520a18,
    emissiveIntensity: 0.48,
    roughness: 0.24,
    metalness: 0.12,
  });
  const appleBody = new THREE.Mesh(stageGeos[0], appleMat);
  appleBody.name = "appleBody";
  group.add(appleBody);

  // Two cute glossy apple seeds peeking out at the core stage (stage 3)
  const seedGroup = new THREE.Group();
  const seedGeo = new THREE.SphereGeometry(0.026, 10, 10);
  seedGeo.scale(0.65, 1.35, 0.5);
  const seedMat = new THREE.MeshStandardMaterial({
    color: 0x3b1e10,
    roughness: 0.3,
  });
  const seed1 = new THREE.Mesh(seedGeo, seedMat);
  seed1.position.set(0.085, 0.02, 0.055);
  seed1.rotation.z = -0.3;
  const seed2 = new THREE.Mesh(seedGeo, seedMat);
  seed2.position.set(-0.082, -0.03, 0.06);
  seed2.rotation.z = 0.28;
  seedGroup.add(seed1, seed2);
  seedGroup.visible = false;
  group.add(seedGroup);

  // Delicate golden stem
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.24, 0),
    new THREE.Vector3(0.025, 0.36, 0.01),
    new THREE.Vector3(0.06, 0.44, 0.02),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 10, 0.014, 8, false);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5d487,
    emissive: 0x996d22,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.75,
  });
  group.add(new THREE.Mesh(stemGeo, goldMat));

  // Sculpted golden leaf
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.11, 0.11, 0.22, 0.05);
  leafShape.quadraticCurveTo(0.11, -0.05, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 12);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xf7dc94,
    emissive: 0x8f6620,
    emissiveIntensity: 0.6,
    roughness: 0.3,
    metalness: 0.7,
    side: THREE.DoubleSide,
  });
  const leafMesh = new THREE.Mesh(leafGeo, leafMat);
  leafMesh.position.set(0.02, 0.34, 0.01);
  leafMesh.rotation.set(0.25, 0.3, 0.35);
  group.add(leafMesh);

  // Subtle champagne halo ring floating around the peace apple
  const haloGeo = new THREE.TorusGeometry(0.46, 0.007, 8, 48);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffe29a,
    transparent: true,
    opacity: 0.42,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.rotation.x = Math.PI * 0.46;
  halo.position.y = -0.04;
  halo.name = "appleHalo";
  group.add(halo);

  // Forgiving invisible hit sphere for effortless tapping/clicking on the 3D apple
  const hitGeo = new THREE.SphereGeometry(0.62, 12, 12);
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  group.add(hitMesh);

  const setStage = (stage: number) => {
    const clamped = Math.max(0, Math.min(3, stage));
    appleBody.geometry = stageGeos[clamped];
    appleMat.emissiveIntensity = clamped === 0 ? 0.48 : clamped === 3 ? 0.22 : 0.34;
    seedGroup.visible = clamped === 3;
    group.visible = stage < 4;
  };

  const dispose = () => {
    stageGeos.forEach((g) => g.dispose());
    appleMat.dispose();
    seedGeo.dispose();
    seedMat.dispose();
    stemGeo.dispose();
    goldMat.dispose();
    leafGeo.dispose();
    leafMat.dispose();
    haloGeo.dispose();
    haloMat.dispose();
    hitGeo.dispose();
    hitMat.dispose();
  };

  return { group, hitMesh, setStage, dispose };
}

function BittenAppleSvg({
  stage = 0,
  className = "h-5 w-5",
}: {
  stage?: number;
  className?: string;
}) {
  if (stage >= 4) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <mask id={`apple-bite-mask-${stage}`}>
          <rect width="24" height="24" fill="white" />
          {stage >= 1 && <circle cx="19.5" cy="12.5" r="4.8" fill="black" />}
          {stage >= 2 && <circle cx="4.5" cy="13" r="4.8" fill="black" />}
          {stage >= 3 && (
            <>
              <circle cx="18.2" cy="13.2" r="5.6" fill="black" />
              <circle cx="5.8" cy="13.2" r="5.6" fill="black" />
            </>
          )}
        </mask>
      </defs>
      {/* Golden leaf */}
      <path
        d="M12.7 5.2c.6-1.4 1.9-2.4 3.4-2.5.1 1.4-.5 2.7-1.6 3.5-.8.6-1.9.9-2.9.8-.1-1 .3-1.4 1.1-1.8z"
        fill="#f5d487"
      />
      {/* Creamy inner flesh visible when bitten */}
      {stage >= 1 && (
        <path
          d="M16.4 8.2c-1.6 0-2.6.9-3.7.9-1.1 0-2.3-.9-3.8-.9-2.5 0-4.4 2.1-4.4 5.2 0 3.2 2.2 7 4.6 7 1.1 0 1.7-.6 2.9-.6 1.2 0 1.8.6 2.9.6 2.4 0 4.6-3.7 4.6-7 0-3-1.9-5.2-3.1-5.2z"
          fill="#fff1cc"
          mask={`url(#apple-bite-mask-${Math.min(stage, 3)})`}
        />
      )}
      {/* Glossy ruby skin */}
      <path
        d="M16.8 7.5c-1.8 0-2.9 1-4.1 1-1.2 0-2.5-1-4.2-1C5.6 7.5 3.5 9.9 3.5 13.4c0 3.7 2.5 8 5.2 8 1.2 0 1.9-.7 3.3-.7 1.3 0 2 .7 3.3.7 2.7 0 5.2-4.2 5.2-8 0-3.4-2.1-5.9-3.7-5.9z"
        fill="currentColor"
        mask={`url(#apple-bite-mask-${stage})`}
      />
      {stage === 3 && (
        <>
          <ellipse cx="10.8" cy="13.5" rx="0.65" ry="1.15" fill="#4a2511" />
          <ellipse cx="13.2" cy="14" rx="0.65" ry="1.15" fill="#4a2511" />
        </>
      )}
    </svg>
  );
}

const BITE_REACTIONS = [
  "咔嚓~ 好脆好甜！",
  "一口平安，二口喜乐",
  "快吃完啦，只剩苹果核咯",
  "吃光平安果啦 · 岁岁平安 ✨",
];

interface BiteToast {
  id: number;
  text: string;
  xPct: number;
  yPct: number;
}

export function ChristmasEveTemplate({
  config,
  preview = false,
  onRequestMusicStart,
  replayToken = 0,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  const [lit, setLit] = useState(preview);
  const [letterOpen, setLetterOpen] = useState(false);
  const [envelopeUnsealed, setEnvelopeUnsealed] = useState(false);
  const [flapFlipping, setFlapFlipping] = useState(false);
  const [biteStage, setBiteStage] = useState(0);
  const [activeToast, setActiveToast] = useState<BiteToast | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const biteStageRef = useRef(0);
  const biteActionRef = useRef<
    ((target?: "main" | "mini", screenX?: number, screenY?: number) => void) | null
  >(null);
  const triggerBurstRef = useRef<((ndcX: number, ndcY: number) => void) | null>(
    null
  );
  const igniteWaveRef = useRef({
    progress: preview ? 1 : 0,
    target: preview ? 1 : 0,
  });

  const theme = THEMES[config.themeVariant || "champagne"] || THEMES.champagne;

  useEffect(() => {
    igniteWaveRef.current.target = lit ? 1 : 0;
  }, [lit]);

  useEffect(() => {
    if (replayToken > 0 && !preview) {
      setLit(false);
      setLetterOpen(false);
      setEnvelopeUnsealed(false);
      setFlapFlipping(false);
      setBiteStage(0);
      biteStageRef.current = 0;
      setActiveToast(null);
      igniteWaveRef.current = { progress: 0, target: 0 };
    }
  }, [replayToken, preview]);

  const paragraphs = useMemo(
    () =>
      (
        config.letterBody ||
        "又是一年平安夜，把一整棵会发光的星尘圣诞树装进今晚送给你。\n愿落下的每一片雪花，都替我捎去最温柔的好运。\n平安喜乐，不止今夜。"
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.letterBody]
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let w = host.clientWidth || 390;
    let h = host.clientHeight || 760;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 120);

    const updateCameraFrame = () => {
      const aspect = w / Math.max(1, h);
      const isPortrait = aspect < 0.85;
      camera.fov = isPortrait ? 44 : 38;
      camera.aspect = aspect;
      // Generous cinema framing so full tree + topper + gift boxes + bottom text all breathe cleanly
      camera.position.set(0, 1.15, isPortrait ? 18.2 : 16.8);
      camera.lookAt(0, -0.38, 0);
      camera.updateProjectionMatrix();
    };
    updateCameraFrame();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    // Subtle cinema Bloom (high threshold = only ornaments, ribbon highlights & star topper bloom!)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    try {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        theme.bloomStrength,
        0.52,
        0.58
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
      bloomPass = null;
    }

    const discTex = createSoftDiscTexture();

    // 1. Filmic Velvet Night Sky Backdrop
    const skyUniforms = {
      uTop: { value: new THREE.Color(theme.skyTop) },
      uMid: { value: new THREE.Color(theme.skyMid) },
      uBottom: { value: new THREE.Color(theme.skyBottom) },
      uNebula: { value: new THREE.Color(theme.nebula) },
      uTime: { value: 0 },
      uIgnite: { value: preview ? 1 : 0 },
    };
    const skyMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        depthWrite: false,
        depthTest: false,
      })
    );
    skyMesh.frustumCulled = false;
    skyMesh.renderOrder = -10;
    scene.add(skyMesh);

    // Master rotating world root elevated slightly so gift boxes & apples sit cleanly above bottom title
    const worldGroup = new THREE.Group();
    worldGroup.position.y = 0.62;
    scene.add(worldGroup);

    // 2. Distant Crisp Starfield Dome (soft circular stars)
    const starCount = preview ? 600 : 1100;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const starPalette = [
      new THREE.Color("#ffffff"),
      new THREE.Color("#ffe9b8"),
      new THREE.Color("#bae6fd"),
    ];
    for (let i = 0; i < starCount; i++) {
      const r = 24 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.9 - 4.0;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const c = starPalette[i % starPalette.length];
      starCol[i * 3] = c.r;
      starCol[i * 3 + 1] = c.g;
      starCol[i * 3 + 2] = c.b;
    }
    const bgStarsGeo = new THREE.BufferGeometry();
    bgStarsGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    bgStarsGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
    const bgStarsMat = new THREE.PointsMaterial({
      size: 0.16,
      map: discTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bgStars = new THREE.Points(bgStarsGeo, bgStarsMat);
    scene.add(bgStars);

    // 3. Sculpted Tiered Pine Christmas Tree + Liquid-Gold Ribbons + Jewel Ornaments + Reflection Floor
    const foliageCount = preview ? 7200 : 11500;
    const ribbonCount = preview ? 1800 : 2800;
    const ornamentCount = 128;
    const floorCount = preview ? 1800 : 2800;
    const totalPts = foliageCount + ribbonCount + ornamentCount + floorCount;

    const positions = new Float32Array(totalPts * 3);
    const colors = new Float32Array(totalPts * 3);
    const sizes = new Float32Array(totalPts);
    const phases = new Float32Array(totalPts);
    const kinds = new Float32Array(totalPts);
    const heights = new Float32Array(totalPts);

    const colDark = new THREE.Color(theme.foliageDark);
    const colLight = new THREE.Color(theme.foliageLight);
    const colTip = new THREE.Color(theme.foliageTip);
    const colRibbonA = new THREE.Color(theme.ribbonA);
    const colRibbonB = new THREE.Color(theme.ribbonB);
    const ornamentCols = theme.ornaments.map((hex) => new THREE.Color(hex));
    const tmpCol = new THREE.Color();

    const treeBottom = -3.65;
    const treeHeight = 7.4;
    let ptr = 0;

    // 3a. Tiered pine boughs with rich deep-emerald/amber depth + gold tips
    for (let i = 0; i < foliageCount; i++) {
      const u = 1 - Math.pow(Math.random(), 0.78);
      const yBase = treeBottom + u * treeHeight;
      const angle = Math.random() * Math.PI * 2;

      const coneR = Math.pow(1 - u, 0.9) * 2.95;
      const tierFrac = ((1 - u) * 7.5) % 1;
      const tierFlare = 0.72 + 0.36 * Math.pow(tierFrac, 0.7);
      const branchLobe = 0.86 + 0.18 * Math.cos(angle * 6.0 + u * 8.5);
      const isInner = Math.random() < 0.32;
      const radialFill = isInner
        ? 0.18 + Math.random() * 0.56
        : 0.78 + Math.pow(Math.random(), 0.5) * 0.24;

      const r = coneR * tierFlare * branchLobe * radialFill;
      const droop = isInner ? 0 : -Math.pow(radialFill, 2.0) * 0.22 * (1 - u * 0.55);

      positions[ptr * 3] = Math.cos(angle) * r;
      positions[ptr * 3 + 1] = yBase + droop + (Math.random() - 0.5) * 0.1;
      positions[ptr * 3 + 2] = Math.sin(angle) * r;

      if (isInner) {
        // Rich dark emerald / shadow interior creates 3D sculptural depth
        tmpCol.copy(colDark).lerp(colLight, 0.32 + u * 0.2);
      } else {
        const edgeGlow = Math.pow(radialFill, 1.8);
        tmpCol.copy(colDark).lerp(colLight, 0.45 + edgeGlow * 0.55);
        if (Math.random() < 0.28) tmpCol.lerp(colTip, 0.55);
      }
      colors[ptr * 3] = tmpCol.r;
      colors[ptr * 3 + 1] = tmpCol.g;
      colors[ptr * 3 + 2] = tmpCol.b;

      sizes[ptr] = isInner ? 0.7 + Math.random() * 0.65 : 0.75 + Math.random() * 1.1;
      phases[ptr] = Math.random() * Math.PI * 2;
      kinds[ptr] = 0.0;
      heights[ptr] = u;
      ptr++;
    }

    // 3b. Dual silky liquid-gold spiral ribbons
    for (let i = 0; i < ribbonCount; i++) {
      const strand = i % 2;
      const u = i / ribbonCount;
      const turns = 5.2;
      const baseAngle = u * Math.PI * 2 * turns + strand * Math.PI;
      const coneR = Math.pow(1 - u, 0.88) * 3.16 + 0.08;
      const ang = baseAngle + (Math.random() - 0.5) * 0.13;
      const r = coneR + (Math.random() - 0.5) * 0.11;

      positions[ptr * 3] = Math.cos(ang) * r;
      positions[ptr * 3 + 1] = treeBottom + u * treeHeight + (Math.random() - 0.5) * 0.09;
      positions[ptr * 3 + 2] = Math.sin(ang) * r;

      tmpCol
        .copy(strand === 0 ? colRibbonA : colRibbonB)
        .lerp(colTip, Math.random() * 0.35);
      colors[ptr * 3] = tmpCol.r;
      colors[ptr * 3 + 1] = tmpCol.g;
      colors[ptr * 3 + 2] = tmpCol.b;

      sizes[ptr] = 1.05 + Math.random() * 1.25;
      phases[ptr] = u * 6.0 + strand * 2.5;
      kinds[ptr] = 1.0;
      heights[ptr] = u;
      ptr++;
    }

    // 3c. Saturated Gemstone Ornaments (Ruby / Champagne Gold / Warm Pearl)
    for (let i = 0; i < ornamentCount; i++) {
      const u = 0.06 + (i / ornamentCount) * 0.86;
      const goldenAngle = i * 2.3999632;
      const coneR = Math.pow(1 - u, 0.9) * 3.02;
      const tierFrac = ((1 - u) * 7.5) % 1;
      const tierFlare = 0.78 + 0.32 * Math.pow(tierFrac, 0.7);
      const r = coneR * tierFlare * (0.95 + Math.random() * 0.1);

      positions[ptr * 3] = Math.cos(goldenAngle) * r;
      positions[ptr * 3 + 1] = treeBottom + u * treeHeight;
      positions[ptr * 3 + 2] = Math.sin(goldenAngle) * r;

      const c = ornamentCols[i % ornamentCols.length];
      colors[ptr * 3] = c.r;
      colors[ptr * 3 + 1] = c.g;
      colors[ptr * 3 + 2] = c.b;

      sizes[ptr] = 2.8 + Math.random() * 2.4;
      phases[ptr] = Math.random() * Math.PI * 2;
      kinds[ptr] = 2.0;
      heights[ptr] = u;
      ptr++;
    }

    // 3d. Concentric Starlight Reflection Rings on the floor
    for (let i = 0; i < floorCount; i++) {
      const ringBias = Math.random();
      const radius = 0.7 + Math.pow(ringBias, 0.78) * 5.8;
      const angle = Math.random() * Math.PI * 2;
      const ripple = Math.sin(radius * 2.8) * 0.05;

      positions[ptr * 3] = Math.cos(angle) * radius;
      positions[ptr * 3 + 1] = treeBottom - 0.18 + ripple;
      positions[ptr * 3 + 2] = Math.sin(angle) * radius;

      const fade = 1 - radius / 6.6;
      tmpCol.copy(colLight).lerp(colTip, fade * 0.45);
      colors[ptr * 3] = tmpCol.r * (0.35 + fade * 0.65);
      colors[ptr * 3 + 1] = tmpCol.g * (0.35 + fade * 0.65);
      colors[ptr * 3 + 2] = tmpCol.b * (0.35 + fade * 0.65);

      sizes[ptr] = 0.7 + fade * 1.2 + Math.random() * 0.5;
      phases[ptr] = radius * 0.8 + angle;
      kinds[ptr] = 3.0;
      heights[ptr] = 0.02;
      ptr++;
    }

    const treeGeo = new THREE.BufferGeometry();
    treeGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    treeGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    treeGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    treeGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    treeGeo.setAttribute("aKind", new THREE.BufferAttribute(kinds, 1));
    treeGeo.setAttribute("aHeightNorm", new THREE.BufferAttribute(heights, 1));

    const treeUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uIgnite: { value: preview ? 1 : 0 },
      uWaveY: { value: treeBottom - 1.0 },
    };

    const treeMat = new THREE.ShaderMaterial({
      uniforms: treeUniforms,
      vertexShader: TREE_VERTEX_SHADER,
      fragmentShader: TREE_FRAGMENT_SHADER,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    worldGroup.add(new THREE.Points(treeGeo, treeMat));

    // 4. Sculpted 3D Bethlehem Star Topper
    const topper = createStarTopperMesh(theme.starHex);
    topper.position.set(0, treeBottom + treeHeight + 0.38, 0);
    worldGroup.add(topper);

    // 4b. Warm Studio Lighting + Sculpted 3D Luxury Decorations + Ruby-Gold 平安果
    const appleAmb = new THREE.AmbientLight(0xffe8c2, 0.95);
    scene.add(appleAmb);
    const keyDir = new THREE.DirectionalLight(0xfff1d6, 1.55);
    keyDir.position.set(4.5, 7.5, 8.2);
    scene.add(keyDir);
    const rimDir = new THREE.DirectionalLight(0x93c5fd, 0.72);
    rimDir.position.set(-6.0, 3.8, -5.5);
    scene.add(rimDir);
    const appleKey = new THREE.PointLight(0xffcf7a, 4.4, 18, 1.45);
    appleKey.position.set(2.8, 0.4, 5.4);
    scene.add(appleKey);
    const appleRim = new THREE.PointLight(0xff5e7e, 2.5, 14, 1.55);
    appleRim.position.set(-3.4, -1.0, 4.0);
    scene.add(appleRim);

    const luxuryDecor = createLuxuryDecorations(
      treeBottom,
      treeHeight,
      config.themeVariant || "champagne"
    );
    worldGroup.add(luxuryDecor.group);

    const peaceAppleMain = createPeaceAppleMesh();
    peaceAppleMain.group.position.set(2.35, treeBottom + 0.34, 1.45);
    peaceAppleMain.group.scale.setScalar(1.26);
    worldGroup.add(peaceAppleMain.group);

    const peaceAppleMini = createPeaceAppleMesh();
    peaceAppleMini.group.position.set(-2.15, treeBottom + 0.24, 1.85);
    peaceAppleMini.group.scale.setScalar(0.92);
    worldGroup.add(peaceAppleMini.group);

    const appleAnim = {
      mainBounce: 0,
      miniBounce: 0,
      regrowTimer: 0,
      regrowScale: 1,
    };

    // 5. Volumetric Snowfall & Warm Rising Gold Embers
    const snowTotal = preview ? 520 : 950;
    const sPos = new Float32Array(snowTotal * 3);
    const sSize = new Float32Array(snowTotal);
    const sSpeed = new Float32Array(snowTotal);
    const sPhase = new Float32Array(snowTotal);
    const sEmber = new Float32Array(snowTotal);

    for (let i = 0; i < snowTotal; i++) {
      const isEmber = i < snowTotal * 0.16;
      const spread = isEmber ? 7.0 : 18.0;
      sPos[i * 3] = (Math.random() - 0.5) * spread;
      sPos[i * 3 + 1] = (Math.random() - 0.5) * 16.0;
      sPos[i * 3 + 2] = (Math.random() - 0.5) * spread;
      const isBokeh = !isEmber && Math.random() < 0.09;
      sSize[i] = isEmber
        ? 1.4 + Math.random() * 1.4
        : isBokeh
          ? 3.4 + Math.random() * 2.8
          : 1.0 + Math.random() * 1.5;
      sSpeed[i] = isEmber ? 0.5 + Math.random() * 0.65 : 0.38 + Math.random() * 0.7;
      sPhase[i] = Math.random() * Math.PI * 2;
      sEmber[i] = isEmber ? 1.0 : 0.0;
    }

    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
    snowGeo.setAttribute("aSize", new THREE.BufferAttribute(sSize, 1));
    snowGeo.setAttribute("aSpeed", new THREE.BufferAttribute(sSpeed, 1));
    snowGeo.setAttribute("aPhase", new THREE.BufferAttribute(sPhase, 1));
    snowGeo.setAttribute("aIsEmber", new THREE.BufferAttribute(sEmber, 1));

    const snowUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uSpeedBoost: { value: preview ? 1.0 : 0.72 },
      uEmberColor: { value: new THREE.Color(theme.foliageTip) },
    };
    const snowMat = new THREE.ShaderMaterial({
      uniforms: snowUniforms,
      vertexShader: SNOW_VERTEX_SHADER,
      fragmentShader: SNOW_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(snowGeo, snowMat));

    // 6. Interactive 3D Wish Starburst Pool (soft circular sparks)
    const maxBurst = 320;
    const burstPos = new Float32Array(maxBurst * 3);
    const burstVel = new Float32Array(maxBurst * 3);
    const burstLife = new Float32Array(maxBurst);
    const burstCol = new Float32Array(maxBurst * 3);
    burstLife.fill(0);

    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute("position", new THREE.BufferAttribute(burstPos, 3));
    burstGeo.setAttribute("color", new THREE.BufferAttribute(burstCol, 3));
    const burstMat = new THREE.PointsMaterial({
      size: 0.32,
      map: discTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(burstGeo, burstMat));

    const crumbPalette = [
      new THREE.Color("#fff1cc"),
      new THREE.Color("#ffe599"),
      new THREE.Color("#e11d48"),
      new THREE.Color("#fbbf24"),
    ];

    let burstCursor = 0;
    const spawnBurst = (
      origin: THREE.Vector3,
      count = 80,
      palette = ornamentCols
    ) => {
      for (let i = 0; i < count; i++) {
        const idx = (burstCursor + i) % maxBurst;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 1.1 + Math.random() * 2.5;
        burstPos[idx * 3] = origin.x;
        burstPos[idx * 3 + 1] = origin.y;
        burstPos[idx * 3 + 2] = origin.z;
        burstVel[idx * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        burstVel[idx * 3 + 1] = Math.cos(phi) * speed * 0.9 + 0.65;
        burstVel[idx * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
        burstLife[idx] = 1.0;
        const c = palette[idx % palette.length];
        burstCol[idx * 3] = c.r;
        burstCol[idx * 3 + 1] = c.g;
        burstCol[idx * 3 + 2] = c.b;
      }
      burstCursor = (burstCursor + count) % maxBurst;
    };

    const raycaster = new THREE.Raycaster();
    const clickPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hitPoint = new THREE.Vector3();
    const appleWorldPos = new THREE.Vector3();
    const projectedPos = new THREE.Vector3();

    const pushToast = (text: string, xPct: number, yPct: number) => {
      const id = Date.now() + Math.random();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setActiveToast({
        id,
        text,
        xPct: Math.max(22, Math.min(78, xPct)),
        yPct: Math.max(20, Math.min(68, yPct)),
      });
      toastTimerRef.current = window.setTimeout(() => {
        setActiveToast((curr) => (curr && curr.id === id ? null : curr));
      }, 2100);
    };

    const performAppleBite = (
      target: "main" | "mini" = "main",
      screenX?: number,
      screenY?: number
    ) => {
      const current = biteStageRef.current;
      // If already finished eating, regrow a fresh Peace Apple immediately
      if (current >= 4) {
        biteStageRef.current = 0;
        setBiteStage(0);
        peaceAppleMain.setStage(0);
        peaceAppleMini.setStage(0);
        appleAnim.regrowTimer = 0;
        appleAnim.regrowScale = 0.05;
        appleAnim.mainBounce = 1.0;
        appleAnim.miniBounce = 0.8;
        peaceAppleMain.group.getWorldPosition(appleWorldPos);
        spawnBurst(appleWorldPos, 65, ornamentCols);
        pushToast("新摘了一颗红扑扑的平安果 ✨", 50, 62);
        return;
      }

      const next = current + 1;
      biteStageRef.current = next;
      setBiteStage(next);
      peaceAppleMain.setStage(next);
      peaceAppleMini.setStage(next);
      playAppleCrunchSound(next);

      const handle = target === "mini" ? peaceAppleMini : peaceAppleMain;
      handle.group.getWorldPosition(appleWorldPos);

      if (target === "mini") {
        appleAnim.miniBounce = 1.0;
        appleAnim.mainBounce = 0.55;
      } else {
        appleAnim.mainBounce = 1.0;
        appleAnim.miniBounce = 0.55;
      }

      // Splash juicy ivory & ruby crumb particles from the bitten apple
      spawnBurst(
        appleWorldPos,
        next >= 4 ? 130 : 62,
        next >= 4 ? ornamentCols : crumbPalette
      );

      // Position floating crunch text right above the bitten apple
      let xPct = 56;
      let yPct = 66;
      if (screenX !== undefined && screenY !== undefined) {
        const rect = renderer.domElement.getBoundingClientRect();
        xPct = ((screenX - rect.left) / Math.max(1, rect.width)) * 100;
        yPct = ((screenY - rect.top) / Math.max(1, rect.height)) * 100 - 6;
      } else {
        projectedPos.copy(appleWorldPos).project(camera);
        xPct = (projectedPos.x * 0.5 + 0.5) * 100;
        yPct = (-projectedPos.y * 0.5 + 0.5) * 100 - 8;
      }
      pushToast(BITE_REACTIONS[next - 1] || BITE_REACTIONS[3], xPct, yPct);

      if (next >= 4) {
        appleAnim.regrowTimer = 3.2;
      }
    };

    biteActionRef.current = performAppleBite;

    triggerBurstRef.current = (ndcX: number, ndcY: number) => {
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      if (raycaster.ray.intersectPlane(clickPlane, hitPoint)) {
        hitPoint.clampLength(0, 5.8);
        spawnBurst(hitPoint, 75);
      }
    };

    const drag = {
      down: false,
      moved: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      rotY: 0,
      velY: 0.0032,
      tiltX: 0.05,
    };

    const onPointerDown = (e: PointerEvent) => {
      drag.down = true;
      drag.moved = false;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!drag.down) {
        // Show pointer cursor when hovering over an interactive 3D Peace Apple or Gift Box
        const rect = renderer.domElement.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
        const interactables: THREE.Object3D[] = [...luxuryDecor.giftHitMeshes];
        if (biteStageRef.current < 4) {
          interactables.push(peaceAppleMain.hitMesh, peaceAppleMini.hitMesh);
        }
        const hovering = raycaster.intersectObjects(interactables, false).length > 0;
        renderer.domElement.style.cursor = hovering ? "pointer" : "grab";
        return;
      }
      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      if (
        Math.abs(e.clientX - drag.startX) > 6 ||
        Math.abs(e.clientY - drag.startY) > 6
      ) {
        drag.moved = true;
      }
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.velY = dx * 0.0065;
      drag.rotY += drag.velY;
      drag.tiltX = Math.max(-0.2, Math.min(0.28, drag.tiltX + dy * 0.002));
    };
    const onPointerUp = (e: PointerEvent) => {
      if (drag.down && !drag.moved) {
        const rect = renderer.domElement.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

        const appleHits =
          biteStageRef.current < 4
            ? raycaster.intersectObjects(
                [peaceAppleMain.hitMesh, peaceAppleMini.hitMesh],
                false
              )
            : [];

        if (appleHits.length > 0) {
          const hitMini = appleHits[0].object === peaceAppleMini.hitMesh;
          performAppleBite(hitMini ? "mini" : "main", e.clientX, e.clientY);
        } else {
          const giftHits = raycaster.intersectObjects(
            luxuryDecor.giftHitMeshes,
            false
          );
          if (giftHits.length > 0) {
            const giftIdx = Number(giftHits[0].object.userData.giftIndex ?? 0);
            const burstOrigin = luxuryDecor.popGift(giftIdx);
            if (burstOrigin) {
              spawnBurst(burstOrigin, 70, ornamentCols);
            }
            playGiftPopSound();
            const xPct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
            const yPct = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100 - 8;
            pushToast(
              GIFT_SURPRISES[giftIdx % GIFT_SURPRISES.length],
              xPct,
              yPct
            );
          } else {
            triggerBurstRef.current?.(ndcX, ndcY);
          }
        }
      }
      drag.down = false;
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const resize = () => {
      w = host.clientWidth || 390;
      h = host.clientHeight || 760;
      updateCameraFrame();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const clock = new THREE.Clock();
    let rafId = 0;
    let prevIgnite = preview ? 1 : 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      const iw = igniteWaveRef.current;
      if (iw.target > iw.progress) {
        iw.progress = Math.min(1, iw.progress + dt * 0.62);
      } else if (iw.target < iw.progress) {
        iw.progress = Math.max(0, iw.progress - dt * 1.4);
      }

      if (prevIgnite < 0.88 && iw.progress >= 0.88) {
        spawnBurst(new THREE.Vector3(0, treeBottom + treeHeight + 0.8, 0), 110);
      }
      prevIgnite = iw.progress;

      treeUniforms.uTime.value = elapsed;
      treeUniforms.uIgnite.value = iw.progress;
      treeUniforms.uWaveY.value =
        treeBottom - 0.8 + iw.progress * (treeHeight + 2.2);

      skyUniforms.uTime.value = elapsed;
      skyUniforms.uIgnite.value = iw.progress;

      snowUniforms.uTime.value = elapsed;
      snowUniforms.uSpeedBoost.value = 0.72 + iw.progress * 0.42;

      if (bloomPass) {
        bloomPass.strength = theme.bloomStrength * (0.45 + iw.progress * 0.6);
      }

      // Dramatic pre-ignite moonlight vs. full holiday illumination contrast
      const lightDim = 0.2 + 0.8 * iw.progress;
      appleAmb.intensity = 0.95 * lightDim;
      keyDir.intensity = 1.55 * lightDim;
      rimDir.intensity = 0.72 * (0.35 + 0.65 * iw.progress);
      appleKey.intensity = 4.4 * lightDim;
      appleRim.intensity = 2.5 * lightDim;

      if (!drag.down) {
        drag.velY = drag.velY * 0.94 + 0.0026 * 0.06;
        drag.rotY += drag.velY;
      }
      worldGroup.rotation.y = drag.rotY;
      worldGroup.rotation.x += (drag.tiltX - worldGroup.rotation.x) * 0.08;

      topper.rotation.y = -elapsed * 0.6;
      const topScale =
        (0.7 + iw.progress * 0.35) * (1 + Math.sin(elapsed * 2.8) * 0.045);
      topper.scale.setScalar(topScale);
      const r1 = topper.getObjectByName("ring1");
      const r2 = topper.getObjectByName("ring2");
      if (r1) r1.rotation.z = elapsed * 0.7;
      if (r2) r2.rotation.z = -elapsed * 0.52;

      luxuryDecor.update(elapsed, dt);

      // Gentle levitation, juicy bite squash-bounce & automatic regrow on the 3D 平安果
      if (appleAnim.regrowTimer > 0) {
        appleAnim.regrowTimer -= dt;
        if (appleAnim.regrowTimer <= 0 && biteStageRef.current >= 4) {
          biteStageRef.current = 0;
          setBiteStage(0);
          peaceAppleMain.setStage(0);
          peaceAppleMini.setStage(0);
          appleAnim.regrowScale = 0.05;
          appleAnim.mainBounce = 0.7;
          peaceAppleMain.group.getWorldPosition(appleWorldPos);
          spawnBurst(appleWorldPos, 45, ornamentCols);
        }
      }
      appleAnim.regrowScale += (1 - appleAnim.regrowScale) * Math.min(1, dt * 6);
      appleAnim.mainBounce = Math.max(0, appleAnim.mainBounce - dt * 3.2);
      appleAnim.miniBounce = Math.max(0, appleAnim.miniBounce - dt * 3.2);

      const mainSquash = 1 + Math.sin(appleAnim.mainBounce * Math.PI * 3) * 0.24 * appleAnim.mainBounce;
      const miniSquash = 1 + Math.sin(appleAnim.miniBounce * Math.PI * 3) * 0.24 * appleAnim.miniBounce;

      peaceAppleMain.group.rotation.y = elapsed * 0.55;
      peaceAppleMain.group.position.y =
        treeBottom + 0.34 + Math.sin(elapsed * 1.6) * 0.08 + appleAnim.mainBounce * 0.16;
      peaceAppleMain.group.scale.set(
        1.26 * appleAnim.regrowScale * mainSquash,
        1.26 * appleAnim.regrowScale * (2 - mainSquash),
        1.26 * appleAnim.regrowScale * mainSquash
      );

      peaceAppleMini.group.rotation.y = -elapsed * 0.48 + 1.2;
      peaceAppleMini.group.position.y =
        treeBottom + 0.24 + Math.cos(elapsed * 1.45 + 0.6) * 0.065 + appleAnim.miniBounce * 0.14;
      peaceAppleMini.group.scale.set(
        0.92 * appleAnim.regrowScale * miniSquash,
        0.92 * appleAnim.regrowScale * (2 - miniSquash),
        0.92 * appleAnim.regrowScale * miniSquash
      );

      bgStars.rotation.y = elapsed * 0.015;

      let anyBurst = false;
      for (let i = 0; i < maxBurst; i++) {
        if (burstLife[i] <= 0.01) {
          burstPos[i * 3 + 1] = 9999;
          continue;
        }
        anyBurst = true;
        burstLife[i] -= dt * 0.85;
        burstVel[i * 3] *= 0.97;
        burstVel[i * 3 + 1] = burstVel[i * 3 + 1] * 0.97 - dt * 1.45;
        burstVel[i * 3 + 2] *= 0.97;
        burstPos[i * 3] += burstVel[i * 3] * dt;
        burstPos[i * 3 + 1] += burstVel[i * 3 + 1] * dt;
        burstPos[i * 3 + 2] += burstVel[i * 3 + 2] * dt;
        const fade = Math.max(0, burstLife[i]);
        burstCol[i * 3] *= 0.986 + fade * 0.01;
        burstCol[i * 3 + 1] *= 0.986 + fade * 0.01;
        burstCol[i * 3 + 2] *= 0.986 + fade * 0.01;
      }
      if (anyBurst) {
        burstGeo.attributes.position.needsUpdate = true;
        burstGeo.attributes.color.needsUpdate = true;
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      triggerBurstRef.current = null;
      biteActionRef.current = null;

      luxuryDecor.dispose();
      peaceAppleMain.dispose();
      peaceAppleMini.dispose();
      discTex.dispose();
      skyMesh.geometry.dispose();
      (skyMesh.material as THREE.Material).dispose();
      bgStarsGeo.dispose();
      bgStarsMat.dispose();
      treeGeo.dispose();
      treeMat.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
      composer?.dispose();
      renderer.dispose();
    };
  }, [preview, theme]);

  const handleIgnite = () => {
    setLit(true);
    onRequestMusicStart?.();
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-[#03050C] select-none"
    >
      <div
        ref={hostRef}
        className="absolute inset-0 z-0 h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Soft bottom cinema scrim so editorial title is always razor-sharp */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-[#03050c]/92 via-[#03050c]/45 to-transparent" />

      {/* Editorial Cinema Title (fades in smoothly after igniting so landing button never overlaps it) */}
      <AnimatePresence>
        {(lit || preview) && (
          <motion.div
            initial={preview ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-none absolute z-20 ${
              preview
                ? "inset-x-4 bottom-5 text-center"
                : "inset-x-6 bottom-5 text-center sm:bottom-8"
            }`}
          >
            <p
              style={{ color: theme.accentText }}
              className={`font-script-luxe tracking-wide drop-shadow-[0_2px_18px_rgba(232,201,135,0.55)] ${
                preview
                  ? "text-3xl leading-none"
                  : "text-3xl sm:text-5xl leading-none"
              }`}
            >
              {config.subtitle || "Silent Night"}
            </p>
            <h1
              className={`font-serif-editorial mt-1 font-medium tracking-[0.14em] text-[#FFF8EA] drop-shadow-[0_2px_14px_rgba(0,0,0,0.95)] ${
                preview ? "text-sm" : "text-base sm:text-2xl"
              }`}
            >
              {config.headline || "平安夜快乐 · 愿岁岁常安"}
            </h1>
            {!preview && config.recipient && (
              <p className="mt-1 text-xs tracking-[0.18em] text-[#e8d5ad]/80">
                TO {config.recipient}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stage 1: Floating Midnight-Gold Ignite Pill (clean bottom center, zero overlap) */}
      <AnimatePresence>
        {!lit && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-x-0 bottom-12 z-30 flex justify-center px-6 sm:bottom-14"
          >
            <button
              type="button"
              onClick={handleIgnite}
              className="group inline-flex items-center gap-2.5 rounded-full border border-[#e8c987]/65 bg-[#080d1a]/90 px-7 py-3 text-sm font-medium tracking-[0.1em] text-[#FFF4DA] shadow-[0_8px_36px_rgba(0,0,0,0.65),0_0_24px_rgba(232,201,135,0.24)] backdrop-blur-md transition hover:border-[#f8dfa4] hover:bg-[#11192c] active:scale-[0.97]"
            >
              <Sparkle
                size={16}
                weight="fill"
                className="text-[#f3d99d] transition group-hover:rotate-12"
              />
              <span>{config.coverPrompt || "点亮这棵平安夜圣诞树"}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single Crisp Non-Overlapping Floating Reaction Toast (Apple Bites & Gift Boxes) */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeToast && (
            <motion.div
              key={activeToast.id}
              initial={{ opacity: 0, y: 10, scale: 0.85 }}
              animate={{ opacity: 1, y: -18, scale: 1 }}
              exit={{ opacity: 0, y: -36, scale: 0.92 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              style={{
                left: `${activeToast.xPct}%`,
                top: `${activeToast.yPct}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-[#e8c987]/60 bg-[#060913]/92 px-4 py-2 font-serif-editorial text-xs font-medium tracking-wider text-[#FFF7E6] shadow-[0_10px_30px_rgba(0,0,0,0.75),0_0_18px_rgba(232,201,135,0.25)] backdrop-blur-md sm:text-sm"
            >
              {activeToast.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Stage 2: Responsive Interactive Peace Apple + Letter Controls
          - Mobile: centered cleanly above bottom title (zero collision with top-right discs!)
          - Desktop (sm+): sleek top-left pill pair */}
      <AnimatePresence>
        {lit && !letterOpen && !preview && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="absolute inset-x-4 bottom-[106px] z-30 flex items-center justify-center gap-2.5 sm:inset-x-auto sm:bottom-auto sm:left-4 sm:top-4 sm:justify-start"
          >
            <button
              type="button"
              onClick={() => biteActionRef.current?.("main")}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-rose-400/50 bg-[#180a13]/88 px-4 py-2 text-xs font-medium tracking-wider text-[#FFE8EE] shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-md transition hover:border-rose-300/80 hover:bg-[#24101c] active:scale-[0.95]"
            >
              <BittenAppleSvg
                stage={biteStage}
                className="h-4 w-4 text-rose-400 drop-shadow-[0_0_8px_rgba(251,113,133,0.65)]"
              />
              <span>
                {biteStage === 0
                  ? "咬一口平安果"
                  : biteStage === 1
                    ? "再咬一口 (3/4)"
                    : biteStage === 2
                      ? "咬第三口 (2/4)"
                      : biteStage === 3
                        ? "吃掉最后一口"
                        : "再摘一颗平安果"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLetterOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e8c987]/50 bg-[#0a101d]/88 px-4 py-2 text-xs font-medium tracking-wider text-[#FFF4DA] shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-md transition hover:border-[#f5dca2]/80 hover:bg-[#131d31] active:scale-[0.95]"
            >
              <EnvelopeSimple size={15} className="text-[#e8c987]" />
              <span>读平安夜信</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stage 3: Tactile Wax-Seal Envelope -> Warm Candlelit Cotton-Ivory Luxury Stationery */}
      <AnimatePresence>
        {lit && letterOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLetterOpen(false)}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04060d]/78 p-4 backdrop-blur-md"
          >
            <AnimatePresence mode="wait">
              {!envelopeUnsealed ? (
                /* 3A: Sealed Velvet & Gold-Foil Christmas Eve Envelope */
                <motion.div
                  key="sealed-envelope"
                  initial={{ opacity: 0, y: 24, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -22, scale: 0.94 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (flapFlipping) return;
                    setFlapFlipping(true);
                    playPaperUnfoldSound();
                    window.setTimeout(() => {
                      setEnvelopeUnsealed(true);
                      setFlapFlipping(false);
                    }, 460);
                  }}
                  style={{ perspective: 1100 }}
                  className="group relative w-full max-w-[360px] cursor-pointer select-none"
                >
                  {/* Envelope Outer Shell */}
                  <div className="relative aspect-[1.48/1] w-full overflow-hidden rounded-2xl border border-[#e8c987]/45 bg-gradient-to-br from-[#23151e] via-[#150e17] to-[#0c0a12] shadow-[0_30px_90px_rgba(0,0,0,0.85),0_0_50px_rgba(232,201,135,0.12)]">
                    {/* Inner delicate gold foil border */}
                    <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#e8c987]/20" />

                    {/* Bottom & side envelope folds */}
                    <svg
                      viewBox="0 0 360 244"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      aria-hidden="true"
                    >
                      <path
                        d="M0 244 L180 124 L360 244"
                        fill="rgba(255, 240, 210, 0.035)"
                        stroke="rgba(232, 201, 135, 0.25)"
                        strokeWidth="1"
                      />
                      <path
                        d="M0 0 L180 132 L360 0"
                        fill="none"
                        stroke="rgba(232, 201, 135, 0.16)"
                        strokeWidth="1"
                      />
                    </svg>

                    {/* Animated 3D Upper Flap */}
                    <motion.div
                      animate={
                        flapFlipping
                          ? { rotateX: -165, opacity: 0.55 }
                          : { rotateX: 0, opacity: 1 }
                      }
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      style={{
                        transformOrigin: "top center",
                        transformStyle: "preserve-3d",
                      }}
                      className="pointer-events-none absolute inset-x-0 top-0 h-[58%]"
                    >
                      <svg
                        viewBox="0 0 360 142"
                        className="h-full w-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]"
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient id="env-flap-g" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#2c1923" />
                            <stop offset="100%" stopColor="#170f18" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M0 0 L360 0 L180 136 Z"
                          fill="url(#env-flap-g)"
                          stroke="rgba(232, 201, 135, 0.45)"
                          strokeWidth="1.2"
                        />
                      </svg>
                    </motion.div>

                    {/* To Recipient Calligraphy Top-Left */}
                    <div className="pointer-events-none absolute left-6 top-5">
                      <p className="font-display-en text-[10px] tracking-[0.26em] text-[#e8c987]/75 uppercase">
                        Silent Night · Dec 24
                      </p>
                      <p className="font-serif-editorial mt-1 text-sm font-medium tracking-wider text-[#FFF5E0]">
                        To {config.recipient || "亲爱的你"}
                      </p>
                    </div>

                    {/* Glossy Crimson Embossed Wax Seal in Center */}
                    <motion.div
                      animate={
                        flapFlipping
                          ? { scale: 1.2, opacity: 0 }
                          : { scale: [1, 1.05, 1] }
                      }
                      transition={
                        flapFlipping
                          ? { duration: 0.25 }
                          : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }
                      }
                      className="absolute left-1/2 top-[53%] z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#f3d485]/65 bg-gradient-to-br from-[#c81e3a] via-[#99152b] to-[#5e0a18] shadow-[0_6px_22px_rgba(0,0,0,0.65),0_0_24px_rgba(200,30,58,0.5)] transition group-hover:scale-110"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#f5d796]/45">
                        <span className="font-serif-editorial text-sm font-bold tracking-widest text-[#FFEFC8] drop-shadow-sm">
                          平安
                        </span>
                      </div>
                    </motion.div>

                    {/* Gentle Bottom Hint */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-4 text-center">
                      <span className="font-serif-editorial text-[11px] tracking-[0.24em] text-[#e8c987]/80">
                        轻触火漆印章拆封
                      </span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                /* 3B: Unfolded Candlelit Cotton-Ivory Fine Stationery Sheet */
                <motion.div
                  key="unfolded-letter"
                  initial={{ opacity: 0, y: 34, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 18, scale: 0.96 }}
                  transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="flex w-full max-w-[440px] flex-col items-center"
                >
                  <article
                    style={{
                      background:
                        "linear-gradient(165deg, #FCF7EC 0%, #F7EFE0 55%, #EFE3CC 100%)",
                    }}
                    className="relative max-h-[76dvh] w-full overflow-y-auto rounded-[18px] border border-[#d6b26d]/65 px-7 py-7 text-[#2C2018] shadow-[0_32px_90px_rgba(0,0,0,0.85),0_0_60px_rgba(232,201,135,0.16)] sm:px-9 sm:py-8"
                  >
                    {/* Subtle Ruled Cotton-Paper Writing Lines */}
                    <div
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(168, 131, 72, 0.14) 31px, rgba(168, 131, 72, 0.14) 32px)",
                        backgroundPositionY: "22px",
                      }}
                      className="pointer-events-none absolute inset-x-6 inset-y-6 opacity-80"
                    />

                    {/* Gilded Double Inset Frame */}
                    <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#b98d44]/30" />

                    {/* Top-Right Close Button */}
                    <button
                      type="button"
                      onClick={() => setLetterOpen(false)}
                      aria-label="合上信笺"
                      className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#2c2018]/8 text-[#6e553b] transition hover:bg-[#2c2018]/15 hover:text-[#2c2018]"
                    >
                      <X size={16} />
                    </button>

                    {/* Vintage Postmark & Header */}
                    <div className="relative z-10 flex items-start justify-between pr-8">
                      <div>
                        <div className="flex items-center gap-1.5 text-[#a1742c]">
                          <StarFour size={13} weight="fill" />
                          <span className="font-display-en text-[11px] font-semibold tracking-[0.24em] uppercase">
                            Silent Night Letter
                          </span>
                        </div>
                        <p className="font-script-luxe mt-0.5 text-2xl leading-none text-[#9f263c]">
                          Merry Christmas
                        </p>
                      </div>

                      {/* Embossed Crimson Postmark Stamp */}
                      <div className="pointer-events-none flex h-12 w-12 shrink-0 -rotate-12 flex-col items-center justify-center rounded-full border border-dashed border-[#a62639]/55 text-[#a62639]/75">
                        <span className="font-display-en text-[9px] font-bold tracking-widest">
                          DEC 24
                        </span>
                        <span className="font-serif-editorial text-[9px] font-semibold">
                          平安夜
                        </span>
                      </div>
                    </div>

                    <div className="relative z-10 my-4 h-px w-full bg-gradient-to-r from-[#b98d44]/40 via-[#b98d44]/20 to-transparent" />

                    {/* Salutation */}
                    <motion.header
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, delay: 0.08 }}
                      className="font-serif-editorial relative z-10 text-lg font-bold tracking-wide text-[#2A1C15]"
                    >
                      {config.recipient || "亲爱的你"}：
                    </motion.header>

                    {/* Optional Photo Mounted as Tilted Vintage Polaroid with Gold Washi Tape */}
                    {config.photoUrl && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.45, delay: 0.14 }}
                        className="relative z-10 mx-auto my-5 max-w-[260px] -rotate-1 rounded-sm bg-white p-2 pb-5 shadow-[0_10px_28px_rgba(44,32,24,0.18)] ring-1 ring-[#d6b26d]/35"
                      >
                        <div className="pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2 rotate-2 bg-[#e8c987]/65 backdrop-blur-xs" />
                        <img
                          src={config.photoUrl}
                          alt="平安夜回忆合照"
                          className="max-h-48 w-full object-cover"
                        />
                      </motion.div>
                    )}

                    {/* Staggered Handwritten-Feel Paragraphs */}
                    <div className="font-serif-editorial relative z-10 mt-3.5 space-y-3 text-[15.5px] leading-[2.05] text-[#3B2A20]">
                      {paragraphs.map((p, i) => (
                        <motion.p
                          key={`${i}-${p}`}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.5,
                            delay: 0.16 + i * 0.18,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          style={{ textIndent: "2em" }}
                        >
                          {p}
                        </motion.p>
                      ))}
                    </div>

                    {/* Artisanal Signature + Mini Interactive Peace-Apple Wax Stamp */}
                    <motion.footer
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{
                        duration: 0.5,
                        delay: 0.24 + paragraphs.length * 0.18,
                      }}
                      className="relative z-10 mt-7 flex items-end justify-between gap-4 border-t border-[#b98d44]/22 pt-4"
                    >
                      <button
                        type="button"
                        onClick={() => biteActionRef.current?.("main")}
                        title="点击咬一口平安果"
                        className="group inline-flex items-center gap-2 rounded-full border border-[#a62639]/25 bg-[#a62639]/[0.07] px-3 py-1.5 text-left transition hover:bg-[#a62639]/14 active:scale-95"
                      >
                        <BittenAppleSvg
                          stage={biteStage}
                          className="h-5 w-5 shrink-0 text-[#b81d38] transition group-hover:scale-110"
                        />
                        <span className="font-serif-editorial text-[11px] font-medium text-[#7d2232]">
                          {biteStage === 0
                            ? "附赠平安果 · 点我咬一口"
                            : biteStage < 4
                              ? `已咬 ${biteStage} 口 · 咔嚓`
                              : "平安果吃光啦 ✨"}
                        </span>
                      </button>

                      <div className="text-right">
                        {config.sender && (
                          <p className="font-serif-editorial text-sm font-semibold tracking-wider text-[#2A1C15]">
                            —— {config.sender}
                          </p>
                        )}
                        <p className="font-display-en mt-0.5 text-[10px] tracking-[0.2em] text-[#8d6b43] uppercase">
                          Christmas Eve · 2026
                        </p>
                      </div>
                    </motion.footer>
                  </article>

                  {/* Clean Discreet Dismiss Pill Below Stationery */}
                  <button
                    type="button"
                    onClick={() => setLetterOpen(false)}
                    className="mt-4 rounded-full border border-[#e8c987]/35 bg-[#0a101d]/80 px-5 py-2 text-xs font-medium tracking-[0.14em] text-[#f3d99d] backdrop-blur-md transition hover:border-[#e8c987]/70 hover:bg-[#141d31]"
                  >
                    合上信笺，回到圣诞树
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
