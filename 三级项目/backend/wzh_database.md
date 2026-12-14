# 数据库重建脚本（wzh_fullstack）

> 说明：本文件按执行顺序追加记录，仅凭此文件即可在新机器上完整重建数据库。
> 环境：MySQL 5.7，字符集 utf8mb4。

## 2026-11-23 13:26 · 创建数据库

```sql
CREATE DATABASE IF NOT EXISTS wzh_fullstack
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE wzh_fullstack;
```

## 2026-11-23 13:27 · 创建新闻表 wzh_news 并插入 12 条测试数据

```sql
DROP TABLE IF EXISTS wzh_news;

CREATE TABLE wzh_news (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  title        VARCHAR(120)  NOT NULL COMMENT '新闻标题',
  summary      VARCHAR(255)  NOT NULL COMMENT '摘要',
  content      TEXT          NOT NULL COMMENT '正文',
  source       VARCHAR(60)   NOT NULL COMMENT '来源媒体',
  publish_time DATETIME      NOT NULL COMMENT '发布时间',
  cover_img    VARCHAR(255)  DEFAULT NULL COMMENT '封面图路径',
  PRIMARY KEY (id),
  KEY idx_publish_time (publish_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='科技新闻表';

INSERT INTO wzh_news (title, summary, content, source, publish_time, cover_img) VALUES
('国产大模型开源新版本，推理成本再降四成', '新版本在中文长文本理解上继续提升，同时把单次推理成本压低了约 40%。', '该模型团队公布了最新评测结果：在多个中文长文本基准上超过上一代，并开放了模型权重与推理脚本，开发者可在本地或私有云部署。', '新华社', '2026-11-23 09:20:00', '/images/gallery-1.svg'),
('我国首条光子芯片中试线通线', '光子芯片中试线完成设备调试，进入小批量流片阶段。', '光子芯片以光信号代替电信号完成部分计算，功耗更低。中试线通线意味着从实验室走向工程化，后续将面向数据中心互联场景供货。', '人民日报', '2026-11-22 20:05:00', '/images/gallery-2.svg'),
('可重复使用运载火箭完成第十次回收', '同一枚一级火箭第十次成功回收，复用次数刷新国内纪录。', '本次任务将三颗低轨通信卫星送入预定轨道，一级火箭在海面平台精准着陆，箭体结构检查结果良好，将进入下一次复用准备。', '央视新闻', '2026-11-22 15:40:00', '/images/gallery-3.svg'),
('新型钠离子电池量产线投产', '不依赖锂资源的钠离子电池进入量产阶段，主打储能场景。', '首批产品循环寿命超过 6000 次，低温性能优于磷酸铁锂方案，将优先用于电网侧储能与低速电动车，成本预计再降 15%。', '科技日报', '2026-11-21 11:10:00', '/images/gallery-4.svg'),
('量子计算云平台开放 200 比特真机', '面向高校与科研机构开放真机机时申请，支持在线提交线路。', '平台提供图形化线路编辑与结果可视化，单次任务最长运行时间提升到 10 分钟，适合教学演示与小规模算法验证。', '中国科学报', '2026-11-20 18:30:00', '/images/gallery-5.svg'),
('全国一体化算力网新增八个枢纽节点', '算力调度平台上线新节点，跨区域调度时延进一步降低。', '新增节点覆盖西部与中部地区，通过统一调度接口把闲置算力接入平台，中小企业可按需租用，按时长计费。', '经济日报', '2026-11-20 10:00:00', '/images/gallery-6.svg'),
('脑机接口临床试验完成首例居家使用', '受试者在家庭环境中通过脑机接口完成基础文字输入。', '系统采用非植入式电极帽，配合自适应解码算法，受试者经过两周训练后可稳定完成字符选择，团队下一步将优化佩戴舒适度。', '光明日报', '2026-11-19 16:45:00', '/images/gallery-7.svg'),
('城市低空物流航线累计飞行突破十万架次', '无人机配送在多个城市形成常态化航线网络。', '航线主要覆盖医院、园区与偏远社区，平均配送时长缩短至 18 分钟，运营方表示将把夜间航线纳入下一阶段测试。', '中国青年报', '2026-11-19 09:15:00', '/images/gallery-8.svg'),
('医学影像 AI 辅助诊断进入基层医院', '辅助诊断系统在县域医院部署，覆盖肺结节与骨折筛查。', '系统给出可疑区域标注与置信度，最终结论仍由医生签发；试点数据显示阅片时间平均缩短三成。', '健康报', '2026-11-18 14:20:00', '/images/gallery-1.svg'),
('开源操作系统新版本支持全场景协同', '新版本打通手机、平板与车机，跨设备拖拽文件更顺畅。', '版本重点优化了分布式软总线，设备发现速度提升明显，同时开放了部分系统能力接口，方便开发者适配第三方硬件。', 'IT之家', '2026-11-17 19:05:00', '/images/gallery-2.svg'),
('固态电池装车测试里程突破五万公里', '样车在高温与高寒环境下完成长里程测试。', '测试车辆覆盖城市通勤与高速工况，电池包容量保持率仍在 92% 以上，量产时间表取决于成本下降速度。', '第一财经', '2026-11-17 08:40:00', '/images/gallery-3.svg'),
('国产工业软件在航空制造环节规模化应用', '结构设计与仿真软件在多个型号研制中替代进口方案。', '应用覆盖机体结构建模、强度仿真与工艺规划，工程师反馈求解速度与精度满足型号要求，后续将扩展到更多零部件供应商。', '工信微报', '2026-11-16 17:30:00', '/images/gallery-4.svg');
```

