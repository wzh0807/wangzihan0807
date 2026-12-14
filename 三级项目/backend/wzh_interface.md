# 接口文档（追加写入，禁止覆盖）

服务地址：`http://localhost:8807`
统一响应格式：`{ "code": 0, "msg": "提示信息", "data": {...} }`，`code=0` 成功，非 0 失败。

---

## GET /api/health

- 修改时间：2026-11-23 13:32
- 请求参数：无

响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": { "service": "wzh-fullstack-init", "port": 8807, "uptime": "12s", "time": "2026/11/23 13:32:10" }
}
```

---

## POST /api/db-test

- 修改时间：2026-11-23 13:33
- 请求参数（JSON）：

```json
{ "username": "root", "password": "你的数据库密码" }
```

- 成功响应示例：

```json
{
  "code": 0,
  "msg": "数据库连接成功",
  "data": { "version": "5.7.26", "database": "wzh_fullstack", "user": "root" }
}
```

- 失败响应示例（密码错误）：

```json
{
  "code": -1,
  "msg": "数据库连接失败：Access denied for user 'root'@'localhost' (using password: YES)",
  "data": { "code": "ER_ACCESS_DENIED_ERROR" }
}
```

---

## GET /api/news

- 修改时间：2026-11-23 13:34
- 请求参数：无（按 `publish_time` 倒序返回 wzh_news 全部数据）

响应示例：

```json
{
  "code": 0,
  "msg": "新闻列表获取成功，共 12 条",
  "data": [
    {
      "id": 1,
      "title": "国产大模型开源新版本，推理成本再降四成",
      "summary": "新版本在中文长文本理解上继续提升，同时把单次推理成本压低了约 40%。",
      "content": "该模型团队公布了最新评测结果……",
      "source": "新华社",
      "publish_time": "2026-11-23 09:20",
      "cover_img": "/images/gallery-1.svg"
    }
  ]
}
```

---

## GET /api/gallery

- 修改时间：2026-11-23 13:35
- 请求参数：无（按 `create_time` 倒序返回 wzh_gallery 全部数据）

响应示例：

```json
{
  "code": 0,
  "msg": "图文列表获取成功，共 8 条",
  "data": [
    {
      "id": 1,
      "title": "光子芯片晶圆",
      "description": "以光互连替代部分电互连，功耗更低，适合数据中心内部高速传输。",
      "img_url": "/images/gallery-1.svg",
      "category": "芯片",
      "create_time": "2026-11-23 10:00"
    }
  ]
}
```

---

## GET /api/chat/config

- 修改时间：2026-11-23 13:41
- 请求参数：无
- 说明：返回 AI 聊天页顶部展示的模型信息，不包含 API Key 本身。

响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": { "provider": "siliconflow", "model": "Qwen/Qwen2.5-7B-Instruct", "keyConfigured": true }
}
```

---

## POST /api/chat

- 修改时间：2026-11-23 13:41
- 请求参数（JSON）：

```json
{
  "messages": [
    { "role": "system", "content": "你是《高级网页设计》课程全栈项目里的 AI 助手（可省略）" },
    { "role": "user", "content": "用一句话解释什么是RESTful接口" }
  ]
}
```

- 说明：后端读取 `backend/.env` 中的 `SILICONFLOW_API_KEY`，转发到硅基流动 `POST https://api.siliconflow.cn/v1/chat/completions`；`messages` 最多取最近 20 条、单条最多 2000 字，最后一条必须是 `user`。Key 不会出现在前端代码或响应里。

成功响应示例：

```json
{
  "code": 0,
  "msg": "回复成功",
  "data": {
    "reply": "RESTful接口是一种遵循REST（Representational State Transfer）架构风格的网络服务接口设计。",
    "model": "Qwen/Qwen2.5-7B-Instruct",
    "usage": { "prompt_tokens": 36, "completion_tokens": 37, "total_tokens": 73 }
  }
}
```

失败响应示例：

```json
{ "code": -1, "msg": "后端未配置 SILICONFLOW_API_KEY，请检查 backend/.env", "data": null }
```

---

## POST /api/chat（2026-11-26 升级：支持多平台热切换）

- 修改时间：2026-11-26 13:40
- 请求参数（JSON）：

```json
{
  "provider": "siliconflow",
  "messages": [
    { "role": "system", "content": "你是课程 AI 客服小智（可省略）" },
    { "role": "user", "content": "帮我介绍一下这个项目" }
  ]
}
```

