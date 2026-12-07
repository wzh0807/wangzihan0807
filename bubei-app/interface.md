# interface.md · 接口文档

作者：王子涵　学号：24001010807　建立时间：2026-12-07　使用模型：DeepSeek-V4.1-Flash

后端地址：`http://localhost:8808`，接口前缀 `/api/bb`。前台与后台共用同一套接口。

## 一、统一约定

- 请求与响应均为 `application/json; charset=utf-8`。
- 统一响应结构：

```json
{ "code": 0, "msg": "ok", "data": {} }
```

| code | 含义 |
| --- | --- |
| 0 | 成功 |
| 400x | 参数校验失败 |
| 401 | 未登录或 token 失效 |
| 403 | 已登录但不是管理员 |
| 404x | 资源不存在 |

- 除注册 / 登录外，所有接口需请求头 `Authorization: Bearer <token>`。
- 后台 `/admin/*` 需管理员账号（默认 `admin`，可用 `.env` 的 `ADMIN_USER` 覆盖）。

## 二、接口清单（34 个）

### 账号

| 方法 | 路径 | 说明 | 鉴权 |
| --- | --- | --- | --- |
| POST | `/auth/register` | 注册，body `{username,password,nickname}` | 否 |
| POST | `/auth/login` | 登录，返回 `{token,user}` | 否 |
| GET | `/auth/me` | 当前用户信息 | 是 |
| POST | `/auth/logout` | 注销并删除 token | 是 |

### 学习

| 方法 | 路径 | 说明 | 鉴权 |
| --- | --- | --- | --- |
| GET | `/study/today` | 今日队列 `{queue,newDone,reviewDue}` | 是 |
| POST | `/study/answer` | 提交结果 `{word_id,known}`，更新 SM-2 进度 | 是 |
| GET | `/study/progress` | 学习进度汇总 | 是 |

### 测试与错题

| 方法 | 路径 | 说明 | 鉴权 |
| --- | --- | --- | --- |
| GET | `/quiz?count=10` | 生成选择题（释义四选一） | 是 |
| POST | `/quiz/submit` | 提交答案，写入错题 | 是 |
| GET | `/wrong` | 错题列表（含单词信息与错误次数） | 是 |
| POST | `/wrong/:wordId` | 手动加入错题本（已存在则次数 +1） | 是 |
| DELETE | `/wrong/:wordId` | 从错题本移除 | 是 |

### 单词详情

| 方法 | 路径 | 说明 | 鉴权 |
| --- | --- | --- | --- |
| GET | `/words/:id` | 单词完整信息 + 所属词书 + 我的进度 + 是否在错题本 + 相关单词 | 是 |

### 词书与打卡

| 方法 | 路径 | 说明 | 鉴权 |
| --- | --- | --- | --- |
| GET | `/books` | 词书列表（含学习进度） | 是 |
| GET | `/books/:id` | 词书详情与单词概况 | 是 |
| POST | `/checkin` | 当日打卡（幂等） | 是 |
| GET | `/checkin/:date` | 指定日期（YYYY-MM-DD）的新学/复习数与当天单词 | 是 |

### 个人中心

| 方法 | 路径 | 说明 | 鉴权 |
| --- | --- | --- | --- |
| GET | `/me/stats` | 连续天数、已学、掌握、错题、今日是否打卡 | 是 |
| GET | `/me/calendar?month=2026-12` | 当月签到日历 | 是 |
| GET | `/daily/sentence` | 每日一句（按日期轮换） | 是 |
| GET | `/daily/sentences` | 全部每日一句列表（合集页） | 是 |

### AI 讲解

| 方法 | 路径 | 说明 | 鉴权 |
| --- | --- | --- | --- |
| POST | `/ai/explain` | body `{word_id}`，返回 `{text,mode}` | 是 |

### 后台管理

| 方法 | 路径 | 说明 | 鉴权 |
| --- | --- | --- | --- |
| GET | `/admin/stat/overview` | 总词书/单词/用户/今日打卡 + 图表数据 | 管理员 |
| GET | `/admin/books?page&size&kw` | 词书分页 + 关键词搜索 | 管理员 |
| POST | `/admin/books` | 新增词书 | 管理员 |
| PUT | `/admin/books/:id` | 编辑词书 | 管理员 |
| DELETE | `/admin/books/:id` | 删除词书（级联删除单词） | 管理员 |
| GET | `/admin/words?page&size&kw&book_id` | 单词分页 + 搜索 + 词书筛选 | 管理员 |
| POST | `/admin/words` | 新增单词 | 管理员 |
| PUT | `/admin/words/:id` | 编辑单词 | 管理员 |
| DELETE | `/admin/words/:id` | 删除单词 | 管理员 |
| GET | `/admin/users?page&size&kw` | 用户分页 + 搜索（含学习统计） | 管理员 |
| PUT | `/admin/users/:id` | 修改昵称与头像色 | 管理员 |
| DELETE | `/admin/users/:id` | 删除用户（级联清理学习数据） | 管理员 |

## 三、示例

### 1. 登录

请求：

```http
POST /api/bb/auth/login
Content-Type: application/json

{ "username": "admin", "password": "123456" }
```

响应：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "token": "9f1c…（64 位）",
    "user": { "id": 2, "username": "admin", "nickname": "管理员", "avatarColor": "#5b8dff" }
  }
}
```

### 2. 今日队列

```http
GET /api/bb/study/today
Authorization: Bearer <token>
```

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "queue": [ { "id": "cet4003", "word": "candidate", "phoneticUk": "/ˈkændɪdət/", "meaning": "候选人；应试者" } ],
    "newDone": 0,
    "reviewDue": 3
  }
}
```

### 3. 提交学习结果

```http
POST /api/bb/study/answer
Authorization: Bearer <token>

{ "word_id": "cet4003", "known": true }
```

```json
{ "code": 0, "msg": "ok", "data": { "stage": 3, "intervalDays": 4, "status": "review", "dueDate": "2026-12-11" } }
```

### 4. 后台统计

```http
GET /api/bb/admin/stat/overview
Authorization: Bearer <管理员 token>
```

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "totals": { "books": 11, "words": 165, "users": 2, "todayCheckins": 1 },
    "checkinDays": [ { "day": "12-05", "total": 1 } ],
    "bookWords": [ { "name": "四级核心词汇", "total": 15 } ],
    "levels": [ { "level": 1, "total": 120 } ]
  }
}
```

### 5. AI 讲解

```http
POST /api/bb/ai/explain
Authorization: Bearer <token>

{ "word_id": "cet4003" }
```

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "text": "【candidate】候选人；应试者\n词根提示：cand (白，光亮)…",
    "mode": "local"
  }
}
```

`mode` 为 `llm` 表示真实大模型返回，`local` 表示未配置 `LLM_API_KEY` 时的本地模板讲解。

## 四、错误示例

```json
{ "code": 401, "msg": "未登录或登录已过期", "data": null }
```

```json
{ "code": 403, "msg": "需要管理员权限", "data": null }
```
