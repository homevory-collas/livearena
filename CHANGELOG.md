# Changelog

所有重大变更记录于此文件。

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/)，版本号遵循 [Semantic Versioning](https://semver.org/)。

---

## [3.0.0] - 2026-06-25

### 新增

**认证体系（OAuth2 / OIDC / JWT）**
- 新增 `server/jwt.ts`：基于 `node:crypto` 实现 HS256 JWT，无第三方依赖
- `POST /api/auth/token`（OAuth2 RFC 6749）：支持 `grant_type=password` 和 `grant_type=refresh_token` 两种授权模式
- `GET /api/auth/userinfo`（OIDC Core）：返回标准 `{ sub, email, email_verified }` 格式
- `POST /api/auth/revoke`（RFC 7009）：撤销 Refresh Token，始终返回 200
- `POST /api/auth/introspect`（RFC 7662）：同时支持 Access Token（JWT）和 Refresh Token（opaque）自省
- Access Token 有效期：1 年；Refresh Token 有效期：10 年（长期系统设计）
- 前端 `auth.js` 新增 `auth._refresh()` 静默续期，`auth.userinfo()` 401 时自动触发

**存储层重构**
- 新增 `server/dbjson.ts`：通用 per-file JSON 存储，支持任意集合（`all/get/put/remove`）
- 广告存储迁移至 `database/ads/{id}.json`（每条广告独立文件）
- 直播间存储迁移至 `database/rooms/{id}.json`（每个房间独立文件）
- 新增 `server/regInfo.ts`：注册信息 per-file 存储（`database/reginfos/{email}.json`）
- 新增 `server/userPassport.ts`：用户护照档案存储（`database/users/{email}.json`），9 段护照字段
- 新增 `server/visaSessionManager.ts`：Refresh Token per-file 存储（`database/visaSessionsData/{token}.json`）

**路由模块化**
- 将 `proxy.js` 中的所有内联路由拆分为 4 个独立 TypeScript Router 模块：
  - `server/authApi.ts`（`/api/auth/*`）
  - `server/adminApi.ts`（`/api/admin/*`）
  - `server/liveApi.ts`（`/api/live/*`）
  - `server/thirdApi.ts`（`/thirdApi/*`）

**管理后台**
- 广告新增/编辑接口从 `POST /api/admin/ads` 改为 `POST /api/admin/setAd`
- 审计日志、登录记录、注册用户独立为三个后台页面（`AuditLog.htm` / `loginLogoutLog.htm` / `regUsers.htm`）
- 管理员 Token 通过 `sessionStorage` 跨页面共享

### 变更

**API 路径变更（Breaking Changes）**

| 旧路径 | 新路径 | 说明 |
|--------|--------|------|
| `POST /api/auth/login` | `POST /api/auth/token` | OAuth2 token endpoint |
| `GET /api/auth/me` | `GET /api/auth/userinfo` | OIDC UserInfo |
| `POST /api/auth/logout` | `POST /api/auth/revoke` | RFC 7009 revocation |
| `POST /api/admin/ads`（写）| `POST /api/admin/setAd` | 与 setRoom 风格统一 |

**Token 响应格式变更**

旧格式：
```json
{ "token": "hex48chars", "email": "user@example.com" }
```

新格式（OAuth2 标准）：
```json
{
  "access_token": "eyJ...",
  "token_type": "Bearer",
  "expires_in": 31536000,
  "refresh_token": "hex64chars",
  "scope": "openid email",
  "email": "user@example.com"
}
```

**错误响应格式变更**

旧格式：`{ "error": "bad_credentials" }`

新格式（RFC 6749 §5.2）：`{ "error": "invalid_client", "error_description": "bad_credentials" }`

**存储路径变更**

| 数据 | 旧路径 | 新路径 |
|------|--------|--------|
| Session 数据 | `server/sessions.data.json` | `database/visaSessionsData/{token}.json` |
| 用户数据 | `server/users.data.json` | `database/reginfos/{email}.json` |
| 直播间数据 | `server/rooms.data.json` | `database/rooms/{id}.json` |

**db.js `store.rooms`**
- `upsert()` 方法重命名为 `put()`（SQLite 和 JSON 双实现同步更新）

### 修复
- `db.js` 第 113 行语法错误：`return [JSON.parse(...) ;` 缺少 `]`
- `db.js` `rooms.published()` 中 `all` 函数未定义，改为直接读目录过滤
- `db.js` `rooms.get()` 双重路径拼接问题
- `adminApi.ts` 广告读取（`GET /ads`）与写入（`POST /setAd`）数据源不一致，统一改为 `dbJson`
- Express ESM+CJS 互操作：`Request/Response/NextFunction` 改为 `import type` 导入
- `visaSessionManager` 中 `deleteFile` 未定义，改为 `unlinkSync`
- `/api/auth/me` 在 session 不存在时返回空对象（truthy）导致误判为已登录

---

## [2.0.0] - 2026-06

### 新增
- 管理后台：直播间管理（增改删）、广告管理
- `server/auditLogger.ts`：管理员操作审计日志，per-file 存储，文件名含毫秒时区
- `server/loginLogger.ts`：用户登录登出记录，含 IP、国家、城市信息
- 腾讯云 CDN TypeA 防盗链签名（`server/tencent.js`）
- 地理封锁功能（`server/geo.js`），HTTP 451 响应
- 直播间 `geoAllow` 字段：白名单国家代码列表
- 主播开播台（`go-live.html`）：WebRTC/WHIP 推流
- 广告位系统：`/api/ads?slot=` 按权重随机投放
- 管理后台多页面：审计日志、登录记录、注册用户
- 多语言支持扩展至 5 种：zh / en / vi / ms / id
- 邮件发送模块（`server/mail.js`）：支持 Resend / SendGrid
- `db.js` 双模式存储：SQLite（better-sqlite3）+ JSON 文件自动切换
- `openapi.yml` OpenAPI 3.0 接口文档

### 变更
- `proxy.js` 从单文件拆分，引入子路由架构
- 直播间新增 `streamName`、`geoAllow`、`published` 字段

---

## [1.0.0] - 2026-05

### 新增
- 项目初始化：Express + 静态前端一体化服务
- 直播间列表 & 单个直播间详情（HLS 播放）
- 体育比分、积分榜数据代理（转发第三方 API）
- 资讯聚合
- 用户注册 / 登录 / 登出（opaque token，内存存储）
- WebSocket 实时聊天（`server/chat.js`）
- 本地 mock 数据（`server/mkDt/`）
- 多语言：zh / en / vi
- Render.com 部署配置（`render.yaml`）
- Vanilla JS 前端，无框架依赖
