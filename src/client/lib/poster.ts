import QRCode from "qrcode";

export interface PosterOptions {
  shareUrl: string;
  title: string;
  recipient: string;
  sender: string;
  templateName: string;
  hasPassword?: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let current = "";
  for (const ch of chars) {
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = ch;
      if (lines.length === maxLines - 1) break;
    } else {
      current = next;
    }
  }
  if (current) {
    const restStart = lines.join("").length + current.length;
    lines.push(restStart < chars.length ? `${current.slice(0, -1)}…` : current);
  }
  return lines;
}

export async function generateSharePoster(
  opts: PosterOptions
): Promise<string> {
  const width = 900;
  const height = 1400;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("无法创建海报画布");

  // 1. Deep cinematic obsidian-gold night background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#0E1220");
  bg.addColorStop(0.5, "#05070D");
  bg.addColorStop(1, "#120F12");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient champagne-gold glow top-right & ice glow bottom-left
  const glow1 = ctx.createRadialGradient(740, 220, 20, 740, 220, 420);
  glow1.addColorStop(0, "rgba(232, 201, 135, 0.24)");
  glow1.addColorStop(1, "rgba(232, 201, 135, 0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(160, 1180, 20, 160, 1180, 380);
  glow2.addColorStop(0, "rgba(125, 211, 252, 0.14)");
  glow2.addColorStop(1, "rgba(125, 211, 252, 0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative stars
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 197 + 73) % (width - 80)) + 40;
    const sy = ((i * 283 + 51) % (height - 80)) + 40;
    const sr = (i % 3) + 1;
    ctx.fillStyle = `rgba(255, 241, 242, ${0.12 + (i % 5) * 0.07})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer editorial frame
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 36);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top pill tag
  drawRoundedRect(ctx, 96, 110, 320, 52, 26);
  ctx.fillStyle = "rgba(232, 201, 135, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(232, 201, 135, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#F3D99D";
  ctx.font =
    '600 22px "Noto Serif SC", "PingFang SC", "Microsoft YaHei", serif';
  ctx.textBaseline = "middle";
  ctx.fillText(`星光礼物 · ${opts.templateName}`, 124, 136);

  // Recipient label
  ctx.fillStyle = "rgba(248, 250, 252, 0.62)";
  ctx.font =
    '500 28px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText(`To ${opts.recipient || "最特别的人"}`, 96, 232);

  // Main headline
  ctx.fillStyle = "#FFF1F2";
  ctx.font =
    '700 58px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  const titleLines = wrapText(ctx, opts.title || "送你一份专属浪漫惊喜", 708, 3);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, 96, 318 + idx * 78);
  });

  // Divider accent line
  const dividerY = 330 + titleLines.length * 78 + 18;
  ctx.fillStyle = "#E8C987";
  drawRoundedRect(ctx, 96, dividerY, 88, 6, 3);
  ctx.fill();

  // From line
  ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
  ctx.font =
    '400 26px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText(
    `From ${opts.sender || "一个偷偷在乎你的人"}`,
    96,
    dividerY + 56
  );

  // QR Card Container
  const cardX = 96;
  const cardY = 740;
  const cardW = width - 192;
  const cardH = 510;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Generate QR code onto temporary canvas
  const qrDataUrl = await QRCode.toDataURL(opts.shareUrl, {
    width: 310,
    margin: 2,
    color: {
      dark: "#0B0C10",
      light: "#FFFFFF",
    },
  });

  const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = qrDataUrl;
  });

  // White rounded plate for crisp scanning
  const qrSize = 300;
  const qrX = (width - qrSize) / 2;
  const qrY = cardY + 54;
  drawRoundedRect(ctx, qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 24);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  // Scan hint
  ctx.textAlign = "center";
  ctx.fillStyle = "#F8FAFC";
  ctx.font =
    '600 28px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText(
    opts.hasPassword
      ? "长按识别二维码 · 输入专属暗号开启"
      : "长按识别二维码 · 打开你的专属惊喜",
    width / 2,
    cardY + 416
  );

  ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
  ctx.font = "400 20px ui-monospace, SFMono-Regular, Menlo, monospace";
  const displayUrl =
    opts.shareUrl.length > 48
      ? `${opts.shareUrl.slice(0, 45)}...`
      : opts.shareUrl;
  ctx.fillText(displayUrl, width / 2, cardY + 462);

  // Footer
  ctx.fillStyle = "rgba(232, 201, 135, 0.52)";
  ctx.font =
    '400 20px "Noto Serif SC", "PingFang SC", "Microsoft YaHei", serif';
  ctx.fillText("星光工坊 · 愿今夜温柔常伴", width / 2, 1310);

  return canvas.toDataURL("image/png");
}