- `provider` 可选 `siliconflow`（硅基流动）或 `qiniu`（七牛），省略时默认 `siliconflow`
- 后端按 provider 读取 `.env`：`SILICONFLOW_BASE_URL / SILICONFLOW_API_KEY / SILICONFLOW_MODEL`，或 `QINIU_BASE_URL / QINIU_API_KEY / QINIU_MODEL`
- 响应里额外返回 `provider` 与 `providerName`，前端据此显示当前平台

响应示例：

```json
{
  "code": 0,
  "msg": "回复成功",
  "data": {
    "reply": "我是课程 AI 客服小智……",
    "provider": "siliconflow",
    "providerName": "硅基流动",
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "usage": { "prompt_tokens": 30, "completion_tokens": 60, "total_tokens": 90 }
  }
}
```

---

## GET /api/chat/providers

- 修改时间：2026-11-26 13:40
- 请求参数：无
- 说明：返回两个平台的模型名与 Key 是否已配置，前端下拉框据此渲染（不返回 Key 本身）

响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "providers": [
      { "id": "siliconflow", "name": "硅基流动", "model": "deepseek-ai/DeepSeek-V4-Flash", "keyConfigured": true },
      { "id": "qiniu", "name": "七牛", "model": "qiniu/conatus-free", "keyConfigured": false }
    ],
    "default": "siliconflow"
  }
}
```

---

## POST /api/kb/upload

- 修改时间：2026-11-26 13:41
- 请求参数（JSON，前端用 FileReader 读出文本后提交）：

```json
{ "name": "readme.md", "content": "文件全文……" }
```

- 限制：单文件 ≤ 200KB；按空行与 400 字切块；文件与分块在同一事务写入 MySQL 的 `wzh_llm_kb_file` 与 `wzh_llm_kb_chunk` 表（建表脚本 `backend/wzh_llm_schema.sql`）

响应示例：

```json
{
  "code": 0,
  "msg": "知识库上传成功：readme.md，切分为 2 块",
  "data": { "id": "kb_1795670874482_upm5", "name": "readme.md", "size": 846, "chars": 547, "chunkCount": 2, "time": "2026/11/26 13:27:54" }
}
```

---

## GET /api/kb/list

- 修改时间：2026-11-26 13:41
- 请求参数：无
- 说明：返回知识库文件的元信息（不含正文与分块）

响应示例：

```json
{
  "code": 0,
  "msg": "知识库共 1 个文件",
  "data": [
    { "id": "kb_1795670874482_upm5", "name": "readme.md", "size": 846, "chars": 547, "chunkCount": 2, "time": "2026/11/26 13:27:54" }
  ]
}
```

---

## POST /api/kb/chat

- 修改时间：2026-11-26 13:42
- 请求参数（JSON）：

```json
{ "provider": "siliconflow", "question": "这个项目的端口和数据库名是什么？" }
```

- 说明：把问题拆成中文二字词与英文整词做关键词检索（命中次数 × 词长），取前 3 个片段拼进 system 提示，再转调所选平台的大模型

响应示例：

```json
{
  "code": 0,
  "msg": "知识库回答成功",
  "data": {
    "reply": "根据提供的资料，项目的后端端口是 8807……",
    "provider": "siliconflow",
    "providerName": "硅基流动",
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "matched": [
      { "file": "readme.md", "score": 8, "text": "# 三级项目 · 全栈项目初始化……" }
    ]
  }
}
```

---

## POST /api/vision

- 修改时间：2026-11-26 13:43
- 请求参数（JSON，图片为 DataURL）：

```json
{ "image": "data:image/jpeg;base64,/9j/4AAQ...", "question": "请描述这张图片的内容" }
```

- 说明：仅走硅基流动视觉模型（`.env` 的 `SILICONFLOW_VISION_MODEL`，当前 `Qwen/Qwen3-VL-30B-A3B-Instruct`）；Base64 超过 8MB 拒绝
- 依赖：`app.js` 已把 `express.json` 上限放宽到 30MB

响应示例：

```json
{
  "code": 0,
  "msg": "图像识别成功",
  "data": { "reply": "一个戴着红色围巾的卡通女孩头像……", "model": "Qwen/Qwen3-VL-30B-A3B-Instruct", "usage": { "total_tokens": 300 } }
}
```

---

## POST /api/asr

- 修改时间：2026-11-26 13:44
- 请求参数（JSON，音频为 Base64）：

```json
{ "audio": "UklGRiQAAABXQVZF...", "mime": "audio/wav", "name": "wzh_record.wav" }
```

- 说明：后端把 Base64 还原成 Blob，以 multipart 调硅基流动 `POST /v1/audio/transcriptions`，模型取 `.env` 的 `SILICONFLOW_ASR_MODEL`（当前 `FunAudioLLM/SenseVoiceSmall`）
- 限制：Base64 ≤ 24MB（原始音频约 18MB）

响应示例：

```json
{ "code": 0, "msg": "语音识别成功", "data": { "text": "你好，这是一段测试录音", "model": "FunAudioLLM/SenseVoiceSmall" } }
```

---

# 背单词模块接口（2026-12-02）

- 修改时间：2026-12-02 08:15
- 前缀：前台 `/api/wb`，后台 `/api/admin/wb`
- 鉴权：登录返回 `token`，请求头 `Authorization: Bearer <token>`，同时兼容 `X-Token: <token>`；token 有效期 7 天
- 后台所有接口要求 `role='admin'`，缺失/无效/过期/非管理员统一返回 `{ "code": 401, "msg": "...", "data": null }`

## 一、公开接口

### GET /api/wb/categories

- 修改时间：2026-12-02 08:15
- 请求参数：无
- 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": [
    { "id": "exam", "name": "考试进阶", "sort": 0, "count": 3 }
  ]
}
```

