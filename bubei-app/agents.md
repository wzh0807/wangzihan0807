# agents.md · 仿「不背单词」单词学习 App

作者：王子涵　学号：0807 / 24001010807　建立时间：2026-12-07
使用模型：DeepSeek-V4.1-Flash

本文件面向后续维护者（人或 AI 代理），说明本项目的边界、规范与运行方式。修改代码前请先读完本文件。

## 一、项目定位

`bubei-app` 是一套独立的全栈单词学习应用，参考「不背单词」App 的交互与视觉：

- 前台：沉浸式单词卡片（滑动 / 翻面 / 发音）、简化 SM-2 复习算法、选择题与拼写测试、错题本、词书墙、连续打卡与热力日历、AI 单词讲解。
- 后台：管理员登录后查看统计概览与 Canvas 图表，对词书、单词、用户三个实体做搜索、分页与增删改。

与仓库中的 `三级项目/`（词蓝 WORD BLUE）**互不影响**：独立目录、独立数据库、独立端口。不要修改 `三级项目/` 的任何文件来适配本项目。

## 二、技术栈与运行

- 前端：原生 HTML5 + CSS3 + JavaScript（ES2017+），无框架、无构建、无 CDN。
- 后端：Node.js 18+、Express 4、mysql2、dotenv、cors。
- 数据库：MySQL 5.7，库名 `wzh_bubei`，本机运行在 `127.0.0.1:3307`（root/root）。
- 端口：后端固定 `8808`，并静态托管 `frontend/`。

启动步骤：

```bash
# 1. 启动 MySQL（phpStudy 或 mysqld），确认 3307 可连
# 2. 建库建表并导入种子数据
mysql -uroot -proot -P3307 < wzh_bb_schema.sql
mysql -uroot -proot -P3307 < wzh_bb_seed.sql
# 3. 安装依赖并启动
cd backend
npm install
node app.js          # http://localhost:8808
```

入口：

| 地址 | 说明 |
| --- | --- |
| `/login.html` | 前台登录，演示账号 `demo / 123456` |
| `/index.html` | 今日学习计划 |
| `/study.html` | 学习卡片；`?browse=1` 为随手看单词 |
| `/quiz.html` `/wrong.html` | 测试与错题本 |
| `/books.html` `/book.html?id=cet4` `/word.html?id=w001` | 词书墙、词书详情与单词详情 |
| `/sentences.html` | 每日一句合集（朗读、复制、放大） |
| `/me.html` `/checkin.html` | 个人统计与签到日历 |
| `/admin.html` | 后台管理，账号 `admin / 123456` |

## 三、目录结构

```
bubei-app/
├── wzh_bb_schema.sql        建库与 8 张表
├── wzh_bb_seed.sql          11 本词书 / 165 词 / 演示账号与示例进度
├── database.md              数据库文档（字段、外键、索引）
├── interface.md             接口文档（34 个接口）
├── agents.md                本文件
├── README.md                项目说明
├── backend/
│   ├── app.js               Express 入口（8808，静态托管 frontend）
│   ├── config/wzh_db.js     mysql2 连接池与 wzh_query 封装
│   ├── middleware/          wzh_auth（登录校验）、wzh_adminAuth（管理员校验）
│   ├── routes/wzh_bb_api.js 全部路由挂载
│   ├── controllers/         auth / study / quiz / book / me / admin / ai
│   └── models/wzh_bbModel.js 数据访问与 SM-2 算法
└── frontend/
    ├── *.html               12 个前台页面 + admin.html
    ├── css/wzh_bb.css       前台样式
    ├── css/wzh_bb_admin.css 后台样式
    ├── js/wzh_bb_api.js     请求封装、登录态、toast、静态演示模式
    ├── js/wzh_bb_layout.js  底部 Tab 导航
    ├── js/wzh_bb_admin.js   后台交互与 Canvas 图表
    └── images/icons/        18 个本地 SVG 图标
```

## 四、编码规范（必须遵守）

1. 所有 CSS 类名、id、JS 变量与函数、数据库表与字段、接口路径均以 `wzh_` 开头；禁止无意义缩写。
2. 每个 JS 函数上方写中文注释，说明「功能名称」与「功能简介」（做什么、返回什么、副作用）。
3. 新建 HTML 在 `<head>` 顶部写注释块：作者、建立时间、使用模型、功能名称、功能简介。
4. 后端统一响应 `{ code, msg, data }`；成功 `code=0`，参数错误 400x，未登录 401，无权限 403，不存在 404x。
5. 密码使用 scrypt 加盐存储；token 只在服务端校验，前端只保存随机 token，不保存密码。
6. 密钥只放 `backend/.env`（已被 `.gitignore` 忽略），绝不写进前端或提交仓库。
7. 注释与文档使用简体中文；标识符保留英文原文。

## 五、记忆算法（简化 SM-2）

- 认识：`stage + 1`，复习间隔取 `[1,2,4,7,15,30,60][stage]` 天；`stage>=5` 记为 `mastered`，否则 `review`。
- 不认识：`stage = max(0, stage-1)`，间隔 1 天，状态 `learning`，并写入错题本。
- 每天队列 = 到期复习词 + 新词，上限 20；学习记录写入 `wzh_bb_progress`，当天首次学习自动打卡。

## 六、AI 讲解

`POST /api/bb/ai/explain` 读取单词词根与例句，组装提示词调用 OpenAI 兼容接口：

- 配置 `LLM_API_KEY`（硅基流动）后走真实模型，返回 `mode: "llm"`；
- 未配置或调用失败时返回本地模板讲解（`mode: "local"`），保证学习页可用。

## 七、注意事项

- 不要引入框架、打包工具或 CDN；图标使用 `frontend/images/icons/` 内的本地 SVG。
- 后端默认端口 8808 请勿改动（与 8807 的三级项目错开）。
- GitHub Pages 上无后端，`wzh_bb_api.js` 会自动切换为静态演示数据；完整功能需本地启动后端。
- 不要在仓库根目录执行 `git add .`，只暂存本项目路径。
