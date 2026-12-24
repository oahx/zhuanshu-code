import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { AnimatePresence, motion } from "motion/react";
import {
  EnvelopeSimple,
  Fire,
  Key,
  Snowflake,
  Sparkle,
  StarFour,
  X,
} from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
  onRequestMusicStart?: () => void;
  replayToken?: number;
}

interface GlobeToast {
  id: number;
  text: string;
}

let globeAudioCtx: AudioContext | null = null;
function getAudioCtx(): AudioContext | null {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    if (!globeAudioCtx) globeAudioCtx = new Ctx();
    if (globeAudioCtx.state === "suspended") void globeAudioCtx.resume();
    return globeAudioCtx;
  } catch {
    return null;
  }
}

function playShakeChime() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Crystalline swirling glass chimes + soft snow whoosh
  const notes = [1174.66, 1396.91, 1760.0, 2093.0, 2349.32];
  notes.forEach((f, i) => {
    const t = now + i * 0.055;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.6);
  });
}

function playWindUpClicks() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Mechanical brass music-box ratchet ("咔哒 咔哒 咔哒 咔哒")
  for (let i = 0; i < 6; i++) {
    const t = now + i * 0.068;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(920 + i * 75, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.032);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.05);
  }
}

function playCutePop(high = true) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(high ? 520 : 380, now);
  osc.frequency.exponentialRampToValueAtTime(high ? 980 : 220, now + 0.14);
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.09, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}

function createSoftSnowTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(235,246,255,0.85)");
  g.addColorStop(0.7, "rgba(186,230,253,0.22)");
  g.addColorStop(1, "rgba(186,230,253,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createHeartSmokeTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.translate(32, 34);
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3) * 1.25;
    const y =
      -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      ) * 1.25;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = "rgba(255, 240, 220, 0.85)";
  ctx.lineWidth = 4;
  ctx.shadowColor = "rgba(255, 210, 160, 0.7)";
  ctx.shadowBlur = 8;
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// Fresnel rim-lit crystal glass dome shader (looks unmistakably like real hand-blown glass)
const GLASS_VERTEX = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const GLASS_FRAGMENT = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    float ndotv = clamp(dot(normalize(vNormalW), normalize(vViewDir)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.8);

    // Curved window specular highlight on upper-left of the glass dome
    vec3 lightDir1 = normalize(vec3(-0.55, 0.68, 0.48));
    vec3 halfVec1 = normalize(lightDir1 + normalize(vViewDir));
    float spec1 = pow(max(dot(normalize(vNormalW), halfVec1), 0.0), 42.0);

    vec3 lightDir2 = normalize(vec3(0.62, 0.35, 0.7));
    vec3 halfVec2 = normalize(lightDir2 + normalize(vViewDir));
    float spec2 = pow(max(dot(normalize(vNormalW), halfVec2), 0.0), 24.0) * 0.45;

    vec3 glassTint = mix(vec3(0.55, 0.78, 1.0), vec3(1.0, 0.94, 0.82), fresnel * 0.55);
    vec3 col = glassTint * (fresnel * 0.78) + vec3(1.0, 0.98, 0.94) * (spec1 * 0.9 + spec2);
    float alpha = clamp(fresnel * 0.52 + spec1 * 0.75 + spec2 * 0.3 + 0.04, 0.0, 0.82);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function SnowGlobeTemplate({
  config,
  preview = false,
  onRequestMusicStart,
  replayToken = 0,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [awake, setAwake] = useState(preview);
  const [hearthOn, setHearthOn] = useState(true);
  const [letterOpen, setLetterOpen] = useState(false);
  const [toast, setToast] = useState<GlobeToast | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const hearthRef = useRef(true);
  const actionsRef = useRef<{
    shake: () => void;
    windUp: () => void;
    toggleHearth: () => void;
  } | null>(null);

  useEffect(() => {
    hearthRef.current = hearthOn;
  }, [hearthOn]);

  useEffect(() => {
    if (replayToken > 0 && !preview) {
      setAwake(false);
      setHearthOn(true);
      setLetterOpen(false);
      setToast(null);
    }
  }, [replayToken, preview]);

  const showToast = (text: string) => {
    const id = Date.now() + Math.random();
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToast({ id, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, 2200);
  };

  const paragraphs = useMemo(
    () =>
      (
        config.letterBody ||
        "摇一摇这颗玻璃水晶球，就能看见漫天飞雪落在暖黄的小雪屋上。\n外面再冷，屋子里的壁炉和发条八音盒都会一直亮着。\n愿这个冬天温柔待你，岁岁平安喜乐。"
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
    scene.background = new THREE.Color("#050812");

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    const updateCamera = () => {
      const aspect = w / Math.max(1, h);
      const portrait = aspect < 0.85;
      camera.fov = portrait ? 45 : 38;
      camera.aspect = aspect;
      camera.position.set(0, 1.55, portrait ? 12.2 : 10.6);
      camera.lookAt(0, -0.1, 0);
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
    renderer.toneMappingExposure = 1.02;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    let composer: EffectComposer | null = null;
    try {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      composer.addPass(new RenderPass(scene, camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        0.38,
        0.5,
        0.62
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
    }

    const snowTex = createSoftSnowTex();
    const heartSmokeTex = createHeartSmokeTex();
    const disposables: { dispose: () => void }[] = [snowTex, heartSmokeTex];

    // Studio & moonlight lighting
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.65));
    const moonDir = new THREE.DirectionalLight(0xbae6fd, 1.25);
    moonDir.position.set(-4, 7, 5);
    scene.add(moonDir);
    const warmDir = new THREE.DirectionalLight(0xffe6b8, 1.35);
    warmDir.position.set(5, 5, 6);
    scene.add(warmDir);

    // Distant starry night sky
    const bgCount = preview ? 450 : 850;
    const bgPos = new Float32Array(bgCount * 3);
    for (let i = 0; i < bgCount; i++) {
      bgPos[i * 3] = (Math.random() - 0.5) * 44;
      bgPos[i * 3 + 1] = (Math.random() - 0.5) * 28;
      bgPos[i * 3 + 2] = -8 - Math.random() * 22;
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute("position", new THREE.BufferAttribute(bgPos, 3));
    const bgMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.16,
      map: snowTex,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(bgGeo, bgMat);
    const bgStars = new THREE.Points(bgGeo, bgMat);
    scene.add(bgStars);

    // Master globe container (shakes as a whole!)
    const globeShakeRoot = new THREE.Group();
    globeShakeRoot.position.y = 0.25;
    scene.add(globeShakeRoot);

    const turntable = new THREE.Group();
    globeShakeRoot.add(turntable);

    const GLOBE_RADIUS = 2.42;
    const GLOBE_CENTER_Y = 0.52;

    // 1. Sculpted Vintage Walnut & Champagne-Gold Pedestal Base
    const baseProfile = [
      new THREE.Vector2(0.01, -2.55),
      new THREE.Vector2(2.12, -2.55),
      new THREE.Vector2(2.16, -2.35),
      new THREE.Vector2(1.94, -2.22),
      new THREE.Vector2(1.78, -1.65),
      new THREE.Vector2(1.88, -1.5),
      new THREE.Vector2(1.72, -1.35),
      new THREE.Vector2(0.01, -1.35),
    ];
    const baseGeo = new THREE.LatheGeometry(baseProfile, 56);
    const walnutMat = new THREE.MeshStandardMaterial({
      color: 0x261614,
      roughness: 0.34,
      metalness: 0.22,
    });
    const baseMesh = new THREE.Mesh(baseGeo, walnutMat);
    turntable.add(baseMesh);

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xe6be68,
      emissive: 0x6b4a10,
      emissiveIntensity: 0.26,
      roughness: 0.24,
      metalness: 0.85,
    });
    const collarGeo = new THREE.TorusGeometry(1.78, 0.085, 16, 64);
    const collar = new THREE.Mesh(collarGeo, brassMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -1.42;
    turntable.add(collar);

    const rimBottomGeo = new THREE.TorusGeometry(2.08, 0.055, 14, 64);
    const rimBottom = new THREE.Mesh(rimBottomGeo, brassMat);
    rimBottom.rotation.x = Math.PI / 2;
    rimBottom.position.y = -2.42;
    turntable.add(rimBottom);

    // Front brass plaque
    const plaqueGeo = new THREE.BoxGeometry(1.15, 0.36, 0.08);
    const plaque = new THREE.Mesh(plaqueGeo, brassMat);
    plaque.position.set(0, -1.94, 1.84);
    turntable.add(plaque);

    // Interactive Brass Wind-Up Key on right side of pedestal
    const keyPivot = new THREE.Group();
    keyPivot.position.set(1.94, -1.96, 0);
    const stemGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.42, 14);
    stemGeo.rotateZ(Math.PI / 2);
    const keyStem = new THREE.Mesh(stemGeo, brassMat);
    const earGeo = new THREE.TorusGeometry(0.18, 0.045, 12, 24);
    const earTop = new THREE.Mesh(earGeo, brassMat);
    earTop.position.set(0.24, 0.16, 0);
    const earBot = new THREE.Mesh(earGeo, brassMat);
    earBot.position.set(0.24, -0.16, 0);
    const keyHitGeo = new THREE.SphereGeometry(0.55, 10, 10);
    const invisibleHitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const keyHit = new THREE.Mesh(keyHitGeo, invisibleHitMat);
    keyHit.position.set(0.22, 0, 0);
    keyPivot.add(keyStem, earTop, earBot, keyHit);
    turntable.add(keyPivot);

    disposables.push(
      baseGeo,
      walnutMat,
      brassMat,
      collarGeo,
      rimBottomGeo,
      plaqueGeo,
      stemGeo,
      earGeo,
      keyHitGeo,
      invisibleHitMat
    );

    // 2. Interior Snowy Landscape Mound
    const moundGeo = new THREE.SphereGeometry(
      GLOBE_RADIUS * 0.94,
      40,
      24,
      0,
      Math.PI * 2,
      Math.PI * 0.62,
      Math.PI * 0.38
    );
    const snowMoundMat = new THREE.MeshStandardMaterial({
      color: 0xeff6ff,
      roughness: 0.72,
      metalness: 0.05,
      emissive: 0x1e3a5f,
      emissiveIntensity: 0.14,
    });
    const moundCapGeo = new THREE.CylinderGeometry(1.96, 1.68, 0.28, 48);
    const mound = new THREE.Mesh(moundGeo, snowMoundMat);
    mound.position.y = GLOBE_CENTER_Y;
    const moundTop = new THREE.Mesh(moundCapGeo, snowMoundMat);
    moundTop.position.y = -0.82;
    turntable.add(mound, moundTop);
    disposables.push(moundGeo, moundCapGeo, snowMoundMat);

    // 3. Cozy Miniature Alpine Snow Cabin (click to toggle fireplace!)
    const cabinGroup = new THREE.Group();
    cabinGroup.position.set(-0.32, -0.34, -0.1);
    cabinGroup.rotation.y = 0.28;

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x5c3624,
      roughness: 0.78,
    });
    const wallGeo = new THREE.BoxGeometry(1.18, 0.76, 0.96);
    const wall = new THREE.Mesh(wallGeo, woodMat);
    cabinGroup.add(wall);

    // Pitched snowy roof
    const roofGeo = new THREE.ConeGeometry(0.98, 0.68, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roofSnowMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.65,
      emissive: 0x1e293b,
      emissiveIntensity: 0.12,
    });
    const roof = new THREE.Mesh(roofGeo, roofSnowMat);
    roof.position.y = 0.7;
    roof.scale.set(1.06, 1, 0.9);
    cabinGroup.add(roof);

    // Stone chimney
    const chimGeo = new THREE.BoxGeometry(0.22, 0.48, 0.22);
    const chimMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    const chimney = new THREE.Mesh(chimGeo, chimMat);
    chimney.position.set(0.32, 0.82, -0.14);
    cabinGroup.add(chimney);

    // Glowing fireplace windows + warm interior PointLight
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    const winGeo = new THREE.PlaneGeometry(0.24, 0.24);
    const winFrontL = new THREE.Mesh(winGeo, winMat);
    winFrontL.position.set(-0.28, 0.04, 0.486);
    const winFrontR = new THREE.Mesh(winGeo, winMat);
    winFrontR.position.set(0.28, 0.04, 0.486);
    const doorGeo = new THREE.PlaneGeometry(0.22, 0.36);
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x3b1f14, roughness: 0.7 });
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(0, -0.18, 0.486);
    const winSide = new THREE.Mesh(winGeo, winMat);
    winSide.position.set(0.595, 0.05, 0);
    winSide.rotation.y = Math.PI / 2;
    cabinGroup.add(winFrontL, winFrontR, door, winSide);

    const hearthLight = new THREE.PointLight(0xffb44c, 3.6, 5.2, 1.5);
    hearthLight.position.set(0, 0.05, 0.68);
    cabinGroup.add(hearthLight);

    const cabinHitGeo = new THREE.BoxGeometry(1.45, 1.45, 1.3);
    const cabinHit = new THREE.Mesh(cabinHitGeo, invisibleHitMat);
    cabinHit.position.y = 0.2;
    cabinGroup.add(cabinHit);
    turntable.add(cabinGroup);

    disposables.push(
      woodMat,
      wallGeo,
      roofGeo,
      roofSnowMat,
      chimGeo,
      chimMat,
      winMat,
      winGeo,
      doorGeo,
      doorMat,
      cabinHitGeo
    );

    // 4. Rising Heart Smoke Rings from the Cabin Chimney
    const smokeCount = 5;
    const smokeSprites: { sprite: THREE.Sprite; progress: number }[] = [];
    for (let i = 0; i < smokeCount; i++) {
      const sMat = new THREE.SpriteMaterial({
        map: heartSmokeTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      disposables.push(sMat);
      const sp = new THREE.Sprite(sMat);
      sp.scale.setScalar(0.22);
      cabinGroup.add(sp);
      smokeSprites.push({ sprite: sp, progress: i / smokeCount });
    }

    // 5. Miniature Glowing Pine Tree inside the Globe
    const miniTree = new THREE.Group();
    miniTree.position.set(0.86, -0.68, -0.35);
    const pineMat = new THREE.MeshStandardMaterial({
      color: 0x134e3a,
      roughness: 0.68,
    });
    const tierRadii = [0.52, 0.4, 0.28];
    const tierYs = [0.32, 0.68, 0.98];
    tierRadii.forEach((rad, i) => {
      const cg = new THREE.ConeGeometry(rad, 0.56, 16);
      disposables.push(cg);
      const cm = new THREE.Mesh(cg, pineMat);
      cm.position.y = tierYs[i];
      miniTree.add(cm);
    });
    const miniStarGeo = new THREE.OctahedronGeometry(0.09, 0);
    const miniStarMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
    const miniStar = new THREE.Mesh(miniStarGeo, miniStarMat);
    miniStar.position.y = 1.32;
    miniTree.add(miniStar);

    // Tiny glowing fairy beads on mini tree
    const fairyGeo = new THREE.SphereGeometry(0.036, 8, 8);
    const fairyColors = [0xff4d6d, 0xfde047, 0x7dd3fc, 0xfff1f2];
    for (let i = 0; i < 14; i++) {
      const u = i / 14;
      const a = i * 2.2;
      const r = (1 - u * 0.72) * 0.45;
      const fm = new THREE.MeshBasicMaterial({
        color: fairyColors[i % fairyColors.length],
      });
      disposables.push(fm);
      const dot = new THREE.Mesh(fairyGeo, fm);
      dot.position.set(Math.cos(a) * r, 0.16 + u * 0.96, Math.sin(a) * r);
      miniTree.add(dot);
    }
    disposables.push(pineMat, miniStarGeo, miniStarMat, fairyGeo);
    turntable.add(miniTree);

    // 6. Adorable Interactive Miniature 3D Snowman (click to hop & tip hat!)
    const snowman = new THREE.Group();
    const snowmanBaseY = -0.66;
    snowman.position.set(0.68, snowmanBaseY, 0.72);
    snowman.rotation.y = -0.45;

    const smWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const smBodyGeo = new THREE.SphereGeometry(0.24, 18, 16);
    const smHeadGeo = new THREE.SphereGeometry(0.17, 18, 16);
    const smBody = new THREE.Mesh(smBodyGeo, smWhite);
    smBody.position.y = 0.2;
    const smHead = new THREE.Mesh(smHeadGeo, smWhite);
    smHead.position.y = 0.52;

    // Red scarf + carrot nose + black top hat
    const scarfGeo = new THREE.TorusGeometry(0.155, 0.035, 10, 24);
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.5 });
    const scarf = new THREE.Mesh(scarfGeo, scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.39;

    const noseGeo = new THREE.ConeGeometry(0.032, 0.14, 10);
    noseGeo.rotateX(Math.PI / 2);
    const noseMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const nose = new THREE.Mesh(noseGeo, noseMat);
    nose.position.set(0, 0.52, 0.18);

    const hatGroup = new THREE.Group();
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
    const hatBrimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.03, 18);
    const hatTopGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.2, 18);
    const hatBrim = new THREE.Mesh(hatBrimGeo, hatMat);
    const hatTop = new THREE.Mesh(hatTopGeo, hatMat);
    hatTop.position.y = 0.1;
    hatGroup.add(hatBrim, hatTop);
    hatGroup.position.set(0, 0.67, 0);

    const smHitGeo = new THREE.SphereGeometry(0.46, 10, 10);
    const smHit = new THREE.Mesh(smHitGeo, invisibleHitMat);
    smHit.position.y = 0.4;

    snowman.add(smBody, smHead, scarf, nose, hatGroup, smHit);
    turntable.add(snowman);
    disposables.push(
      smWhite,
      smBodyGeo,
      smHeadGeo,
      scarfGeo,
      scarfMat,
      noseGeo,
      noseMat,
      hatMat,
      hatBrimGeo,
      hatTopGeo,
      smHitGeo
    );

    // 7. 1,600 Swirling Interior Snowflakes Strictly Bounded Inside the Glass Dome
    const flakeCount = preview ? 1000 : 1650;
    const fPos = new Float32Array(flakeCount * 3);
    const fVel = new Float32Array(flakeCount * 3);
    const innerR = GLOBE_RADIUS - 0.16;

    const resetFlake = (i: number, randomY = true) => {
      // Uniform distribution inside sphere above snow mound
      let x = 0;
      let y = 0;
      let z = 0;
      for (let tries = 0; tries < 8; tries++) {
        x = (Math.random() * 2 - 1) * innerR;
        y = randomY
          ? -0.65 + Math.random() * (innerR + 0.65)
          : innerR * (0.4 + Math.random() * 0.55);
        z = (Math.random() * 2 - 1) * innerR;
        if (x * x + y * y + z * z < innerR * innerR) break;
      }
      fPos[i * 3] = x;
      fPos[i * 3 + 1] = y + GLOBE_CENTER_Y;
      fPos[i * 3 + 2] = z;
      fVel[i * 3] = (Math.random() - 0.5) * 0.12;
      fVel[i * 3 + 1] = -(0.18 + Math.random() * 0.28);
      fVel[i * 3 + 2] = (Math.random() - 0.5) * 0.12;
    };
    for (let i = 0; i < flakeCount; i++) resetFlake(i, true);

    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.115,
      map: snowTex,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const interiorSnow = new THREE.Points(snowGeo, snowMat);
    turntable.add(interiorSnow);
    disposables.push(snowGeo, snowMat);

    // 8. Crystal Fresnel Glass Dome (rendered last with transparency)
    const domeGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
    const domeMat = new THREE.ShaderMaterial({
      vertexShader: GLASS_VERTEX,
      fragmentShader: GLASS_FRAGMENT,
      transparent: true,
      depthWrite: false,
    });
    const glassDome = new THREE.Mesh(domeGeo, domeMat);
    glassDome.position.y = GLOBE_CENTER_Y;
    glassDome.renderOrder = 10;
    globeShakeRoot.add(glassDome);
    disposables.push(domeGeo, domeMat);

    // Physics state for shake blizzard, wind-up spin, and snowman hop
    const phys = {
      shakeEnergy: 0,
      blizzardVortex: 0,
      windSpin: 0,
      musicBoxBoost: 0,
      snowmanHop: 0,
      rotY: 0,
      velY: 0.0028,
      tiltX: 0.08,
    };

    const triggerShake = () => {
      phys.shakeEnergy = 1.0;
      phys.blizzardVortex = 1.0;
      playShakeChime();
      for (let i = 0; i < flakeCount; i++) {
        const dx = fPos[i * 3];
        const dy = fPos[i * 3 + 1] - GLOBE_CENTER_Y;
        const dz = fPos[i * 3 + 2];
        const tangSpeed = 1.6 + Math.random() * 2.2;
        fVel[i * 3] = -dz * tangSpeed + (Math.random() - 0.5) * 1.4;
        fVel[i * 3 + 1] = 1.2 + Math.random() * 2.4 - dy * 0.4;
        fVel[i * 3 + 2] = dx * tangSpeed + (Math.random() - 0.5) * 1.4;
      }
      showToast("❄️ 呼——暴风雪在水晶球里卷起来啦！");
    };

    const triggerWindUp = () => {
      phys.windSpin = 1.0;
      phys.musicBoxBoost = 1.0;
      playWindUpClicks();
      onRequestMusicStart?.();
      showToast("🎵 咔哒咔哒~ 八音盒发条上满弦啦");
    };

    const triggerToggleHearth = () => {
      const next = !hearthRef.current;
      setHearthOn(next);
      playCutePop(next);
      showToast(
        next ? "🔥 小雪屋壁炉点亮了，烟囱飘出暖呼呼的爱心烟圈" : "🌙 小雪屋熄灯进入静谧雪夜"
      );
    };

    actionsRef.current = {
      shake: triggerShake,
      windUp: triggerWindUp,
      toggleHearth: triggerToggleHearth,
    };

    // DeviceMotion shake detection on mobile phones!
    let lastMotionShake = 0;
    const onDeviceMotion = (ev: DeviceMotionEvent) => {
      const acc = ev.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.sqrt(
        (acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2
      );
      if (mag > 22 && Date.now() - lastMotionShake > 1600) {
        lastMotionShake = Date.now();
        triggerShake();
      }
    };
    window.addEventListener("devicemotion", onDeviceMotion);

    // Drag-to-orbit + rapid horizontal wiggle shake + raycast clicking on cabin/key/snowman
    const raycaster = new THREE.Raycaster();
    const drag = {
      down: false,
      moved: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      wiggleAccum: 0,
      lastDir: 0,
    };

    const onDown = (e: PointerEvent) => {
      drag.down = true;
      drag.moved = false;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.wiggleAccum = 0;
    };

    const onMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (!drag.down) {
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
        const hovering =
          raycaster.intersectObjects([keyHit, cabinHit, smHit], false).length > 0;
        renderer.domElement.style.cursor = hovering ? "pointer" : "grab";
        return;
      }

      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      if (Math.abs(e.clientX - drag.startX) > 6 || Math.abs(e.clientY - drag.startY) > 6) {
        drag.moved = true;
      }
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      phys.velY = dx * 0.0075;
      phys.rotY += phys.velY;
      phys.tiltX = Math.max(-0.18, Math.min(0.32, phys.tiltX + dy * 0.0022));

      // Detect playful rapid mouse wiggle to shake the globe!
      const dir = Math.sign(dx);
      if (dir !== 0 && dir !== drag.lastDir && Math.abs(dx) > 14) {
        drag.wiggleAccum += 1;
        drag.lastDir = dir;
        if (drag.wiggleAccum >= 4 && phys.shakeEnergy < 0.2) {
          drag.wiggleAccum = 0;
          triggerShake();
        }
      }
    };

    const onUp = (e: PointerEvent) => {
      if (drag.down && !drag.moved) {
        const rect = renderer.domElement.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

        const hits = raycaster.intersectObjects([keyHit, smHit, cabinHit], false);
        if (hits.length > 0) {
          const hitObj = hits[0].object;
          if (hitObj === keyHit) {
            triggerWindUp();
          } else if (hitObj === smHit) {
            phys.snowmanHop = 1.0;
            playCutePop(true);
            showToast("⛄ 小雪人向你脱帽问好：冬日快乐呀！");
          } else if (hitObj === cabinHit) {
            triggerToggleHearth();
          }
        }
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

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Shake physical tilt of the entire glass globe
      if (phys.shakeEnergy > 0.001) {
        phys.shakeEnergy = Math.max(0, phys.shakeEnergy - dt * 1.35);
        globeShakeRoot.position.x =
          Math.sin(elapsed * 34) * 0.28 * phys.shakeEnergy;
        globeShakeRoot.rotation.z =
          Math.sin(elapsed * 34) * 0.14 * phys.shakeEnergy;
      } else {
        globeShakeRoot.position.x *= 0.85;
        globeShakeRoot.rotation.z *= 0.85;
      }

      phys.blizzardVortex = Math.max(0, phys.blizzardVortex - dt * 0.22);
      phys.windSpin = Math.max(0, phys.windSpin - dt * 0.85);
      phys.musicBoxBoost = Math.max(0, phys.musicBoxBoost - dt * 0.15);
      phys.snowmanHop = Math.max(0, phys.snowmanHop - dt * 2.4);

      // Spin brass wind-up key
      if (phys.windSpin > 0.01) {
        keyPivot.rotation.x += dt * 16 * phys.windSpin;
      } else if (phys.musicBoxBoost > 0.01) {
        keyPivot.rotation.x -= dt * 1.4 * phys.musicBoxBoost;
      }

      // Smooth turntable orbit (accelerates gently when wound up!)
      if (!drag.down) {
        const baseSpin = 0.0028 + phys.musicBoxBoost * 0.0085;
        phys.velY = phys.velY * 0.94 + baseSpin * 0.06;
        phys.rotY += phys.velY;
      }
      turntable.rotation.y = phys.rotY;
      globeShakeRoot.rotation.x += (phys.tiltX - globeShakeRoot.rotation.x) * 0.08;

      // Cabin fireplace flicker
      const litHearth = hearthRef.current;
      hearthLight.intensity = litHearth
        ? 3.2 + Math.sin(elapsed * 9) * 0.45 + Math.cos(elapsed * 15) * 0.25
        : 0;
      winMat.color.setHex(litHearth ? 0xffd166 : 0x1e293b);

      // Heart smoke rings drifting from chimney
      for (const s of smokeSprites) {
        if (!litHearth) {
          (s.sprite.material as THREE.SpriteMaterial).opacity *= 0.9;
          continue;
        }
        s.progress = (s.progress + dt * 0.24) % 1;
        const u = s.progress;
        s.sprite.position.set(
          0.32 + Math.sin(u * 5 + elapsed) * 0.12,
          1.12 + u * 1.15,
          -0.14 + Math.cos(u * 4) * 0.08
        );
        const sc = 0.16 + u * 0.34;
        s.sprite.scale.set(sc, sc, 1);
        const fade = u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8;
        (s.sprite.material as THREE.SpriteMaterial).opacity = fade * 0.65;
      }

      // Snowman cute hop + hat tip
      const hopArc = Math.sin(phys.snowmanHop * Math.PI);
      snowman.position.y = snowmanBaseY + hopArc * 0.32;
      hatGroup.position.y = 0.67 + hopArc * 0.18;
      hatGroup.rotation.z = hopArc * 0.38;

      // Update interior swirling snow physics strictly inside sphere
      const arr = snowGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < flakeCount; i++) {
        const ix = i * 3;
        let x = arr[ix];
        let y = arr[ix + 1] - GLOBE_CENTER_Y;
        let z = arr[ix + 2];

        // Vortex swirl + gentle fall
        if (phys.blizzardVortex > 0.02) {
          const swirl = phys.blizzardVortex * 1.8 * dt;
          fVel[ix] += -z * swirl;
          fVel[ix + 2] += x * swirl;
        }
        fVel[ix] = fVel[ix] * 0.986 + Math.sin(elapsed * 0.9 + i) * dt * 0.08;
        fVel[ix + 1] = fVel[ix + 1] * 0.985 - dt * (0.28 - phys.blizzardVortex * 0.12);
        fVel[ix + 2] = fVel[ix + 2] * 0.986 + Math.cos(elapsed * 0.8 + i) * dt * 0.08;

        x += fVel[ix] * dt;
        y += fVel[ix + 1] * dt;
        z += fVel[ix + 2] * dt;

        // Keep strictly inside the glass dome sphere
        const r2 = x * x + y * y + z * z;
        if (r2 > innerR * innerR) {
          const invR = innerR / Math.sqrt(r2);
          x *= invR * 0.98;
          y *= invR * 0.98;
          z *= invR * 0.98;
          fVel[ix] *= -0.35;
          fVel[ix + 1] *= -0.25;
          fVel[ix + 2] *= -0.35;
        }

        // Respawn gently at dome top when landing on the snowy floor
        if (y < -1.12) {
          if (phys.blizzardVortex > 0.15) {
            fVel[ix + 1] = 0.9 + Math.random() * 1.4;
            y = -1.08;
          } else {
            resetFlake(i, false);
            continue;
          }
        }

        arr[ix] = x;
        arr[ix + 1] = y + GLOBE_CENTER_Y;
        arr[ix + 2] = z;
      }
      snowGeo.attributes.position.needsUpdate = true;

      bgStars.rotation.y = elapsed * 0.012;

      if (composer) composer.render();
      else renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("devicemotion", onDeviceMotion);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      actionsRef.current = null;
      disposables.forEach((d) => d.dispose());
      composer?.dispose();
      renderer.dispose();
    };
  }, [preview, onRequestMusicStart]);

  const handleWake = () => {
    setAwake(true);
    onRequestMusicStart?.();
    actionsRef.current?.shake();
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050812] select-none">
      <div
        ref={hostRef}
        className="absolute inset-0 z-0 h-full w-full cursor-grab active:cursor-grabbing"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-[#050812]/92 via-[#050812]/40 to-transparent" />

      {/* Editorial Title (fades in once awakened) */}
      <AnimatePresence>
        {(awake || preview) && (
          <motion.div
            initial={preview ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className={`pointer-events-none absolute z-20 ${
              preview
                ? "inset-x-4 bottom-5 text-center"
                : "inset-x-6 bottom-5 text-center sm:bottom-8"
            }`}
          >
            <p
              className={`font-script-luxe tracking-wide text-[#f3d99d] drop-shadow-[0_2px_16px_rgba(232,201,135,0.55)] ${
                preview ? "text-3xl leading-none" : "text-3xl sm:text-5xl leading-none"
              }`}
            >
              {config.subtitle || "Winter Snow Globe"}
            </p>
            <h1
              className={`font-serif-editorial mt-1 font-medium tracking-[0.1em] text-[#FFF8EA] drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] ${
                preview ? "text-sm" : "text-base sm:text-2xl"
              }`}
            >
              {config.headline || "把整个冬天的雪与暖光装进水晶球送你"}
            </h1>
            {!preview && config.recipient && (
              <p className="mt-1 text-xs tracking-[0.18em] text-[#e8d5ad]/80">
                TO {config.recipient}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Initial Wake Pill */}
      <AnimatePresence>
        {!awake && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="absolute inset-x-0 bottom-12 z-30 flex justify-center px-6 sm:bottom-14"
          >
            <button
              type="button"
              onClick={handleWake}
              className="inline-flex items-center gap-2.5 rounded-full border border-[#e8c987]/65 bg-[#090f1e]/90 px-7 py-3 text-sm font-medium tracking-[0.1em] text-[#FFF4DA] shadow-[0_8px_36px_rgba(0,0,0,0.65),0_0_24px_rgba(125,211,252,0.2)] backdrop-blur-md transition hover:border-[#f8dfa4] active:scale-[0.97]"
            >
              <Sparkle size={16} weight="fill" className="text-[#f3d99d]" />
              <span>{config.coverPrompt || "轻触摇醒这颗冬日水晶球"}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single Crisp Toast Feedback */}
      <div className="pointer-events-none absolute inset-x-4 top-16 z-30 flex justify-center sm:top-20">
        <AnimatePresence mode="wait">
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.94 }}
              transition={{ duration: 0.28 }}
              className="rounded-full border border-[#e8c987]/55 bg-[#070b15]/92 px-4 py-2 font-serif-editorial text-xs font-medium tracking-wider text-[#FFF7E6] shadow-[0_10px_30px_rgba(0,0,0,0.75)] backdrop-blur-md sm:text-sm"
            >
              {toast.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Responsive Interactive Controls (Mobile centered above title; Desktop top-left) */}
      <AnimatePresence>
        {awake && !letterOpen && !preview && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-3 bottom-[118px] z-30 flex flex-wrap items-center justify-center gap-2 sm:inset-x-auto sm:bottom-auto sm:left-4 sm:top-4 sm:justify-start"
          >
            <button
              type="button"
              onClick={() => actionsRef.current?.shake()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-sky-300/45 bg-[#081326]/88 px-3.5 py-1.5 text-xs font-medium text-sky-100 shadow-lg backdrop-blur-md transition hover:border-sky-200 active:scale-95"
            >
              <Snowflake size={15} weight="fill" className="text-sky-300" />
              <span>摇一摇下雪</span>
            </button>

            <button
              type="button"
              onClick={() => actionsRef.current?.windUp()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e8c987]/45 bg-[#151008]/88 px-3.5 py-1.5 text-xs font-medium text-[#FFF4DA] shadow-lg backdrop-blur-md transition hover:border-[#f5dca2] active:scale-95"
            >
              <Key size={14} weight="fill" className="text-[#e8c987]" />
              <span>拧发条</span>
            </button>

            <button
              type="button"
              onClick={() => actionsRef.current?.toggleHearth()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-amber-400/40 bg-[#170e08]/88 px-3.5 py-1.5 text-xs font-medium text-amber-100 shadow-lg backdrop-blur-md transition hover:border-amber-300 active:scale-95"
            >
              <Fire
                size={14}
                weight={hearthOn ? "fill" : "regular"}
                className={hearthOn ? "text-amber-400" : "text-slate-400"}
              />
              <span>{hearthOn ? "壁炉已亮" : "点亮壁炉"}</span>
            </button>

            <button
              type="button"
              onClick={() => setLetterOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/20 bg-[#0b101d]/88 px-3.5 py-1.5 text-xs font-medium text-slate-100 shadow-lg backdrop-blur-md transition hover:border-[#e8c987]/60 active:scale-95"
            >
              <EnvelopeSimple size={14} className="text-[#e8c987]" />
              <span>读卡片</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dark Opaque Frosted Winter Card Modal */}
      <AnimatePresence>
        {awake && letterOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLetterOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-md"
          >
            <motion.article
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[80dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#e8c987]/30 bg-[#080d18]/95 p-6 text-[#FFF7E8] shadow-[0_28px_80px_rgba(0,0,0,0.85)] sm:p-7"
            >
              <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-[#e8c987]/16" />
              <button
                type="button"
                onClick={() => setLetterOpen(false)}
                aria-label="合上卡片"
                className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/6 text-[#e8d5ad] transition hover:bg-white/15 hover:text-white"
              >
                <X size={16} />
              </button>

              <div className="flex items-center gap-2 text-[#e8c987]">
                <StarFour size={14} weight="fill" />
                <span className="font-display-en text-xs tracking-[0.22em] uppercase">
                  Snow Globe Note
                </span>
              </div>

              <header className="font-serif-editorial mt-3 pr-8 text-lg font-semibold text-[#FFF7E8]">
                {config.recipient || "亲爱的你"}：
              </header>

              <div className="font-serif-editorial mt-3.5 space-y-2.5 text-[15px] leading-[1.85] text-[#FFF4E0]/90">
                {paragraphs.map((p, i) => (
                  <p key={`${i}-${p}`} style={{ textIndent: "2em" }}>
                    {p}
                  </p>
                ))}
              </div>

              {config.sender && (
                <footer className="font-serif-editorial mt-5 text-right text-sm tracking-wider text-[#f3d99d]">
                  —— {config.sender}
                </footer>
              )}
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