### GET /api/wb/books

- 修改时间：2026-12-02 08:15
- 请求参数：`category` 可选，分类 id
- 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": [
    {
      "id": "cet4", "name": "四级核心词汇", "category_id": "exam", "level": "CET-4",
      "cover": "images/word/cover-cet4.svg", "total_words": 2200, "learned": 1240,
      "progress": 56, "rating": "4.8", "users": 18623, "tags": "高频,真题精选",
      "description": "覆盖四级考试核心 2200 词……"
    }
  ]
}
```

### GET /api/wb/words/list

- 修改时间：2026-12-02 08:15
- 请求参数：`book_id` 可选、`page` 默认 1、`size` 默认 10、`kw` 可选
- 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "total": 13, "page": 1, "size": 10,
    "list": [
      { "id": "w001", "word": "accept", "phonetic_uk": "/əkˈsept/", "meaning_short": "接受", "book_id": "cet4", "difficulty": 1 }
    ]
  }
}
```

### GET /api/wb/words/study

- 修改时间：2026-12-10 14:40
- 功能说明：学习卡片、复习队列、测验与学习报告使用的完整单词列表；
  `pos` / `derivatives` / `examples` 已解析为数组，包含音标、词根与例句。
- 请求参数：`book_id` 可选，传入时只返回该词书的单词；不传返回全部单词
- 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": [
    {
      "id": "w003",
      "book_id": "cet4",
      "word": "candidate",
      "phonetic_uk": "/ˈkændɪdət/",
      "phonetic_us": "/ˈkændɪdət/",
      "pos": ["n"],
      "meaning": "候选人；应试者",
      "meaning_short": "候选人",
      "root": "cand (白，光亮)",
      "derivatives": ["candidacy n. 候选资格"],
      "examples": [{ "en": "There are three candidates for the position.", "cn": "这个职位有三名候选人。" }]
    }
  ]
}
```

### GET /api/wb/words/search

- 修改时间：2026-12-02 08:15
- 请求参数：`kw` 必填、`page`、`size`
- 响应格式同 `/api/wb/words/list`

### GET /api/wb/words/detail

- 修改时间：2026-12-02 08:15
- 请求参数：`id` 必填
- 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": "w001", "book_id": "cet4", "word": "accept",
    "phonetic_uk": "/əkˈsept/", "phonetic_us": "/əkˈsept/",
    "pos": ["v"], "meaning": "接受，同意；承认", "meaning_short": "接受",
    "root": "cap/cept (拿，取)", "derivatives": ["acceptance n. 接受"],
    "examples": [{ "en": "She accepted the job offer.", "cn": "她接受了这份工作邀请。" }],
    "frequency": 98, "difficulty": 1,
    "book_name": "四级核心词汇",
    "related": [{ "id": "w002", "word": "achieve", "meaning_short": "实现" }]
  }
}
```

### GET /api/wb/stats

- 修改时间：2026-12-02 08:15
- 请求参数：无
- 响应示例：

```json
{ "code": 0, "msg": "ok", "data": { "wordCount": 41, "bookCount": 7, "userCount": 2, "favoriteCount": 4 } }
```

### POST /api/wb/ai/explain

