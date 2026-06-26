# LiveArena

体育赛事 & 电竞直播聚合平台 · Sports & Esports Live Streaming Portal

> 多语言支持：中文 / English / Tiếng Việt / Bahasa Melayu / Bahasa Indonesia

---

## 功能特性

| 功能 | 说明 |
|------|------|
| 直播间聚合 | HLS 流播放，支持腾讯云 CDN 防盗链签名 |
| 地理封锁 | 按国家代码限制直播间访问（CDN 头识别） |
| 体育比分 | 实时比分 & 积分榜，对接第三方体育 API（支持 mock）|
| 资讯 | 热门体育资讯聚合（支持外部 API / 本地 mock）|
| 用户系统 | 注册、邮箱 OTP 验证、OAuth2 JWT 登录 |
| 实时聊天 | 按直播间广播的 WebSocket 聊天 |
| 网页推流 | 主播通过浏览器摄像头 WebRTC/WHIP 协议推流 |
| 广告系统 | 多广告位、权重随机投放 |
| 管理后台 | 直播间 CRUD、广告管理、审计日志、用户列表 |

---

## 技术栈

| 层 | 技术 |
|----|------|
| 后端 | Node.js 26 · Express 4 · TypeScript（tsx 运行时） |
| 认证 | OAuth2 / OIDC · JWT HS256（node:crypto，无第三方依赖）|
| 数据库 | SQLite（better-sqlite3，可选）· JSON 文件（默认回退）|
| 实时通信 | WebSocket（ws 库）|
| 前端 | Vanilla JS（ES Modules）· HTML5 · CSS3 |
| 直播播放 | hls.js |
| 推流 | WebRTC / WHIP |
| 部署 | Render.com · Heroku · 自托管 |

---

## 快速启动

### 前提条件

- Node.js >= 18

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env，至少填写 ADMIN_TOKEN 和 JWT_SECRET
```

### 3. 启动后端（API + 静态文件托管）

```bash
npm run proxy
# 服务启动在 http://localhost:8088
```

### 4. 启动聊天服务（可选）

```bash
npm run chat
# WebSocket 启动在 ws://localhost:8090
```

### 5. 访问

| 地址 | 说明 |
|------|------|
| `http://localhost:8088` | 平台首页 |
| `http://localhost:8088/admin.html` | 管理后台 |
| `http://localhost:8088/auth.html` | 登录 / 注册 |
| `http://localhost:8088/openapi.yml` | API 文档（配合 Swagger UI 查看）|

> 无需任何第三方 API 即可运行，所有数据默认使用本地 mock。

---

## 目录结构

```
livearena/
├── server/          # 后端源码（Node.js / TypeScript）
├── public/          # 前端静态文件（HTML / CSS / JS）
├── database/        # 运行时数据（自动创建）
├── doc2606/         # 项目技术文档
├── package.json
├── render.yaml      # Render.com 一键部署配置
└── .env             # 环境变量（本地，不提交 git）
```

---

## 接入真实数据

平台支持 mock → 真实 API 平滑切换，只需在 `.env` 中填写对应 Key：

| 服务 | 环境变量 |
|------|----------|
| 体育数据 | `SPORTS_API_BASE` + `SPORTS_API_KEY` |
| 资讯 | `NEWS_API_BASE` + `NEWS_API_KEY` |
| 直播源 | `LIVE_API_BASE` |
| 腾讯云 CDN 防盗链 | `TENCENT_CDN_KEY` |
| 邮件（Resend）| `MAIL_PROVIDER=resend` + `MAIL_API_KEY` |

详见 [DEPLOY.md](DEPLOY.md) 和 [API.md](API.md)。

---

## 部署

一键部署到 Render.com：点击 New > Blueprint，指向本仓库，`render.yaml` 会自动创建 Web 服务和 Chat 服务。

详细部署步骤见 [DEPLOY.md](DEPLOY.md)。

---

## 文档

| 文档 | 内容 |
|------|------|
| [API.md](API.md) | REST API 接口说明 |
| [DEPLOY.md](DEPLOY.md) | 部署操作手册 |
| [CHANGELOG.md](CHANGELOG.md) | 版本变更记录 |
| [doc2606/技术架构文档.md](doc2606/技术架构文档.md) | 系统架构详述 |
| [doc2606/模块与功能文档.md](doc2606/模块与功能文档.md) | 模块功能详述 |
| [doc2606/项目文件说明.md](doc2606/项目文件说明.md) | 文件目录说明 |
| [public/openapi.yml](public/openapi.yml) | OpenAPI 3.0 完整接口规范 |

---

## 安全注意事项

- 生产环境必须更换 `JWT_SECRET`（默认值不安全）
- 生产环境必须设置强随机 `ADMIN_TOKEN`
- `TENCENT_CDN_KEY` 等密钥只能存放于 `.env`，严禁提交 git
- `.env` 已在 `.gitignore` 中排除
