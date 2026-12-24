import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { AnimatePresence, motion } from "motion/react";
import {
  EnvelopeSimple,
  Knife,
  Sparkle,
  StarFour,
  Wind,
  X,
} from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
  onRequestMusicStart?: () => void;
  replayToken?: number;
}

interface FwSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  trail: [number, number][];
}

let cakeAudioCtx: AudioContext | null = null;
function getCakeAudio(): AudioContext | null {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    if (!cakeAudioCtx) cakeAudioCtx = new Ctx();
    if (cakeAudioCtx.state === "suspended") void cakeAudioCtx.resume();
    return cakeAudioCtx;
  } catch {
    return null;
  }
}

function playBlowWhoosh() {
  const ctx = getCakeAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.55);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.sin((i / len) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(520, now);
  bp.frequency.exponentialRampToValueAtTime(1100, now + 0.35);
  bp.Q.setValueAtTime(1.4, now);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.18, now + 0.08);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);
  src.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  src.start(now);
}

function playWishChime() {
  const ctx = getCakeAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
    const t = now + i * 0.07;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.075, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.7);
  });
}

function makeStripeCandleTex(stripeHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FFF8EE";
  ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = stripeHex;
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
  return tex;
}

function makeSmokeTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(240,244,255,0.65)");
  g.addColorStop(0.55, "rgba(210,220,240,0.22)");
  g.addColorStop(1, "rgba(210,220,240,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function createStrawberryMesh(
  bodyGeo: THREE.BufferGeometry,
  bodyMat: THREE.Material,
  leafGeo: THREE.BufferGeometry,
  leafMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const berry = new THREE.Mesh(bodyGeo, bodyMat);
  g.add(berry);
  for (let k = 0; k < 5; k++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const a = (k / 5) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.04, 0.145, Math.sin(a) * 0.04);
    leaf.rotation.set(0.5, -a, 0);
    g.add(leaf);
  }
  return g;
}

