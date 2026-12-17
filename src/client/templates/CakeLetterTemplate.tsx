import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { motion, AnimatePresence } from "motion/react";
import { EnvelopeSimple, X } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
  onRequestMusicStart?: () => void;
  replayToken?: number;
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  isStarShape: boolean;
  color: string;
  phase: number;
  speed: number;
}

interface PlumeParticle {
  t: number;
  speed: number;
  offsetY: number;
  size: number;
  color: string;
  isStar: boolean;
  wobble: number;
}

interface FwRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  palette: string[];
}

interface FwStreak {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  len: number;
  history: [number, number][];
}

function draw5Star(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function makeCandleTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#E0F2FE";
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = "#38BDF8";
  for (let y = -128; y < 384; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y + 64);
    ctx.lineTo(128, y + 82);
    ctx.lineTo(0, y + 18);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createHeartShape(scale = 1): THREE.Shape {
  const s = new THREE.Shape();
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3) * 0.085 * scale;
    const y =
      (13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)) *
      0.085 *
      scale;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  return s;
}

function createGoldStarMesh(size = 0.085): THREE.Mesh {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? size : size * 0.44;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.025,
    bevelEnabled: false,
  });
  const mat = new THREE.MeshStandardMaterial({
    color: 0xe6b450,
    roughness: 0.35,
    metalness: 0.65,
    emissive: 0x5c3c08,
    emissiveIntensity: 0.45,
  });
  return new THREE.Mesh(geo, mat);
}

