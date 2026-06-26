# LiveArena 部署手册

> 更新日期：2026-06-25 · 适用版本：v3.0

---

## 目录

1. [环境变量参考](#1-环境变量参考)
2. [本地开发启动](#2-本地开发启动)
3. [部署到 Render.com](#3-部署到-rendercom)
4. [自托管（Linux 服务器）](#4-自托管linux-服务器)
5. [接入第三方服务](#5-接入第三方服务)
6. [生产安全清单](#6-生产安全清单)

---

## 1. 环境变量参考

复制 `.env.example` 为 `.env` 并按需填写：

```env
# ── 服务器 ──────────────────────────────────
PORT=8088                          # Web 服务端口（默认 8088）
CHAT_PORT=8090                     # Chat WebSocket 端口（默认 8090）

# ── 安全（生产必须修改！）────────────────────
ADMIN_TOKEN=change-me-admin-token  # 管理后台静态 Bearer Token，随机字符串
JWT_SECRET=change-me-jwt-secret    # JWT HS256 签名密钥，至少 32 位随机字符串
JWT_ISSUER=livearena               # JWT iss 字段，一般填域名

# ── 用户注册 ─────────────────────────────────
REQUIRE_EMAIL_VERIFY=false         # true = 注册后必须验证邮箱才能登录

# ── 体育数据 API ──────────────────────────────
SPORTS_API_BASE=                   # 体育数据服务基地址（空 = 使用本地 mock）
SPORTS_API_KEY=                    # 体育数据 API 密钥
SPORTS_RAPID_HOST=                 # RapidAPI Host（使用 RapidAPI 时填写）

# ── 资讯 API ──────────────────────────────────
NEWS_API_BASE=                     # 资讯服务基地址（空 = 使用本地 mock）
NEWS_API_KEY=                      # 资讯 API 密钥

# ── 直播源 ────────────────────────────────────
LIVE_API_BASE=                     # 直播间数据源地址（空 = 使用数据库）
LIVE_API_KEY=                      # 直播源 API 密钥

# ── 腾讯云 CDN 防盗链 ─────────────────────────
TENCENT_CDN_KEY=                   # 腾讯云 CDN 鉴权 KEY（TypeA）
TENCENT_LIVE_DOMAIN=               # 腾讯云播放域名，如 play.example.com

# ── 邮件服务 ──────────────────────────────────
MAIL_PROVIDER=                     # 服务商：resend | sendgrid | 空（控制台输出）
MAIL_API_KEY=                      # 邮件服务 API 密钥
MAIL_FROM=no-reply@yourdomain.com  # 发件人地址
```

---

## 2. 本地开发启动

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env，至少填写 ADMIN_TOKEN 和 JWT_SECRET

# 3. 启动 API + 前端（一个命令搞定）
npm run proxy
# → http://localhost:8088

# 4. 可选：启动聊天服务
npm run chat
# → ws://localhost:8090
```

数据文件自动创建于 `database/` 目录，无需手动建库。

---

## 3. 部署到 Render.com

### 方式一：Blueprint 一键部署（推荐）

1. Fork 或推送代码到 GitHub
2. 登录 Render.com → **New > Blueprint**
3. 选择仓库，Render 自动读取 `render.yaml`，创建两个服务：
   - `uu9-web`：Web + API 服务（proxy.js）
   - `uu9-chat`：WebSocket 聊天服务（chat.js）
4. 在 **Environment** 中补充以下变量（render.yaml 中 `sync: false` 的项）：
   - `SPORTS_API_BASE`、`SPORTS_API_KEY`
   - `MAIL_PROVIDER`、`MAIL_API_KEY`、`MAIL_FROM`
   - `TENCENT_CDN_KEY`、`TENCENT_LIVE_DOMAIN`
   - `JWT_SECRET`（`ADMIN_TOKEN` 已由 Render 自动生成随机值）

### 方式二：手动创建 Web Service

1. New > Web Service → 选择仓库
2. 配置：
   - **Runtime**：Node
   - **Build Command**：`npm install`
   - **Start Command**：`npx tsx server/proxy.js`
3. 在 Environment 中填写所有环境变量
4. 重复以上步骤创建 Chat 服务，Start Command 改为 `node server/chat.js`

### 前端访问 Chat 服务

部署完成后，将 Chat 服务的公网地址填入 `public/js/config.js`：

```javascript
CHAT_WS_URL: 'wss://uu9-chat.onrender.com',
```

---

## 4. 自托管（Linux 服务器）

### 使用 PM2（推荐）

```bash
# 安装 PM2
npm install -g pm2

# 启动两个服务
pm2 start "npx tsx server/proxy.js" --name livearena-web
pm2 start "node server/chat.js"     --name livearena-chat

# 设置开机自启
pm2 startup
pm2 save
```

### Nginx 反向代理（可选）

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Web + API
    location / {
        proxy_pass http://127.0.0.1:8088;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # WebSocket 聊天
    location /ws {
        proxy_pass http://127.0.0.1:8090;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

### 使用 Cloudflare 时注入地理信息头

在 Cloudflare Transform Rules 中添加请求头，地理封锁功能才能正常工作：

```
CF-IPCountry → ${cf.country}   （Cloudflare 默认已注入，无需额外配置）
```

---

## 5. 接入第三方服务

### 体育数据 API（RapidAPI）

1. 注册 [RapidAPI](https://rapidapi.com)，订阅体育数据服务
2. 在 `.env` 填写：
   ```env
   SPORTS_API_BASE=https://api-football-v1.p.rapidapi.com/v3
   SPORTS_API_KEY=your-rapidapi-key
   SPORTS_RAPID_HOST=api-football-v1.p.rapidapi.com
   ```

### 邮件服务（Resend）

1. 注册 [Resend](https://resend.com)，获取 API Key
2. 在 `.env` 填写：
   ```env
   MAIL_PROVIDER=resend
   MAIL_API_KEY=re_xxxxxxxxxxxx
   MAIL_FROM=no-reply@yourdomain.com
   ```
3. 在 Resend 控制台验证发件域名

### 邮件服务（SendGrid）

```env
MAIL_PROVIDER=sendgrid
MAIL_API_KEY=SG.xxxxxxxxxxxx
MAIL_FROM=no-reply@yourdomain.com
```

### 腾讯云 CDN 防盗链

1. 登录腾讯云直播控制台 → 域名管理 → 播放域名 → 访问控制
2. 开启 Key 防盗链（TypeA），记录鉴权 Key
3. 在 `.env` 填写：
   ```env
   TENCENT_CDN_KEY=your-tencent-auth-key
   TENCENT_LIVE_DOMAIN=play.yourdomain.com
   ```
4. 在直播间数据中填写 `streamName`（不填 `streamUrl`），系统自动签名

### 直播源（自定义 LIVE_API_BASE）

若使用自建媒体服务器（MediaMTX 等），将其 API 地址填入：

```env
LIVE_API_BASE=http://your-media-server:8081/api
```

接口需兼容 `/rooms` 和 `/room?id=` 两个端点，响应格式参考 `public/openapi.yml` 中 `ThirdApi Live` 部分。

---

## 6. 生产安全清单

| 项目 | 要求 |
|------|------|
| `JWT_SECRET` | 至少 32 位随机字符串，不使用默认值 |
| `ADMIN_TOKEN` | 强随机字符串，不使用默认值 `change-me-admin-token` |
| `.env` 文件 | 确认在 `.gitignore` 中，不提交到代码仓库 |
| HTTPS | 生产环境必须启用，Render/Cloudflare 自动提供 |
| `REQUIRE_EMAIL_VERIFY` | 生产环境建议设为 `true`，防止垃圾注册 |
| `database/` 目录 | 定期备份，尤其是 `reginfos/` 和 `users/` |
| 升级 SQLite | 安装 `better-sqlite3` 替代 JSON 文件存储，提升并发性能 |
| Chat 服务扩展 | 高并发时接入 Redis Pub/Sub，支持多实例横向扩展 |