- 修改时间：2026-12-02 08:15
- 请求参数（JSON）：`{ "word": "accept", "meaning": "接受（可选）" }`
- 说明：优先调用硅基流动（`.env` 的 `SILICONFLOW_BASE_URL / SILICONFLOW_API_KEY / SILICONFLOW_MODEL`），生成 120 字内中文讲解（词根 + 记忆法 + 例句）；未配置 Key 或调用失败时由库内释义拼接本地讲解，`source` 为 `local`
- 响应示例：

```json
{ "code": 0, "msg": "ok", "data": { "reply": "accept 词根 cept 表示“拿、取”……", "source": "llm", "model": "deepseek-ai/DeepSeek-V4-Flash" } }
```

## 二、注册登录与收藏

### POST /api/wb/auth/register

- 修改时间：2026-12-02 08:15
- 请求参数（JSON）：`{ "username": "wzh_user", "password": "123456", "nickname": "小王（可选）" }`
- 校验：用户名 3~20 位字母/数字/下划线，密码 ≥6 位，重名返回 code=-1
- 响应示例：

```json
{
  "code": 0,
  "msg": "注册成功",
  "data": {
    "token": "64 位十六进制字符串",
    "user": { "id": 3, "username": "wzh_user", "nickname": "小王", "role": "user", "avatar": null }
  }
}
```

### POST /api/wb/auth/login

- 修改时间：2026-12-02 08:15
- 请求参数（JSON）：`{ "username": "demo", "password": "123456" }`
- 响应格式同注册；失败返回 `{ "code": -1, "msg": "用户名或密码错误", "data": null }`

### GET /api/wb/auth/me

- 修改时间：2026-12-02 08:15
- 请求参数：请求头 token
- 响应示例：

```json
{ "code": 0, "msg": "ok", "data": { "id": 2, "username": "demo", "nickname": "王子涵", "avatar": null, "role": "user" } }
```

### POST /api/wb/auth/logout

- 修改时间：2026-12-02 08:15
- 请求参数：请求头 token
- 响应示例：`{ "code": 0, "msg": "已退出登录", "data": {} }`

### POST /api/wb/favorites/toggle

- 修改时间：2026-12-02 08:15
- 请求参数（JSON + token）：`{ "word_id": "w001" }`
- 响应示例：`{ "code": 0, "msg": "已收藏", "data": { "favorited": true } }`

### GET /api/wb/favorites

- 修改时间：2026-12-02 08:15
- 请求参数：token、`page`、`size`
- 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "total": 1, "page": 1, "size": 10,
    "list": [
      { "id": "w001", "word": "accept", "phonetic_uk": "/əkˈsept/", "meaning_short": "接受", "book_id": "cet4", "difficulty": 1, "created_at": "2026-12-02 08:15:00" }
    ]
  }
}
```

## 三、后台接口（均需 admin token）

统一分页返回 `{ total, page, size, list }`，搜索参数 `kw`。

| 方法 | 路径 | 请求参数 | 说明 |
| --- | --- | --- | --- |
| GET | `/api/admin/wb/words` | `kw`、`page`、`size` | 单词列表，含 `book_name`，`pos/derivatives/examples` 为 JSON 字符串 |
| POST | `/api/admin/wb/words` | `id?`、`book_id`、`word`、`phonetic_uk`、`phonetic_us`、`pos`、`meaning`、`meaning_short`、`root`、`derivatives`、`examples`、`frequency`、`difficulty` | 新增单词，`id` 省略时自动生成 |
| PUT | `/api/admin/wb/words/:id` | 同上（均可选） | 未传字段沿用旧值 |
| DELETE | `/api/admin/wb/words/:id` | 无 | 删除单词并清理收藏 |
| GET | `/api/admin/wb/books` | `kw`、`page`、`size` | 词书列表，含 `category_name` |
| POST | `/api/admin/wb/books` | `id?`、`category_id`、`name`、`level`、`cover`、`total_words`、`learned`、`progress`、`rating`、`users`、`tags`、`description` | 新增词书 |
| PUT | `/api/admin/wb/books/:id` | 同上（均可选） | 更新词书 |
| DELETE | `/api/admin/wb/books/:id` | 无 | 删除词书及其下属单词 |
| GET | `/api/admin/wb/users` | `kw`、`page`、`size` | 用户列表（不含密码哈希） |
| POST | `/api/admin/wb/users` | `username`、`password`、`nickname`、`avatar`、`role` | 新增用户 |
| PUT | `/api/admin/wb/users/:id` | `username?`、`password?`、`nickname?`、`avatar?`、`role?` | 密码留空则不修改 |
| DELETE | `/api/admin/wb/users/:id` | 无 | 禁止删除当前登录账号 |
| GET | `/api/admin/wb/categories` | 无 | 分类下拉，返回 `[{id,name,sort,count}]` |
| GET | `/api/admin/wb/stats/overview` | 无 | 统计概览 |

### GET /api/admin/wb/stats/overview

- 修改时间：2026-12-02 08:15
- 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "totals": { "words": 41, "books": 7, "users": 2, "favorites": 4 },
    "categoryCounts": [
      { "name": "考试进阶", "count": 3 },
      { "name": "出国留学", "count": 2 },
      { "name": "日常口语", "count": 1 },
      { "name": "职场商务", "count": 1 }
    ],
    "last7Days": [
      { "date": "11-26", "count": 0 },
      { "date": "11-27", "count": 0 },
      { "date": "11-28", "count": 0 },
      { "date": "11-29", "count": 0 },
      { "date": "11-30", "count": 1 },
      { "date": "12-01", "count": 1 },
      { "date": "12-02", "count": 1 }
    ]
  }
}
```