## 2026-11-23 13:28 · 创建图文表 wzh_gallery 并插入 8 条测试数据

```sql
DROP TABLE IF EXISTS wzh_gallery;

CREATE TABLE wzh_gallery (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  title       VARCHAR(100) NOT NULL COMMENT '标题',
  description VARCHAR(255) NOT NULL COMMENT '描述',
  img_url     VARCHAR(255) NOT NULL COMMENT '图片地址',
  category    VARCHAR(40)  NOT NULL COMMENT '分类',
  create_time DATETIME     NOT NULL COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_create_time (create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='图文列表';

INSERT INTO wzh_gallery (title, description, img_url, category, create_time) VALUES
('光子芯片晶圆', '以光互连替代部分电互连，功耗更低，适合数据中心内部高速传输。', '/images/gallery-1.svg', '芯片', '2026-11-23 10:00:00'),
('低轨通信卫星', '面向偏远地区提供宽带接入，与地面 5G 网络形成互补。', '/images/gallery-2.svg', '航天', '2026-11-22 18:20:00'),
('可复用火箭一级', '垂直回收后经检测可再次执行任务，显著降低单位载荷成本。', '/images/gallery-3.svg', '航天', '2026-11-22 09:40:00'),
('钠离子储能电站', '不依赖锂资源，循环寿命长，适合电网侧削峰填谷。', '/images/gallery-4.svg', '能源', '2026-11-21 15:10:00'),
('量子计算真机', '超导量子比特在极低温环境下运行，面向教学与算法验证开放。', '/images/gallery-5.svg', '计算', '2026-11-20 13:25:00'),
('一体化算力调度中心', '把分散的算力资源统一编排，按需分配给中小企业与科研团队。', '/images/gallery-6.svg', '计算', '2026-11-20 08:30:00'),
('非植入式脑机接口', '电极帽采集脑电信号，算法实时解码，帮助受试者完成文字输入。', '/images/gallery-7.svg', '医疗', '2026-11-19 17:00:00'),
('城市低空物流无人机', '在固定航线上自动飞行，把药品与急件送到社区与园区。', '/images/gallery-8.svg', '物流', '2026-11-19 09:45:00');
```

## 2026-11-23 13:28 · 验收查询

```sql
SELECT COUNT(*) AS news_count FROM wzh_news;
SELECT COUNT(*) AS gallery_count FROM wzh_gallery;
SELECT id, title, publish_time FROM wzh_news ORDER BY publish_time DESC LIMIT 3;
```

## 2026-11-23 14:20 · 统一改为 wzh_ 前缀（数据库迁移）

说明：原库 `wy_fullstack` 中的 `wy_news`、`wy_gallery` 已原样复制到新库 `wzh_fullstack` 的 `wzh_news`、`wzh_gallery`（旧库保留作备份，未删除）。之后所有代码、`backend/.env` 的 `DB_NAME` 均指向 `wzh_fullstack`。

```sql
-- 建新库（字符集与旧库一致）
CREATE DATABASE IF NOT EXISTS wzh_fullstack DEFAULT CHARACTER SET utf8 COLLATE utf8_unicode_ci;

-- 复制表结构（含索引）并搬数据，等同于表名去 wy_ 改 wzh_
DROP TABLE IF EXISTS wzh_fullstack.wzh_news;
CREATE TABLE wzh_fullstack.wzh_news LIKE wy_fullstack.wy_news;
INSERT INTO wzh_fullstack.wzh_news SELECT * FROM wy_fullstack.wy_news;

DROP TABLE IF EXISTS wzh_fullstack.wzh_gallery;
CREATE TABLE wzh_fullstack.wzh_gallery LIKE wy_fullstack.wy_gallery;
INSERT INTO wzh_fullstack.wzh_gallery SELECT * FROM wy_fullstack.wy_gallery;

-- 验收
SELECT 'news' AS t, COUNT(*) AS c FROM wzh_fullstack.wzh_news
UNION ALL SELECT 'gallery', COUNT(*) FROM wzh_fullstack.wzh_gallery;
```

## 2026-12-02 08:15 · 新增背单词模块 6 张表并导入种子数据

说明：建表 SQL 全文见 `backend/wzh_wb_schema.sql`，种子数据 SQL 全文见 `backend/wzh_wb_seed.sql`（由 `backend/tools/wzh_gen_wb_seed.js` 读取 `1/项目/data/words.json` 与 `wordbooks.json` 生成）。重建顺序：先执行 schema，再执行 seed。

6 张表：

| 表名 | 用途 | 关键字段/索引 |
| --- | --- | --- |
| `wzh_wb_category` | 词书分类 | `id` 主键、`sort` 排序 |
| `wzh_wb_book` | 词书 | `id` 主键、`category_id` 关联分类 |
| `wzh_wb_word` | 单词 | `id` 主键、`book_id` 关联词书，`pos/derivatives/examples` 存 JSON 字符串 |
| `wzh_wb_user` | 用户 | 自增 `id`、`username` 唯一、`password_hash` 存 `salt:hash`、`role` |
| `wzh_wb_token` | 登录令牌 | 自增 `id`、`token` 唯一、`expires_at`（7 天） |
| `wzh_wb_favorite` | 收藏 | 自增 `id`、唯一键 `uk_user_word(user_id, word_id)` |

