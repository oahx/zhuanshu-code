import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { AnimatePresence, motion } from "motion/react";
import { MusicNotes } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
  onRequestMusicStart?: () => void;
  replayToken?: number;
}

function createSoftCircleTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.3, "rgba(224,242,254,0.72)");
  g.addColorStop(0.68, "rgba(125,211,252,0.18)");
  g.addColorStop(1, "rgba(125,211,252,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const AURORA_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURORA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIgnite;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float wave = sin(uv.x * 5.2 + uTime * 0.26) * 0.14 + cos(uv.x * 9.0 - uTime * 0.2) * 0.06;
    float yBand = uv.y - (0.44 + wave);

    float n1 = noise(vec2(uv.x * 7.2 + uTime * 0.15, uv.y * 2.2 - uTime * 0.07));
    float n2 = noise(vec2(uv.x * 15.0 - uTime * 0.22, uv.y * 3.2));
    float curtains = smoothstep(0.22, 0.85, n1 * 0.65 + n2 * 0.45);

    float verticalFade = smoothstep(-0.08, 0.14, yBand) * (1.0 - smoothstep(0.14, 0.62, yBand));
    float edgeFade = smoothstep(0.0, 0.18, uv.x) * (1.0 - smoothstep(0.82, 1.0, uv.x));

    vec3 colMint = vec3(0.16, 0.86, 0.68);
    vec3 colCyan = vec3(0.18, 0.68, 0.96);
    vec3 colViolet = vec3(0.46, 0.42, 0.94);

    vec3 col = mix(colMint, colCyan, smoothstep(0.0, 0.34, yBand));
    col = mix(col, colViolet, smoothstep(0.3, 0.64, yBand));

    float alpha = verticalFade * curtains * edgeFade * mix(0.22, 0.38, uIgnite);
    gl_FragColor = vec4(col, alpha);
  }
`;

const ICE_TREE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uIgnite;
  uniform float uWaveY;

  attribute float aSize;
  attribute float aPhase;
  attribute float aKind; // 0 = ice bough, 1 = diamond ribbon, 2 = heart topper, 3 = star ocean
  attribute float aNorm;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  varying float vSpark;

  void main() {
    vec3 pos = position;

    if (aKind > 2.5) {
      float w1 = sin(pos.x * 0.34 + uTime * 1.1) * 0.24;
      float w2 = cos(pos.z * 0.3 - uTime * 0.88) * 0.2;
      pos.y += w1 + w2;
    } else if (aKind > 1.5) {
      float pulse = 1.0 + sin(uTime * 2.8) * 0.06;
      vec3 local = pos - vec3(0.0, 4.1, 0.0);
      pos = vec3(0.0, 4.1, 0.0) + local * pulse;
    } else {
      float breeze = sin(uTime * 0.8 + aNorm * 4.5 + aPhase) * 0.025 * aNorm;
      pos.x += breeze;
      pos.z += cos(uTime * 0.72 + aNorm * 4.0 + aPhase) * 0.025 * aNorm;
    }

    float waveDist = abs(pos.y - uWaveY);
    float waveBoost = aKind < 2.5
      ? exp(-waveDist * waveDist * 1.5) * smoothstep(0.0, 0.2, uIgnite) * (1.0 - smoothstep(0.86, 1.0, uIgnite))
      : 0.0;

    float ribbonGlow = (aKind > 0.5 && aKind < 1.5)
      ? 0.5 + 0.5 * sin(aNorm * 24.0 - uTime * 3.2 + aPhase)
      : 0.0;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float twinkle = 0.54 + 0.46 * sin(uTime * (2.3 + mod(aPhase, 2.2)) + aPhase * 6.2831);
    float lit = mix(0.48, 1.0, uIgnite);

    float sz = aSize * (0.84 + 0.3 * twinkle + ribbonGlow * 0.36 + waveBoost * 0.9);
    gl_PointSize = clamp(sz * uPixelRatio * (18.0 / max(3.5, -mvPos.z)), 1.4, 30.0);

    float baseAlpha = 0.26;
    vec3 col = color * lit;
    if (aKind > 0.5 && aKind < 1.5) {
      baseAlpha = 0.44 + ribbonGlow * 0.32;
      col *= (1.0 + ribbonGlow * 0.48);
    } else if (aKind > 1.5 && aKind < 2.5) {
      baseAlpha = 0.84;
      col *= 1.18;
    } else if (aKind > 2.5) {
      baseAlpha = 0.28 * smoothstep(30.0, 7.0, -mvPos.z);
    }

    col += vec3(0.55, 0.88, 1.0) * waveBoost * 0.85;
    vColor = col;
    vAlpha = clamp(baseAlpha * (0.58 + 0.42 * twinkle) + waveBoost * 0.42, 0.0, 1.0);
    vKind = aKind;
    vSpark = twinkle;
  }
`;

