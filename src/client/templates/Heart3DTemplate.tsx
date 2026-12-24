import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { AnimatePresence, motion } from "motion/react";
import { Heart, Palette, Sparkle } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
  onRequestMusicStart?: () => void;
  replayToken?: number;
}

interface HeartPalette {
  bgTop: string;
  bgMid: string;
  core: string;
  shell: string;
  ring: string;
  accentText: string;
}

const PALETTES: Record<string, HeartPalette> = {
  rose: {
    bgTop: "#04040a",
    bgMid: "#140712",
    core: "#ff2e63",
    shell: "#ff8fab",
    ring: "#ffd6e0",
    accentText: "#fda4af",
  },
  champagne: {
    bgTop: "#04050a",
    bgMid: "#140f08",
    core: "#d97706",
    shell: "#f7d486",
    ring: "#fff3d6",
    accentText: "#f3d99d",
  },
  iceblue: {
    bgTop: "#02050f",
    bgMid: "#07152c",
    core: "#2563eb",
    shell: "#7dd3fc",
    ring: "#e0f2fe",
    accentText: "#bae6fd",
  },
};

let heartAudioCtx: AudioContext | null = null;
function getHeartAudio(): AudioContext | null {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    if (!heartAudioCtx) heartAudioCtx = new Ctx();
    if (heartAudioCtx.state === "suspended") void heartAudioCtx.resume();
    return heartAudioCtx;
  } catch {
    return null;
  }
}

function playHeartbeatSound(intensity = 1) {
  const ctx = getHeartAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Realistic warm double-beat lub-dub ("咚-咚")
  [
    { offset: 0, freq: 72, vol: 0.24 * intensity },
    { offset: 0.17, freq: 58, vol: 0.17 * intensity },
  ].forEach(({ offset, freq, vol }) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + offset);
    osc.frequency.exponentialRampToValueAtTime(32, now + offset + 0.16);
    g.gain.setValueAtTime(0.001, now + offset);
    g.gain.linearRampToValueAtTime(vol, now + offset + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.19);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.21);
  });
}

function playSupernovaChime() {
  const ctx = getHeartAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
    const t = now + i * 0.055;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.065, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.75);
  });
}

const HEART_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uHold;       // 0..1 charging contraction
  uniform float uSupernova;  // 0..1 outward burst wave
  uniform float uBeat;       // 0..1 cardiac pulse

  attribute float aSize;
  attribute float aPhase;
  attribute float aKind; // 0 = heart, 1 = saturn ring, 2 = ambient ember
  attribute vec3 aBurstDir;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;

    if (aKind < 0.5) {
      // Heartbeat + charge contraction + supernova radial wave
      float pulse = 1.0 + uBeat * 0.085 - uHold * 0.22;
      pos *= pulse;
      pos += aBurstDir * (uSupernova * 3.8);
      // Organic micro-shimmer
      pos.x += sin(uTime * 1.4 + aPhase) * 0.03;
      pos.y += cos(uTime * 1.3 + aPhase * 1.2) * 0.03;
    } else if (aKind < 1.5) {
      // Orbiting Saturn galaxy ring
      float speed = 0.22 + uHold * 0.65;
      float ang = uTime * speed + aPhase * 0.05;
      float c = cos(ang);
      float s = sin(ang);
      pos.xz = mat2(c, -s, s, c) * pos.xz;
      pos.y += sin(uTime * 1.5 + aPhase) * 0.06;
    } else {
      pos.y += sin(uTime * 0.7 + aPhase) * 0.25;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float twinkle = 0.55 + 0.45 * sin(uTime * (2.2 + mod(aPhase, 2.5)) + aPhase * 6.2831);
    float boost = 1.0 + uBeat * 0.28 + uHold * 0.45 + uSupernova * 0.9;
    gl_PointSize = clamp(aSize * (0.85 + 0.3 * twinkle) * uPixelRatio * (18.0 / max(3.5, -mvPos.z)), 1.4, 28.0);

    float baseAlpha = aKind < 0.5 ? 0.32 : (aKind < 1.5 ? 0.28 : 0.42);
    vColor = color * boost;
    vAlpha = clamp(baseAlpha * (0.55 + 0.45 * twinkle) + uSupernova * 0.3, 0.0, 1.0);
  }
`;

const HEART_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float core = exp(-d * d * 34.0);
    float halo = exp(-d * d * 9.5) * 0.45;
    vec3 col = mix(vColor, vec3(1.0, 0.97, 0.98), core * 0.28);
    gl_FragColor = vec4(col, (core + halo) * vAlpha);
  }
`;