建表要点（完整版见 schema 文件）：

```sql
CREATE TABLE wzh_wb_category (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  sort INT DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE wzh_wb_book (
  id VARCHAR(32) PRIMARY KEY,
  category_id VARCHAR(32),
  name VARCHAR(64) NOT NULL,
  level VARCHAR(32),
  cover VARCHAR(255),
  total_words INT DEFAULT 0,
  learned INT DEFAULT 0,
  progress INT DEFAULT 0,
  rating DECIMAL(3,1) DEFAULT 0,
  users INT DEFAULT 0,
  tags VARCHAR(255),
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE wzh_wb_word (
  id VARCHAR(32) PRIMARY KEY,
  book_id VARCHAR(32),
  word VARCHAR(64) NOT NULL,
  phonetic_uk VARCHAR(64),
  phonetic_us VARCHAR(64),
  pos VARCHAR(32),
  meaning VARCHAR(255),
  meaning_short VARCHAR(64),
  root VARCHAR(128),
  derivatives TEXT,
  examples TEXT,
  frequency INT DEFAULT 0,
  difficulty INT DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE wzh_wb_user (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(32) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nickname VARCHAR(32),
  avatar VARCHAR(255),
  role VARCHAR(16) DEFAULT 'user',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE wzh_wb_token (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE wzh_wb_favorite (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  word_id VARCHAR(32) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_word (user_id, word_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

种子数据要点（完整 INSERT 见 seed 文件）：

- 分类 4 条、词书 7 条、单词 41 条（words.json 全量）、用户 2 条、演示收藏 4 条。
- 词书封面统一为 `images/word/cover-{id}.svg`，本地无图时由前端 CSS 渐变兜底。
- 单词的 `pos/derivatives/examples` 入库前 `JSON.stringify`，读取时再解析为数组。
- 种子账号密码用 Node `crypto.scryptSync` 真实生成：`admin / 123456`（管理员）、`demo / 123456`（普通用户）。
- 演示收藏使用 `DATE_SUB(NOW(), INTERVAL n DAY)`，保证后台「近 7 天收藏」折线图始终有数据。
- SQL 字符串统一做单引号双写与反斜杠转义，避免中文释义、JSON 内容导致语法错误。

```sql
TRUNCATE TABLE wzh_wb_favorite;
TRUNCATE TABLE wzh_wb_token;
TRUNCATE TABLE wzh_wb_word;
TRUNCATE TABLE wzh_wb_book;
TRUNCATE TABLE wzh_wb_user;
TRUNCATE TABLE wzh_wb_category;

INSERT INTO wzh_wb_user (id, username, password_hash, nickname, avatar, role) VALUES
(1, 'admin', '<scrypt salt:hash>', '管理员', NULL, 'admin'),
(2, 'demo', '<scrypt salt:hash>', '王子涵', NULL, 'user');

INSERT INTO wzh_wb_favorite (user_id, word_id, created_at) VALUES
(2, 'w001', DATE_SUB(NOW(), INTERVAL 0 DAY)),
(2, 'w002', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'w003', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 'w004', DATE_SUB(NOW(), INTERVAL 3 DAY));
```

验收查询（seed 文件末尾已附带）：

```sql
SELECT 'category' AS wzh_table, COUNT(*) AS wzh_count FROM wzh_wb_category
UNION ALL SELECT 'book', COUNT(*) FROM wzh_wb_book
UNION ALL SELECT 'word', COUNT(*) FROM wzh_wb_word
UNION ALL SELECT 'user', COUNT(*) FROM wzh_wb_user
UNION ALL SELECT 'favorite', COUNT(*) FROM wzh_wb_favorite;
```

## 2026-12-02 08:57 · 扩充词库：11 本词书各补到至少 15 个单词

说明：由 `backend/tools/wzh_gen_more_words.js` 调用硅基流动大模型分批生成常见英语单词（每批 60 个，temperature 0.3、max_tokens 8000），与库内已有单词去重后，按顺序轮询分配到 11 本词书，使每本至少 15 个。本次新增 **104** 个单词（id `w2001`–`w2104`），数据库单词总数由 61 增至 **165**。

**重建顺序：`wzh_wb_schema.sql` → `wzh_wb_seed.sql` → `wzh_wb_seed_extra.sql`。** 前两个文件负责建表与基础种子数据，第三个文件是本次扩充的 104 个单词（完整 INSERT 见 `backend/wzh_wb_seed_extra.sql`）。

各词书当前单词数（扩充后）：

| book_id | 数量 |
| --- | --- |
| zhongkao / gaokao / cet4 / cet6 / kaoyan / tem4 / ielts / toefl / gre / daily / business | 各 15 |

写入方式：脚本使用参数化 `INSERT` 直接写库，`pos`、`derivatives`、`examples` 均 `JSON.stringify` 后存入 TEXT 字段；同时把同样的插入语句写进 `wzh_wb_seed_extra.sql`，SQL 字符串已做反斜杠与单引号转义。

SQL 片段（完整版见 seed_extra 文件）：

```sql
SET NAMES utf8mb4;
USE wzh_fullstack;

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)
VALUES
('w2001', 'business', 'breakfast', 'ˈbrekfəst', 'ˈbrekfəst', '["n"]', '早餐；早饭', '早餐', 'break（打破）+ fast（禁食）→打破禁食', '["breakfasts 早餐（复数）","breakfasted 吃早餐（过去式）"]', '[{"en":"I usually have eggs for breakfast.","cn":"我早餐通常吃鸡蛋。"}]', 1);
```

验收查询（seed_extra 文件末尾附带）：

```sql
SELECT book_id, COUNT(*) AS wzh_count FROM wzh_wb_word GROUP BY book_id ORDER BY book_id;
SELECT COUNT(*) AS wzh_total FROM wzh_wb_word;
```

### 2026-12-07 补充搜索占位示例词

```sql
SET NAMES utf8mb4;
USE wzh_fullstack;

