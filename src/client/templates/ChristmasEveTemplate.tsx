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
    float baseAlpha = 0.26;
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

function createPeaceAppleMesh(): THREE.Group {
  const group = new THREE.Group();

  // Organic plump apple silhouette via LatheGeometry (dimpled top & bottom)
  const pts: THREE.Vector2[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI; // 0 (bottom) -> PI (top)
    const r = Math.sin(t) * (0.34 + 0.065 * Math.sin(t * 2 - 0.35));
    // Slight inward dimples at poles
    const dimple = Math.pow(Math.cos(t), 4) * 0.095;
    const y = -Math.cos(t) * 0.34 + (t < Math.PI / 2 ? dimple : -dimple);
    pts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }

  const appleGeo = new THREE.LatheGeometry(pts, 40);
  const appleMat = new THREE.MeshStandardMaterial({
    color: 0xc81e3a,
    emissive: 0x6e0b1e,
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.18,
  });
  const appleBody = new THREE.Mesh(appleGeo, appleMat);
  group.add(appleBody);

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
  const leafMesh = new THREE.Mesh(
    leafGeo,
    new THREE.MeshStandardMaterial({
      color: 0xf7dc94,
      emissive: 0x8f6620,
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.7,
      side: THREE.DoubleSide,
    })
  );
  leafMesh.position.set(0.02, 0.34, 0.01);
  leafMesh.rotation.set(0.25, 0.3, 0.35);
  group.add(leafMesh);

  // Subtle champagne halo ring floating around the peace apple
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.007, 8, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffe29a,
      transparent: true,
      opacity: 0.42,
    })
  );
  halo.rotation.x = Math.PI * 0.46;
  halo.position.y = -0.04;
  halo.name = "appleHalo";
  group.add(halo);

  return group;
}

function AppleIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.7 5.2c.6-1.4 1.9-2.4 3.4-2.5.1 1.4-.5 2.7-1.6 3.5-.8.6-1.9.9-2.9.8-.1-1 .3-1.4 1.1-1.8z" />
      <path d="M16.8 7.5c-1.8 0-2.9 1-4.1 1-1.2 0-2.5-1-4.2-1C5.6 7.5 3.5 9.9 3.5 13.4c0 3.7 2.5 8 5.2 8 1.2 0 1.9-.7 3.3-.7 1.3 0 2 .7 3.3.7 2.7 0 5.2-4.2 5.2-8 0-3.4-2.1-5.9-3.7-5.9z" />
    </svg>
  );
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
  const [appleAccepted, setAppleAccepted] = useState(false);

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
      setAppleAccepted(false);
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
      // Generous cinema framing so full tree + topper + base reflections + bottom text all breathe cleanly
      camera.position.set(0, 1.05, isPortrait ? 17.6 : 15.6);
      camera.lookAt(0, -0.25, 0);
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

    // Master rotating world root elevated slightly so bottom title sits on dark starry night
    const worldGroup = new THREE.Group();
    worldGroup.position.y = 0.45;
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

    // 4b. Warm Studio Lighting + Sculpted 3D Ruby-Gold 平安果 (Peace Apples) at the tree base
    const appleAmb = new THREE.AmbientLight(0xffe8c2, 0.85);
    scene.add(appleAmb);
    const appleKey = new THREE.PointLight(0xffcf7a, 4.2, 16, 1.5);
    appleKey.position.set(2.8, 0.2, 5.2);
    scene.add(appleKey);
    const appleRim = new THREE.PointLight(0xff5e7e, 2.4, 12, 1.6);
    appleRim.position.set(-3.2, -1.2, 3.6);
    scene.add(appleRim);

    const peaceAppleMain = createPeaceAppleMesh();
    peaceAppleMain.position.set(2.35, treeBottom + 0.34, 1.45);
    peaceAppleMain.scale.setScalar(1.22);
    worldGroup.add(peaceAppleMain);

    const peaceAppleMini = createPeaceAppleMesh();
    peaceAppleMini.position.set(-2.15, treeBottom + 0.24, 1.85);
    peaceAppleMini.scale.setScalar(0.86);
    worldGroup.add(peaceAppleMini);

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

    let burstCursor = 0;
    const spawnBurst = (origin: THREE.Vector3, count = 80) => {
      for (let i = 0; i < count; i++) {
        const idx = (burstCursor + i) % maxBurst;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 1.1 + Math.random() * 2.5;
        burstPos[idx * 3] = origin.x;
        burstPos[idx * 3 + 1] = origin.y;
        burstPos[idx * 3 + 2] = origin.z;
        burstVel[idx * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        burstVel[idx * 3 + 1] = Math.cos(phi) * speed * 0.9 + 0.55;
        burstVel[idx * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
        burstLife[idx] = 1.0;
        const c = ornamentCols[idx % ornamentCols.length];
        burstCol[idx * 3] = c.r;
        burstCol[idx * 3 + 1] = c.g;
        burstCol[idx * 3 + 2] = c.b;
      }
      burstCursor = (burstCursor + count) % maxBurst;
    };

    const raycaster = new THREE.Raycaster();
    const clickPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hitPoint = new THREE.Vector3();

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
      if (!drag.down) return;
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
        triggerBurstRef.current?.(ndcX, ndcY);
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
        bloomPass.strength = theme.bloomStrength * (0.76 + iw.progress * 0.3);
      }

      if (!drag.down) {
        drag.velY = drag.velY * 0.94 + 0.0026 * 0.06;
        drag.rotY += drag.velY;
      }
      worldGroup.rotation.y = drag.rotY;
      worldGroup.rotation.x += (drag.tiltX - worldGroup.rotation.x) * 0.08;

      topper.rotation.y = -elapsed * 0.6;
      const topScale =
        (0.8 + iw.progress * 0.25) * (1 + Math.sin(elapsed * 2.8) * 0.045);
      topper.scale.setScalar(topScale);
      const r1 = topper.getObjectByName("ring1");
      const r2 = topper.getObjectByName("ring2");
      if (r1) r1.rotation.z = elapsed * 0.7;
      if (r2) r2.rotation.z = -elapsed * 0.52;

      // Gentle levitation & shimmer on the 3D 平安果
      peaceAppleMain.rotation.y = elapsed * 0.55;
      peaceAppleMain.position.y =
        treeBottom + 0.34 + Math.sin(elapsed * 1.6) * 0.08;
      peaceAppleMini.rotation.y = -elapsed * 0.48 + 1.2;
      peaceAppleMini.position.y =
        treeBottom + 0.24 + Math.cos(elapsed * 1.45 + 0.6) * 0.065;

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

      {/* Editorial Cinema Title */}
      <div
        className={`pointer-events-none absolute z-20 ${
          preview
            ? "inset-x-4 bottom-5 text-center"
            : "inset-x-6 bottom-6 text-center sm:bottom-8"
        }`}
      >
        <p
          style={{ color: theme.accentText }}
          className={`font-script-luxe tracking-wide drop-shadow-[0_2px_18px_rgba(232,201,135,0.55)] ${
            preview
              ? "text-3xl leading-none"
              : "text-4xl sm:text-5xl leading-none"
          }`}
        >
          {config.subtitle || "Silent Night"}
        </p>
        <h1
          className={`font-serif-editorial mt-1 font-medium tracking-[0.14em] text-[#FFF8EA] drop-shadow-[0_2px_14px_rgba(0,0,0,0.95)] ${
            preview ? "text-sm" : "text-lg sm:text-2xl"
          }`}
        >
          {config.headline || "平安夜快乐 · 愿岁岁常安"}
        </h1>
        {!preview && config.recipient && (
          <p className="mt-1.5 text-xs tracking-[0.18em] text-[#e8d5ad]/80">
            TO {config.recipient} · 拖拽可 360° 观赏 · 轻点夜空放星光
          </p>
        )}
      </div>

      {/* Stage 1: Floating Midnight-Gold Ignite Pill */}
      <AnimatePresence>
        {!lit && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-x-0 bottom-28 z-30 flex justify-center px-6"
          >
            <button
              type="button"
              onClick={handleIgnite}
              className="group inline-flex items-center gap-2.5 rounded-full border border-[#e8c987]/60 bg-[#080d1a]/88 px-7 py-3 text-sm font-medium tracking-[0.1em] text-[#FFF4DA] shadow-[0_8px_36px_rgba(0,0,0,0.65),0_0_24px_rgba(232,201,135,0.22)] backdrop-blur-md transition hover:border-[#f8dfa4] hover:bg-[#11192c] active:scale-[0.97]"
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

      {/* Stage 2: Compact Top-Left Envelope & Peace Apple Trigger */}
      <AnimatePresence>
        {lit && !letterOpen && !preview && (
          <motion.button
            type="button"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            onClick={() => setLetterOpen(true)}
            className="absolute left-4 top-4 z-30 inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#e8c987]/45 bg-[#0a101d]/82 px-4 py-2 text-xs font-medium tracking-wider text-[#FFF4DA] shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md transition hover:border-[#f5dca2]/80 hover:bg-[#131d31] active:scale-[0.97]"
          >
            <AppleIcon className="h-4 w-4 text-rose-400 drop-shadow-[0_0_8px_rgba(251,113,133,0.65)]" />
            <span>收下平安果 · 读信</span>
            <EnvelopeSimple size={14} className="text-[#e8c987]" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Stage 3: Luxury Dark-Velvet & Gold-Foil Christmas Eve Letter */}
      <AnimatePresence>
        {lit && letterOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLetterOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          >
            <motion.article
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="glass-luxe relative max-h-[82dvh] w-full max-w-md overflow-y-auto rounded-2xl p-6 text-[#FFF7E8] sm:p-7"
            >
              <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-[#e8c987]/18" />

              <button
                type="button"
                onClick={() => setLetterOpen(false)}
                aria-label="合上信笺"
                className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/6 text-[#e8d5ad] transition hover:bg-white/15 hover:text-white"
              >
                <X size={16} />
              </button>

              <div className="flex items-center gap-2 text-[#e8c987]">
                <StarFour size={14} weight="fill" />
                <span className="font-display-en text-xs tracking-[0.22em] uppercase">
                  Christmas Eve · Peace Apple
                </span>
              </div>

              {/* Luminous Ruby-Gold 平安果 Gift Emblem */}
              <div className="mt-4 flex items-center gap-3.5 rounded-xl border border-rose-400/25 bg-gradient-to-r from-rose-950/45 via-[#181218]/65 to-amber-950/35 px-4 py-3">
                <div className="animate-float-gentle flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#e8c987]/40 bg-gradient-to-br from-rose-500/85 via-rose-600/80 to-rose-900 text-[#fff5e1] shadow-[0_0_24px_rgba(244,63,94,0.45)]">
                  <AppleIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-serif-editorial text-sm font-semibold text-[#FFF4DA]">
                    送你一颗平安夜红苹果
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#e8d5ad]/80">
                    {appleAccepted
                      ? "已收下这份祝福 · 愿你岁岁平安，喜乐常伴 ✨"
                      : "平平安安，顺遂无忧，今晚也要做个甜梦"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAppleAccepted(true);
                    triggerBurstRef.current?.(0, 0.15);
                  }}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                    appleAccepted
                      ? "border border-[#e8c987]/40 bg-[#e8c987]/18 text-[#f5dca2]"
                      : "bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-md hover:brightness-110 active:scale-95"
                  }`}
                >
                  {appleAccepted ? "已收下" : "收下平安果"}
                </button>
              </div>

              <header className="font-serif-editorial mt-4 pr-8 text-lg font-semibold tracking-wide text-[#FFF7E8]">
                {config.recipient || "亲爱的你"}：
              </header>

              {config.photoUrl && (
                <div className="my-4 overflow-hidden rounded-xl border border-[#e8c987]/35 bg-black/40 p-1.5 shadow-lg">
                  <img
                    src={config.photoUrl}
                    alt="平安夜回忆合照"
                    className="max-h-52 w-full rounded-lg object-cover"
                  />
                </div>
              )}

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
