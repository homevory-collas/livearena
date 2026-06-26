# LiveArena API 文档

> 版本：v3.0 · 更新日期：2026-06-25  
> 完整 OpenAPI 规范见 `public/openapi.yml`（可配合 Swagger UI 查看）

---

## 基础信息

| 项目 | 说明 |
|------|------|
| Base URL | `http://localhost:8088`（本地开发）|
| 数据格式 | 请求体和响应均为 `application/json` |
| 认证方式 | `Authorization: Bearer <access_token>` |
| Access Token | HS256 JWT，有效期 1 年 |
| Refresh Token | 不透明随机字符串，有效期 10 年 |

---

## 目录

- [认证接口（/api/auth）](#认证接口-apiauth)
- [直播间接口（/api/live）](#直播间接口-apilive)
- [管理员接口（/api/admin）](#管理员接口-apiadmin)
- [广告接口（/api/ads）](#广告接口-apiads)
- [体育数据接口（/api/sports）](#体育数据接口-apisports)
- [资讯接口（/api/news）](#资讯接口-apinews)
- [系统接口](#系统接口)
- [错误码参考](#错误码参考)

---

## 认证接口 `/api/auth`

### 注册

```
POST /api/auth/register
```

**请求体**

```json
{
  "email": "user@example.com",
  "password": "mypassword123"
}
```

**响应 — 无需邮箱验证时（`REQUIRE_EMAIL_VERIFY=false`）**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiJ9...",
  "token_type": "Bearer",
  "expires_in": 31536000,
  "refresh_token": "a3f8c2d1e4b7...",
  "scope": "openid email",
  "email": "user@example.com",
  "needVerify": false
}
```

**响应 — 需要邮箱验证时**

```json
{
  "email": "user@example.com",
  "needVerify": true
}
```

| 状态码 | 含义 |
|--------|------|
| 200 | 注册成功 |
| 400 | 参数错误（`invalid_email` / `weak_password`）|
| 409 | 邮箱已注册（`email_taken`）|

---

### 邮箱 OTP 验证

```
POST /api/auth/verify
```

**请求体**

```json
{
  "email": "user@example.com",
  "code": "123456"
}
```

**响应**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiJ9...",
  "token_type": "Bearer",
  "expires_in": 31536000,
  "refresh_token": "a3f8c2d1e4b7...",
  "scope": "openid email",
  "email": "user@example.com"
}
```

| 状态码 | 含义 |
|--------|------|
| 200 | 验证成功，返回 Token 对 |
| 400 | 验证码错误（`invalid_grant / bad_code`）|
| 404 | 用户不存在（`invalid_request / no_user`）|

---

### 登录（OAuth2 Token 端点）

```
POST /api/auth/token
```

#### grant_type=password（密码登录）

**请求体**

```json
{
  "grant_type": "password",
  "email": "user@example.com",
  "password": "mypassword123"
}
```

**响应**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiJ9...",
  "token_type": "Bearer",
  "expires_in": 31536000,
  "refresh_token": "a3f8c2d1e4b7...",
  "scope": "openid email",
  "email": "user@example.com"
}
```

#### grant_type=refresh_token（静默续期）

**请求体**

```json
{
  "grant_type": "refresh_token",
  "refresh_token": "a3f8c2d1e4b7..."
}
```

**响应**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiJ9...(新的)",
  "token_type": "Bearer",
  "expires_in": 31536000,
  "scope": "openid email"
}
```

| 状态码 | 含义 |
|--------|------|
| 200 | 成功返回 Token |
| 401 | 凭证错误或 Refresh Token 无效 |
| 403 | 邮箱未验证（`REQUIRE_EMAIL_VERIFY=true` 时）|

---

### 获取当前用户（OIDC UserInfo）

```
GET /api/auth/userinfo
Authorization: Bearer <access_token>
```

**响应**

```json
{
  "sub": "user@example.com",
  "email": "user@example.com",
  "email_verified": true
}
```

| 状态码 | 含义 |
|--------|------|
| 200 | 返回用户信息 |
| 401 | Token 无效或已过期（`invalid_token`）|

---

### 登出（RFC 7009 Token 撤销）

```
POST /api/auth/revoke
```

**请求体**

```json
{
  "token": "a3f8c2d1e4b7...",
  "token_type_hint": "refresh_token"
}
```

**响应**

```json
{ "ok": true }
```

> 按 RFC 7009 规范：无论 token 是否存在，始终返回 200。

---

### Token 自省（RFC 7662）

```
POST /api/auth/introspect
```

**请求体**

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "token_type_hint": "access_token"
}
```

**响应 — 有效 Access Token**

```json
{
  "active": true,
  "token_type": "Bearer",
  "scope": "openid email",
  "sub": "user@example.com",
  "email": "user@example.com",
  "email_verified": true,
  "iss": "livearena",
  "aud": "livearena-client",
  "iat": 1750000000,
  "exp": 1781536000,
  "jti": "3f8a1c2d..."
}
```

**响应 — 无效或过期**

```json
{ "active": false }
```

> 始终返回 200，永不返回 4xx。

---

## 直播间接口 `/api/live`

### 获取已发布直播间列表

```
GET /api/live/rooms
```

**响应**

```json
{
  "rooms": [
    {
      "id": "room-6d36fab6",
      "title": "英超：曼城 vs 阿森纳",
      "category": "英超",
      "categoryKey": "sports",
      "streamer": "主播A",
      "streamUrl": "https://play.example.com/live/stream.m3u8",
      "cover": "https://cdn.example.com/cover.jpg",
      "viewers": 5234,
      "published": true
    }
  ]
}
```

> 无需登录。配置 `LIVE_API_BASE` 时自动代理到外部服务。

---

### 获取单个直播间

```
GET /api/live/room?id=room-6d36fab6
```

**响应**

```json
{
  "room": {
    "id": "room-6d36fab6",
    "title": "英超：曼城 vs 阿森纳",
    "streamUrl": "https://play.example.com/live/stream.m3u8?txSecret=xxx&txTime=xxx",
    "geoAllow": ["CN", "US"],
    ...
  }
}
```

| 状态码 | 含义 |
|--------|------|
| 200 | 返回直播间详情（`streamUrl` 若配置腾讯云则含签名）|
| 404 | 房间不存在 |
| 451 | 地理位置被封锁（`{ "error": "geo_blocked", "country": "KR" }`）|

---

## 管理员接口 `/api/admin`

> 所有管理员接口需要 `Authorization: Bearer <ADMIN_TOKEN>`

### 直播间管理

#### 获取所有直播间（含草稿）

```
GET /api/admin/rooms
```

#### 创建 / 更新直播间

```
POST /api/admin/setRoom
```

**请求体**

```json
{
  "id": "room-6d36fab6",       // 省略则自动生成（创建模式）
  "title": "英超：曼城 vs 阿森纳",
  "category": "英超",
  "categoryKey": "sports",
  "streamer": "主播A",
  "streamUrl": "https://play.example.com/live/stream.m3u8",
  "streamName": "live_stream_001",  // 腾讯云流名（填此字段可自动签名）
  "cover": "https://cdn.example.com/cover.jpg",
  "viewers": 0,
  "published": true,
  "geoAllow": ["CN", "US"]          // 空数组 = 全球开放
}
```

**响应**：`{ "room": { ...完整直播间数据 } }`

#### 删除直播间

```
DELETE /api/admin/rooms/:id
```

**响应**：`{ "ok": true }`

---

### 广告管理

#### 获取所有广告

```
GET /api/admin/ads
```

#### 创建 / 更新广告

```
POST /api/admin/setAd
```

**请求体**

```json
{
  "id": "ad-abc123",     // 省略则自动生成（创建模式）
  "slot": "home_top",    // 广告位置名
  "type": "image",       // image | html
  "image": "https://cdn.example.com/banner.jpg",
  "link": "https://advertiser.com",
  "html": "",            // type=html 时填写 HTML 内容
  "weight": 5,           // 权重（越大越容易被投放）
  "active": true
}
```

#### 删除广告

```
DELETE /api/admin/ads/:id
```

---

### 日志查询

#### 审计日志（管理员操作记录）

```
GET /api/admin/auditlogs
```

**响应**

```json
{
  "logs": [
    {
      "log_id": "20260625_040726_669+0700.json",
      "operator_id": "admin",
      "operation": "修改",
      "target_person_id": "room-6d36fab6",
      "ip_address": "127.0.0.1",
      "operation_time": "2026-06-25T04:07:26.669Z"
    }
  ]
}
```

> 最多返回最近 300 条，按时间倒序。

#### 登录登出记录

```
GET /api/admin/loginlogs
```

**响应**

```json
{
  "logs": [
    {
      "record_id": "20260625_153045_123",
      "person_id": "user@example.com",
      "direction": "ENTRY",
      "ip": "203.0.113.42",
      "country_code": "CN",
      "entry_time": "2026-06-25T15:30:45.123Z",
      "exit_time": "",
      "remarks": "login"
    }
  ]
}
```

#### 注册用户列表

```
GET /api/admin/users
```

**响应**

```json
{
  "total": 128,
  "onlineCount": 3,
  "users": [
    {
      "email": "user@example.com",
      "verified": true,
      "createdAt": 1750000000000,
      "online": true
    }
  ]
}
```

> `online` 字段：该用户是否有有效的 Refresh Token（即已登录未登出）。

---

## 广告接口 `/api/ads`

### 按广告位获取一条广告（公开接口）

```
GET /api/ads?slot=home_top
```

**响应**

```json
{
  "ad": {
    "id": "ad-abc123",
    "slot": "home_top",
    "type": "image",
    "image": "https://cdn.example.com/banner.jpg",
    "link": "https://advertiser.com",
    "weight": 5,
    "active": true
  }
}
```

> 无需登录。按 `weight` 权重随机选择一条激活的广告。无广告时返回 `{ "ad": null }`。

---

## 体育数据接口 `/api/sports`

> 配置 `SPORTS_API_BASE` 时代理到外部 API，否则使用本地 mock。

### 实时比分

```
GET /api/sports/scores?league=英超
```

**响应**

```json
{
  "scores": [
    {
      "league": "英超",
      "status": "live",
      "clock": "72'",
      "home": "曼城",
      "away": "阿森纳",
      "hs": 2,
      "as": 1
    }
  ]
}
```

### 积分榜

```
GET /api/sports/standings?league=英超
```

**响应**

```json
{
  "standings": [
    {
      "rank": 1,
      "team": "曼城",
      "w": 20,
      "d": 5,
      "l": 3,
      "pts": 65
    }
  ]
}
```

---

## 资讯接口 `/api/news`

```
GET /api/news?category=体育
```

**响应**

```json
{
  "data": [
    {
      "id": "n1",
      "title": "英超：曼城主场 3-1 击败阿森纳",
      "category": "英超",
      "hot": true
    }
  ]
}
```

---

## 系统接口

### 健康检查

```
GET /health
```

**响应**

```json
{
  "ok": true,
  "db": "json"
}
```

`db` 字段值：`sqlite`（已安装 better-sqlite3）或 `json`（JSON 文件回退）。

---

## 错误码参考

### OAuth2 标准错误码（RFC 6749 §5.2）

| error | error_description | 含义 |
|-------|-------------------|------|
| `invalid_request` | `invalid_email` | 邮箱格式错误 |
| `invalid_request` | `weak_password` | 密码强度不足（< 6 位）|
| `invalid_request` | `email_taken` | 邮箱已注册 |
| `invalid_request` | `no_user` | 用户不存在 |
| `invalid_client` | `bad_credentials` | 邮箱或密码错误 |
| `invalid_grant` | `bad_code` | OTP 验证码错误 |
| `invalid_grant` | `not_verified` | 邮箱未验证 |
| `invalid_grant` | —  | Refresh Token 无效或不存在 |
| `invalid_token` | — | Access Token 验签失败或已过期 |

### HTTP 状态码

| 状态码 | 含义 |
|--------|------|
| 200 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未认证 / Token 无效 |
| 403 | 已认证但权限不足（如邮箱未验证）|
| 404 | 资源不存在 |
| 409 | 冲突（如邮箱已注册）|
| 451 | 地理位置封锁 |
| 501 | 第三方服务未配置 |
| 502 | 上游 API 错误 |
