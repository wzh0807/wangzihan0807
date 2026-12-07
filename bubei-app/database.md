# database.md · 数据库设计文档

作者：王子涵　学号：24001010807　建立时间：2026-12-07　使用模型：DeepSeek-V4.1-Flash

- 数据库：MySQL 5.7，库名 `wzh_bubei`，字符集 `utf8mb4`，排序规则 `utf8mb4_unicode_ci`。
- 建表脚本：[wzh_bb_schema.sql](wzh_bb_schema.sql)；种子数据：[wzh_bb_seed.sql](wzh_bb_seed.sql)（11 本词书、165 个单词、7 句每日一句、演示账号）。

## 一、表清单

| # | 表名 | 说明 | 记录量（种子） |
| --- | --- | --- | --- |
| 1 | `wzh_bb_book` | 词书 | 11 |
| 2 | `wzh_bb_word` | 单词 | 165 |
| 3 | `wzh_bb_user` | 用户 | 2 |
| 4 | `wzh_bb_token` | 登录令牌 | 按登录生成 |
| 5 | `wzh_bb_progress` | 学习进度（SM-2） | 示例 5 |
| 6 | `wzh_bb_wrong` | 错题本 | 示例 3 |
| 7 | `wzh_bb_checkin` | 每日打卡 | 示例 3 |
| 8 | `wzh_bb_sentence` | 每日一句 | 7 |

## 二、字段说明

### 1. wzh_bb_book（词书）

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | VARCHAR(16) | PK | 词书标识，如 `cet4` |
| name | VARCHAR(64) | NOT NULL | 名称 |
| level | VARCHAR(32) | 默认 '' | 难度标签，如 CET-4 |
| tag | VARCHAR(32) | 默认 '考试' | 分类：考试/留学/口语/职场 |
| description | VARCHAR(255) | 默认 '' | 一句话简介 |
| total_words | INT | 默认 0 | 收录词数 |
| cover_start | VARCHAR(16) | 默认 #3ddc97 | 封面渐变起始色 |
| cover_end | VARCHAR(16) | 默认 #167a5b | 封面渐变结束色 |
| sort | INT | 默认 0，索引 | 词书墙排序 |

### 2. wzh_bb_word（单词）

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | VARCHAR(16) | PK | 单词标识，如 `cet4001` |
| word | VARCHAR(64) | NOT NULL | 英文单词 |
| phonetic_uk / phonetic_us | VARCHAR(64) | 默认 '' | 英式 / 美式音标 |
| pos | JSON | 可空 | 词性数组，如 `["n","v"]` |
| meaning | VARCHAR(255) | NOT NULL | 中文释义 |
| meaning_short | VARCHAR(64) | 默认 '' | 简短释义 |
| root | VARCHAR(128) | 默认 '' | 词根词缀说明 |
| derivatives | JSON | 可空 | 派生词数组 |
| examples | JSON | 可空 | 例句数组 `[{en,cn}]` |
| difficulty | TINYINT | 默认 1，索引 | 难度 1-3 |
| book_id | VARCHAR(16) | FK → book.id，索引 | 所属词书，级联删除 |

### 3. wzh_bb_user（用户）

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INT UNSIGNED | PK 自增 | 主键 |
| username | VARCHAR(32) | 唯一 | 登录用户名 |
| password_hash | VARCHAR(255) | NOT NULL | scrypt 加盐哈希（盐:哈希） |
| nickname | VARCHAR(32) | 默认 '' | 昵称 |
| avatar_color | VARCHAR(16) | 默认 #3ddc97 | 头像底色 |
| created_at | DATETIME | 默认当前时间 | 注册时间 |

### 4. wzh_bb_token（登录令牌）

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| token | VARCHAR(64) | PK | 64 位十六进制令牌 |
| user_id | INT UNSIGNED | FK → user.id，索引 | 所属用户，级联删除 |
| created_at | DATETIME | 默认当前时间 | 签发时间 |
| expire_at | DATETIME | NOT NULL，索引 | 过期时间 |

### 5. wzh_bb_progress（学习进度）

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INT UNSIGNED | PK 自增 | 主键 |
| user_id + word_id | INT / VARCHAR(16) | 联合唯一 | 同一用户同一单词仅一条 |
| stage | TINYINT | 默认 0 | 记忆阶段 0-6 |
| interval_days | INT | 默认 0 | 下次复习间隔（天） |
| due_date | DATE | 可空，索引 | 下次到期日 |
| status | ENUM | new/learning/review/mastered | 学习状态 |
| correct_count / wrong_count | INT | 默认 0 | 累计对 / 错 |
| last_result | VARCHAR(16) | 可空 | 最近一次 known/unknown |
| updated_at | DATETIME | 自动更新 | 最近更新时间 |

### 6. wzh_bb_wrong（错题本）

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INT UNSIGNED | PK 自增 | 主键 |
| user_id + word_id | — | 联合唯一 | 同一单词只记一条 |
| wrong_count | INT | 默认 1 | 累计答错次数 |
| last_wrong_at | DATETIME | 默认当前时间，索引 | 最近答错时间 |

### 7. wzh_bb_checkin（每日打卡）

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INT UNSIGNED | PK 自增 | 主键 |
| user_id + checkin_date | — | 联合唯一 | 每人每天一条，重复调用幂等 |
| new_count / review_count | INT | 默认 0 | 当天新学 / 复习词数 |
| created_at | DATETIME | 默认当前时间 | 创建时间 |

### 8. wzh_bb_sentence（每日一句）

| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | INT UNSIGNED | PK 自增 | 主键 |
| en / cn | TEXT | NOT NULL | 英文原句 / 中文翻译 |
| author | VARCHAR(64) | 默认 '' | 作者 |
| sort | INT | 默认 0，索引 | 排序值，接口按日期取模轮换 |

## 三、表间关系

```
wzh_bb_book 1 ──── n wzh_bb_word
wzh_bb_user 1 ──── n wzh_bb_token      (ON DELETE CASCADE)
wzh_bb_user 1 ──── n wzh_bb_progress   (user_id + word_id 唯一)
wzh_bb_word 1 ──── n wzh_bb_progress
wzh_bb_user 1 ──── n wzh_bb_wrong      (user_id + word_id 唯一)
wzh_bb_word 1 ──── n wzh_bb_wrong
wzh_bb_user 1 ──── n wzh_bb_checkin    (user_id + checkin_date 唯一)
wzh_bb_sentence 独立表（无外键）
```

绘制 E-R 图时：`wzh_bb_user` 与 `wzh_bb_word` 通过 `wzh_bb_progress`、`wzh_bb_wrong` 两个联系表形成多对多；`wzh_bb_book` 与 `wzh_bb_word` 为一对多；`wzh_bb_checkin` 只与用户关联。

## 四、设计说明

1. **JSON 字段**：`pos`、`derivatives`、`examples` 存 JSON，前端可直接渲染多词性、多派生词与多例句，避免拆出 3 张子表。
2. **唯一键防重**：进度、错题、打卡都用联合唯一键保证幂等，重复提交不会产生脏数据。
3. **外键级联**：删除用户会级联清理令牌、进度、错题与打卡；删除词书会级联删除其单词，后台删除前有二次确认。
4. **索引**：按 `due_date`、`status` 建索引支撑每日队列查询；按 `book_id`、`difficulty` 支撑词书筛选与难度统计。
5. **安全**：只存 `password_hash`，不存明文密码；token 为服务端随机生成，过期后失效。