export function Heart3DTemplate({
  config,
  preview = false,
  onRequestMusicStart,
  replayToken = 0,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(preview);
  const [holding, setHolding] = useState(false);
  const [lineIdx, setLineIdx] = useState(0);
  const [variant, setVariant] = useState<string>(config.themeVariant || "rose");

  useEffect(() => {
    setVariant(config.themeVariant || "rose");
  }, [config.themeVariant]);

  const holdRef = useRef(false);
  const supernovaRef = useRef(0);
  const palette = PALETTES[variant] || PALETTES.rose;

  const cycleVariant = () => {
    const order = ["rose", "champagne", "iceblue"];
    const next = order[(order.indexOf(variant) + 1) % order.length];
    setVariant(next);
    supernovaRef.current = Math.max(supernovaRef.current, 0.45);
    if (!preview) playSupernovaChime();
  };

  const lines = useMemo(
    () =>
      (
        config.lines ||
        "宇宙很大，生活更大，但在我这里你永远是第一顺位。\n每一次心跳共振，都是奔向你的星河信号。\n愿星光永不熄灭，愿你永远被世界温柔相待。"
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.lines]
  );

  useEffect(() => {
    if (replayToken > 0 && !preview) {
      setStarted(false);
      setLineIdx(0);
      supernovaRef.current = 0;
    }
  }, [replayToken, preview]);

  // Periodic gentle line rotation
  useEffect(() => {
    if (lines.length <= 1) return;
    const id = window.setInterval(() => {
      setLineIdx((n) => (n + 1) % lines.length);
    }, 4800);
    return () => window.clearInterval(id);
  }, [lines.length]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let w = host.clientWidth || 390;
    let h = host.clientHeight || 760;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.bgTop);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    const updateCamera = () => {
      const aspect = w / Math.max(1, h);
      const portrait = aspect < 0.85;
      camera.fov = portrait ? 46 : 40;
      camera.aspect = aspect;
      const zDist = portrait ? Math.max(15.2, 7.8 / Math.max(0.4, aspect)) : 12.2;
      camera.position.set(0, 0.7, zDist);
      camera.lookAt(0, -0.25, 0);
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
    renderer.toneMappingExposure = 1.0;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    let composer: EffectComposer | null = null;
    try {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(
        new UnrealBloomPass(new THREE.Vector2(w, h), 0.44, 0.52, 0.55)
      );
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
    }

    const cosmosGroup = new THREE.Group();
    cosmosGroup.position.y = 0.55;
    scene.add(cosmosGroup);

    // 1. Volumetric 3D Heart + Tilted Saturn Stardust Ring + Ambient Cosmos
    const heartCount = preview ? 7500 : 12800;
    const ringCount = preview ? 2000 : 3600;
    const emberCount = preview ? 250 : 480;
    const total = heartCount + ringCount + emberCount;

    const pos = new Float32Array(total * 3);
    const col = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const phases = new Float32Array(total);
    const kinds = new Float32Array(total);
    const burstDirs = new Float32Array(total * 3);

    const cCore = new THREE.Color(palette.core);
    const cShell = new THREE.Color(palette.shell);
    const cRing = new THREE.Color(palette.ring);
    const tmp = new THREE.Color();

    let ptr = 0;

    // 1a. Volumetric 3D Mathematical Heart
    for (let i = 0; i < heartCount; i++) {
      const t = Math.random() * Math.PI * 2;
      const isShell = Math.random() < 0.66;
      const fill = isShell
        ? 0.84 + Math.random() * 0.18
        : Math.pow(Math.random(), 0.55) * 0.84;

      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.185 * fill;
      const hy =
        (13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)) *
        0.185 *
        fill;
      const maxThickness = (1 - Math.abs(fill - 0.55) * 0.9) * 1.45;
      const hz = (Math.random() - 0.5) * 2 * maxThickness;

      pos[ptr * 3] = hx;
      pos[ptr * 3 + 1] = hy;
      pos[ptr * 3 + 2] = hz;

      const len = Math.max(0.01, Math.sqrt(hx * hx + hy * hy + hz * hz));
      burstDirs[ptr * 3] = (hx / len) * (0.6 + Math.random() * 0.9);
      burstDirs[ptr * 3 + 1] = (hy / len) * (0.6 + Math.random() * 0.9);
      burstDirs[ptr * 3 + 2] = (hz / len) * (0.6 + Math.random() * 0.9);

      tmp.copy(cCore).lerp(cShell, isShell ? 0.55 + Math.random() * 0.45 : Math.random() * 0.4);
      col[ptr * 3] = tmp.r;
      col[ptr * 3 + 1] = tmp.g;
      col[ptr * 3 + 2] = tmp.b;

      sizes[ptr] = isShell ? 0.95 + Math.random() * 1.25 : 0.75 + Math.random() * 0.9;
      phases[ptr] = Math.random() * Math.PI * 2;
      kinds[ptr] = 0.0;
      ptr++;
    }

    // 1b. Orbiting Tilted Saturn Stardust Ring beneath Heart
    for (let i = 0; i < ringCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 2.6 + Math.pow(Math.random(), 0.72) * 3.8;
      const rx = Math.cos(ang) * rad;
      const rz = Math.sin(ang) * rad;
      const ry = -3.15 + (Math.random() - 0.5) * 0.25 + rx * 0.14;

      pos[ptr * 3] = rx;
      pos[ptr * 3 + 1] = ry;
      pos[ptr * 3 + 2] = rz;

      tmp.copy(cShell).lerp(cRing, Math.random() * 0.75);
      const fade = 1 - (rad - 2.6) / 4.2;
      col[ptr * 3] = tmp.r * (0.45 + fade * 0.55);
      col[ptr * 3 + 1] = tmp.g * (0.45 + fade * 0.55);
      col[ptr * 3 + 2] = tmp.b * (0.45 + fade * 0.55);

      sizes[ptr] = 0.75 + Math.random() * 1.1;
      phases[ptr] = ang;
      kinds[ptr] = 1.0;
      ptr++;
    }

    // 1c. Ambient Cosmic Stardust
    for (let i = 0; i < emberCount; i++) {
      pos[ptr * 3] = (Math.random() - 0.5) * 22;
      pos[ptr * 3 + 1] = (Math.random() - 0.5) * 16;
      pos[ptr * 3 + 2] = (Math.random() - 0.5) * 14 - 3;

      tmp.copy(cRing).lerp(cShell, Math.random() * 0.5);
      col[ptr * 3] = tmp.r;
      col[ptr * 3 + 1] = tmp.g;
      col[ptr * 3 + 2] = tmp.b;

      sizes[ptr] = 0.9 + Math.random() * 1.3;
      phases[ptr] = Math.random() * Math.PI * 2;
      kinds[ptr] = 2.0;
      ptr++;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aKind", new THREE.BufferAttribute(kinds, 1));
    geo.setAttribute("aBurstDir", new THREE.BufferAttribute(burstDirs, 3));

    const uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uHold: { value: 0 },
      uSupernova: { value: 0 },
      uBeat: { value: 0 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: HEART_VERTEX,
      fragmentShader: HEART_FRAGMENT,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    cosmosGroup.add(new THREE.Points(geo, mat));

    // Smooth 360° drag orbit + tap-to-next-line
    const drag = {
      down: false,
      moved: false,
      startX: 0,
      lastX: 0,
      rotY: 0,
      velY: 0.004,
    };

    const onDown = (e: PointerEvent) => {
      drag.down = true;
      drag.moved = false;
      drag.startX = e.clientX;
      drag.lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!drag.down) return;
      const dx = e.clientX - drag.lastX;
      if (Math.abs(e.clientX - drag.startX) > 6) drag.moved = true;
      drag.lastX = e.clientX;
      drag.velY = dx * 0.007;
      drag.rotY += drag.velY;
    };
    const onUp = () => {
      if (drag.down && !drag.moved) {
        supernovaRef.current = Math.max(supernovaRef.current, 0.35);
        setLineIdx((n) => (n + 1) % Math.max(1, lines.length));
      }
      drag.down = false;
    };

    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const resize = () => {
      const nw = host.clientWidth;
      const nh = host.clientHeight;
      if (nw < 10 || nh < 10) return;
      w = nw;
      h = nh;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      updateCamera();
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      composer?.setPixelRatio(nextDpr);
      composer?.setSize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const clock = new THREE.Clock();
    let rafId = 0;
    let holdLevel = 0;
    let beatTimer = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Smooth charge on hold + supernova release
      if (holdRef.current) {
        holdLevel = Math.min(1, holdLevel + dt * 0.72);
        beatTimer += dt;
        const beatInterval = Math.max(0.42, 0.85 - holdLevel * 0.4);
        if (beatTimer >= beatInterval) {
          beatTimer = 0;
          if (!preview) playHeartbeatSound(0.8 + holdLevel * 0.5);
        }
      } else {
        if (holdLevel > 0.32) {
          supernovaRef.current = 1.0;
          if (!preview) playSupernovaChime();
          setLineIdx((n) => (n + 1) % Math.max(1, lines.length));
        }
        holdLevel = Math.max(0, holdLevel - dt * 2.4);
      }

      supernovaRef.current = Math.max(0, supernovaRef.current - dt * 0.72);

      // Realistic double-peak lub-dub cardiac wave
      const beatFreq = 1.15 + holdLevel * 1.1;
      const phase = (elapsed * beatFreq) % 1;
      const lub = Math.exp(-Math.pow((phase - 0.12) / 0.06, 2));
      const dub = Math.exp(-Math.pow((phase - 0.28) / 0.05, 2)) * 0.65;
      const beatVal = Math.min(1, lub + dub);

      uniforms.uTime.value = elapsed;
      uniforms.uHold.value = holdLevel;
      uniforms.uSupernova.value = Math.sin(supernovaRef.current * Math.PI);
      uniforms.uBeat.value = beatVal;

      if (!drag.down) {
        const autoSpin = 0.0038 + holdLevel * 0.012;
        drag.velY = drag.velY * 0.94 + autoSpin * 0.06;
        drag.rotY += drag.velY;
      }
      cosmosGroup.rotation.y = drag.rotY;

      if (composer) composer.render();
      else renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      geo.dispose();
      mat.dispose();
      composer?.dispose();
      renderer.dispose();
    };
  }, [preview, palette, lines.length]);

  const startHold = () => {
    if (!started) {
      setStarted(true);
      onRequestMusicStart?.();
    }
    holdRef.current = true;
    setHolding(true);
    if (!preview) playHeartbeatSound(1);
  };

  const endHold = () => {
    holdRef.current = false;
    setHolding(false);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#04040a] select-none">
      <div
        ref={hostRef}
        className="absolute inset-0 z-0 h-full w-full cursor-grab active:cursor-grabbing"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-[#04040a]/92 via-[#04040a]/45 to-transparent" />

      {/* Editorial Galaxy Love Title & Rotating Poetic Line */}
      <AnimatePresence>
        {(started || preview) && (
          <motion.div
            initial={preview ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`pointer-events-none absolute inset-x-6 z-20 text-center ${
              preview ? "bottom-5" : "bottom-5 sm:bottom-8"
            }`}
          >
            <p
              style={{ color: palette.accentText }}
              className={`font-script-luxe tracking-wide drop-shadow-[0_2px_18px_rgba(255,143,171,0.5)] ${
                preview ? "text-3xl leading-none" : "text-3xl sm:text-5xl leading-none"
              }`}
            >
              {config.subtitle || "My Universe"}
            </p>
            <h1
              className={`font-serif-editorial mt-1 font-semibold tracking-[0.1em] text-[#FFF8FA] drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] ${
                preview ? "text-sm" : "text-base sm:text-2xl"
              }`}
            >
              {config.headline || "星河万里，你是我的唯一偏爱"}
            </h1>
            {!preview && (
              <AnimatePresence mode="wait">
                <motion.p
                  key={lineIdx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.45 }}
                  className="font-serif-editorial mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-200/85 sm:text-sm"
                >
                  {lines[lineIdx % lines.length]}
                </motion.p>
              </AnimatePresence>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Initial Start Pill */}
      <AnimatePresence>
        {!started && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="absolute inset-x-0 bottom-14 z-30 flex justify-center px-6"
          >
            <button
              type="button"
              onClick={() => {
                setStarted(true);
                onRequestMusicStart?.();
                supernovaRef.current = 0.85;
                playSupernovaChime();
              }}
              className="inline-flex items-center gap-2.5 rounded-full border border-rose-300/55 bg-[#120812]/90 px-7 py-3 text-sm font-medium tracking-[0.1em] text-rose-50 shadow-[0_8px_36px_rgba(0,0,0,0.65),0_0_24px_rgba(244,63,94,0.28)] backdrop-blur-md transition hover:border-rose-200 active:scale-[0.97]"
            >
              <Sparkle size={16} weight="fill" className="text-rose-300" />
              <span>{config.coverPrompt || "点亮这颗星河粒子爱心"}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Hold-to-Resonate Heartbeat & Palette Switch Pills */}
      <AnimatePresence>
        {started && !preview && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute inset-x-4 bottom-[122px] z-30 flex items-center justify-center gap-2.5 sm:inset-x-auto sm:bottom-auto sm:left-4 sm:top-4 sm:justify-start"
          >
            <button
              type="button"
              onPointerDown={startHold}
              onPointerUp={endHold}
              onPointerLeave={endHold}
              onPointerCancel={endHold}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium tracking-wider shadow-lg backdrop-blur-md transition select-none ${
                holding
                  ? "scale-95 border-rose-300 bg-rose-500/35 text-white shadow-[0_0_26px_rgba(244,63,94,0.55)]"
                  : "border-rose-300/45 bg-[#160914]/88 text-rose-100 hover:border-rose-200"
              }`}
            >
              <Heart
                size={15}
                weight="fill"
                className={holding ? "animate-ping text-rose-300" : "text-rose-400"}
              />
              <span>{holding ? "松开引爆星河共振 ✨" : "长按共振心跳"}</span>
            </button>

            <button
              type="button"
              onClick={cycleVariant}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/20 bg-[#0b101d]/88 px-3.5 py-2 text-xs font-medium text-slate-100 shadow-lg backdrop-blur-md transition hover:border-rose-300/55 active:scale-95"
            >
              <Palette size={15} className="text-rose-300" />
              <span>换星河色</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
