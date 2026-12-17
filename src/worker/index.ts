import { Hono } from "hono";
import type { Context } from "hono";
import {
  TEMPLATES,
  getTemplateById,
  isValidTemplateId,
} from "../shared/templates";
import type {
  CreateWorkPayload,
  DanmakuItem,
  WorkConfig,
  WorkRecord,
} from "../shared/types";
import {
  generateRedeemCode,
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

interface DanmakuRow {
  id: number;
  work_id: string;
  nickname: string;
  content: string;
  color: string;
  created_at: number;
}

interface RedeemRow {
  code: string;
  plan: string;
  max_uses: number;
  used_count: number;
  note: string;
  created_at: number;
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
  ["audio/ogg", "ogg"],
  ["audio/wav", "wav"],
]);

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_AUDIO_BYTES = 8 * 1024 * 1024;
const DANMAKU_COLORS = new Set([
  "#FFF1F2",
  "#FDA4AF",
  "#FDE68A",
  "#BAE6FD",
  "#E9D5FF",
  "#A7F3D0",
]);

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
          hide_watermark INTEGER NOT NULL DEFAULT 0,
          views INTEGER NOT NULL DEFAULT 0,
          created_at INTEGER NOT NULL,
          expires_at INTEGER
        )`),
        db.prepare(
          `CREATE INDEX IF NOT EXISTS idx_works_created_at ON works(created_at DESC)`
        ),
        db.prepare(`CREATE TABLE IF NOT EXISTS danmaku (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          work_id TEXT NOT NULL,
          nickname TEXT NOT NULL,
          content TEXT NOT NULL,
          color TEXT NOT NULL DEFAULT '#FFF1F2',
          created_at INTEGER NOT NULL,
          FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE
        )`),
        db.prepare(
          `CREATE INDEX IF NOT EXISTS idx_danmaku_work_created ON danmaku(work_id, created_at DESC)`
        ),
        db.prepare(`CREATE TABLE IF NOT EXISTS redeem_codes (
          code TEXT PRIMARY KEY,
          plan TEXT NOT NULL DEFAULT 'vip_single',
          max_uses INTEGER NOT NULL DEFAULT 1,
          used_count INTEGER NOT NULL DEFAULT 0,
          note TEXT DEFAULT '',
          created_at INTEGER NOT NULL
        )`),
        db.prepare(`INSERT OR IGNORE INTO redeem_codes (code, plan, max_uses, used_count, note, created_at)
          VALUES
            ('DEMO-VIP-2026', 'vip_unlimited', 999, 0, '内置体验卡密', 1765929600000),
            ('LOVE-520-PRO', 'vip_single', 5, 0, '浪漫高级模板体验码', 1765929600000),
            ('BIRTHDAY-888', 'vip_single', 5, 0, '生日定制体验码', 1765929600000)`),
      ]);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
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
      bgmPreset: "musicbox",
    };
  }
  return {
    id: row.id,
    templateId: isValidTemplateId(row.template_id) ? row.template_id : "fireworks",
    title: row.title,
    config: parsedConfig,
    isPremium: Boolean(row.is_premium),
    hideWatermark: Boolean(row.hide_watermark),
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
      input.bgmPreset === "musicbox" ||
      input.bgmPreset === "birthday" ||
      input.bgmPreset === "starlight" ||
      input.bgmPreset === "none"
        ? input.bgmPreset
        : "musicbox",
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
    "photoUrl",
    "customAudioUrl",
    "themeVariant",
  ] as const;

  for (const key of stringKeys) {
    const val = input[key];
    if (typeof val === "string" && val.trim().length > 0) {
      safe[key] = val.trim().slice(0, 1200);
    }
  }

  if (Array.isArray(input.galleryUrls)) {
    safe.galleryUrls = input.galleryUrls
      .filter((u): u is string => typeof u === "string" && u.trim().length > 0)
      .slice(0, 4)
      .map((u) => u.trim().slice(0, 400));
  }

  return safe;
}

// Structured JSON logging & auto-schema middleware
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

app.get("/api/health", (c) => {
  return c.json({
    ok: true,
    appName: c.env.APP_NAME || "专属代码",
    timestamp: Date.now(),
  });
});

app.get("/api/templates", (c) => {
  return c.json({ templates: TEMPLATES });
});

app.post("/api/redeem/verify", async (c) => {
  const body = await c.req.json<{ code?: string }>().catch(() => ({ code: "" }));
  const code = String(body.code ?? "").trim().toUpperCase();
  if (!code) {
    return c.json({ valid: false, message: "请输入卡密兑换码" }, 400);
  }

  const row = await c.env.DB.prepare(
    "SELECT code, plan, max_uses, used_count FROM redeem_codes WHERE code = ?"
  )
    .bind(code)
    .first<RedeemRow>();

  if (!row) {
    return c.json({ valid: false, message: "卡密不存在，请检查拼写" }, 404);
  }

  const remaining = row.max_uses - row.used_count;
  if (remaining <= 0) {
    return c.json({ valid: false, message: "该卡密已用完" }, 400);
  }

  return c.json({
    valid: true,
    plan: row.plan,
    remaining,
    message: `卡密有效（剩余可用 ${remaining} 次），已解锁 VIP 模板与去水印权限`,
  });
});

app.post("/api/works", async (c) => {
  const ip = getClientIp(c);
  const allowed = await checkRateLimit(c.env.CACHE, "create_work", ip, 30, 600);
  if (!allowed) {
    return c.json({ error: "生成太频繁啦，请稍等几分钟再试" }, 429);
  }

  const payload = await c.req.json<CreateWorkPayload>().catch(() => null);
  if (!payload || !isValidTemplateId(payload.templateId)) {
    return c.json({ error: "模板类型无效" }, 400);
  }

  const template = getTemplateById(payload.templateId)!;
  const config = sanitizeConfig(payload.config);
  if (!config.headline && !config.recipient) {
    return c.json({ error: "请至少填写主标题或收信人昵称" }, 400);
  }

  const wantsWatermarkRemoval = Boolean(payload.hideWatermark);
  const needsVip = template.isPremium || wantsWatermarkRemoval;
  let isPremiumWork = false;

  if (needsVip) {
    const code = String(payload.redeemCode ?? "").trim().toUpperCase();
    if (!code) {
      return c.json(
        {
          error: template.isPremium
            ? "该 VIP 模板需要输入卡密兑换码后发布（测试可用 DEMO-VIP-2026）"
            : "隐藏底部「一键同款」标识需要输入卡密兑换码",
          requiresRedeem: true,
        },
        403
      );
    }

    const redeemUpdate = await c.env.DB.prepare(
      "UPDATE redeem_codes SET used_count = used_count + 1 WHERE code = ? AND used_count < max_uses"
    )
      .bind(code)
      .run();

    if (!redeemUpdate.meta.changes || redeemUpdate.meta.changes < 1) {
      return c.json(
        { error: "卡密无效或次数已耗尽，请检查后重试", requiresRedeem: true },
        403
      );
    }
    isPremiumWork = true;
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
    `${config.recipient || "你"}的专属代码`
  ).slice(0, 60);

  await c.env.DB.prepare(
    `INSERT INTO works (id, template_id, title, config_json, password_hash, is_premium, hide_watermark, views, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, NULL)`
  )
    .bind(
      id,
      payload.templateId,
      title,
      JSON.stringify(config),
      passwordHash,
      isPremiumWork ? 1 : 0,
      wantsWatermarkRemoval && isPremiumWork ? 1 : 0,
      now
    )
    .run();

  const work: WorkRecord = {
    id,
    templateId: payload.templateId,
    title,
    config,
    isPremium: isPremiumWork,
    hideWatermark: wantsWatermarkRemoval && isPremiumWork,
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

  // Fast path: check KV cache for unlocked public works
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

  const row = await c.env.DB.prepare(
    "SELECT * FROM works WHERE id = ?"
  )
    .bind(id)
    .first<WorkRow>();

  if (!row) {
    return c.json({ error: "这份专属代码不存在或已失效" }, 404);
  }

  if (row.expires_at && row.expires_at < Date.now()) {
    return c.json({ error: "这份专属代码已过期" }, 410);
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
    return c.json({ error: "密码尝试次数过多，请 5 分钟后再试" }, 429);
  }

  const body = await c.req.json<{ password?: string }>().catch(() => ({ password: "" }));
  const password = String(body.password ?? "").trim();
  if (!password) {
    return c.json({ error: "请输入访问密码" }, 400);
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
      return c.json({ error: "密码不对哦，再想想你们的暗号吧" }, 401);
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

app.get("/api/works/:id/danmaku", async (c) => {
  const id = c.req.param("id").trim();
  const res = await c.env.DB.prepare(
    "SELECT id, work_id, nickname, content, color, created_at FROM danmaku WHERE work_id = ? ORDER BY created_at DESC LIMIT 80"
  )
    .bind(id)
    .all<DanmakuRow>();

  const items: DanmakuItem[] = (res.results || []).reverse().map((r) => ({
    id: r.id,
    workId: r.work_id,
    nickname: r.nickname,
    content: r.content,
    color: r.color,
    createdAt: r.created_at,
  }));

  return c.json({ items });
});

app.post("/api/works/:id/danmaku", async (c) => {
  const id = c.req.param("id").trim();
  const ip = getClientIp(c);
  const allowed = await checkRateLimit(c.env.CACHE, `dm:${id}`, ip, 20, 300);
  if (!allowed) {
    return c.json({ error: "弹幕发得太快啦，休息几秒再发" }, 429);
  }

  const exists = await c.env.DB.prepare("SELECT id FROM works WHERE id = ?")
    .bind(id)
    .first<{ id: string }>();
  if (!exists) {
    return c.json({ error: "作品不存在" }, 404);
  }

  const body = await c.req
    .json<{ nickname?: string; content?: string; color?: string }>()
    .catch(() => null);
  const content = String(body?.content ?? "").trim().slice(0, 60);
  if (!content) {
    return c.json({ error: "弹幕内容不能为空" }, 400);
  }

  const nickname = String(body?.nickname ?? "匿名祝福").trim().slice(0, 16) || "匿名祝福";
  const color =
    body?.color && DANMAKU_COLORS.has(body.color) ? body.color : "#FFF1F2";
  const now = Date.now();

  const inserted = await c.env.DB.prepare(
    "INSERT INTO danmaku (work_id, nickname, content, color, created_at) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(id, nickname, content, color, now)
    .run();

  const item: DanmakuItem = {
    id: Number(inserted.meta.last_row_id || now),
    workId: id,
    nickname,
    content,
    color,
    createdAt: now,
  };

  return c.json({ item }, 201);
});

app.post("/api/upload", async (c) => {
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

  await c.env.CACHE.put(`media:${key}`, await file.arrayBuffer(), {
    metadata: {
      contentType: file.type,
    },
  });

  return c.json({
    key,
    url: `/media/${key}`,
    kind: isImage ? "image" : "audio",
    size: file.size,
  });
});

app.get("/media/*", async (c) => {
  const key = c.req.path.replace(/^\/media\//, "");
  if (!key || key.includes("..")) {
    return c.text("Not Found", 404);
  }

  const { value, metadata } = await c.env.CACHE.getWithMetadata<{
    contentType?: string;
  }>(`media:${key}`, "stream");

  if (!value) {
    return c.text("Not Found", 404);
  }

  const headers = new Headers();
  headers.set(
    "content-type",
    metadata?.contentType || "application/octet-stream"
  );
  headers.set("cache-control", "public, max-age=31536000, immutable");

  return new Response(value, { headers });
});

async function requireAdmin(c: Context<{ Bindings: Env }>): Promise<boolean> {
  const configured = c.env.ADMIN_SECRET;
  if (!configured) return false;
  const provided = c.req.header("x-admin-secret") || "";
  if (!provided) return false;
  return timingSafeEqualString(provided, configured);
}

app.get("/api/admin/codes", async (c) => {
  if (!(await requireAdmin(c))) {
    return c.json({ error: "管理密钥不正确或未配置 ADMIN_SECRET" }, 401);
  }

  const res = await c.env.DB.prepare(
    "SELECT code, plan, max_uses, used_count, note, created_at FROM redeem_codes ORDER BY created_at DESC LIMIT 100"
  ).all<RedeemRow>();

  return c.json({ codes: res.results || [] });
});

app.post("/api/admin/codes", async (c) => {
  if (!(await requireAdmin(c))) {
    return c.json({ error: "管理密钥不正确或未配置 ADMIN_SECRET" }, 401);
  }

  const body: {
    count?: number;
    maxUses?: number;
    prefix?: string;
    plan?: string;
    note?: string;
  } = await c.req
    .json<{
      count?: number;
      maxUses?: number;
      prefix?: string;
      plan?: string;
      note?: string;
    }>()
    .catch(() => ({}));

  const count = Math.min(Math.max(Number(body.count ?? 5), 1), 50);
  const maxUses = Math.min(Math.max(Number(body.maxUses ?? 1), 1), 999);
  const prefix = String(body.prefix ?? "LOVE").trim();
  const plan = body.plan === "vip_unlimited" ? "vip_unlimited" : "vip_single";
  const note = String(body.note ?? "").trim().slice(0, 80);
  const now = Date.now();

  const generated: string[] = [];
  for (let i = 0; i < count; i++) {
    const code = generateRedeemCode(prefix);
    await c.env.DB.prepare(
      "INSERT INTO redeem_codes (code, plan, max_uses, used_count, note, created_at) VALUES (?, ?, ?, 0, ?, ?)"
    )
      .bind(code, plan, maxUses, note, now)
      .run();
    generated.push(code);
  }

  return c.json({ codes: generated }, 201);
});

export default app;
