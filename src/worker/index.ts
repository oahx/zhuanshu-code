import { Hono } from "hono";
import type { Context } from "hono";
import { TEMPLATES, isValidTemplateId } from "../shared/templates";
import type { CreateWorkPayload, WorkConfig, WorkRecord } from "../shared/types";
import {
  generateShortId,
  hashPassword,
  timingSafeEqualString,
  verifyPassword,
} from "./crypto";

const app = new Hono<{ Bindings: Env }>();

interface WorkRow {
  id: string;
  template_id: string;
  title: string;
  config_json: string;
  password_hash: string | null;
  is_premium: number;
  hide_watermark: number;
  views: number;
  created_at: number;
  expires_at: number | null;
}

const ALLOWED_IMAGE_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

const ALLOWED_AUDIO_TYPES = new Map<string, string>([
  ["audio/mpeg", "mp3"],
  ["audio/mp3", "mp3"],
  ["audio/mp4", "m4a"],
  ["audio/x-m4a", "m4a"],
  ["audio/m4a", "m4a"],
  ["audio/aac", "m4a"],
  ["audio/ogg", "ogg"],
  ["audio/wav", "wav"],
  ["audio/x-wav", "wav"],
]);

const CANONICAL_MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  wav: "audio/wav",
};

function normalizeMediaContentType(rawType: string | undefined, key: string): string {
  const lower = (rawType || "").toLowerCase().split(";")[0].trim();
  if (lower === "audio/mp3") return "audio/mpeg";
  if (lower === "audio/x-m4a" || lower === "audio/m4a") return "audio/mp4";
  if (lower === "audio/x-wav") return "audio/wav";
  if (lower && lower !== "application/octet-stream") return lower;
  const ext = key.split(".").pop()?.toLowerCase() || "";
  return CANONICAL_MIME_BY_EXT[ext] || "application/octet-stream";
}

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_AUDIO_BYTES = 8 * 1024 * 1024;

let schemaReadyPromise: Promise<void> | null = null;