INSERT INTO wzh_wb_word
  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty)
VALUES
('w2105', 'cet4', 'abandon', '/əˈbændən/', '/əˈbændən/', '["v"]', 'v. 放弃；抛弃；遗弃', '放弃', 'a-（去）+ band（束缚）+ -on → 解除束缚 → 放弃', '["abandonment n. 放弃；遗弃"]', '[{"en":"He had to abandon the plan because of the storm.","cn":"因为暴风雨，他不得不放弃这个计划。"}]', 95, 2),
('w2106', 'cet4', 'ability', '/əˈbɪləti/', '/əˈbɪləti/', '["n"]', 'n. 能力；才能；本领', '能力', 'abil（能够）+ -ity（名词后缀）→ 能力', '["able adj. 能够的","enable v. 使能够"]', '[{"en":"She has the ability to solve complex problems.","cn":"她有解决复杂问题的能力。"}]', 92, 1),
('w2107', 'cet4', 'persist', '/pəˈsɪst/', '/pərˈsɪst/', '["v"]', 'v. 坚持；持续；执意', '坚持', 'per-（贯穿）+ sist（站立）→ 始终站立 → 坚持', '["persistence n. 坚持；毅力","persistent adj. 坚持不懈的"]', '[{"en":"If you persist, you will succeed in the end.","cn":"如果你坚持下去，最终会成功。"}]', 88, 2);
```




### 2026-12-10 扩充词库至每本词书 40 词

本次由 `backend/tools/wzh_gen_more_words.js` 调用大模型生成并写入 272 个单词，
使 11 本词书各达到 40 词、库内单词总数达到 440 个。

- 完整 SQL 见 `backend/wzh_wb_seed_more.sql`（含 14 条多行 INSERT 与验收查询）；
- 新机器重建顺序：`wzh_wb_schema.sql` → `wzh_wb_seed.sql` → `wzh_wb_seed_extra.sql` → `wzh_wb_seed_more.sql`；
- 本次未新增表或修改表结构。

## 2026-12-10 21:35 · 词汇扩充模块表结构升级

在原有 `wzh_wb_word` 上补充词汇扩充所需字段，并建立防重与检索索引；已有环境执行 `wzh_vocab_schema.sql` 一次即可，全新环境直接执行 `wzh_wb_schema.sql`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `category_id` | VARCHAR(32) | 分类，对应 `wzh_wb_category.id` |
| `unit` | VARCHAR(64) | 单元，如「第一单元」 |
| `tags` | VARCHAR(255) | 分类标签，逗号分隔，最多 10 个 |
| `difficulty` | TINYINT | 难度 1~5 |
| `updated_at` | DATETIME | 最后更新时间，自动维护 |

索引与约束：

- `UNIQUE KEY uk_book_word (book_id, word)`：同一本词书内单词唯一，不区分大小写，从数据库层阻止重复入库。
- `idx_word (word)`：按单词检索。
- `idx_category (category_id)`：按分类筛选。
- `idx_difficulty (difficulty)`：按难度筛选。
- `idx_created (created_at)`：按导入时间排序。

执行升级：

```sql
SOURCE backend/wzh_vocab_schema.sql;
```

升级脚本会先把 `meaning` 的空值补成空串、`difficulty` 规整到 1~5，再删除同词书重复词并建立唯一键。

测试：在 `backend` 目录执行 `npm test`；MySQL 未启动或未执行升级脚本时，集成用例自动跳过，只运行校验与去重规划用例。

## 2026-12-13 19:39 · 新增「学习进度与词汇记忆」14 张表

说明：建表 SQL 全文见 `backend/wzh_study_schema.sql`（开头按依赖倒序 DROP，可反复执行）。
重建顺序：`wzh_wb_schema.sql` → `wzh_wb_seed.sql` → `wzh_study_schema.sql`。
14 张表统一 `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`；日期字段用 `DATE`，接口层统一输出 `YYYY-MM-DD`。

### 表结构总览

| 表名 | 用途 | 主键 | 唯一约束 | 普通索引 |
| --- | --- | --- | --- | --- |
| `wzh_wb_study_plan` | 学习计划（每用户一条） | `user_id` | 无 | `idx_plan_book (book_id)` |
| `wzh_wb_study_record` | 单词记忆记录（每用户每词一条） | `id`（自增） | `uk_record_user_word (user_id, word_id)` | `idx_record_user_due (user_id, due_date)`、`idx_record_word (word_id)` |
| `wzh_wb_study_day` | 每日学习统计 | `id`（自增） | `uk_day_user_day (user_id, day)` | `idx_day_user (user_id)` |
| `wzh_wb_study_setting` | 学习设置（每用户一条） | `user_id` | 无 | 无 |
| `wzh_wb_study_pref` | 学习偏好（每用户一条） | `user_id` | 无 | 无 |
| `wzh_wb_checkin` | 打卡（每用户每天一条） | `id`（自增） | `uk_checkin_user_day (user_id, day)` | `idx_checkin_user (user_id, day)` |
| `wzh_wb_wordbook` | 生词本 | `id`（自增） | `uk_wordbook_user_word (user_id, word_id)` | `idx_wordbook_user (user_id)` |
| `wzh_wb_mastered` | 已掌握单词 | `id`（自增） | `uk_mastered_user_word (user_id, word_id)` | `idx_mastered_user (user_id)` |
| `wzh_wb_note` | 单词笔记（每用户每词一条） | `id`（自增） | `uk_note_user_word (user_id, word_id)` | `idx_note_user (user_id)` |
| `wzh_wb_custom_book` | 自定义词书 | `id`（自增） | 无 | `idx_book_user (user_id)` |
| `wzh_wb_custom_book_word` | 自定义词书单词 | `id`（自增） | 无（允许重复加同一单词） | `idx_book_word_book (book_id)`；外键 `fk_book_word_book` 引用 `wzh_wb_custom_book(id) ON DELETE CASCADE` |
| `wzh_wb_sentence` | 用户句库 | `id`（自增） | 无 | `idx_sentence_user (user_id, created_at)` |
| `wzh_wb_search_history` | 搜索历史（每用户每关键词一条） | `id`（自增） | `uk_history_user_keyword (user_id, keyword)` | `idx_history_user_time (user_id, created_at)` |
| `wzh_wb_game_best` | 单词游戏最高分（每用户一条） | `user_id` | 无 | 无 |

### 各表字段

#### 1. `wzh_wb_study_plan`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `user_id` | INT NOT NULL | 用户 id，主键，对应 `wzh_wb_user.id` |
| `book_id` | VARCHAR(32) NOT NULL | 在学词书 id，对应 `wzh_wb_book.id` |
| `new_per_day` | TINYINT UNSIGNED NOT NULL DEFAULT 20 | 每日新词上限 |
| `review_limit` | SMALLINT UNSIGNED NOT NULL DEFAULT 60 | 每日复习上限 |
| `updated_at` | DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间 |

#### 2. `wzh_wb_study_record`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | 主键 |
| `user_id` | INT NOT NULL | 用户 id |
| `word_id` | VARCHAR(32) NOT NULL | 单词 id |
| `stage` | TINYINT UNSIGNED NOT NULL DEFAULT 0 | 记忆阶段 0~6（对应 0/1/2/4/7/15/30 天间隔） |
| `due_date` | DATE NOT NULL | 下次复习日期 |
| `first_date` | DATE NOT NULL | 首次学习日期 |
| `last_date` | DATE NOT NULL | 最近学习日期 |
| `reviews` | INT UNSIGNED NOT NULL DEFAULT 0 | 累计复习次数 |
| `lapses` | INT UNSIGNED NOT NULL DEFAULT 0 | 累计遗忘次数 |
| `created_at` / `updated_at` | DATETIME | 创建 / 更新时间 |

#### 3. `wzh_wb_study_day`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | 主键 |
| `user_id` | INT NOT NULL | 用户 id |
| `day` | DATE NOT NULL | 统计日期 |
| `new_count` | INT UNSIGNED NOT NULL DEFAULT 0 | 当日新学词数 |
| `review_count` | INT UNSIGNED NOT NULL DEFAULT 0 | 当日复习词数 |
| `known_count` | INT UNSIGNED NOT NULL DEFAULT 0 | 当日选择「认识」的次数 |
| `quiz_total` | INT UNSIGNED NOT NULL DEFAULT 0 | 当日测验题数 |
| `quiz_right` | INT UNSIGNED NOT NULL DEFAULT 0 | 当日测验答对数 |
| `updated_at` | DATETIME | 更新时间 |

#### 4. `wzh_wb_study_setting`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `user_id` | INT NOT NULL | 用户 id，主键 |
| `accent` | ENUM('us','uk') DEFAULT 'us' | 发音口音 |
| `rate` | DECIMAL(3,2) DEFAULT 0.90 | 朗读语速 |
| `theme` | ENUM('paper','night') DEFAULT 'paper' | 界面主题 |
| `remind` | TINYINT(1) DEFAULT 1 | 是否开启学习提醒 |
| `remind_time` | CHAR(5) DEFAULT '20:00' | 提醒时间 HH:mm |
| `new_per_day` | TINYINT UNSIGNED DEFAULT 20 | 每日新词数 |
| `updated_at` | DATETIME | 更新时间 |

#### 5. `wzh_wb_study_pref`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `user_id` | INT NOT NULL | 用户 id，主键 |
| `auto_speak` | TINYINT(1) DEFAULT 1 | 自动发音 |
| `spell_hint` | TINYINT(1) DEFAULT 1 | 拼写提示 |
| `listen_type` | TINYINT(1) DEFAULT 0 | 听音选义题型 |
| `split_mnemonic` | TINYINT(1) DEFAULT 1 | 拆分助记 |
| `confuse` | TINYINT(1) DEFAULT 1 | 混淆项辨析 |
| `review_limit` | SMALLINT UNSIGNED DEFAULT 20 | 每组复习词数 |
| `updated_at` | DATETIME | 更新时间 |

#### 6. `wzh_wb_checkin`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | 主键 |
| `user_id` | INT NOT NULL | 用户 id |
| `day` | DATE NOT NULL | 打卡日期 |
| `created_at` | DATETIME DEFAULT CURRENT_TIMESTAMP | 打卡时间 |

#### 7. `wzh_wb_wordbook`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | 主键 |
| `user_id` | INT NOT NULL | 用户 id |
| `word_id` | VARCHAR(32) NOT NULL | 单词 id |
| `word` | VARCHAR(64) DEFAULT '' | 单词原文 |
| `meaning` | VARCHAR(255) DEFAULT '' | 中文释义 |
| `created_at` | DATETIME DEFAULT CURRENT_TIMESTAMP | 收藏时间 |

#### 8. `wzh_wb_mastered`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | 主键 |
| `user_id` | INT NOT NULL | 用户 id |
| `word_id` | VARCHAR(32) NOT NULL | 单词 id |
| `created_at` | DATETIME DEFAULT CURRENT_TIMESTAMP | 标记时间 |

#### 9. `wzh_wb_note`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | 主键 |
| `user_id` | INT NOT NULL | 用户 id |
| `word_id` | VARCHAR(32) NOT NULL | 单词 id |
| `word` | VARCHAR(64) DEFAULT '' | 单词原文 |
| `content` | TEXT NOT NULL | 笔记正文 |
| `created_at` / `updated_at` | DATETIME | 创建 / 更新时间 |

#### 10. `wzh_wb_custom_book`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | INT UNSIGNED AUTO_INCREMENT | 主键，接口层输出为 `custom_<id>` |
| `user_id` | INT NOT NULL | 用户 id |
| `name` | VARCHAR(64) NOT NULL | 词书名称 |
| `created_at` | DATETIME DEFAULT CURRENT_TIMESTAMP | 创建时间 |

#### 11. `wzh_wb_custom_book_word`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | INT UNSIGNED AUTO_INCREMENT | 主键，接口层输出为 `cw_<id>` |
| `book_id` | INT UNSIGNED NOT NULL | 自定义词书 id，外键 `fk_book_word_book` |
| `word` | VARCHAR(64) NOT NULL | 单词 |
| `meaning` | VARCHAR(255) DEFAULT '' | 中文释义 |
| `created_at` | DATETIME DEFAULT CURRENT_TIMESTAMP | 创建时间 |

#### 12. `wzh_wb_sentence`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | 主键 |
| `user_id` | INT NOT NULL | 用户 id |
| `word` | VARCHAR(64) DEFAULT '' | 所属单词 |
| `en_sentence` | VARCHAR(255) NOT NULL | 英文例句 |
| `cn_sentence` | VARCHAR(255) DEFAULT '' | 中文翻译 |
| `created_at` | DATETIME DEFAULT CURRENT_TIMESTAMP | 保存时间 |

#### 13. `wzh_wb_search_history`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | 主键 |
| `user_id` | INT NOT NULL | 用户 id |
| `keyword` | VARCHAR(64) NOT NULL | 搜索关键词 |
| `created_at` | DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 最近搜索时间 |

#### 14. `wzh_wb_game_best`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `user_id` | INT NOT NULL | 用户 id，主键 |
| `best_score` | INT UNSIGNED DEFAULT 0 | 历史最高分 |
| `updated_at` | DATETIME | 更新时间 |

### 测试数据 SQL（针对已有用户）

说明：先把 `@uid` 指向一个真实存在的用户（下面取 id 最小的用户，也可直接写死自己的 id）。
带唯一键的表使用 `ON DUPLICATE KEY UPDATE`，可在同一用户上重复执行；`wzh_wb_custom_book`、
`wzh_wb_custom_book_word`、`wzh_wb_sentence` 没有唯一键，重复执行会追加演示数据。

```sql
SET NAMES utf8mb4;
USE wzh_fullstack;