export function CakeLetterTemplate({
  config,
  preview = false,
  onRequestMusicStart,
  replayToken = 0,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const threeHostRef = useRef<HTMLDivElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);

  const [started, setStarted] = useState(preview);
  const [candlesLit, setCandlesLit] = useState(3);
  const [blowing, setBlowing] = useState(false);
  const [sliced, setSliced] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  const blowingRef = useRef(false);
  const candlesLitRef = useRef(3);
  const slicedRef = useRef(false);
  const burstFwRef = useRef<(() => void) | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    blowingRef.current = blowing;
  }, [blowing]);

  useEffect(() => {
    candlesLitRef.current = candlesLit;
  }, [candlesLit]);

  useEffect(() => {
    slicedRef.current = sliced;
  }, [sliced]);

  useEffect(() => {
    if (replayToken > 0 && !preview) {
      setStarted(false);
      setCandlesLit(3);
      setBlowing(false);
      setSliced(false);
      setLetterOpen(false);
      setToast(null);
    }
  }, [replayToken, preview]);

  const showToast = (text: string) => {
    const id = Date.now() + Math.random();
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToast({ id, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((c) => (c && c.id === id ? null : c));
    }, 2400);
  };

  const paragraphs = useMemo(
    () =>
      (
        config.letterBody ||
        "祝你生日快乐！\n愿你岁岁无忧，眼里永远有星光。\n今天吃点好吃的，把所有烦恼都吹散吧。"
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.letterBody]
  );

  // Layer 1: Realistic 3D Two-Tier Whipped-Cream Strawberry Cake + 3 Candles + Cuttable Slice
  useEffect(() => {
    const host = threeHostRef.current;
    if (!host) return;

    let w = host.clientWidth || 390;
    let h = host.clientHeight || 760;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    const updateCamera = () => {
      const aspect = w / Math.max(1, h);
      const portrait = aspect < 0.85;
      camera.fov = portrait ? 45 : 35;
      camera.aspect = aspect;
      const zDist = portrait ? Math.max(13.8, 7.1 / Math.max(0.4, aspect)) : 10.6;
      camera.position.set(0, portrait ? 4.2 : 3.6, zDist);
      camera.lookAt(0, 0.05, 0);
      camera.updateProjectionMatrix();
    };
    updateCamera();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    let composer: EffectComposer | null = null;
    try {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(
        new UnrealBloomPass(new THREE.Vector2(w, h), 0.36, 0.5, 0.65)
      );
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
    }

    const disposables: { dispose: () => void }[] = [];

    // Warm patisserie lighting
    scene.add(new THREE.AmbientLight(0xfff1dc, 0.78));
    const keyDir = new THREE.DirectionalLight(0xfff7e6, 1.55);
    keyDir.position.set(4, 7.5, 6);
    scene.add(keyDir);
    const rimDir = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimDir.position.set(-5, 4, -5);
    scene.add(rimDir);
    const candlePointLight = new THREE.PointLight(0xffb84d, 4.0, 9, 1.5);
    candlePointLight.position.set(0, 2.85, 0.2);
    scene.add(candlePointLight);

    const cakeRoot = new THREE.Group();
    cakeRoot.position.y = -0.65;
    scene.add(cakeRoot);

    // 1. Gleaming Porcelain Pedestal Cake Stand with Champagne-Gold Rim
    const standProfile = [
      new THREE.Vector2(0.01, -0.92),
      new THREE.Vector2(1.22, -0.92),
      new THREE.Vector2(1.15, -0.78),
      new THREE.Vector2(0.32, -0.64),
      new THREE.Vector2(0.28, -0.18),
      new THREE.Vector2(2.35, -0.14),
      new THREE.Vector2(2.44, -0.02),
      new THREE.Vector2(2.38, 0.04),
      new THREE.Vector2(0.01, 0.04),
    ];
    const standGeo = new THREE.LatheGeometry(standProfile, 64);
    const porcelainMat = new THREE.MeshStandardMaterial({
      color: 0xf7f5f0,
      roughness: 0.18,
      metalness: 0.08,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe8c26b,
      roughness: 0.24,
      metalness: 0.85,
      emissive: 0x6b4b12,
      emissiveIntensity: 0.25,
    });
    cakeRoot.add(new THREE.Mesh(standGeo, porcelainMat));

    const goldRimGeo = new THREE.TorusGeometry(2.41, 0.024, 12, 64);
    const goldRim = new THREE.Mesh(goldRimGeo, goldMat);
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = 0.01;
    cakeRoot.add(goldRim);
    disposables.push(standGeo, porcelainMat, goldMat, goldRimGeo);

    // 2. Two-Tier Ivory Whipped-Cream Cake + Glossy Dark-Chocolate Ganache Drip
    const creamMat = new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      roughness: 0.56,
      metalness: 0.02,
    });
    const chocoDripMat = new THREE.MeshStandardMaterial({
      color: 0x3b1f16,
      roughness: 0.18,
      metalness: 0.12,
    });
    const spongeMat = new THREE.MeshStandardMaterial({
      color: 0xf4cf8b,
      roughness: 0.72,
    });
    const jamMat = new THREE.MeshStandardMaterial({
      color: 0xd92646,
      roughness: 0.28,
    });
    disposables.push(creamMat, chocoDripMat, spongeMat, jamMat);

    // Bottom Tier (with subtle 42° wedge cutout slot hidden when un-sliced, revealed when sliced!)
    const tier1R = 1.82;
    const tier1H = 1.05;
    const tier1Geo = new THREE.CylinderGeometry(tier1R, tier1R * 1.02, tier1H, 56);
    const tier1 = new THREE.Mesh(tier1Geo, creamMat);
    tier1.position.y = 0.04 + tier1H * 0.5;
    cakeRoot.add(tier1);
    disposables.push(tier1Geo);

    // Chocolate Ganache Cap + Organic Cascading Drips on Bottom Tier
    const dripCap1Geo = new THREE.CylinderGeometry(tier1R + 0.02, tier1R + 0.02, 0.1, 56);
    const dripCap1 = new THREE.Mesh(dripCap1Geo, chocoDripMat);
    dripCap1.position.y = 0.04 + tier1H - 0.03;
    cakeRoot.add(dripCap1);
    disposables.push(dripCap1Geo);

    const dropGeo = new THREE.CapsuleGeometry(0.055, 0.22, 6, 10);
    disposables.push(dropGeo);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const len = 0.55 + ((i * 37) % 10) * 0.11;
      const drop = new THREE.Mesh(dropGeo, chocoDripMat);
      drop.scale.set(1, len, 1);
      drop.position.set(
        Math.cos(a) * (tier1R + 0.012),
        0.04 + tier1H - 0.1 - len * 0.12,
        Math.sin(a) * (tier1R + 0.012)
      );
      cakeRoot.add(drop);
    }

    // Top Tier
    const tier2R = 1.24;
    const tier2H = 0.82;
    const tier2BaseY = 0.04 + tier1H;
    const tier2Geo = new THREE.CylinderGeometry(tier2R, tier2R * 1.02, tier2H, 48);
    const tier2 = new THREE.Mesh(tier2Geo, creamMat);
    tier2.position.y = tier2BaseY + tier2H * 0.5;
    cakeRoot.add(tier2);
    disposables.push(tier2Geo);

    const dripCap2Geo = new THREE.CylinderGeometry(tier2R + 0.02, tier2R + 0.02, 0.09, 48);
    const dripCap2 = new THREE.Mesh(dripCap2Geo, chocoDripMat);
    dripCap2.position.y = tier2BaseY + tier2H - 0.025;
    cakeRoot.add(dripCap2);
    disposables.push(dripCap2Geo);

    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.15;
      const len = 0.45 + ((i * 29) % 8) * 0.1;
      const drop = new THREE.Mesh(dropGeo, chocoDripMat);
      drop.scale.set(0.85, len, 0.85);
      drop.position.set(
        Math.cos(a) * (tier2R + 0.012),
        tier2BaseY + tier2H - 0.09 - len * 0.1,
        Math.sin(a) * (tier2R + 0.012)
      );
      cakeRoot.add(drop);
    }

    // Piped Whipped-Cream Rosettes Ring (bottom & top tier borders)
    const rosetteGeo = new THREE.SphereGeometry(0.11, 12, 10);
    rosetteGeo.scale(1.1, 0.78, 1.1);
    const pearlGeo = new THREE.SphereGeometry(0.048, 10, 8);
    disposables.push(rosetteGeo, pearlGeo);

    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const r1 = new THREE.Mesh(rosetteGeo, creamMat);
      r1.position.set(Math.cos(a) * (tier1R + 0.06), 0.11, Math.sin(a) * (tier1R + 0.06));
      cakeRoot.add(r1);
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r2 = new THREE.Mesh(rosetteGeo, creamMat);
      r2.position.set(
        Math.cos(a) * (tier2R + 0.05),
        tier2BaseY + 0.07,
        Math.sin(a) * (tier2R + 0.05)
      );
      cakeRoot.add(r2);

      // Golden sugar pearls along top tier rim
      const pearl = new THREE.Mesh(pearlGeo, goldMat);
      pearl.position.set(
        Math.cos(a + 0.17) * (tier2R - 0.12),
        tier2BaseY + tier2H + 0.04,
        Math.sin(a + 0.17) * (tier2R - 0.12)
      );
      cakeRoot.add(pearl);
    }

    // 3. Glossy Sculpted 3D Fresh Strawberries on Both Tiers
    const berryPts = [
      new THREE.Vector2(0.005, -0.14),
      new THREE.Vector2(0.08, -0.08),
      new THREE.Vector2(0.135, 0.02),
      new THREE.Vector2(0.12, 0.11),
      new THREE.Vector2(0.04, 0.15),
      new THREE.Vector2(0.005, 0.155),
    ];
    const berryGeo = new THREE.LatheGeometry(berryPts, 18);
    const berryMat = new THREE.MeshStandardMaterial({
      color: 0xd91c3e,
      emissive: 0x5c0a1a,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.08,
    });
    const leafGeo = new THREE.ConeGeometry(0.045, 0.1, 4);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
    disposables.push(berryGeo, berryMat, leafGeo, leafMat);

    // 8 strawberries crowning the top tier + 8 nestled around the lower ledge
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sbTop = createStrawberryMesh(berryGeo, berryMat, leafGeo, leafMat);
      sbTop.position.set(
        Math.cos(a) * 0.86,
        tier2BaseY + tier2H + 0.13,
        Math.sin(a) * 0.86
      );
      sbTop.rotation.set(0.18, -a, 0.15);
      cakeRoot.add(sbTop);

      const sbLow = createStrawberryMesh(berryGeo, berryMat, leafGeo, leafMat);
      sbLow.position.set(
        Math.cos(a + 0.4) * 1.54,
        tier2BaseY + 0.13,
        Math.sin(a + 0.4) * 1.54
      );
      sbLow.rotation.set(0.2, -a, -0.15);
      sbLow.scale.setScalar(0.92);
      cakeRoot.add(sbLow);
    }

    // 4. Cuttable 3D Cake Slice Wedge that Slides Out onto a Mini Side Dessert Plate!
    const sliceGroup = new THREE.Group();
    const wedgeShape = new THREE.Shape();
    wedgeShape.moveTo(0, 0);
    wedgeShape.lineTo(1.05, 0);
    wedgeShape.absarc(0, 0, 1.05, 0, 0.52, false);
    wedgeShape.closePath();

    const wedgeSpongeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
      depth: 0.62,
      bevelEnabled: false,
    });
    wedgeSpongeGeo.rotateX(-Math.PI / 2);
    const wedgeJamGeo = new THREE.ExtrudeGeometry(wedgeShape, {
      depth: 0.1,
      bevelEnabled: false,
    });
    wedgeJamGeo.rotateX(-Math.PI / 2);
    const wedgeTopGeo = new THREE.ExtrudeGeometry(wedgeShape, {
      depth: 0.1,
      bevelEnabled: false,
    });
    wedgeTopGeo.rotateX(-Math.PI / 2);
    const miniPlateGeo = new THREE.CylinderGeometry(0.92, 0.72, 0.06, 36);
    disposables.push(wedgeSpongeGeo, wedgeJamGeo, wedgeTopGeo, miniPlateGeo);

    const miniPlate = new THREE.Mesh(miniPlateGeo, porcelainMat);
    miniPlate.position.set(0.42, -0.02, -0.18);
    const wSponge = new THREE.Mesh(wedgeSpongeGeo, spongeMat);
    const wJam = new THREE.Mesh(wedgeJamGeo, jamMat);
    wJam.position.y = 0.28;
    const wTop = new THREE.Mesh(wedgeTopGeo, chocoDripMat);
    wTop.position.y = 0.62;
    const sliceBerry = createStrawberryMesh(berryGeo, berryMat, leafGeo, leafMat);
    sliceBerry.position.set(0.62, 0.82, -0.18);
    sliceGroup.add(miniPlate, wSponge, wJam, wTop, sliceBerry);
    sliceGroup.position.set(0, -0.82, 0);
    sliceGroup.scale.setScalar(0.001);
    cakeRoot.add(sliceGroup);

    // 5. Three Striped Birthday Candles + Animated Flickering Flames + Rising Smoke Sprites
    const candleColors = ["#F43F5E", "#38BDF8", "#F59E0B"];
    const candleOffsets: [number, number][] = [
      [-0.36, 0.1],
      [0, -0.16],
      [0.36, 0.1],
    ];
    const candleGeo = new THREE.CylinderGeometry(0.062, 0.066, 0.88, 20);
    const flameOuterGeo = new THREE.ConeGeometry(0.075, 0.28, 16);
    const flameCoreGeo = new THREE.SphereGeometry(0.052, 14, 14);
    const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xffc857 });
    const flameCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const smokeTex = makeSmokeTex();
    disposables.push(
      candleGeo,
      flameOuterGeo,
      flameCoreGeo,
      flameOuterMat,
      flameCoreMat,
      smokeTex
    );

    const candles: {
      flameGroup: THREE.Group;
      smokeSprite: THREE.Sprite;
      smokeT: number;
      wasLit: boolean;
    }[] = [];

    candleOffsets.forEach(([cx, cz], idx) => {
      const tex = makeStripeCandleTex(candleColors[idx]);
      const cMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
      disposables.push(tex, cMat);

      const cMesh = new THREE.Mesh(candleGeo, cMat);
      cMesh.position.set(cx, tier2BaseY + tier2H + 0.44, cz);
      cakeRoot.add(cMesh);

      const flameGroup = new THREE.Group();
      flameGroup.position.set(cx, tier2BaseY + tier2H + 0.94, cz);
      const fo = new THREE.Mesh(flameOuterGeo, flameOuterMat);
      fo.position.y = 0.09;
      const fc = new THREE.Mesh(flameCoreGeo, flameCoreMat);
      fc.position.y = 0.02;
      flameGroup.add(fo, fc);
      cakeRoot.add(flameGroup);

      const sMat = new THREE.SpriteMaterial({
        map: smokeTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      disposables.push(sMat);
      const smokeSprite = new THREE.Sprite(sMat);
      smokeSprite.position.set(cx, tier2BaseY + tier2H + 0.96, cz);
      smokeSprite.scale.setScalar(0.25);
      cakeRoot.add(smokeSprite);

      candles.push({ flameGroup, smokeSprite, smokeT: 0, wasLit: true });
    });

    // Smooth 360° orbit drag
    const drag = { down: false, lastX: 0, rotY: 0, velY: 0.0038 };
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
    let sliceProgress = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (!drag.down) {
        drag.velY = drag.velY * 0.94 + 0.0032 * 0.06;
        drag.rotY += drag.velY;
      }
      cakeRoot.rotation.y = drag.rotY;

      // Update each candle flame & post-extinguish curling white smoke
      candles.forEach((c, idx) => {
        const isLit = idx < candlesLitRef.current;
        c.flameGroup.visible = isLit;
        if (isLit) {
          const bend = blowingRef.current ? 0.55 + Math.sin(elapsed * 32 + idx) * 0.2 : 0;
          const flick = 1 + Math.sin(elapsed * 18 + idx * 2) * 0.1;
          c.flameGroup.rotation.z = bend;
          c.flameGroup.scale.set(
            flick * (blowingRef.current ? 0.82 : 1),
            (0.92 + Math.sin(elapsed * 14 + idx) * 0.14) * (blowingRef.current ? 0.72 : 1),
            flick
          );
          c.wasLit = true;
          c.smokeT = 0;
          (c.smokeSprite.material as THREE.SpriteMaterial).opacity = 0;
        } else if (c.wasLit) {
          c.smokeT += dt * 0.45;
          if (c.smokeT < 1) {
            const u = c.smokeT;
            const [cx, cz] = candleOffsets[idx];
            c.smokeSprite.position.set(
              cx + Math.sin(u * 8 + idx) * 0.14,
              tier2BaseY + tier2H + 0.98 + u * 1.35,
              cz
            );
            c.smokeSprite.scale.setScalar(0.2 + u * 0.65);
            (c.smokeSprite.material as THREE.SpriteMaterial).opacity =
              (1 - u) * 0.6;
          } else {
            (c.smokeSprite.material as THREE.SpriteMaterial).opacity = 0;
          }
        }
      });

      // Dynamic candlelight intensity
      const targetLight = candlesLitRef.current * 1.35;
      candlePointLight.intensity +=
        (targetLight + Math.sin(elapsed * 16) * (candlesLitRef.current > 0 ? 0.35 : 0) -
          candlePointLight.intensity) *
        Math.min(1, dt * 8);

      // Smoothly slide out cut cake slice onto front-right dessert plate (fits cleanly inside 390px mobile)
      const sliceTarget = slicedRef.current ? 1 : 0;
      sliceProgress += (sliceTarget - sliceProgress) * Math.min(1, dt * 6);
      if (sliceProgress > 0.01) {
        sliceGroup.visible = true;
        sliceGroup.scale.setScalar(Math.min(1, sliceProgress * 1.05));
        sliceGroup.position.set(
          0.66 * sliceProgress,
          -0.96 + Math.sin(sliceProgress * Math.PI) * 0.16,
          2.25 * sliceProgress
        );
      } else {
        sliceGroup.visible = false;
      }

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
      disposables.forEach((d) => d.dispose());
      composer?.dispose();
      renderer.dispose();
    };
  }, [preview]);

  // Layer 2: Starry Night + Celebratory Willow Fireworks Canvas
  useEffect(() => {
    const container = containerRef.current;
    const canvas = fxCanvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = container.clientWidth || 390;
    let h = container.clientHeight || 760;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      w = container.clientWidth || 390;
      h = container.clientHeight || 760;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const stars = Array.from({ length: preview ? 55 : 110 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 1.8,
      p: Math.random() * Math.PI * 2,
    }));

    const sparks: FwSpark[] = [];
    const palettes = [
      ["#FFE599", "#F59E0B", "#FFFBEB"],
      ["#FDA4AF", "#F43F5E", "#FFF1F2"],
      ["#7DD3FC", "#C4B5FD", "#FFFFFF"],
    ];

    const burstAt = (x: number, y: number) => {
      const pal = palettes[Math.floor(Math.random() * palettes.length)];
      const count = preview ? 42 : 78;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.1;
        const spd = 2.0 + Math.random() * 5.2;
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 0.6,
          alpha: 1,
          decay: 0.01 + Math.random() * 0.008,
          color: pal[i % pal.length],
          trail: [],
        });
      }
    };

    burstFwRef.current = () => {
      burstAt(w * 0.25, h * 0.24);
      window.setTimeout(() => burstAt(w * 0.75, h * 0.22), 240);
      window.setTimeout(() => burstAt(w * 0.5, h * 0.18), 520);
    };

    let t = 0;
    let rafId = 0;
    const loop = () => {
      rafId = window.requestAnimationFrame(loop);
      t += 1;
      ctx.clearRect(0, 0, w, h);

      for (const s of stars) {
        const a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.03 + s.p));
        ctx.fillStyle = `rgba(255, 245, 224, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (candlesLitRef.current === 0 && t % 52 === 0) {
        burstAt(w * (0.2 + Math.random() * 0.6), h * (0.14 + Math.random() * 0.24));
      }

      ctx.globalCompositeOperation = "lighter";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.trail.push([sp.x, sp.y]);
        if (sp.trail.length > 6) sp.trail.shift();
        sp.vx *= 0.968;
        sp.vy = sp.vy * 0.968 + 0.055;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.alpha -= sp.decay;
        if (sp.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }
        if (sp.trail.length > 1) {
          ctx.globalAlpha = sp.alpha;
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 2.2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(sp.trail[0][0], sp.trail[0][1]);
          for (let k = 1; k < sp.trail.length; k++) {
            ctx.lineTo(sp.trail[k][0], sp.trail[k][1]);
          }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };
    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      burstFwRef.current = null;
    };
  }, [preview]);

  const handleStart = () => {
    setStarted(true);
    onRequestMusicStart?.();
    burstFwRef.current?.();
  };

  // FPS-independent candle blow-out timer (~0.62s per candle while holding)
  useEffect(() => {
    if (!blowing || candlesLit <= 0) return;
    const timer = window.setInterval(() => {
      const nextLit = Math.max(0, candlesLitRef.current - 1);
      candlesLitRef.current = nextLit;
      setCandlesLit(nextLit);
      if (nextLit === 0) {
        blowingRef.current = false;
        setBlowing(false);
        playWishChime();
        burstFwRef.current?.();
        showToast("🎂 蜡烛全部吹灭！愿你许下的心愿统统成真 ✨");
      }
    }, 620);
    return () => window.clearInterval(timer);
  }, [blowing, candlesLit, showToast]);

  const handleStartBlow = () => {
    if (candlesLit <= 0) {
      setCandlesLit(3);
      showToast("🕯️ 重新点亮了 3 支生日蜡烛");
      return;
    }
    setBlowing(true);
    playBlowWhoosh();
  };

  const handleSliceCake = () => {
    const next = !sliced;
    setSliced(next);
    if (next) {
      playWishChime();
      showToast(`🍰 第一块草莓奶油蛋糕留给${config.recipient || "寿星"}！`);
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        background:
          "radial-gradient(ellipse at 50% 62%, #1d1522 0%, #0d0e18 48%, #05070d 95%)",
      }}
      className="relative h-full w-full overflow-hidden select-none"
    >
      <canvas
        ref={fxCanvasRef}
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      />
      <div
        ref={threeHostRef}
        className="absolute inset-0 z-10 h-full w-full cursor-grab active:cursor-grabbing"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-40 bg-gradient-to-t from-[#05070d]/92 via-[#05070d]/42 to-transparent" />

      {/* Editorial Birthday Title */}
      <AnimatePresence>
        {(started || preview) && (
          <motion.div
            initial={preview ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`pointer-events-none absolute inset-x-6 z-20 text-center ${
              preview ? "bottom-5" : "bottom-5 sm:bottom-8"
            }`}
          >
            <p
              className={`font-script-luxe tracking-wide text-[#f3d99d] drop-shadow-[0_2px_18px_rgba(232,201,135,0.55)] ${
                preview ? "text-3xl leading-none" : "text-3xl sm:text-5xl leading-none"
              }`}
            >
              Happy Birthday
            </p>
            <h1
              className={`font-serif-editorial mt-1 font-semibold tracking-[0.12em] text-[#FFF8EA] drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] ${
                preview ? "text-sm" : "text-base sm:text-2xl"
              }`}
            >
              {config.headline || "岁岁常欢愉 · 生日快乐"}
            </h1>
            {!preview && config.recipient && (
              <p className="mt-1 text-xs tracking-[0.18em] text-[#e8d5ad]/80">
                TO {config.recipient}
              </p>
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
              onClick={handleStart}
              className="inline-flex items-center gap-2.5 rounded-full border border-[#e8c987]/65 bg-[#101424]/90 px-7 py-3 text-sm font-medium tracking-[0.1em] text-[#FFF4DA] shadow-[0_8px_36px_rgba(0,0,0,0.65)] backdrop-blur-md transition hover:border-[#f8dfa4] active:scale-[0.97]"
            >
              <Sparkle size={16} weight="fill" className="text-[#f3d99d]" />
              <span>{config.coverPrompt || "音乐起，点亮生日蛋糕"}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single Crisp Toast */}
      <div className="pointer-events-none absolute inset-x-4 top-16 z-30 flex justify-center sm:top-20">
        <AnimatePresence mode="wait">
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              className="rounded-full border border-[#e8c987]/55 bg-[#070b15]/92 px-4 py-2 font-serif-editorial text-xs font-medium tracking-wider text-[#FFF7E6] shadow-2xl backdrop-blur-md sm:text-sm"
            >
              {toast.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Responsive Interactive Controls (Blow Candles + Cut Cake + Read Birthday Letter) */}
      <AnimatePresence>
        {started && !letterOpen && !preview && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute inset-x-3 bottom-[106px] z-30 flex flex-wrap items-center justify-center gap-2 sm:inset-x-auto sm:bottom-auto sm:left-4 sm:top-4 sm:justify-start"
          >
            <button
              type="button"
              onPointerDown={handleStartBlow}
              onPointerUp={() => setBlowing(false)}
              onPointerLeave={() => setBlowing(false)}
              onPointerCancel={() => setBlowing(false)}
              onContextMenu={(e) => e.preventDefault()}
              className={`inline-flex min-h-[38px] touch-none items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-lg backdrop-blur-md transition select-none ${
                blowing
                  ? "scale-95 border-amber-300 bg-amber-500/30 text-white"
                  : "border-amber-300/45 bg-[#191108]/88 text-amber-100 hover:border-amber-200"
              }`}
            >
              <Wind size={15} className="text-amber-300" />
              <span>
                {candlesLit > 0
                  ? blowing
                    ? `呼——吹灭中 (${candlesLit})`
                    : `长按吹蜡烛 (${candlesLit})`
                  : "重新点亮蜡烛"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSliceCake}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-rose-300/45 bg-[#1a0b12]/88 px-3.5 py-1.5 text-xs font-medium text-rose-100 shadow-lg backdrop-blur-md transition hover:border-rose-200 active:scale-95"
            >
              <Knife size={14} className="text-rose-300" />
              <span>{sliced ? "收起蛋糕块" : "切一块蛋糕"}</span>
            </button>

            <button
              type="button"
              onClick={() => setLetterOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e8c987]/45 bg-[#0b101d]/88 px-3.5 py-1.5 text-xs font-medium text-[#FFF4DA] shadow-lg backdrop-blur-md transition hover:border-[#f5dca2] active:scale-95"
            >
              <EnvelopeSimple size={14} className="text-[#e8c987]" />
              <span>读生日信</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Warm Candlelit Cotton-Ivory Birthday Letter */}
      <AnimatePresence>
        {started && letterOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLetterOpen(false)}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04060d]/78 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="flex w-full max-w-[440px] flex-col items-center"
            >
              <article
                style={{
                  background:
                    "linear-gradient(165deg, #FCF7EC 0%, #F7EFE0 55%, #EFE3CC 100%)",
                }}
                className="relative max-h-[76dvh] w-full overflow-y-auto rounded-[18px] border border-[#d6b26d]/65 px-7 py-7 text-[#2C2018] shadow-[0_32px_90px_rgba(0,0,0,0.85)] sm:px-9 sm:py-8"
              >
                <div
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(168, 131, 72, 0.14) 31px, rgba(168, 131, 72, 0.14) 32px)",
                    backgroundPositionY: "22px",
                  }}
                  className="pointer-events-none absolute inset-x-6 inset-y-6 opacity-80"
                />
                <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#b98d44]/30" />
                <button
                  type="button"
                  onClick={() => setLetterOpen(false)}
                  aria-label="合上生日信"
                  className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#2c2018]/8 text-[#6e553b] hover:bg-[#2c2018]/15"
                >
                  <X size={16} />
                </button>

                <div className="relative z-10 flex items-center gap-1.5 text-[#a1742c]">
                  <StarFour size={13} weight="fill" />
                  <span className="font-display-en text-[11px] font-semibold tracking-[0.24em] uppercase">
                    Birthday Letter
                  </span>
                </div>
                <p className="font-script-luxe relative z-10 mt-0.5 text-2xl leading-none text-[#9f263c]">
                  Happy Birthday
                </p>

                <div className="relative z-10 my-4 h-px w-full bg-gradient-to-r from-[#b98d44]/40 via-[#b98d44]/20 to-transparent" />

                <header className="font-serif-editorial relative z-10 text-lg font-bold text-[#2A1C15]">
                  {config.recipient || "今天过生日的你"}：
                </header>

                <div className="font-serif-editorial relative z-10 mt-3.5 space-y-3 text-[15.5px] leading-[2.05] text-[#3B2A20]">
                  {paragraphs.map((p, i) => (
                    <p key={`${i}-${p}`} style={{ textIndent: "2em" }}>
                      {p}
                    </p>
                  ))}
                </div>

                {config.sender && (
                  <footer className="relative z-10 mt-7 flex justify-end border-t border-[#b98d44]/22 pt-4">
                    <p className="font-serif-editorial text-sm font-semibold tracking-wider text-[#2A1C15]">
                      —— {config.sender}
                    </p>
                  </footer>
                )}
              </article>

              <button
                type="button"
                onClick={() => setLetterOpen(false)}
                className="mt-4 rounded-full border border-[#e8c987]/35 bg-[#0a101d]/80 px-5 py-2 text-xs font-medium tracking-[0.14em] text-[#f3d99d] backdrop-blur-md transition hover:border-[#e8c987]/70"
              >
                合上信笺，回到蛋糕
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
