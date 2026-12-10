2026-12-07 14:06 | 在当前项目根目录创建 AGENTS.md，写入以下规则。## 项目结构与技术栈 - 前端：frontend/ 目录 - 原生 HTML、CSS、JavaScript，禁止使用任何第三方库、框架、CDN 链接 - 目录结构：frontend/ 下建 css/、js/、fonts/、images/ 子目录；fonts/ 存放 iconfont 图标文件（如果有） - 后端：backend/ 目录，Node.js + Express，RESTful+MVC 风格，所有接口以 /api/ 为前缀，端口固定为 8xxx（xxx 为本人学号最后三位，示例：学号后 325，则端口为 8325）。 - 使用 express.static 托管 frontend/ 静态资源目录。 - 后端通过 cors 中间件开放全部跨域访问，本配置仅用于课程作业。 - 后端依赖安装：预先将 npm 源切换为国内镜像：npm config set registry https://registry.npmmirror.com - 后端依赖安装： npm i 包名 - 数据库：MySQL（用户名 root、密码：****） - 数据库凭据写入 backend/.env（变量名：DB_USER、DB_PASSWORD、DB_HOST、DB_NAME），不得出现在代码或 AGENTS.md 中；.env 同时加入 .gitignore - 根据后端的要求自行建立和修改数据库表，每张表建立后，插入至少 8 条有真实业务意义的测试数据 ## 命名与注释 - CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）一律以 wzh_ 开头 - 每个文件头部包含注释块：姓名：【需修改：你的姓名】 | 学号：【需修改：你的学号】 | 时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称} ## 记录文件（一律追加写入，禁止覆盖已有内容） - wzh_prompt.md（项目根目录）：每次向 AI 发出开发指令后，追加记录：时间 | 提示词全文 | 大模型名称 - backend/wzh_interface.md：每次创建或修改接口后，追加：接口路径 | HTTP 方法 | 请求参数（含示例）| 响应格式（含 JSON 示例）| 修改时间 - backend/wzh_database.md：每次建表、改表或插入数据后，按执行顺序追加对应 SQL 语句（含测试数据的 INSERT），要求仅凭此文件即可在新机器上完整重建数据库 - 统一 JSON 响应格式：{ "code": 0, "msg": "提示信息", "data": {...} }，code=0 表示成功，非 0 表示失败 ## 前端约定 - 服务器返回的数据和错误信息输出到浏览器控制台（console.log / console.error）；- 新建 HTML 页面后，在 frontend/index.html 中追加超链接入口；文件名包含 detail 的页面除外 | DeepSeek-V4.1-Flash
2026-12-07 14:09 | wangyao有关的都换成wzh | DeepSeek-V4.1-Flash
2026-12-07 14:10 | 学号改为24001010807 | DeepSeek-V4.1-Flash
2026-12-07 14:35 | 先帮我把三级项目的这些书里放进去单词 有的书连单词都没有 完事之后 在帮我把有关三级项目的东西传到新建的三级项目github上 | DeepSeek-V4.1-Flash
2026-12-07 14:40 | 你自己看 | DeepSeek-V4.1-Flash
2026-12-07 14:47 | （上传截图）搜索 abandon 显示 0 个结果 | DeepSeek-V4.1-Flash
2026-12-10 13:10 | 给这个添加一个英语小游戏 | DeepSeek-V4.1-Flash
2026-12-10 13:20 | 继续项目 | DeepSeek-V4.1-Flash
2026-12-10 13:33 | （上传《高级网页设计I 三级项目报告2026.doc》模板）填写项目报告 | DeepSeek-V4.1-Flash
2026-12-10 13:49 | 截图也完成 | DeepSeek-V4.1-Flash
2026-12-10 14:05 | 我要管理员登陆后 在app中我的有显示 | DeepSeek-V4.1-Flash
2026-12-10 14:20 | 刚才检查了你给我做的的不合格 你给我完全按照不背单词app的所有功能重新做 | DeepSeek-V4.1-Flash
2026-12-10 16:30 | 请按照以下要求完成项目开发：1. 1:1 完整复刻「不背单词」软件的全部功能与视觉表现，不得进行任何形式的简化、修改或风格调整 2. 完整还原所有界面元素…（已说明无法拷贝版权素材，改为高保真原创版：设置页、打卡日历、词书详情、滑动手势、例句连读、启动封面） | DeepSeek-V4.1-Flash
2026-12-10 17:20 | 尽力还原 | DeepSeek-V4.1-Flash
2026-12-10 18:10 | 请基于不背单词App的核心功能进行高保真复刻开发：生词本管理、每日打卡、实景例句、拼写练习、听音辨意、选词回忆、复习算法、单词详情（释义/词根/用法/用户笔记）；本地存储、自定义词书、已掌握标记、自定义笔记 | DeepSeek-V4.1-Flash
2026-12-10 19:10 | 按照这些界面做（上传 8 张不背单词 App 截图：沉浸式首页 / 我的内容 / 不背学堂 / 我的学习 / 学习偏好 / 学习卡片 / 个人中心） | DeepSeek-V4.1-Flash