-- 把 @uid 替换为真实用户 id
SET @uid = (SELECT id FROM wzh_wb_user ORDER BY id LIMIT 1);

-- 1. 学习计划
INSERT INTO wzh_wb_study_plan (user_id, book_id, new_per_day, review_limit)
VALUES (@uid, 'cet4', 20, 60)
ON DUPLICATE KEY UPDATE book_id = VALUES(book_id), new_per_day = VALUES(new_per_day),
  review_limit = VALUES(review_limit);

-- 2. 记忆记录（两条：一条新学、一条已进入第 3 阶段）
INSERT INTO wzh_wb_study_record (user_id, word_id, stage, due_date, first_date, last_date, reviews, lapses)
VALUES
(@uid, 'w2105', 0, '2026-12-13', '2026-12-13', '2026-12-13', 1, 0),
(@uid, 'w2106', 2, '2026-12-16', '2026-12-10', '2026-12-13', 4, 1)
ON DUPLICATE KEY UPDATE stage = VALUES(stage), due_date = VALUES(due_date),
  first_date = VALUES(first_date), last_date = VALUES(last_date),
  reviews = VALUES(reviews), lapses = VALUES(lapses);

-- 3. 每日统计（两天）
INSERT INTO wzh_wb_study_day (user_id, day, new_count, review_count, known_count, quiz_total, quiz_right)
VALUES
(@uid, '2026-12-12', 20, 40, 15, 10, 8),
(@uid, '2026-12-13', 18, 35, 12, 12, 9)
ON DUPLICATE KEY UPDATE new_count = VALUES(new_count), review_count = VALUES(review_count),
  known_count = VALUES(known_count), quiz_total = VALUES(quiz_total), quiz_right = VALUES(quiz_right);