export function CakeLetterTemplate({
  config,
  preview = false,
  onRequestMusicStart,
  replayToken = 0,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const starsRef = useRef<HTMLCanvasElement>(null);
  const threeHostRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);

  const [started, setStarted] = useState(preview);
  const [letterOpen, setLetterOpen] = useState(false);

  const startedRef = useRef(started);
  const flameAnchorRef = useRef({ x: 0.5, y: 0.54 });
  const burstNowRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    startedRef.current = started;
  }, [started]);

  useEffect(() => {
    if (replayToken > 0 && !preview) {
      setStarted(false);
      setLetterOpen(false);
    }
  }, [replayToken, preview]);

  const paragraphs = useMemo(
    () =>
      (
        config.letterBody ||
        "祝你生日快乐！\n愿你岁岁无忧，前程似锦！\n今天吃点好吃的，好好放松一下。"
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.letterBody]
  );

  // Layer 1: Twinkling colorful starfield canvas
  useEffect(() => {
    const container = containerRef.current;
    const canvas = starsRef.current;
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

    const colors = [
      "#FFF5D9",
      "#FDE68A",
      "#FDA4AF",
      "#93C5FD",
      "#C4B5FD",
      "#FFFFFF",
    ];
    const stars: BgStar[] = Array.from({ length: preview ? 65 : 135 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() < 0.16 ? 3.2 + Math.random() * 3.4 : 0.9 + Math.random() * 1.9,
      isStarShape: Math.random() < 0.18,
      color: colors[Math.floor(Math.random() * colors.length)],
      phase: Math.random() * Math.PI * 2,
      speed: 0.02 + Math.random() * 0.035,
    }));

    let rafId = 0;
    let t = 0;
    const loop = () => {
      rafId = window.requestAnimationFrame(loop);
      t += 1;
      ctx.clearRect(0, 0, w, h);

      for (const s of stars) {
        const a = 0.25 + 0.72 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.globalAlpha = a;
        ctx.fillStyle = s.color;
        const sx = s.x * w;
        const sy = s.y * h;
        if (s.isStarShape) {
          draw5Star(ctx, sx, sy, s.r, s.r * 0.42);
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };
    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [preview]);

  // Layer 2: Real Three.js 3D Heart-Shaped Chocolate Birthday Cake
  useEffect(() => {
    const host = threeHostRef.current;
    if (!host) return;

    let w = host.clientWidth || 390;
    let h = host.clientHeight || 760;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 100);
    const updateCameraPos = () => {
      const portrait = h > w;
      camera.position.set(0, 3.25, portrait ? 10.6 : 9.1);
      camera.lookAt(0, 0.1, 0);
    };
    updateCameraPos();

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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    // Warm studio lighting
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.72));
    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.45);
    keyLight.position.set(3.5, 6.5, 5.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimLight.position.set(-4.5, 3.2, -4.0);
    scene.add(rimLight);

    const candleLight = new THREE.PointLight(0xffb84d, 3.6, 6.5, 1.6);
    candleLight.position.set(0, 1.85, 0);
    scene.add(candleLight);

    // Master cake turntable positioned neatly in lower half leaving generous sky for letter & fireworks
    const cakeRoot = new THREE.Group();
    cakeRoot.position.set(0, -1.62, 0);
    scene.add(cakeRoot);

    // White porcelain plate
    const plateGeo = new THREE.CylinderGeometry(2.12, 1.88, 0.12, 64);
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0xeef1f5,
      roughness: 0.25,
      metalness: 0.08,
    });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.y = -0.06;
    cakeRoot.add(plate);

    // Heart-shaped dark chocolate cake body
    const heartShape = createHeartShape(1.0);
    const cakeGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 1.02,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.045,
      bevelSegments: 4,
      curveSegments: 48,
    });
    cakeGeo.rotateX(-Math.PI / 2);
    cakeGeo.center();

    const chocoMat = new THREE.MeshStandardMaterial({
      color: 0x221515,
      roughness: 0.42,
      metalness: 0.08,
    });
    const cakeMesh = new THREE.Mesh(cakeGeo, chocoMat);
    cakeMesh.position.y = 0.56;
    cakeRoot.add(cakeMesh);

    // Delicate mid-cake chocolate-gold seam line
    const seamGeo = new THREE.ExtrudeGeometry(createHeartShape(1.018), {
      depth: 0.03,
      bevelEnabled: false,
      curveSegments: 48,
    });
    seamGeo.rotateX(-Math.PI / 2);
    seamGeo.center();
    const seamMat = new THREE.MeshStandardMaterial({
      color: 0x452721,
      roughness: 0.5,
    });
    const seamMesh = new THREE.Mesh(seamGeo, seamMat);
    seamMesh.position.y = 0.52;
    cakeRoot.add(seamMesh);

    // Colorful pastel sprinkles scattered on cake top & plate rim
    const sprinkleColors = [
      0xff8fab, 0xfde047, 0x38bdf8, 0xc084fc, 0xfb923c, 0xfff1f2, 0x6ee7b7,
    ];
    const discGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.032, 12);

    for (let i = 0; i < 95; i++) {
      const t = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * 0.88;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.085 * rad;
      const hz =
        -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        ) *
        0.085 *
        rad;
      const col =
        sprinkleColors[Math.floor(Math.random() * sprinkleColors.length)];
      const m = new THREE.Mesh(
        discGeo,
        new THREE.MeshStandardMaterial({
          color: col,
          roughness: 0.3,
          emissive: col,
          emissiveIntensity: 0.14,
        })
      );
      const s = 0.65 + Math.random() * 0.9;
      m.scale.set(s, 1, s);
      m.position.set(hx, 1.13 + Math.random() * 0.025, hz - 0.12);
      cakeRoot.add(m);
    }

    // Plate rim sprinkles
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.52 + Math.random() * 0.48;
      const col =
        sprinkleColors[Math.floor(Math.random() * sprinkleColors.length)];
      const m = new THREE.Mesh(
        discGeo,
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })
      );
      const s = 0.5 + Math.random() * 0.7;
      m.scale.set(s, 0.8, s);
      m.position.set(Math.cos(a) * r, 0.015, Math.sin(a) * r);
      cakeRoot.add(m);
    }

    // Gold stars decorating the chocolate cake walls
    for (let i = 0; i < 22; i++) {
      const t = (i / 22) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.088;
      const hz =
        -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        ) * 0.088;
      const star = createGoldStarMesh(i % 3 === 0 ? 0.095 : 0.068);
      star.position.set(
        hx * 1.03,
        0.24 + (i % 3) * 0.28 + Math.sin(i) * 0.06,
        hz * 1.03 - 0.12
      );
      star.lookAt(hx * 3, star.position.y, hz * 3 - 0.12);
      cakeRoot.add(star);
    }

    // Blue & white striped candle in the center
    const candleGeo = new THREE.CylinderGeometry(0.085, 0.09, 1.28, 24);
    const candleMat = new THREE.MeshStandardMaterial({
      map: makeCandleTexture(),
      roughness: 0.35,
    });
    const candle = new THREE.Mesh(candleGeo, candleMat);
    candle.position.set(0, 1.74, -0.06);
    cakeRoot.add(candle);

    // Glowing teardrop candle flame
    const flameGeo = new THREE.ConeGeometry(0.095, 0.36, 18);
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xffdf78,
    });
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(0, 2.55, -0.06);
    cakeRoot.add(flame);

    const flameCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    flameCore.position.set(0, 2.47, -0.06);
    cakeRoot.add(flameCore);

    const flameWorldVec = new THREE.Vector3();

    const resize = () => {
      w = host.clientWidth || 390;
      h = host.clientHeight || 760;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      updateCameraPos();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let rafId = 0;
    let time = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      time += 0.012;

      cakeRoot.rotation.y = time * 0.55;
      const flicker = 1 + Math.sin(time * 18) * 0.08 + Math.cos(time * 27) * 0.05;
      flame.scale.set(flicker, 0.95 + Math.sin(time * 15) * 0.12, flicker);
      candleLight.intensity = 3.2 + Math.sin(time * 16) * 0.55;

      // Project exact candle flame tip to normalized screen coordinates for the ribbon plume
      flame.getWorldPosition(flameWorldVec);
      flameWorldVec.project(camera);
      flameAnchorRef.current = {
        x: (flameWorldVec.x * 0.5 + 0.5),
        y: (-flameWorldVec.y * 0.5 + 0.5),
      };

      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.dispose();
    };
  }, []);

  // Layer 3: Sweeping Rainbow Candle Plume + Timed Starburst Fireworks
  useEffect(() => {
    const container = containerRef.current;
    const canvas = fxRef.current;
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

    const plumeColors = [
      "#FDE047",
      "#FB923C",
      "#FDA4AF",
      "#38BDF8",
      "#C4B5FD",
      "#FFFBEB",
    ];
    const plume: PlumeParticle[] = Array.from(
      { length: preview ? 60 : 120 },
      () => ({
        t: Math.random(),
        speed: 0.0055 + Math.random() * 0.006,
        offsetY: (Math.random() - 0.5) * 46,
        size: 3.0 + Math.random() * 8.5,
        color: plumeColors[Math.floor(Math.random() * plumeColors.length)],
        isStar: Math.random() < 0.38,
        wobble: Math.random() * Math.PI * 2,
      })
    );

    const rockets: FwRocket[] = [];
    const streaks: FwStreak[] = [];
    const fwPalettes = [
      ["#FF3366", "#FF8FAB", "#FDE047", "#FFF1F2"],
      ["#FBBF24", "#FB923C", "#FEF08A", "#FFFFFF"],
      ["#38BDF8", "#F472B6", "#6EE7B7", "#FFF1F2"],
      ["#FB7185", "#C084FC", "#FDE68A", "#FFFFFF"],
    ];

    const explode = (x: number, y: number, palette: string[]) => {
      const rays = preview ? 54 : 108;
      for (let i = 0; i < rays; i++) {
        const angle = (Math.PI * 2 * i) / rays + (Math.random() - 0.5) * 0.08;
        const speed = 2.4 + Math.random() * 6.2;
        streaks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.009,
          color: palette[i % palette.length],
          len: 9,
          history: [],
        });
      }
    };

    const launchRocket = (tx?: number, ty?: number) => {
      // Favor left/right sky wings so fireworks shine vividly beside the top letter
      const side = Math.random() < 0.5 ? 0.2 + Math.random() * 0.2 : 0.62 + Math.random() * 0.22;
      const targetX = tx ?? w * side;
      const targetY = ty ?? h * (0.18 + Math.random() * 0.26);
      const startX = w * 0.5 + (Math.random() - 0.5) * w * 0.25;
      const steps = 22;
      rockets.push({
        x: startX,
        y: h * 0.96,
        vx: (targetX - startX) / steps,
        vy: (targetY - h * 0.96) / steps,
        targetY,
        palette: fwPalettes[Math.floor(Math.random() * fwPalettes.length)],
      });
    };

    burstNowRef.current = () => {
      launchRocket(w * 0.26, h * 0.30);
      window.setTimeout(() => launchRocket(w * 0.74, h * 0.26), 280);
      window.setTimeout(() => launchRocket(w * 0.34, h * 0.22), 680);
    };

    let tick = 0;
    let rafId = 0;

    const render = () => {
      rafId = window.requestAnimationFrame(render);
      tick += 1;
      ctx.clearRect(0, 0, w, h);

      const fx = flameAnchorRef.current.x * w;
      const fy = flameAnchorRef.current.y * h;

      // Soft warm glow right around candle flame tip
      ctx.globalCompositeOperation = "lighter";
      const flameHalo = ctx.createRadialGradient(fx, fy, 2, fx, fy, 42);
      flameHalo.addColorStop(0, "rgba(255, 245, 200, 0.85)");
      flameHalo.addColorStop(0.35, "rgba(251, 191, 36, 0.35)");
      flameHalo.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = flameHalo;
      ctx.beginPath();
      ctx.arc(fx, fy, 42, 0, Math.PI * 2);
      ctx.fill();

      // Flowing translucent curved silk ribbons sweeping up-right from flame
      const spanX = Math.min(w * 0.44, 240);
      const spanY = Math.min(h * 0.20, 155);
      const ribbonDefs = [
        { color: "rgba(251, 191, 36, 0.52)", dy: 0, amp: 14, width: 12 },
        { color: "rgba(56, 189, 248, 0.42)", dy: -12, amp: 18, width: 8 },
        { color: "rgba(244, 114, 182, 0.42)", dy: 10, amp: 12, width: 7 },
      ];
      for (let rIdx = 0; rIdx < ribbonDefs.length; rIdx++) {
        const rb = ribbonDefs[rIdx];
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        for (let step = 1; step <= 20; step++) {
          const u = step / 20;
          const rx = fx + Math.pow(u, 0.85) * spanX;
          const ry =
            fy -
            Math.pow(u, 0.65) * spanY +
            rb.dy * u +
            Math.sin(u * 6 - tick * 0.06 + rIdx) * rb.amp * u;
          ctx.lineTo(rx, ry);
        }
        ctx.strokeStyle = rb.color;
        ctx.lineWidth = rb.width;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // Drifting golden stars & pastel bokeh circles along the candle plume
      for (const p of plume) {
        p.t += p.speed;
        if (p.t >= 1) {
          p.t = 0;
          p.offsetY = (Math.random() - 0.5) * 44;
        }
        const u = p.t;
        const px = fx + Math.pow(u, 0.88) * (spanX * 1.15);
        const py =
          fy -
          Math.pow(u, 0.68) * (spanY * 1.1) +
          p.offsetY * u +
          Math.sin(u * 7 - tick * 0.05 + p.wobble) * 12 * u;

        const fade = u < 0.15 ? u / 0.15 : 1 - Math.pow((u - 0.15) / 0.85, 1.6);
        ctx.globalAlpha = Math.max(0, fade * 0.85);
        ctx.fillStyle = p.color;
        if (p.isStar) {
          draw5Star(ctx, px, py, p.size * 0.65, p.size * 0.28);
        } else {
          ctx.beginPath();
          ctx.arc(px, py, p.size * (0.4 + u * 0.8), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Launch periodic fireworks once started
      if (startedRef.current && tick % (preview ? 50 : 32) === 0) {
        launchRocket();
      }

      // Draw rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const rk = rockets[i];
        rk.x += rk.vx;
        rk.y += rk.vy;
        const g = ctx.createLinearGradient(rk.x, rk.y, rk.x - rk.vx * 3, rk.y - rk.vy * 3);
        g.addColorStop(0, "#FFFBEB");
        g.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(rk.x, rk.y);
        ctx.lineTo(rk.x - rk.vx * 3, rk.y - rk.vy * 3);
        ctx.stroke();

        if (rk.y <= rk.targetY) {
          explode(rk.x, rk.y, rk.palette);
          rockets.splice(i, 1);
        }
      }

      // Draw razor-sharp radial firework streaks
      for (let i = streaks.length - 1; i >= 0; i--) {
        const st = streaks[i];
        st.history.push([st.x, st.y]);
        if (st.history.length > st.len) st.history.shift();

        st.vx *= 0.962;
        st.vy = st.vy * 0.962 + 0.045;
        st.x += st.vx;
        st.y += st.vy;
        st.alpha -= st.decay;

        if (st.alpha <= 0.02) {
          streaks.splice(i, 1);
          continue;
        }
        if (st.history.length > 1) {
          ctx.globalAlpha = st.alpha;
          ctx.strokeStyle = st.color;
          ctx.lineWidth = 2.6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(st.history[0][0], st.history[0][1]);
          for (let k = 1; k < st.history.length; k++) {
            ctx.lineTo(st.history[k][0], st.history[k][1]);
          }
          ctx.stroke();
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(st.x, st.y, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      burstNowRef.current = null;
    };
  }, [preview]);

  const handleStartShow = () => {
    setStarted(true);
    onRequestMusicStart?.();
    burstNowRef.current?.();
  };

  return (
    <div
      ref={containerRef}
      style={{
        background:
          "radial-gradient(ellipse at 53% 66%, #222128 0%, #16191e 45%, #0b1017 94%)",
      }}
      className="relative h-full w-full overflow-hidden select-none"
    >
      {/* Layer 1: Starry night sky */}
      <canvas
        ref={starsRef}
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      />

      {/* Layer 2: Three.js 3D Heart Chocolate Cake */}
      <div
        ref={threeHostRef}
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      />

      {/* Layer 3: Candle rainbow ribbon plume + radial starburst fireworks */}
      <canvas
        ref={fxRef}
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />

      {/* Stage 1: Floating Midnight-Navy Gold-Bordered Entrance Pill */}
      <AnimatePresence>
        {!started && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-x-0 top-[31%] z-30 flex justify-center px-6"
          >
            <button
              type="button"
              onClick={handleStartShow}
              className="rounded-full border border-[#d6bc84]/45 bg-[#101a29]/88 px-6 py-3 text-sm font-medium tracking-[0.07em] text-[#fff5d9] shadow-[0_6px_26px_rgba(0,0,0,0.45)] backdrop-blur-md transition hover:border-[#f2cf89]/70 hover:bg-[#152236] active:scale-[0.97]"
            >
              {config.coverPrompt || "音乐起，放生日烟花"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stage 2: Compact Top-Left Envelope Pill */}
      <AnimatePresence>
        {started && !letterOpen && (
          <motion.button
            type="button"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            onClick={() => setLetterOpen(true)}
            className="absolute left-3.5 top-3.5 z-30 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#d6bc84]/40 bg-[#101a29]/85 px-4 py-2 text-xs font-medium tracking-wide text-[#fff5d9] shadow-lg backdrop-blur-md transition hover:border-[#f2cf89]/70 active:scale-[0.97]"
          >
            <EnvelopeSimple size={16} weight="regular" className="text-[#f2cf89]" />
            <span>拆开生日信</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Stage 3: Clean Translucent Midnight-Blue Gold-Hairline Birthday Letter */}
      <AnimatePresence>
        {started && letterOpen && (
          <motion.article
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.97 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-1/2 top-[54px] z-30 w-[min(92%,640px)] -translate-x-1/2 rounded-xl border border-[#f2cf89]/25 bg-[#0c1421]/85 px-5 py-4 text-[#fff7e8] shadow-[0_16px_48px_rgba(0,0,0,0.5)] backdrop-blur-md sm:px-6 sm:py-5"
          >
            <button
              type="button"
              onClick={() => setLetterOpen(false)}
              aria-label="关闭生日信"
              className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full text-[#d8c9af] transition hover:bg-white/10 hover:text-white"
            >
              <X size={18} />
            </button>

            <header className="pr-8 text-[17px] font-medium leading-snug text-[#fff7e8]">
              {config.recipient || "今天过生日的你"}
            </header>

            <div className="mt-2.5 space-y-1.5 text-[16px] leading-[1.55] text-[#fff7e8]/95">
              {paragraphs.map((p, i) => (
                <p key={`${i}-${p}`} style={{ textIndent: "2em" }}>
                  {p}
                </p>
              ))}
            </div>

            {config.sender && (
              <footer className="mt-3 text-right text-[16px] text-[#fff7e8]/90">
                {config.sender}
              </footer>
            )}
          </motion.article>
        )}
      </AnimatePresence>
    </div>
  );
}