const ICE_TREE_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  varying float vSpark;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    float core = exp(-d * d * 34.0);
    float halo = exp(-d * d * 9.5) * 0.46;
    float flare = 0.0;
    if (vKind > 1.5 && vKind < 2.5) {
      float ax = exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 5.2);
      float ay = exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 5.2);
      flare = (ax + ay) * 0.38 * vSpark;
    }

    vec3 finalCol = mix(vColor, vec3(0.95, 0.99, 1.0), core * 0.28);
    gl_FragColor = vec4(finalCol, (core + halo + flare) * vAlpha);
  }
`;

export function IceTreeTemplate({
  config,
  preview = false,
  onRequestMusicStart,
  replayToken = 0,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [musicLit, setMusicLit] = useState(preview);
  const igniteRef = useRef({
    progress: preview ? 1 : 0,
    target: preview ? 1 : 0,
  });

  useEffect(() => {
    igniteRef.current.target = musicLit ? 1 : 0;
  }, [musicLit]);

  useEffect(() => {
    if (replayToken > 0 && !preview) {
      setMusicLit(false);
      igniteRef.current = { progress: 0, target: 0 };
    }
  }, [replayToken, preview]);

  const lines = useMemo(
    () =>
      (
        config.lines ||
        "冬夜很长，但有星光和雪落就很温柔\n圣诞快乐，愿你永远自由热忱、被世界偏爱"
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.lines]
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let w = host.clientWidth || 390;
    let h = host.clientHeight || 760;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#020612");

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
    const updateCamera = () => {
      const aspect = w / Math.max(1, h);
      const isPortrait = aspect < 0.85;
      camera.fov = isPortrait ? 45 : 40;
      camera.aspect = aspect;
      // Generous framing so heart topper, full tree, and starlight sea all sit gracefully in viewport
      camera.position.set(isPortrait ? 0 : 1.7, 1.25, isPortrait ? 17.8 : 15.6);
      camera.lookAt(isPortrait ? 0 : 1.0, -0.1, 0);
      camera.updateProjectionMatrix();
    };
    updateCamera();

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
    renderer.toneMappingExposure = 0.98;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    try {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        0.44,
        0.52,
        0.56
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
      bloomPass = null;
    }

    const softCircleTex = createSoftCircleTexture();

    // 1. Live GLSL Polar Aurora Veil
    const auroraUniforms = {
      uTime: { value: 0 },
      uIgnite: { value: preview ? 1 : 0 },
    };
    const auroraGeo = new THREE.PlaneGeometry(42, 16, 40, 8);
    const aPosAttr = auroraGeo.attributes.position;
    for (let i = 0; i < aPosAttr.count; i++) {
      const x = aPosAttr.getX(i);
      aPosAttr.setZ(i, -Math.pow(x * 0.12, 2) * 1.1);
    }
    const auroraMat = new THREE.ShaderMaterial({
      uniforms: auroraUniforms,
      vertexShader: AURORA_VERTEX,
      fragmentShader: AURORA_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
    auroraMesh.position.set(0, 5.2, -16);
    scene.add(auroraMesh);

    // 2. Distant Soft Circular Polar Starfield
    const bgCount = preview ? 650 : 1100;
    const bgPos = new Float32Array(bgCount * 3);
    for (let i = 0; i < bgCount; i++) {
      bgPos[i * 3] = (Math.random() - 0.5) * 58;
      bgPos[i * 3 + 1] = -2 + Math.random() * 26;
      bgPos[i * 3 + 2] = -12 - Math.random() * 24;
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute("position", new THREE.BufferAttribute(bgPos, 3));
    const bgMat = new THREE.PointsMaterial({
      color: 0xdbeafe,
      size: 0.18,
      map: softCircleTex,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(bgGeo, bgMat));

    // 3. Tree + Diamond Ribbon + Heart Crown
    const treeGroup = new THREE.Group();
    treeGroup.position.y = 0.25;
    scene.add(treeGroup);

    const boughCount = preview ? 7400 : 11500;
    const ribbonCount = preview ? 1800 : 2800;
    const heartCount = 240;
    const oceanCount = preview ? 2400 : 4000;

    const treeOnlyTotal = boughCount + ribbonCount + heartCount;
    const tPos = new Float32Array(treeOnlyTotal * 3);
    const tCol = new Float32Array(treeOnlyTotal * 3);
    const tSize = new Float32Array(treeOnlyTotal);
    const tPhase = new Float32Array(treeOnlyTotal);
    const tKind = new Float32Array(treeOnlyTotal);
    const tNorm = new Float32Array(treeOnlyTotal);

    const colWhite = new THREE.Color("#e0f2fe");
    const colIce = new THREE.Color("#38bdf8");
    const colDeepBlue = new THREE.Color("#1d4ed8");
    const colMint = new THREE.Color("#2dd4bf");
    const tmp = new THREE.Color();

    const treeBottom = -3.65;
    const treeHeight = 7.35;
    let ptr = 0;

    for (let i = 0; i < boughCount; i++) {
      const u = 1 - Math.pow(Math.random(), 0.78);
      const yBase = treeBottom + u * treeHeight;
      const angle = Math.random() * Math.PI * 2;
      const coneR = Math.pow(1 - u, 0.92) * 2.95;
      const tierFrac = ((1 - u) * 7.5) % 1;
      const tierFlare = 0.72 + 0.36 * Math.pow(tierFrac, 0.7);
      const lobe = 0.86 + 0.18 * Math.cos(angle * 5.0 + u * 9.0);
      const isCore = Math.random() < 0.28;
      const fill = isCore
        ? 0.18 + Math.random() * 0.54
        : 0.78 + Math.random() * 0.24;
      const r = coneR * tierFlare * lobe * fill;
      const droop = isCore ? 0 : -Math.pow(fill, 2.0) * 0.2 * (1 - u * 0.5);

      tPos[ptr * 3] = Math.cos(angle) * r;
      tPos[ptr * 3 + 1] = yBase + droop + (Math.random() - 0.5) * 0.1;
      tPos[ptr * 3 + 2] = Math.sin(angle) * r;

      if (isCore) {
        tmp.copy(colDeepBlue).lerp(colIce, 0.45);
      } else {
        tmp.copy(colDeepBlue).lerp(colIce, 0.42 + fill * 0.52);
        if (Math.random() < 0.2) tmp.lerp(colMint, 0.5);
        if (Math.random() < 0.14) tmp.lerp(colWhite, 0.6);
      }
      tCol[ptr * 3] = tmp.r;
      tCol[ptr * 3 + 1] = tmp.g;
      tCol[ptr * 3 + 2] = tmp.b;

      tSize[ptr] = isCore ? 0.75 + Math.random() * 0.7 : 0.75 + Math.random() * 1.15;
      tPhase[ptr] = Math.random() * Math.PI * 2;
      tKind[ptr] = 0.0;
      tNorm[ptr] = u;
      ptr++;
    }

    for (let i = 0; i < ribbonCount; i++) {
      const u = i / ribbonCount;
      const strand = i % 2;
      const ang =
        u * Math.PI * 2 * 5.2 + strand * Math.PI + (Math.random() - 0.5) * 0.13;
      const r =
        Math.pow(1 - u, 0.9) * 3.16 + 0.08 + (Math.random() - 0.5) * 0.11;
      tPos[ptr * 3] = Math.cos(ang) * r;
      tPos[ptr * 3 + 1] =
        treeBottom + u * treeHeight + (Math.random() - 0.5) * 0.09;
      tPos[ptr * 3 + 2] = Math.sin(ang) * r;

      tmp.copy(strand === 0 ? colWhite : colMint).lerp(colIce, 0.35);
      tCol[ptr * 3] = tmp.r;
      tCol[ptr * 3 + 1] = tmp.g;
      tCol[ptr * 3 + 2] = tmp.b;

      tSize[ptr] = 1.05 + Math.random() * 1.25;
      tPhase[ptr] = u * 6.0 + strand * 3.0;
      tKind[ptr] = 1.0;
      tNorm[ptr] = u;
      ptr++;
    }

    for (let i = 0; i < heartCount; i++) {
      const t = (i / heartCount) * Math.PI * 2;
      const shell =
        i < heartCount * 0.74
          ? 0.9 + Math.random() * 0.1
          : Math.random() * 0.82;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.032 * shell;
      const hy =
        (13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)) *
        0.032 *
        shell;
      const hz = (Math.random() - 0.5) * 0.22 * (1 - shell * 0.45);

      tPos[ptr * 3] = hx;
      tPos[ptr * 3 + 1] = 4.1 + hy;
      tPos[ptr * 3 + 2] = hz;

      tmp.copy(colIce).lerp(colWhite, 0.65);
      tCol[ptr * 3] = tmp.r * 1.15;
      tCol[ptr * 3 + 1] = tmp.g * 1.15;
      tCol[ptr * 3 + 2] = tmp.b * 1.15;

      tSize[ptr] = 1.6 + Math.random() * 1.1;
      tPhase[ptr] = t;
      tKind[ptr] = 2.0;
      tNorm[ptr] = 1.0;
      ptr++;
    }

    const sharedUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uIgnite: { value: preview ? 1 : 0 },
      uWaveY: { value: treeBottom - 1.0 },
    };

    const treeGeo = new THREE.BufferGeometry();
    treeGeo.setAttribute("position", new THREE.BufferAttribute(tPos, 3));
    treeGeo.setAttribute("color", new THREE.BufferAttribute(tCol, 3));
    treeGeo.setAttribute("aSize", new THREE.BufferAttribute(tSize, 1));
    treeGeo.setAttribute("aPhase", new THREE.BufferAttribute(tPhase, 1));
    treeGeo.setAttribute("aKind", new THREE.BufferAttribute(tKind, 1));
    treeGeo.setAttribute("aNorm", new THREE.BufferAttribute(tNorm, 1));

    const sharedMat = new THREE.ShaderMaterial({
      uniforms: sharedUniforms,
      vertexShader: ICE_TREE_VERTEX,
      fragmentShader: ICE_TREE_FRAGMENT,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    treeGroup.add(new THREE.Points(treeGeo, sharedMat));

    // 4. Sprawling Undulating Ice-Star Ocean Floor
    const oPos = new Float32Array(oceanCount * 3);
    const oCol = new Float32Array(oceanCount * 3);
    const oSize = new Float32Array(oceanCount);
    const oPhase = new Float32Array(oceanCount);
    const oKind = new Float32Array(oceanCount);
    const oNorm = new Float32Array(oceanCount);

    for (let i = 0; i < oceanCount; i++) {
      oPos[i * 3] = (Math.random() - 0.5) * 38;
      oPos[i * 3 + 1] = treeBottom - 0.05;
      oPos[i * 3 + 2] = (Math.random() - 0.5) * 30 - 2.0;
      tmp.copy(colIce).lerp(colWhite, Math.random() * 0.45);
      oCol[i * 3] = tmp.r * 0.78;
      oCol[i * 3 + 1] = tmp.g * 0.78;
      oCol[i * 3 + 2] = tmp.b * 0.78;
      oSize[i] = 0.85 + Math.random() * 1.25;
      oPhase[i] = Math.random() * Math.PI * 2;
      oKind[i] = 3.0;
      oNorm[i] = 0.0;
    }

    const oceanGeo = new THREE.BufferGeometry();
    oceanGeo.setAttribute("position", new THREE.BufferAttribute(oPos, 3));
    oceanGeo.setAttribute("color", new THREE.BufferAttribute(oCol, 3));
    oceanGeo.setAttribute("aSize", new THREE.BufferAttribute(oSize, 1));
    oceanGeo.setAttribute("aPhase", new THREE.BufferAttribute(oPhase, 1));
    oceanGeo.setAttribute("aKind", new THREE.BufferAttribute(oKind, 1));
    oceanGeo.setAttribute("aNorm", new THREE.BufferAttribute(oNorm, 1));
    scene.add(new THREE.Points(oceanGeo, sharedMat));

    // 5. Soft Circular Falling Polar Snowflakes (zero square artifacts!)
    const flakeCount = preview ? 450 : 850;
    const fPos = new Float32Array(flakeCount * 3);
    const fSpeed = new Float32Array(flakeCount);
    for (let i = 0; i < flakeCount; i++) {
      fPos[i * 3] = (Math.random() - 0.5) * 24;
      fPos[i * 3 + 1] = (Math.random() - 0.5) * 16;
      fPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
      fSpeed[i] = 0.4 + Math.random() * 0.78;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.22,
      map: softCircleTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(snowGeo, snowMat));

    const drag = {
      down: false,
      lastX: 0,
      rotY: 0,
      velY: 0.0032,
    };
    const onDown = (e: PointerEvent) => {
      drag.down = true;
      drag.lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!drag.down) return;
      const dx = e.clientX - drag.lastX;
      drag.lastX = e.clientX;
      drag.velY = dx * 0.0065;
      drag.rotY += drag.velY;
    };
    const onUp = () => {
      drag.down = false;
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const resize = () => {
      w = host.clientWidth || 390;
      h = host.clientHeight || 760;
      updateCamera();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      const ig = igniteRef.current;
      if (ig.target > ig.progress) {
        ig.progress = Math.min(1, ig.progress + dt * 0.62);
      } else if (ig.target < ig.progress) {
        ig.progress = Math.max(0, ig.progress - dt * 1.4);
      }

      auroraUniforms.uTime.value = elapsed;
      auroraUniforms.uIgnite.value = ig.progress;

      sharedUniforms.uTime.value = elapsed;
      sharedUniforms.uIgnite.value = ig.progress;
      sharedUniforms.uWaveY.value =
        treeBottom - 0.8 + ig.progress * (treeHeight + 2.2);

      if (bloomPass) {
        bloomPass.strength = 0.36 + ig.progress * 0.14;
      }

      if (!drag.down) {
        drag.velY = drag.velY * 0.94 + 0.0028 * 0.06;
        drag.rotY += drag.velY;
      }
      treeGroup.rotation.y = drag.rotY;

      const posArr = snowGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < flakeCount; i++) {
        posArr[i * 3 + 1] -= dt * fSpeed[i] * (0.72 + ig.progress * 0.42);
        posArr[i * 3] += Math.sin(elapsed * 0.7 + i) * dt * 0.14;
        if (posArr[i * 3 + 1] < -7.5) {
          posArr[i * 3 + 1] = 8.2;
        }
      }
      snowGeo.attributes.position.needsUpdate = true;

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
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      softCircleTex.dispose();
      auroraGeo.dispose();
      auroraMat.dispose();
      bgGeo.dispose();
      bgMat.dispose();
      treeGeo.dispose();
      oceanGeo.dispose();
      sharedMat.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      composer?.dispose();
      renderer.dispose();
    };
  }, [preview]);

  const handleLightMusic = () => {
    setMusicLit(true);
    onRequestMusicStart?.();
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#020612] select-none">
      <div
        ref={hostRef}
        className="absolute inset-0 z-0 h-full w-full cursor-grab active:cursor-grabbing"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-36 bg-gradient-to-t from-[#020612]/85 via-[#020612]/35 to-transparent md:hidden" />

      {/* Editorial Polar Typography */}
      <div
        className={`pointer-events-none absolute z-20 ${
          preview
            ? "inset-x-4 bottom-5 text-center"
            : "inset-x-6 bottom-6 text-center md:inset-x-auto md:bottom-auto md:right-12 md:top-1/2 md:max-w-[38%] md:-translate-y-1/2 md:text-right"
        }`}
      >
        <p
          className={`font-script-luxe tracking-wide text-sky-100 drop-shadow-[0_0_20px_rgba(125,211,252,0.8)] ${
            preview
              ? "text-3xl leading-none"
              : "text-4xl sm:text-5xl leading-none"
          }`}
        >
          {config.subtitle || "Merry Christmas"}
        </p>
        <h1
          className={`font-serif-editorial mt-1.5 font-semibold tracking-[0.08em] text-white drop-shadow-[0_2px_18px_rgba(14,165,233,0.5)] ${
            preview ? "text-sm" : "text-lg sm:text-2xl"
          }`}
        >
          {config.headline || "愿这片极光星海永远照亮你"}
        </h1>
        {!preview && (
          <div className="mt-3 space-y-1.5">
            {lines.map((line, i) => (
              <p
                key={`${i}-${line}`}
                className="font-serif-editorial text-xs leading-relaxed text-sky-100/85 drop-shadow-[0_2px_10px_rgba(2,6,18,0.9)] sm:text-sm"
              >
                {line}
              </p>
            ))}
          </div>
        )}
        {!preview && config.sender && (
          <p className="mt-3 text-xs tracking-widest text-sky-200/70">
            —— {config.sender}
          </p>
        )}
      </div>

      {/* Subtle in-scene entrance pill */}
      <AnimatePresence>
        {!musicLit && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="absolute inset-x-0 bottom-28 z-30 flex justify-center px-6 md:bottom-14"
          >
            <button
              type="button"
              onClick={handleLightMusic}
              className="inline-flex items-center gap-2 rounded-full border border-sky-300/45 bg-[#061226]/85 px-6 py-2.5 text-xs font-medium tracking-[0.12em] text-sky-100 shadow-[0_8px_32px_rgba(0,0,0,0.55),0_0_20px_rgba(56,189,248,0.2)] backdrop-blur-md transition hover:border-sky-200/80 hover:bg-[#0a1d3a] active:scale-[0.97]"
            >
              <MusicNotes size={15} weight="fill" className="text-sky-300" />
              <span>{config.coverPrompt || "音乐起，点亮极光星海"}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