-- 4. 学习设置
INSERT INTO wzh_wb_study_setting (user_id, accent, rate, theme, remind, remind_time, new_per_day)
VALUES (@uid, 'us', 0.90, 'paper', 1, '20:00', 20)
ON DUPLICATE KEY UPDATE accent = VALUES(accent), rate = VALUES(rate), theme = VALUES(theme),
  remind = VALUES(remind), remind_time = VALUES(remind_time), new_per_day = VALUES(new_per_day);

-- 5. 学习偏好
INSERT INTO wzh_wb_study_pref (user_id, auto_speak, spell_hint, listen_type, split_mnemonic, confuse, review_limit)
VALUES (@uid, 1, 1, 0, 1, 1, 20)
ON DUPLICATE KEY UPDATE auto_speak = VALUES(auto_speak), spell_hint = VALUES(spell_hint),
  listen_type = VALUES(listen_type), split_mnemonic = VALUES(split_mnemonic),
  confuse = VALUES(confuse), review_limit = VALUES(review_limit);

-- 6. 打卡（两天）
INSERT INTO wzh_wb_checkin (user_id, day) VALUES (@uid, '2026-12-12'), (@uid, '2026-12-13')
ON DUPLICATE KEY UPDATE day = VALUES(day);

-- 7. 生词本（两条）
INSERT INTO wzh_wb_wordbook (user_id, word_id, word, meaning)
VALUES
(@uid, 'w2105', 'abandon', '放弃；抛弃'),
(@uid, 'w2106', 'ability', '能力；才能')
ON DUPLICATE KEY UPDATE word = VALUES(word), meaning = VALUES(meaning);