### 后台增删改响应示例

```json
{ "code": 0, "msg": "单词新增成功", "data": { "id": "wxxx" } }
```

```json
{ "code": -1, "msg": "不能删除当前登录的账号", "data": null }
```


# 词汇扩充接口（2026-12-10）

写入接口统一挂在 `/api/admin/wb` 下，需要管理员 token；查询接口公开。返回均为 `{ code, msg, data }`，`code = 0` 表示成功，`code = -1` 表示失败。

## GET /api/wb/vocab

分页查询词汇。

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| `kw` | 否 | 单词或释义关键词 |
| `book_id` | 否 | 词书 id |
| `category_id` | 否 | 分类 id |
| `unit` | 否 | 单元名称 |
| `difficulty` | 否 | 难度 1~5 |
| `tag` | 否 | 标签，精确匹配 |
| `page` / `size` | 否 | 页码与每页数量，size 最大 100 |

响应 `data`：`{ total, page, size, list }`。

## GET /api/wb/vocab/:id

按 id 查询单个词汇，不存在时 `code = -1`。

## POST /api/admin/wb/vocab

新增一条词汇。

```json
{
  "word": "unify",
  "book_id": "cet4",
  "category_id": "cet",
  "unit": "第一单元",
  "pos": ["v."],
  "phonetic_uk": "/ˈjuːnɪfaɪ/",
  "meaning": "统一；使成一体",
  "meaning_short": "统一",
  "root": "uni（一）+ -fy（使…）",
  "examples": [{ "en": "They agreed to unify the rules.", "cn": "他们同意统一规则。" }],
  "difficulty": 2,
  "tags": ["四级", "高频"]
}
```

必填：`word`、`book_id`、`meaning`；`difficulty` 取 1~5；同一词书内重复词返回 `code = -1` 且 `data.duplicated = true`。

## PUT /api/admin/wb/vocab/:id

局部更新，只传需要改的字段；合并现有记录后重新校验，重名规则同上。

## DELETE /api/admin/wb/vocab/:id

删除词汇，不存在时 `code = -1`。

## POST /api/admin/wb/vocab/import

批量导入，单次最多 500 条，请求体为数组或 `{ "items": [...] }`。

```json
{
  "items": [
    { "word": "bargain", "book_id": "cet4", "meaning": "便宜货", "difficulty": 2, "tags": ["四级"] },
    { "word": "barrier", "book_id": "cet4", "meaning": "障碍", "difficulty": 2 }
  ]
}
```

处理规则：

1. 先整体校验，任意一条非法则整批拒绝、一条也不写入；
2. 批次内重复与数据库中已存在的词自动跳过，计入 `duplicated`；
3. 全部写入在一个事务中完成，异常自动回滚，保证原子性。

响应 `data` 示例：

```json
{ "total": 2, "inserted": 1, "duplicated": [{ "index": 1, "word": "bargain", "reason": "数据库中已存在" }], "errors": [] }
```

导入到已有词书后，新词会直接出现在 `/api/wb/words/study`、`/api/wb/words/list` 等学习与练习接口中，无需额外同步。

# 学习进度与词汇记忆接口（2026-12-13）

- 修改时间：2026-12-13 19:39
- 代码位置：路由 `backend/routes/wzh_progress.js`、控制器 `backend/controllers/wzh_progressController.js`、
  模型 `backend/models/wzh_progressModel.js`，全部挂在 `/api/wb` 下
