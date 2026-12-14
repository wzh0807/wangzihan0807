# 三级项目 · 词蓝 WORD BLUE（背单词移动端网站）

- 姓名：王子涵　学号：0807（24001010807）
- 项目类别：原创设计（基于前期背单词 App 升级）
- 技术栈：原生 HTML5 / CSS3 / JavaScript（ES6+）+ Node.js Express + MySQL 5.7
- 后端端口：**8807**（学号末三位 807 前加 8）
- 发布仓库：https://github.com/wzh0807/wangzihan0807

## 项目概况

移动端背单词网站，前台 12 页 + 后台管理 2 页，词库共 11 本词书 440 词（每本 40 词）。词库、分类、用户、收藏、操作统计全部来自 MySQL，通过 RESTful 接口驱动；学习页按不背单词的卡片流程实现发音、例句、词根、三档记忆反馈与间隔重复复习，并配套测验与学习报告；详情页用 URL 传参按 id 加载，登录态用 token 保持，后台管理需要管理员权限。

## 目录结构

```
三级项目/
├── frontend/                 前台（Express 静态托管）
│   ├── index.html            首页（轮播 / 分类 tab / 推荐）
│   ├── list.html             单词列表（分类、分页、搜索）
│   ├── detail.html           单词详情（?id=w001，AI 讲解、收藏）
│   ├── search.html           搜索（历史记录、过滤）
│   ├── login.html            登录
│   ├── register.html         注册
│   ├── profile.html          个人中心（统计、收藏、退出）
│   ├── about.html            关于
│   ├── game.html             单词闪电战小游戏（60 秒四选一）
│   ├── study.html            学习卡片（计划 / 发音 / 例句 / 词根 / 三档反馈）
│   ├── review.html           到期复习（1/2/4/7/15/30 天间隔）
│   ├── test.html             单词测验（英译中 / 中译英 / 拼写）
│   ├── report.html           学习报告（打卡、7 日柱状图、30 天热力图）
│   ├── calendar.html         打卡日历（按月查看学习记录）
│   ├── settings.html         设置（发音口音/语速、夜间主题、提醒、清除记录）
│   ├── wordbook.html         生词本与笔记（自建词书、已掌握、单词笔记）
│   ├── admin-login.html      后台登录旧地址（自动跳转统一登录页）
│   ├── admin.html            后台仪表盘 + 三实体管理
│   ├── fullstack.html        前期全栈演示首页（保留）
│   ├── css/wangzihan.css     前台基础样式
│   ├── css/wzh_theme_paper.css  不背单词纸质主题覆盖
│   ├── css/wzh_study.css     学习 / 复习 / 测验 / 报告样式
│   ├── css/wzh_admin.css     后台样式
│   ├── js/wzh_wb_*.js        前台脚本
│   ├── js/wzh_study.js       学习引擎（计划、记录、复习调度、测验、报告）
│   ├── js/wzh_calendar.js    打卡日历渲染
│   ├── js/wzh_word_memory.js 生词本 / 已掌握 / 笔记 / 自定义词书（读写 MySQL）
│   ├── js/wzh_admin.js       后台脚本
│   └── images/               本地图片与 SVG 图标
└── backend/                  Express + MySQL
    ├── app.js                入口（8807）
    ├── config/               数据库连接、鉴权
    ├── models/               SQL 访问（wzh_progressModel 覆盖学习进度与词汇记忆）
    ├── controllers/          接口逻辑
    ├── routes/               路由
    ├── wzh_wb_schema.sql     基础建表脚本
    ├── wzh_vocab_schema.sql  词汇字段升级脚本
    ├── wzh_study_schema.sql  学习进度与词汇记忆 14 张表
    ├── wzh_llm_schema.sql    LLM 知识库文件与分块表
    ├── wzh_wb_seed.sql       种子数据
    ├── wzh_wb_seed_extra.sql 第一次扩充（104 词）
    └── wzh_wb_seed_more.sql  第二次扩充（272 词，每本 40 词）
```

## 本地运行步骤

1. 启动 MySQL（phpstudy 面板启动 MySQL 5.7，端口 3306，账号 root/root）。
2. 导入数据库（三选一）：
   - 命令行：`mysql -uroot -proot < backend/wzh_wb_schema.sql`，再依次执行 `backend/wzh_vocab_schema.sql`、`backend/wzh_study_schema.sql`、`backend/wzh_llm_schema.sql`、`backend/wzh_wb_seed.sql`、`backend/wzh_wb_seed_extra.sql`、`backend/wzh_wb_seed_more.sql`
   - 或 phpMyAdmin / Navicat 依次运行这些 sql 文件（目标库 `wzh_fullstack`），顺序同上：建表 → 词汇升级 → 学习数据表 → 知识库表 → 种子数据
   - 还可在 `backend` 目录执行 `node tools/wzh_gen_more_words.js`，重新调用大模型生成扩充词库（会同步覆盖 `wzh_wb_seed_extra.sql`）
3. 安装依赖（首次）：`cd backend` 后 `npm install`（已装可跳过）。
4. 启动后端：`cd backend` → `node app.js`，或双击项目根目录 `start.bat`。
5. 打开 http://localhost:8807 访问前台；统一登录页 http://localhost:8807/login.html
   （管理员账号登录后自动进入后台管理界面，旧地址 /admin-login.html 会自动跳转到这里）。

演示账号：

- 管理员：`admin / 123456`
- 普通用户：`demo / 123456`

## 接口

统一响应 `{ code, msg, data }`，`code=0` 成功。前台接口前缀 `/api/wb`，后台前缀 `/api/admin/wb`：

| 分组 | 接口 |
| --- | --- |
| 词库 | `GET /api/wb/categories`、`GET /api/wb/books`、`GET /api/wb/words/list`、`GET /api/wb/words/detail?id=`、`GET /api/wb/words/search?kw=`、`GET /api/wb/stats` |
| 账号 | `POST /api/wb/auth/register`、`POST /api/wb/auth/login`、`GET /api/wb/auth/me`、`POST /api/wb/auth/logout` |
| 收藏 | `POST /api/wb/favorites/toggle`、`GET /api/wb/favorites` |
| AI | `POST /api/wb/ai/explain`（硅基流动，Key 只在 backend/.env） |
| 后台 | `/api/admin/wb/words|books|users` 的增删改查、`GET /api/admin/wb/stats/overview` |

完整参数与响应示例见 `backend/wzh_interface.md`；数据库重建说明见 `backend/wzh_database.md`；提示词记录见 `wangzihan_prompt.md`。

## 补充说明

- 前期全栈内容（新闻、图文、AI 聊天、LLM 实践、Supabase 课堂页）仍保留，入口在 `frontend/fullstack.html`。
- GitHub Pages 只能托管静态页面，登录、列表等接口需本地启动后端；线上静态版会给出“需本地后端”的提示。