-- 8. 已掌握（两条）
INSERT INTO wzh_wb_mastered (user_id, word_id) VALUES (@uid, 'w2107'), (@uid, 'w2108')
ON DUPLICATE KEY UPDATE word_id = VALUES(word_id);

-- 9. 单词笔记
INSERT INTO wzh_wb_note (user_id, word_id, word, content)
VALUES (@uid, 'w2105', 'abandon', 'a-（去）+ band（束缚）→ 解除束缚 → 放弃')
ON DUPLICATE KEY UPDATE word = VALUES(word), content = VALUES(content);

-- 10. 自定义词书与其中的单词
INSERT INTO wzh_wb_custom_book (user_id, name) VALUES (@uid, '我的易错词');
SET @bid = LAST_INSERT_ID();
INSERT INTO wzh_wb_custom_book_word (book_id, word, meaning) VALUES
(@bid, 'abandon', '放弃'),
(@bid, 'ability', '能力'),
(@bid, 'persist', '坚持');

-- 11. 句库
INSERT INTO wzh_wb_sentence (user_id, word, en_sentence, cn_sentence) VALUES
(@uid, 'abandon', 'He had to abandon the plan because of the storm.', '因为暴风雨，他不得不放弃这个计划。'),
(@uid, 'persist', 'If you persist, you will succeed in the end.', '如果你坚持下去，最终会成功。');

