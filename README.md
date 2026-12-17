# 专属代码工坊（Cloudflare Workers 全栈版）

零代码制作表白/生日/节气/整蛊互动特效 H5 网页、专属短链与高清二维码海报。基于 **Cloudflare Workers + Workers Static Assets + D1 + KV** 一体化架构，**免绑卡（无需开通 R2）、支持推送 GitHub 后在 Cloudflare 一键自动部署并自动建表**。

## 核心功能

- **12 款全场景高传播互动模板**（配置驱动 + 按需懒加载，新增模板只需在 `src/shared/templates.ts` 与 `src/client/templates/` 注册）：
  1. **烟花计时 (`fireworks`)**：代码加载屏 → 物理粒子烟花（可点击夜空放烟花）→ 实时相识/恋爱计时器 → 逐行打字祝福 → 合照弹窗
  2. **3D 粒子爱心 (`heart3d`)**：3D 数学方程粒子心 + 呼吸脉动 + 手指拖拽 360° 旋转 + 3 套主题色系
  3. **满屏甜蜜弹窗 (`popups`)**：刷屏级暖心弹窗卡片雨，支持自由拖拽关闭与重播
  4. **逃跑表白/整蛊 (`runaway`)**：拒绝按钮满屏瞬移 + 同意按钮越变越大 + 彩带礼花 + 专属协议证书
  5. **鎏金拆信封 + 刮刮乐相册 (`envelope` / VIP)**：火漆印章拆封手写信 + 手指真实刮刮乐银箔彩蛋 + 多图回忆画廊
  6. **3D 粒子生日蛋糕 (`cake3d`)**：3D 双层星光粒子蛋糕 + 手势旋转 + 吹灭蜡烛许愿彩带与合照卡片
  7. **季节的第一杯奶茶 (`milktea`)**：自选甜度/温度/加料 + 摇一摇现做奶茶 + 专属请客兑换券
  8. **跨年/纪念日倒计时 (`countdown`)**：精确倒计时 + 流星星空 + 点击放飞孔明许愿灯
  9. **浪漫文字雨 (`textrain`)**：黑客帝国式爱意代码瀑布 + 3 套光效主题 + 点击波纹交互
  10. **绣线打字机 (`typewriter`)**：复古绣线边框 + 逐字情话连播 + 心动收藏计数
  11. **神秘礼物盲盒 (`mysterybox`)**：三连击震动拆箱 + 揭晓 SSR 隐藏大奖与配图
  12. **时光拍立得轮播 (`carousel` / VIP)**：电影感柔光散景 + 拍立得照片轮播 + 记忆配文
- **全套运营与分享闭环**：
  - 在线可视化编辑 + 实时手机端预览
  - 内置 3 首 Web Audio 音乐盒旋律（零死链）+ 支持上传自定义 MP3 / 合照（自动 WebP 压缩存入 Cloudflare KV）
  - 可选**私密暗号密码锁**（Web Crypto 加盐 SHA-256 哈希，未解锁前服务端不返回任何正文与照片）
  - 观看页实时**弹幕互动**（D1 持久化 + KV 防刷限流）
  - 纯前端 Canvas 生成 **900×1400 高清二维码分享海报**
  - 观看页悬浮 **「我也要做同款」** 裂变入口（支持 VIP 卡密隐藏）
  - 内置 `/admin` **卡密发卡管理后台**（`ADMIN_SECRET` 鉴权）

---

## 推送到 GitHub 后一键上线 Cloudflare（零配置）

本仓库已在 `wrangler.jsonc` 中启用 **Cloudflare 自动资源创建（Automatic Resource Provisioning）**，并在 Worker 首次请求时自动初始化 D1 表结构，因此：

1. 将本项目推送到你的 GitHub 仓库。
2. 打开 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Import a repository**，选择你的 GitHub 仓库。
3. 保持默认或填入以下构建配置：
   - **Build command**：`npm run build`
   - **Deploy command**：`npx wrangler deploy`
4. 点击 **Save and Deploy**！Cloudflare 会自动创建并绑定 D1 数据库与 KV 命名空间，构建完成后直接生成可访问的 CF 站链接；之后每次 `git push` 都会自动重新部署。
5. （可选）在 Worker 设置 → **Variables and Secrets** 中添加 Secret `ADMIN_SECRET` 以启用线上 `/admin` 卡密发卡后台，并在 **Domains & Routes** 中绑定你的独立域名方便微信内分享。

---

## 本地运行

```bash
npm install
npm run dev
```

- 内置体验 VIP 卡密：`DEMO-VIP-2026`、`LOVE-520-PRO`、`BIRTHDAY-888`
- 本地 `/admin` 管理台默认密钥（`.dev.vars`）：`dev-admin-2026`
