# 仿「不背单词」后端（wzh-bubei-backend）

作者：王子涵  
建立时间：2026-12-03  
使用模型：DeepSeek-V4.1-Flash  
功能名称：仿「不背单词」独立项目后端  
功能简介：Express + MySQL 5.7 提供词书、学习队列、简化 SM-2 复习、测试、错题、打卡与统计接口。

## 技术栈与目录

- Node.js + Express 4 + mysql2 + dotenv + cors
- 端口固定 **8808**（避开三级项目占用的 8807）
- 数据库 **wzh_bubei**（UTF8MB4），共 8 张表

```
bubei-app/
├── wzh_bb_schema.sql          # 建库 + 8 张表
├── wzh_bb_seed.sql            # 11 本词书、165 个单词、2 个账号、7 句每日一句、进度/错题/打卡示例
└── backend/
    ├── app.js                 # 后端入口
    ├── .env                   # 本地配置（不提交）
    ├── config/wzh_db.js       # mysql2 连接池
    ├── middleware/wzh_auth.js # scrypt 密码、令牌、鉴权中间件
    ├── models/wzh_bbModel.js  # 数据访问层
    ├── controllers/           # 认证、学习、测试、词书、我的
    └── routes/wzh_bb_api.js   # /api/bb 路由
```

## 启动步骤

1. 安装依赖（在 `backend/` 下执行）：

   ```powershell
   npm config set registry https://registry.npmmirror.com
   npm install
   ```

2. 配置环境变量：把 `.env.example` 复制为 `.env`，填写本机 MySQL 账号密码，并确认：

   ```ini
   PORT=8808
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=<本机密码>
   DB_NAME=wzh_bubei
   TOKEN_SECRET=<随机长字符串>
   TOKEN_TTL_DAYS=7
   ```

3. 在 `bubei-app` 根目录建库并导入种子（`wzh_bb_seed.sql` 可独立执行，不依赖其他数据库）：

   ```powershell
   mysql --default-character-set=utf8mb4 -uroot -p -e "source wzh_bb_schema.sql"
   mysql --default-character-set=utf8mb4 -uroot -p -e "source wzh_bb_seed.sql"
   ```

   如果 `mysql` 不在 PATH，可使用完整路径，例如：

   ```powershell
   & "D:\phpstudy_pro\Extensions\MySQL5.7.26\bin\mysql.exe" --default-character-set=utf8mb4 -uroot -p -e "source wzh_bb_schema.sql"
   & "D:\phpstudy_pro\Extensions\MySQL5.7.26\bin\mysql.exe" --default-character-set=utf8mb4 -uroot -p -e "source wzh_bb_seed.sql"
   ```

   > PowerShell 不支持 `mysql ... < 文件.sql` 的输入重定向，请使用上面的 `-e "source ..."` 写法。

4. 启动服务：

   ```powershell
   npm start
   ```

   健康检查：`GET http://localhost:8808/api/health`。

## 演示账号

| 用户名 | 密码 | 昵称 |
| --- | --- | --- |
| demo | 123456 | 单词旅人 |
| admin | 123456 | 后台管理员 |

密码以 `crypto.scryptSync` + 随机盐的「盐:哈希」形式存储，不保存明文。

## 接口一览（前缀 `/api/bb`）

除注册、登录外，全部接口需请求头 `Authorization: Bearer <token>`；鉴权失败返回 HTTP 401 且 `{code:401,msg,data}`。业务响应统一为 `{code,msg,data}`，`code=0` 表示成功。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/auth/register` | 注册 `{username,password,nickname}` → `{token,user}` |
| POST | `/auth/login` | 登录 `{username,password}` → `{token,user}` |
| GET | `/auth/me` | 当前用户 `{user}` |
| POST | `/auth/logout` | 退出并删除当前令牌 |
| GET | `/study/today` | 今日队列（最多 20 条，先到期复习后新词） |
| POST | `/study/answer` | 答题 `{wordId,known}`，推进 stage/间隔/到期日 |
| GET | `/study/progress?book_id=` | 词书或全库学习进度 |
| GET | `/quiz?book_id=&count=10` | 选择题 + 拼写题 |
| POST | `/quiz/submit` | 提交 `{answers:[{wordId,type,correct,given}]}` 并写错题 |
| GET | `/wrong` | 错题列表 |
| DELETE | `/wrong/:wordId` | 删除一条错题 |
| GET | `/books` | 词书墙（含学习进度） |
| GET | `/books/:id` | 词书详情 + 前 20 个词 |
| POST | `/checkin` | 今日打卡（当天幂等） |
| GET | `/me/stats` | 个人统计 |
| GET | `/me/calendar?month=YYYY-MM` | 当月打卡日历 |
| GET | `/daily/sentence` | 每日一句（按日期轮换） |

## 记忆算法（简化 SM-2）

- 认识：`stage+1`，`interval = [1,2,4,7,15,30,60][stage]`，`stage>=5` 记为 `mastered`，`due_date = 今天 + interval`
- 不认识：`stage=max(0,stage-1)`，`interval=1`，状态 `learning`，`due_date = 明天`
- 今日队列：先取 `due_date <= 今天` 且未掌握的复习词，再用无进度记录的新词补足 20 条

## 说明

- `.env` 与 `node_modules/` 已被 `.gitignore` 忽略，不要提交。
- 所有表名、字段、JS 变量与函数均使用 `wzh_` 前缀。
- 本项目与 `三级项目` 完全独立，不修改其任何文件。