- 鉴权：**全部需要登录**。请求头携带 `Authorization: Bearer <token>`（兼容 `X-Token`），
  未登录或 token 失效返回 `{ "code": 401, "msg": "请先登录", "data": null }`
- 错误码：参数缺失或非法返回 `code = 400`（`data` 为 `null`），数据库异常返回 `code = 500`，成功 `code = 0`
- 日期约定：所有日期字段在请求体与响应中都是 `YYYY-MM-DD` 字符串；`plan` 未设置时为 `null`，
  `settings` / `prefs` 未设置时返回默认值，其余集合为空对象或空数组
- 幂等性：除自定义词书加词、句库外，所有写入均为「整行覆盖」或「唯一键去重」，
  前端重复提交同一份数据不会产生多余记录

## GET /api/wb/state

- 修改时间：2026-12-13 19:39
- 请求参数：无（用户身份取自 token）
- 说明：一次返回该用户学习进度与词汇记忆的完整快照，前端用它整体覆盖本地缓存
- 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "plan": { "bookId": "cet4", "newPerDay": 20, "reviewLimit": 60 },
    "records": {
      "w2105": { "stage": 0, "due": "2026-12-13", "firstAt": "2026-12-13", "lastAt": "2026-12-13", "reviews": 1, "lapses": 0 }
    },
    "days": {
      "2026-12-13": { "new": 20, "review": 5, "known": 12, "quizTotal": 10, "quizRight": 8 }
    },
    "settings": { "accent": "us", "rate": 0.9, "theme": "paper", "remind": true, "remindTime": "20:00", "newPerDay": 20 },
    "prefs": { "autoSpeak": true, "spellHint": true, "listenType": false, "splitMnemonic": true, "confuse": true, "reviewLimit": 20 },
    "checkins": ["2026-12-13"],
    "wordbook": { "w2105": { "word": "abandon", "meaning": "放弃", "at": "2026-12-13" } },
    "mastered": { "w2107": "2026-12-13" },
    "notes": { "w2105": { "word": "abandon", "text": "词根 a + band", "at": "2026-12-13" } },
    "books": [
      { "id": "custom_1", "name": "我的词书", "createdAt": "2026-12-13", "words": [{ "id": "cw_1", "word": "x", "meaning": "y" }] }
    ],
    "sentences": [{ "word": "x", "en": "He had to abandon the plan.", "cn": "他不得不放弃这个计划。", "at": "2026-12-13" }],
    "history": ["abandon"],
    "gameBest": 0
  }
}
```

## PUT /api/wb/study/plan

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：`{ "bookId": "cet4", "newPerDay": 20, "reviewLimit": 60 }`
  - `bookId` 必填，1~32 字符；`newPerDay` 必填，1~255 整数；`reviewLimit` 必填，0~2000 整数
- 响应示例：`{ "code": 0, "msg": "学习计划已保存", "data": { "plan": { "bookId": "cet4", "newPerDay": 20, "reviewLimit": 60 } } }`

## POST /api/wb/study/record

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：

```json
{
  "wordId": "w2105",
  "record": { "stage": 0, "due": "2026-12-13", "firstAt": "2026-12-13", "lastAt": "2026-12-13", "reviews": 1, "lapses": 0 }
}
```

- 校验：`wordId` 必填；`stage` 为 0~255 整数；`due` / `firstAt` / `lastAt` 必须是 `YYYY-MM-DD`
- 说明：按 `(user_id, word_id)` 整行覆盖写入，不做增量合并，重复提交幂等
- 响应示例：

```json
{ "code": 0, "msg": "记忆记录已保存", "data": { "record": { "stage": 0, "due": "2026-12-13", "firstAt": "2026-12-13", "lastAt": "2026-12-13", "reviews": 1, "lapses": 0 } } }
```

## DELETE /api/wb/study/record/:wordId

- 修改时间：2026-12-13 20:10
- 鉴权：需要登录
- 说明：删除当前用户某条单词记忆记录，用于学习页「撤销上一次反馈」时把首次记录的单词彻底回滚
- 响应示例：`{ "code": 0, "msg": "记忆记录已撤销", "data": { "removed": 1 } }`

## POST /api/wb/study/day

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：

```json
{ "day": { "date": "2026-12-13", "new": 20, "review": 5, "known": 12, "quizTotal": 10, "quizRight": 8 } }
```

- 校验：`day.date` 必填 `YYYY-MM-DD`，其余五个字段为非负整数
- 说明：按 `(user_id, day)` 整行覆盖写入，绝对写入不累加
- 响应示例：`{ "code": 0, "msg": "每日统计已保存", "data": { "day": { "date": "2026-12-13", "new": 20, "review": 5, "known": 12, "quizTotal": 10, "quizRight": 8 } } }`

## PUT /api/wb/study/settings

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：

```json
{ "accent": "us", "rate": 0.9, "theme": "paper", "remind": true, "remindTime": "20:00", "newPerDay": 20 }
```

- 校验：`accent` 为 `us`/`uk`；`rate` 为 0.5~2 的数字；`theme` 为 `paper`/`night`；
  `remind` 为布尔值；`remindTime` 为 `HH:mm`；`newPerDay` 为 1~255 整数
- 响应示例：`{ "code": 0, "msg": "学习设置已保存", "data": { "settings": { "accent": "us", "rate": 0.9, "theme": "paper", "remind": true, "remindTime": "20:00", "newPerDay": 20 } } }`

## PUT /api/wb/study/prefs

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：

```json
{ "autoSpeak": true, "spellHint": true, "listenType": false, "splitMnemonic": true, "confuse": true, "reviewLimit": 20 }
```

- 校验：五个开关必须是布尔值（`autoSpeak` / `spellHint` / `listenType` / `splitMnemonic` / `confuse`），
  `reviewLimit` 为 1~500 整数
- 响应示例：`{ "code": 0, "msg": "学习偏好已保存", "data": { "prefs": { "autoSpeak": true, "spellHint": true, "listenType": false, "splitMnemonic": true, "confuse": true, "reviewLimit": 20 } } }`

## POST /api/wb/checkin

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：`{ "day": "2026-12-13" }`（`day` 必须是 `YYYY-MM-DD`）
- 说明：同一天重复打卡也返回成功（唯一键 `uk_checkin_user_day` 去重）
- 响应示例：`{ "code": 0, "msg": "打卡成功", "data": { "checkins": ["2026-12-12", "2026-12-13"] } }`

## POST /api/wb/wordbook

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：`{ "wordId": "w2105", "word": "abandon", "meaning": "放弃" }`
  （`wordId`、`word` 必填，`meaning` 可省略）
- 说明：同一单词重复加入只保留一条，并刷新单词原文与释义
- 响应示例：

```json
{ "code": 0, "msg": "已加入生词本", "data": { "wordbook": { "w2105": { "word": "abandon", "meaning": "放弃", "at": "2026-12-13" } } } }
```

## DELETE /api/wb/wordbook/:wordId

- 修改时间：2026-12-13 19:39
- 请求参数：路径参数 `wordId`，如 `/api/wb/wordbook/w2105`
- 响应示例：`{ "code": 0, "msg": "已移出生词本", "data": { "wordbook": {} } }`

## POST /api/wb/mastered/toggle

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：`{ "wordId": "w2105", "on": true }`（`on` 必须是布尔值，`false` 表示取消掌握）
- 响应示例：

```json
{ "code": 0, "msg": "已标记掌握", "data": { "mastered": { "w2105": "2026-12-13" } } }
```

## PUT /api/wb/notes

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：`{ "wordId": "w2105", "word": "abandon", "text": "词根 a + band" }`
- 说明：`text` 去掉首尾空白后为空等价于删除该笔记；`text` 最长 5000 字
- 响应示例：

```json
{ "code": 0, "msg": "笔记已保存", "data": { "notes": { "w2105": { "word": "abandon", "text": "词根 a + band", "at": "2026-12-13" } } } }
```

## DELETE /api/wb/notes/:wordId

- 修改时间：2026-12-13 19:39
- 请求参数：路径参数 `wordId`
- 响应示例：`{ "code": 0, "msg": "笔记已删除", "data": { "notes": {} } }`

## POST /api/wb/custom-books

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：`{ "name": "我的词书" }`（必填，最长 64 字）
- 响应示例：

```json
{ "code": 0, "msg": "自定义词书已创建", "data": { "book": { "id": "custom_1", "name": "我的词书", "createdAt": "2026-12-13", "words": [] } } }
```

## DELETE /api/wb/custom-books/:id

- 修改时间：2026-12-13 19:39
- 请求参数：路径参数 `id`，`custom_1` 与 `1` 都兼容
- 说明：词书内单词由外键 `fk_book_word_book` 级联删除
- 响应示例：`{ "code": 0, "msg": "自定义词书已删除", "data": { "books": [] } }`（`books` 为剩余词书的完整数组）

## POST /api/wb/custom-books/:id/words

- 修改时间：2026-12-13 19:39
- 请求参数：路径参数 `id`；JSON `{ "word": "abandon", "meaning": "放弃" }`（`word` 必填）
- 说明：词书不存在或不属于当前用户时返回 `code = 400`
- 响应示例：

```json
{ "code": 0, "msg": "单词已加入自定义词书", "data": { "book": { "id": "custom_1", "name": "我的词书", "createdAt": "2026-12-13", "words": [{ "id": "cw_1", "word": "abandon", "meaning": "放弃" }] } } }
```

## DELETE /api/wb/custom-books/:id/words/:wordId

- 修改时间：2026-12-13 19:39
- 请求参数：路径参数 `id`（兼容 `custom_1` / `1`）与 `wordId`（兼容 `cw_1` / `1`）
- 响应示例：`{ "code": 0, "msg": "单词已从自定义词书移除", "data": { "book": { "id": "custom_1", "name": "我的词书", "createdAt": "2026-12-13", "words": [] } } }`

## POST /api/wb/history

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：`{ "keyword": "abandon" }`（必填，最长 64 字）
- 说明：同一关键词重复搜索只刷新时间；接口始终只保留最近 8 条，返回按时间倒序的数组
- 响应示例：`{ "code": 0, "msg": "搜索历史已记录", "data": { "history": ["abandon", "ability"] } }`

## DELETE /api/wb/history

- 修改时间：2026-12-13 19:39
- 请求参数：无
- 响应示例：`{ "code": 0, "msg": "搜索历史已清空", "data": { "history": [] } }`

## POST /api/wb/game/best

- 修改时间：2026-12-13 19:39
- 请求参数（JSON）：`{ "score": 120 }`（0~1000000 的整数）
- 说明：只增不减，返回历史最高分，低于最高分的提交不会降低记录
- 响应示例：`{ "code": 0, "msg": "最高分已更新", "data": { "best": 120 } }`

## GET /api/wb/messages

- 修改时间：2026-12-13 20:10
- 请求参数：无（需登录，`Authorization: Bearer <token>`）
- 说明：返回当前用户最近 50 条站内消息（按时间倒序）与未读数量，供个人中心角标和消息页使用
- 响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "unread": 2,
    "list": [
      { "id": 6, "type": "study", "title": "每日学习小贴士", "content": "先完成当日新词……", "isRead": false, "time": "2026-12-12 20:08" },
      { "id": 3, "type": "system", "title": "欢迎使用词蓝单词", "content": "学习计划、学习记录……", "isRead": false, "time": "2026-12-11 20:08" }
    ]
  }
}
```