-- 12. 搜索历史（9 条，超过 8 条后由接口层自动清理最旧的一条）
INSERT INTO wzh_wb_search_history (user_id, keyword, created_at) VALUES
(@uid, 'abandon', DATE_SUB(NOW(), INTERVAL 8 DAY)),
(@uid, 'ability', DATE_SUB(NOW(), INTERVAL 7 DAY)),
(@uid, 'persist', DATE_SUB(NOW(), INTERVAL 6 DAY)),
(@uid, 'candidate', DATE_SUB(NOW(), INTERVAL 5 DAY)),
(@uid, 'decline', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(@uid, 'efficient', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(@uid, 'fragile', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(@uid, 'genuine', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(@uid, 'hesitate', NOW())
ON DUPLICATE KEY UPDATE created_at = VALUES(created_at);

-- 13. 单词游戏最高分
INSERT INTO wzh_wb_game_best (user_id, best_score) VALUES (@uid, 120)
ON DUPLICATE KEY UPDATE best_score = GREATEST(best_score, VALUES(best_score));
```

验收查询：

```sql
SELECT 'plan' AS wzh_table, COUNT(*) AS wzh_count FROM wzh_wb_study_plan WHERE user_id = @uid
UNION ALL SELECT 'record', COUNT(*) FROM wzh_wb_study_record WHERE user_id = @uid
UNION ALL SELECT 'day', COUNT(*) FROM wzh_wb_study_day WHERE user_id = @uid
UNION ALL SELECT 'setting', COUNT(*) FROM wzh_wb_study_setting WHERE user_id = @uid
UNION ALL SELECT 'pref', COUNT(*) FROM wzh_wb_study_pref WHERE user_id = @uid
UNION ALL SELECT 'checkin', COUNT(*) FROM wzh_wb_checkin WHERE user_id = @uid
UNION ALL SELECT 'wordbook', COUNT(*) FROM wzh_wb_wordbook WHERE user_id = @uid
UNION ALL SELECT 'mastered', COUNT(*) FROM wzh_wb_mastered WHERE user_id = @uid
UNION ALL SELECT 'note', COUNT(*) FROM wzh_wb_note WHERE user_id = @uid
UNION ALL SELECT 'custom_book', COUNT(*) FROM wzh_wb_custom_book WHERE user_id = @uid
UNION ALL SELECT 'sentence', COUNT(*) FROM wzh_wb_sentence WHERE user_id = @uid
UNION ALL SELECT 'history', COUNT(*) FROM wzh_wb_search_history WHERE user_id = @uid
UNION ALL SELECT 'game_best', COUNT(*) FROM wzh_wb_game_best WHERE user_id = @uid;
```

## 2026-12-13 20:20 · LLM 知识库改为 MySQL 存储

说明：原先 `/api/kb/upload` 把知识库写入 `backend/data/wzh_kb.json`，现改为两张 MySQL 表；
建表 SQL 见 `backend/wzh_llm_schema.sql`，执行顺序放在 `wzh_wb_schema.sql` 之后即可。

| 表名 | 用途 | 主键 | 唯一约束 | 普通索引 |
| --- | --- | --- | --- | --- |
| `wzh_llm_kb_file` | 知识库文件元信息 | `id`（VARCHAR(40)） | 无 | `idx_kb_file_created (created_at)` |
| `wzh_llm_kb_chunk` | 知识库文本分块 | `id`（自增 BIGINT） | `uk_kb_chunk_file_index (file_id, chunk_index)` | `idx_kb_chunk_file (file_id)`；外键 `fk_kb_chunk_file` 引用 `wzh_llm_kb_file(id) ON DELETE CASCADE` |

字段说明：

- `wzh_llm_kb_file`：`id` 文件 id（形如 `kb_1734xxxx_ab12`）、`name` 文件名、`size` 字节数、
  `char_count` 字符数、`chunk_count` 切块数、`created_at` 上传时间。
- `wzh_llm_kb_chunk`：`file_id` 所属文件、`chunk_index` 块序号（从 0 开始）、`content` 分块正文。

验证 SQL：

```sql
USE wzh_fullstack;

SELECT id, name, size, char_count, chunk_count, created_at
  FROM wzh_llm_kb_file ORDER BY created_at DESC;

SELECT f.name, c.chunk_index, LEFT(c.content, 60) AS wzh_preview
  FROM wzh_llm_kb_chunk c
  JOIN wzh_llm_kb_file f ON f.id = c.file_id
 ORDER BY f.created_at DESC, c.chunk_index ASC
 LIMIT 10;
```

## 站内消息表（2026-12-13 追加）

执行文件：`backend/wzh_message_schema.sql`（可反复执行，重建后自动为已有账号写入三条演示消息）。

```sql
USE wzh_fullstack;

DROP TABLE IF EXISTS wzh_wb_message;

CREATE TABLE wzh_wb_message (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '接收用户 id',
  type ENUM('system','study','account') NOT NULL DEFAULT 'system' COMMENT '消息类型',
  title VARCHAR(120) NOT NULL COMMENT '消息标题',
  content VARCHAR(500) NOT NULL COMMENT '消息正文',
  is_read TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已读',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
  PRIMARY KEY (id),
  KEY idx_message_user_time (user_id, created_at),
  KEY idx_message_user_read (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='站内消息';

-- 给已有账号各写三条消息：欢迎、学习提示、数据迁移说明（新注册用户由注册接口自动写入欢迎语）
INSERT INTO wzh_wb_message (user_id, type, title, content, is_read, created_at)
SELECT id, 'system', '欢迎使用词蓝单词',
       '学习计划、学习记录、生词本与笔记都会自动保存到 MySQL，换设备登录也能同步。',
       0, DATE_SUB(NOW(), INTERVAL 2 DAY)
  FROM wzh_wb_user;

INSERT INTO wzh_wb_message (user_id, type, title, content, is_read, created_at)
SELECT id, 'study', '每日学习小贴士',
       '先完成当日新词，再复习到期单词；连续打卡可以在日历里看到自己的学习轨迹。',
       0, DATE_SUB(NOW(), INTERVAL 1 DAY)
  FROM wzh_wb_user;

INSERT INTO wzh_wb_message (user_id, type, title, content, is_read, created_at)
SELECT id, 'account', '学习数据已迁移到 MySQL',
       '本次更新后，学习计划、记忆记录、生词本、笔记、搜索历史与游戏最高分全部保存在数据库。',
       1, DATE_SUB(NOW(), INTERVAL 3 HOUR)
  FROM wzh_wb_user;
```

表结构说明：

| 表名 | 用途 | 主键 | 索引 | 约束 |
| --- | --- | --- | --- | --- |
| `wzh_wb_message` | 站内消息 | `id`（自增 BIGINT） | `idx_message_user_time (user_id, created_at)`、`idx_message_user_read (user_id, is_read)` | `user_id` 非空，`type` 为 ENUM |

验证 SQL：

```sql
SELECT user_id, type, title, is_read, created_at
  FROM wzh_wb_message ORDER BY user_id, id;

SELECT user_id, COUNT(*) AS unread
  FROM wzh_wb_message WHERE is_read = 0 GROUP BY user_id;
```



