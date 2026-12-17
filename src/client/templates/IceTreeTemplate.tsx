import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MusicNotes } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
  onRequestMusicStart?: () => void;
  replayToken?: number;
}

interface TreeParticle {
  x: number;
  y: number;
  z: number;
  size: number;
  spriteIdx: number;
  phase: number;
}

interface OceanParticle {
  x: number;
  z: number;
  size: number;
  phase: number;
  spriteIdx: number;
}

interface SnowFlake {
  x: number;
  y: number;
  vy: number;
  vx: number;
  r: number;
  a: number;
  phase: number;
}

function makeIceSprite(hex: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(16, 16, 0.4, 16, 16, 16);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.28, hex);
  g.addColorStop(0.65, `${hex}55`);
  g.addColorStop(1, `${hex}00`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return c;
}

export function IceTreeTemplate({
  config,
  preview = false,
  onRequestMusicStart,
  replayToken = 0,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [musicLit, setMusicLit] = useState(preview);

  useEffect(() => {
    if (replayToken > 0 && !preview) {
      setMusicLit(false);
    }
  }, [replayToken, preview]);

  const lines = useMemo(
    () =>
      (config.lines || "遇见你真的很开心\n愿这片冰蓝星海永远照亮你")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.lines]
  );

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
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

    // 0: pure ice white, 1: glacial sky blue, 2: deep sapphire ice
    const sprites = [
      makeIceSprite("#F0F9FF"),
      makeIceSprite("#7DD3FC"),
      makeIceSprite("#38BDF8"),
    ];

    const density = preview ? 0.55 : 1;

    // 1. Towering 3D Spiral Starlight Christmas Tree (centered slightly left for editorial composition)
    const treePts: TreeParticle[] = [];
    const spiralArms = 5;
    const treeTotal = Math.round(1350 * density);
    for (let i = 0; i < treeTotal; i++) {
      const u = Math.random(); // 0 = base, 1 = tip
      const arm = i % spiralArms;
      const baseAngle = u * Math.PI * 10 + (arm * Math.PI * 2) / spiralArms;
      const radius = (1 - u) * 11.5 * (0.72 + Math.random() * 0.35);
      const y = 13.5 - u * 27.5;
      treePts.push({
        x: Math.cos(baseAngle) * radius + (Math.random() - 0.5) * 0.85,
        y,
        z: Math.sin(baseAngle) * radius + (Math.random() - 0.5) * 0.85,
        size: 2.2 + Math.random() * 3.2,
        spriteIdx: Math.random() < 0.48 ? 0 : Math.random() < 0.78 ? 1 : 2,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Glowing luminous heart topper right at tree peak (y = -15.4)
    const topperPts: TreeParticle[] = [];
    const topperCount = Math.round(72 * density);
    for (let i = 0; i < topperCount; i++) {
      const t = (i / topperCount) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.085;
      const hy =
        -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        ) * 0.085;
      topperPts.push({
        x: hx,
        y: -15.6 + hy,
        z: 0,
        size: 3.0,
        spriteIdx: 0,
        phase: t,
      });
    }

    // 2. Sprawling 3D Shimmering Particle Snow-Ocean Floor
    const oceanPts: OceanParticle[] = [];
    const oceanTotal = Math.round(1100 * density);
    for (let i = 0; i < oceanTotal; i++) {
      oceanPts.push({
        x: (Math.random() - 0.5) * 68,
        z: Math.random() * 44 - 16,
        size: 1.8 + Math.random() * 2.8,
        phase: Math.random() * Math.PI * 2,
        spriteIdx: Math.random() < 0.55 ? 0 : 1,
      });
    }

    // 3. Drifting multi-depth snowflakes
    const snow: SnowFlake[] = Array.from(
      { length: Math.round(110 * density) },
      () => ({
        x: Math.random(),
        y: Math.random(),
        vy: 0.0009 + Math.random() * 0.0022,
        vx: (Math.random() - 0.5) * 0.0005,
        r: 1.0 + Math.random() * 2.8,
        a: 0.35 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
      })
    );

    let time = 0;
    let rafId = 0;

    const render = () => {
      rafId = window.requestAnimationFrame(render);
      time += 0.018;

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#020510");
      sky.addColorStop(0.55, "#040B1D");
      sky.addColorStop(1, "#081730");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      const treeCx = w * (preview ? 0.36 : 0.34);
      const treeCy = h * 0.52;
      const scale = Math.min(w, h) * 0.0215;

      // Soft ice-blue glow behind the tree
      const treeGlow = ctx.createRadialGradient(
        treeCx,
        treeCy,
        8,
        treeCx,
        treeCy,
        Math.min(w, h) * 0.44
      );
      treeGlow.addColorStop(0, "rgba(125, 211, 252, 0.24)");
      treeGlow.addColorStop(1, "rgba(2, 5, 16, 0)");
      ctx.fillStyle = treeGlow;
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = "lighter";

      // Render shimmering undulating particle ocean floor
      const floorBaseY = h * 0.64;
      for (let i = 0; i < oceanPts.length; i++) {
        const op = oceanPts[i];
        const wave =
          Math.sin(op.x * 0.22 + time * 1.4) * 1.1 +
          Math.cos(op.z * 0.24 - time * 1.1) * 0.9;
        const depth = op.z + 24;
        const persp = 28 / Math.max(4, depth);
        const sx = w * 0.5 + op.x * scale * persp * 1.15;
        const sy = floorBaseY + (12 + wave) * scale * persp * 0.45;
        if (sx < -20 || sx > w + 20 || sy > h + 20) continue;

        const sz = op.size * persp * 0.72;
        const twinkle = 0.55 + 0.45 * Math.sin(time * 2.4 + op.phase);
        ctx.globalAlpha = Math.min(0.95, persp * 0.55 * twinkle);
        ctx.drawImage(sprites[op.spriteIdx], sx - sz, sy - sz, sz * 2, sz * 2);
      }

      // Render rotating 3D Ice-Blue Starlight Christmas Tree
      const rot = time * 0.48;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);

      for (let i = 0; i < treePts.length; i++) {
        const p = treePts[i];
        const rx = p.x * cosR - p.z * sinR;
        const rz = p.x * sinR + p.z * cosR;
        const persp = 42 / (42 - rz);
        const sx = treeCx + rx * scale * persp;
        const sy = treeCy + p.y * scale * persp;
        const sz = p.size * persp * (preview ? 0.78 : 0.96);
        const twinkle = 0.62 + 0.38 * Math.sin(time * 3.1 + p.phase);
        const depthA = Math.min(1, Math.max(0.25, (rz + 14) / 26));
        ctx.globalAlpha = depthA * twinkle;
        ctx.drawImage(sprites[p.spriteIdx], sx - sz, sy - sz, sz * 2, sz * 2);
      }

      // Render radiant Heart Topper
      const topPulse = 1 + Math.sin(time * 3) * 0.08;
      for (const tp of topperPts) {
        const sx = treeCx + tp.x * topPulse * scale;
        const sy = treeCy + tp.y * scale;
        const sz = tp.size * (preview ? 0.85 : 1.15);
        ctx.globalAlpha = 0.92;
        ctx.drawImage(sprites[0], sx - sz, sy - sz, sz * 2, sz * 2);
      }

      // Render falling snow
      for (const sf of snow) {
        sf.y += sf.vy;
        sf.x += sf.vx + Math.sin(time + sf.phase) * 0.00025;
        if (sf.y > 1.04) {
          sf.y = -0.04;
          sf.x = Math.random();
        }
        const sx = sf.x * w;
        const sy = sf.y * h;
        ctx.globalAlpha = sf.a;
        ctx.drawImage(sprites[0], sx - sf.r * 1.4, sy - sf.r * 1.4, sf.r * 2.8, sf.r * 2.8);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [preview]);

  const handleLightMusic = () => {
    setMusicLit(true);
    onRequestMusicStart?.();
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-[#020510] select-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Right-aligned luminous typography matching the polar starlight aesthetic */}
      <div className="pointer-events-none absolute right-5 top-[42%] z-20 max-w-[54%] -translate-y-1/2 text-right sm:right-10">
        <p
          className={`font-serif-editorial italic tracking-wide text-sky-100 drop-shadow-[0_0_20px_rgba(125,211,252,0.85)] ${
            preview ? "text-lg" : "text-2xl sm:text-4xl"
          }`}
        >
          {config.subtitle || "Merry Christmas"}
        </p>
        <h1
          className={`font-serif-editorial mt-2 font-bold tracking-wider text-white drop-shadow-[0_0_22px_rgba(56,189,248,0.85)] ${
            preview ? "text-base" : "text-xl sm:text-3xl"
          }`}
        >
          {config.headline || "宝宝 圣诞快乐"}
        </h1>
        <div className="mt-2.5 space-y-1">
          {lines.map((line, i) => (
            <p
              key={`${i}-${line}`}
              className={`text-sky-100/90 drop-shadow-[0_2px_10px_rgba(2,6,18,0.9)] ${
                preview ? "text-[11px]" : "text-xs sm:text-base"
              }`}
            >
              {line}
            </p>
          ))}
        </div>
        {config.sender && (
          <p className="mt-3 text-[11px] text-sky-200/70">—— {config.sender}</p>
        )}
      </div>

      {/* Subtle in-scene entrance pill to unlock music without hiding the tree */}
      <AnimatePresence>
        {!musicLit && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="absolute inset-x-0 bottom-14 z-30 flex justify-center px-6"
          >
            <button
              type="button"
              onClick={handleLightMusic}
              className="inline-flex items-center gap-2 rounded-full border border-sky-300/40 bg-[#081426]/82 px-5 py-2.5 text-xs font-medium tracking-wider text-sky-100 shadow-[0_6px_26px_rgba(0,0,0,0.5)] backdrop-blur-md transition hover:border-sky-200/70 active:scale-[0.97]"
            >
              <MusicNotes size={15} weight="fill" className="text-sky-300" />
              <span>{config.coverPrompt || "音乐起，点亮冰蓝星光树"}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