## POST /api/wb/messages/:id/read

- 修改时间：2026-12-13 20:10
- 请求参数：路径参数 `id` 为消息 id（正整数），请求体传 `{}`
- 说明：只能标记自己的消息，返回最新未读数量
- 响应示例：`{ "code": 0, "msg": "已标记为已读", "data": { "unread": 1 } }`

## POST /api/wb/messages/read-all

- 修改时间：2026-12-13 20:10
- 请求参数：请求体传 `{}`
- 说明：把当前用户全部未读消息置为已读，返回本次更新条数
- 响应示例：`{ "code": 0, "msg": "全部消息已读", "data": { "updated": 2, "unread": 0 } }`

## 2026-12-14 新增：单词四选一答案选项

### GET /api/wb/words/quiz
- 请求参数：query `id`（单词 id，必填），示例 `/api/wb/words/quiz?id=w001`
- 说明：按单词生成四选一释义题；正确项来自该词释义（词性 + 简短释义），
  干扰项从其他单词随机抽取，选项顺序随机打乱，固定返回 4 项
- 响应示例：
  `{ "code": 0, "msg": "ok", "data": { "word_id": "w001", "word": "benefit", "options": [ { "key": "A", "meaning": "adj. 根本的", "correct": false }, { "key": "B", "meaning": "n. 利益，好处", "correct": true }, { "key": "C", "meaning": "n. 校园", "correct": false }, { "key": "D", "meaning": "n. 交通", "correct": false } ] } }`
- 错误示例：`{ "code": -1, "msg": "缺少单词 id", "data": null }`
- 修改时间：2026-12-14

## 测试数据准备

接口联调前可先按 `backend/wzh_database.md` 中「学习进度与词汇记忆 14 张表」一节的测试数据 SQL，
把 `@uid` 指向自己的账号后执行一遍，即可让 `/api/wb/state` 返回非空数据用于验证。
