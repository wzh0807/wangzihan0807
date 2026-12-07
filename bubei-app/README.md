# 仿「不背单词」单词学习 App（bubei-app）

作者：王子涵　学号：0807 / 24001010807　建立时间：2026-12-07　使用模型：DeepSeek-V4.1-Flash

一套原生 HTML/CSS/JS + Node.js + MySQL 的全栈单词学习应用，参考「不背单词」的沉浸式学习体验，包含前台学习端与后台管理端。

## 功能

**前台**
- 今日计划：新学 + 到期复习队列，进度环与每日一句
- 学习卡片：左右滑动 / 键盘切词、点击翻面、英式发音、认识与不认识
- 简化 SM-2 复习算法：阶段 0-6，间隔 1/2/4/7/15/30/60 天，掌握状态自动流转
- 测试：释义四选一 + 拼写，答错自动进入错题本
- 词书墙：11 本词书，分类筛选、搜索、进度展示、词书详情
- 单词详情：音标发音、词根派生、例句、学习进度、加入/移出错题本、相关单词跳转
- 个人中心：连续打卡、热力日历、成就、完整签到日历页
- 每日一句：今日一句 + 全部语录合集，支持朗读与复制
- 全站卡片可点击：统计卡、任务行、日历格子、错题行与测试结果都能跳转或弹层展开
- AI 单词讲解：词根拆解、记忆技巧、搭配与辨析（未配置密钥时使用本地模板）

**后台**（`/admin.html`，仅管理员）
- 数据概览：词书 / 单词 / 用户 / 今日打卡统计卡，两张 Canvas 图表
- 词书、单词、用户 3 个实体：关键词搜索、分页、新增、编辑、删除
- 未登录 401、非管理员 403，接口与页面双重拦截

## 技术栈

| 层 | 技术 |
| --- | --- |
| 前端 | 原生 HTML5 + CSS3 + JavaScript，无框架、无构建、无 CDN |
| 后端 | Node.js 18+、Express 4、mysql2、dotenv、cors |
| 数据库 | MySQL 5.7，库 `wzh_bubei`，8 张表 |
| 鉴权 | scrypt 加盐密码 + 服务端随机 token（Bearer） |
| AI | OpenAI 兼容接口（硅基流动），密钥只存服务端 `.env` |

## 目录

```
bubei-app/
├── wzh_bb_schema.sql / wzh_bb_seed.sql   建表与种子数据
├── database.md / interface.md / agents.md 数据库、接口、维护规范文档
├── 24001010807-王子涵-prompt.md            开发提示词记录
├── backend/                               Express 服务（8808）
└── frontend/                              12 个前台页面 + admin.html
```

## 快速开始

```bash
# 1. 启动 MySQL（本机 3307），建库并导入数据
mysql -uroot -proot -P3307 < wzh_bb_schema.sql
mysql -uroot -proot -P3307 < wzh_bb_seed.sql

# 2. 安装依赖并启动后端
cd backend
npm install
node app.js
```

打开 http://localhost:8808/login.html

| 账号 | 密码 | 说明 |
| --- | --- | --- |
| demo | 123456 | 前台演示账号（含学习进度、错题与打卡示例） |
| admin | 123456 | 后台管理账号，登录后访问 `/admin.html` |

AI 讲解：在 `backend/.env` 填写 `LLM_API_KEY`（硅基流动）后自动使用真实模型；不填则返回本地模板讲解。

## 静态托管说明

GitHub Pages 上没有 Node 后端，`js/wzh_bb_api.js` 检测到非 localhost 时会切换为内置演示数据，页面可浏览但数据不落库；完整功能需本地启动后端（8808）。

## 相关文档

- [database.md](database.md)：8 张表字段、外键与索引
- [interface.md](interface.md)：34 个接口的请求、响应与示例
- [agents.md](agents.md)：编码规范、记忆算法、注意事项