function ensureSchema(db: D1Database): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS works (
          id TEXT PRIMARY KEY,
          template_id TEXT NOT NULL,
          title TEXT NOT NULL,
          config_json TEXT NOT NULL,
          password_hash TEXT,
          is_premium INTEGER NOT NULL DEFAULT 0,
          hide_watermark INTEGER NOT NULL DEFAULT 1,
          views INTEGER NOT NULL DEFAULT 0,
          created_at INTEGER NOT NULL,
          expires_at INTEGER
        )`),
        db.prepare(
          `CREATE INDEX IF NOT EXISTS idx_works_created_at ON works(created_at DESC)`
        ),
      ]);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

function isSafeMediaUrl(url: string): boolean {
  return url.startsWith("/media/") || /^https:\/\//i.test(url);
}

function rowToWork(row: WorkRow): WorkRecord {
  let parsedConfig: WorkConfig;
  try {
    parsedConfig = JSON.parse(row.config_json) as WorkConfig;
  } catch {
    parsedConfig = {
      recipient: "",
      sender: "",
      headline: row.title,
      bgmPreset: "christmas",
    };
  }
  return {
    id: row.id,
    templateId: isValidTemplateId(row.template_id)
      ? row.template_id
      : "christmaseve",
    title: row.title,
    config: parsedConfig,
    isPremium: false,
    hideWatermark: true,
    views: row.views,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

function getClientIp(c: Context<{ Bindings: Env }>): string {
  return (
    c.req.header("cf-connecting-ip") ||
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

async function checkRateLimit(
  kv: KVNamespace,
  bucket: string,
  ip: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const key = `rl:${bucket}:${ip}`;
  const currentRaw = await kv.get(key);
  const current = currentRaw ? Number(currentRaw) : 0;
  if (Number.isFinite(current) && current >= limit) {
    return false;
  }
  await kv.put(key, String(current + 1), { expirationTtl: windowSeconds });
  return true;
}

function sanitizeConfig(input: WorkConfig): WorkConfig {
  const safe: WorkConfig = {
    recipient: String(input.recipient ?? "").trim().slice(0, 32),
    sender: String(input.sender ?? "").trim().slice(0, 32),
    headline: String(input.headline ?? "").trim().slice(0, 60),
    bgmPreset:
      input.bgmPreset === "christmas" ||
      input.bgmPreset === "musicbox" ||
      input.bgmPreset === "birthday" ||
      input.bgmPreset === "starlight" ||
      input.bgmPreset === "none"
        ? input.bgmPreset
        : "christmas",
  };

  const stringKeys = [
    "subtitle",
    "startDate",
    "targetDate",
    "dateLabel",
    "keywords",
    "lines",
    "popupMessages",
    "acceptText",
    "rejectText",
    "rejectPleas",
    "successTitle",
    "successBody",
    "letterTitle",
    "letterBody",
    "scratchSecret",
    "scratchHint",
    "ageText",
    "wishText",
    "drinkName",
    "drinkVoucher",
    "lanternWishes",
    "rainWords",
    "boxPrize",
    "boxHint",
    "photoCaptions",
    "coverPrompt",
    "themeVariant",
  ] as const;

  for (const key of stringKeys) {
    const val = input[key];
    if (typeof val === "string" && val.trim().length > 0) {
      safe[key] = val.trim().slice(0, 1200);
    }
  }

  for (const mediaKey of ["photoUrl", "customAudioUrl"] as const) {
    const val = input[mediaKey];
    if (typeof val === "string") {
      const trimmed = val.trim().slice(0, 400);
      if (trimmed && isSafeMediaUrl(trimmed)) {
        safe[mediaKey] = trimmed;
      }
    }
  }

  if (Array.isArray(input.galleryUrls)) {
    safe.galleryUrls = input.galleryUrls
      .filter((u): u is string => typeof u === "string")
      .map((u) => u.trim().slice(0, 400))
      .filter((u) => u.length > 0 && isSafeMediaUrl(u))
      .slice(0, 4);
  }

  return safe;
}

app.use("/api/*", async (c, next) => {
  const startedAt = Date.now();
  if (c.req.path !== "/api/health" && c.req.path !== "/api/templates") {
    await ensureSchema(c.env.DB);
  }
  await next();
  console.log(
    JSON.stringify({
      event: "api_request",
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Date.now() - startedAt,
    })
  );
});

app.onError((err, c) => {
  console.error(
    JSON.stringify({
      event: "api_error",
      path: c.req.path,
      error: err instanceof Error ? err.message : String(err),
    })
  );
  return c.json({ error: "服务器开小差了，请稍后重试" }, 500);
});

function getStudioSecret(env: Env): string {
  const ext = env as Env & { STUDIO_SECRET?: string };
  return (ext.STUDIO_SECRET || env.ADMIN_SECRET || "").trim();
}

async function requireStudioKey(c: Context<{ Bindings: Env }>): Promise<boolean> {
  const configured = getStudioSecret(c.env);
  if (!configured) return false;
  const provided = (c.req.header("x-studio-key") || "").trim();
  if (!provided) return false;
  return timingSafeEqualString(provided, configured);
}

app.get("/api/health", (c) => {
  return c.json({
    ok: true,
    appName: c.env.APP_NAME || "星光工坊",
    timestamp: Date.now(),
  });
});

app.post("/api/access/verify", async (c) => {
  const ip = getClientIp(c);
  const allowed = await checkRateLimit(c.env.CACHE, "studio_auth", ip, 20, 300);
  if (!allowed) {
    return c.json({ valid: false, error: "尝试次数过多，请 5 分钟后再试" }, 429);
  }
  const configured = getStudioSecret(c.env);
  if (!configured) {
    return c.json({ valid: false, error: "服务端尚未配置 STUDIO_SECRET 秘钥" }, 503);
  }
  const body = await c.req.json<{ key?: string }>().catch(() => ({ key: "" }));
  const provided = String(body.key ?? "").trim();
  if (!provided) {
    return c.json({ valid: false, error: "请输入访问秘钥" }, 400);
  }
  const ok = await timingSafeEqualString(provided, configured);
  if (!ok) {
    return c.json({ valid: false, error: "秘钥不正确，请重新输入" }, 401);
  }
  return c.json({ valid: true });
});

app.get("/api/templates", (c) => {
  return c.json({ templates: TEMPLATES });
});

app.post("/api/works", async (c) => {
  if (!(await requireStudioKey(c))) {
    return c.json({ error: "访问秘钥无效或未验证，请先解锁工坊" }, 401);
  }
  const ip = getClientIp(c);
  const allowed = await checkRateLimit(c.env.CACHE, "create_work", ip, 30, 600);
  if (!allowed) {
    return c.json({ error: "生成太频繁啦，请稍等几分钟再试" }, 429);
  }

  const payload = await c.req.json<CreateWorkPayload>().catch(() => null);
  if (!payload || !isValidTemplateId(payload.templateId)) {
    return c.json({ error: "模板类型无效" }, 400);
  }

  const config = sanitizeConfig(payload.config);
  if (!config.headline && !config.recipient) {
    return c.json({ error: "请至少填写主标题或收信人昵称" }, 400);
  }

  const rawPassword = String(payload.password ?? "").trim();
  if (rawPassword.length > 24) {
    return c.json({ error: "访问密码最长 24 位" }, 400);
  }
  const passwordHash = rawPassword ? await hashPassword(rawPassword) : null;

  const id = generateShortId(8);
  const now = Date.now();
  const title = (
    String(payload.title ?? "").trim() ||
    config.headline ||
    `${config.recipient || "你"}的星光礼物`
  ).slice(0, 60);

  await c.env.DB.prepare(
    `INSERT INTO works (id, template_id, title, config_json, password_hash, is_premium, hide_watermark, views, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, 0, 1, 0, ?, NULL)`
  )
    .bind(id, payload.templateId, title, JSON.stringify(config), passwordHash, now)
    .run();

  const work: WorkRecord = {
    id,
    templateId: payload.templateId,
    title,
    config,
    isPremium: false,
    hideWatermark: true,
    views: 0,
    createdAt: now,
    expiresAt: null,
  };

  if (!passwordHash) {
    c.executionCtx.waitUntil(
      c.env.CACHE.put(`work:${id}`, JSON.stringify(work), {
        expirationTtl: 3600,
      })
    );
  }

  const origin = new URL(c.req.url).origin;
  return c.json(
    {
      id,
      shareUrl: `${origin}/w/${id}`,
      work,
    },
    201
  );
});

app.get("/api/works/:id", async (c) => {
  const id = c.req.param("id").trim();
  if (!id || id.length > 24) {
    return c.json({ error: "作品不存在" }, 404);
  }

  const cachedRaw = await c.env.CACHE.get(`work:${id}`);
  if (cachedRaw) {
    try {
      const cached = JSON.parse(cachedRaw) as WorkRecord;
      c.executionCtx.waitUntil(
        c.env.DB.prepare("UPDATE works SET views = views + 1 WHERE id = ?")
          .bind(id)
          .run()
      );
      return c.json({
        locked: false,
        work: { ...cached, views: cached.views + 1 },
      });
    } catch {
      // fall through to D1
    }
  }

  const row = await c.env.DB.prepare("SELECT * FROM works WHERE id = ?")
    .bind(id)
    .first<WorkRow>();

  if (!row) {
    return c.json({ error: "这份星光礼物不存在或已失效" }, 404);
  }

  if (row.expires_at && row.expires_at < Date.now()) {
    return c.json({ error: "这份星光礼物已过期" }, 410);
  }

  if (row.password_hash) {
    return c.json({
      locked: true,
      id: row.id,
      templateId: row.template_id,
      title: row.title,
      views: row.views,
    });
  }

  c.executionCtx.waitUntil(
    c.env.DB.prepare("UPDATE works SET views = views + 1 WHERE id = ?")
      .bind(id)
      .run()
  );

  const work = rowToWork({ ...row, views: row.views + 1 });
  c.executionCtx.waitUntil(
    c.env.CACHE.put(`work:${id}`, JSON.stringify(work), {
      expirationTtl: 3600,
    })
  );

  return c.json({ locked: false, work });
});

app.post("/api/works/:id/unlock", async (c) => {
  const id = c.req.param("id").trim();
  const ip = getClientIp(c);
  const allowed = await checkRateLimit(c.env.CACHE, `unlock:${id}`, ip, 15, 300);
  if (!allowed) {
    return c.json({ error: "暗号尝试次数过多，请 5 分钟后再试" }, 429);
  }

  const body = await c.req
    .json<{ password?: string }>()
    .catch(() => ({ password: "" }));
  const password = String(body.password ?? "").trim();
  if (!password) {
    return c.json({ error: "请输入专属暗号" }, 400);
  }

  const row = await c.env.DB.prepare("SELECT * FROM works WHERE id = ?")
    .bind(id)
    .first<WorkRow>();

  if (!row) {
    return c.json({ error: "作品不存在" }, 404);
  }

  if (row.password_hash) {
    const ok = await verifyPassword(password, row.password_hash);
    if (!ok) {
      return c.json({ error: "暗号不对哦，再想想你们的默契吧" }, 401);
    }
  }

  c.executionCtx.waitUntil(
    c.env.DB.prepare("UPDATE works SET views = views + 1 WHERE id = ?")
      .bind(id)
      .run()
  );

  return c.json({
    locked: false,
    work: rowToWork({ ...row, views: row.views + 1 }),
  });
});

app.post("/api/upload", async (c) => {
  if (!(await requireStudioKey(c))) {
    return c.json({ error: "访问秘钥无效或未验证，请先解锁工坊" }, 401);
  }
  const ip = getClientIp(c);
  const allowed = await checkRateLimit(c.env.CACHE, "upload", ip, 25, 600);
  if (!allowed) {
    return c.json({ error: "上传次数达到上限，请稍后再试" }, 429);
  }

  const formData = await c.req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return c.json({ error: "未检测到上传文件" }, 400);
  }

  const imageExt = ALLOWED_IMAGE_TYPES.get(file.type);
  const audioExt = ALLOWED_AUDIO_TYPES.get(file.type);
  if (!imageExt && !audioExt) {
    return c.json(
      { error: "仅支持 JPG/PNG/WebP/GIF 图片或 MP3/M4A/OGG/WAV 音频" },
      400
    );
  }

  const isImage = Boolean(imageExt);
  const maxBytes = isImage ? MAX_IMAGE_BYTES : MAX_AUDIO_BYTES;
  if (file.size > maxBytes) {
    return c.json(
      {
        error: isImage
          ? "图片请控制在 3MB 以内"
          : "音频文件请控制在 8MB 以内",
      },
      413
    );
  }

  const ext = imageExt || audioExt!;
  const folder = isImage ? "img" : "aud";
  const key = `${folder}/${generateShortId(14)}.${ext}`;
  const canonicalContentType = normalizeMediaContentType(file.type, key);

  await c.env.CACHE.put(`media:${key}`, await file.arrayBuffer(), {
    metadata: {
      contentType: canonicalContentType,
    },
  });

  return c.json({
    key,
    url: `/media/${key}`,
    kind: isImage ? "image" : "audio",
    size: file.size,
  });
});

async function handleMediaRequest(c: Context<{ Bindings: Env }>, isHead: boolean) {
  const key = c.req.path.replace(/^\/media\//, "");
  if (!key || key.includes("..")) {
    return c.text("Not Found", 404);
  }

  const { value, metadata } = await c.env.CACHE.getWithMetadata<{
    contentType?: string;
  }>(`media:${key}`, "arrayBuffer");

  if (!value) {
    return c.text("Not Found", 404);
  }

  const total = value.byteLength;
  const contentType = normalizeMediaContentType(metadata?.contentType, key);
  const rangeHeader = c.req.header("range");

  const baseHeaders = new Headers();
  baseHeaders.set("content-type", contentType);
  baseHeaders.set("accept-ranges", "bytes");
  baseHeaders.set("cache-control", "public, max-age=31536000, immutable");
  baseHeaders.set("cross-origin-resource-policy", "cross-origin");

  // Full HTTP Range support (206 Partial Content) — required by iOS Safari & WeChat WKWebView <audio>
  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const firstRange = rangeHeader.replace(/^bytes=/i, "").split(",")[0]?.trim() || "";
    const match = /^(\d*)-(\d*)$/.exec(firstRange);
    if (!match) {
      baseHeaders.set("content-range", `bytes */${total}`);
      return new Response(null, { status: 416, headers: baseHeaders });
    }

    let start: number;
    let end: number;
    if (match[1] === "" && match[2] !== "") {
      const suffix = parseInt(match[2], 10);
      start = Math.max(0, total - suffix);
      end = total - 1;
    } else {
      start = match[1] ? parseInt(match[1], 10) : 0;
      end = match[2] ? Math.min(total - 1, parseInt(match[2], 10)) : total - 1;
    }

    if (
      Number.isNaN(start) ||
      Number.isNaN(end) ||
      start < 0 ||
      start >= total ||
      start > end
    ) {
      baseHeaders.set("content-range", `bytes */${total}`);
      return new Response(null, { status: 416, headers: baseHeaders });
    }

    const chunk = value.slice(start, end + 1);
    baseHeaders.set("content-range", `bytes ${start}-${end}/${total}`);
    baseHeaders.set("content-length", String(chunk.byteLength));
    return new Response(isHead ? null : chunk, {
      status: 206,
      headers: baseHeaders,
    });
  }

  baseHeaders.set("content-length", String(total));
  return new Response(isHead ? null : value, {
    status: 200,
    headers: baseHeaders,
  });
}

app.get("/media/*", (c) => handleMediaRequest(c, false));
app.on("HEAD", "/media/*", (c) => handleMediaRequest(c, true));

export default app;
