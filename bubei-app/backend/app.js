/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_app 后端入口
 * 功能简介：装配 Express 应用：跨域、JSON（2MB）、托管 ../frontend 静态资源、
 *           挂载 /api/bb 路由、统一 404/500 JSON；端口读 .env，固定 8808。
 */

const wzh_path = require('path');
require('dotenv').config({ path: wzh_path.join(__dirname, '.env') });

const wzh_express = require('express');
const wzh_cors = require('cors');
const { wzh_ready } = require('./config/wzh_db');
const wzh_bbRouter = require('./routes/wzh_bb_api');

var wzh_app = wzh_express();
// 端口优先读 .env 的 PORT（固定 8808），兼容旧变量名 APP_PORT
var wzh_PORT = Number(process.env.PORT || process.env.APP_PORT || 8808);

// 课程作业环境：开放全部跨域
wzh_app.use(wzh_cors());
// 请求体上限 2MB，够用且避免过大 JSON 拖垮内存
wzh_app.use(wzh_express.json({ limit: '2mb' }));

/**
 * 功能名称：请求日志中间件
 * 功能简介：响应结束时打印「方法 路径 -> 状态码 耗时」，便于在控制台观察接口调用；
 *           只读不改请求，不影响后续处理。
 */
wzh_app.use(function (wzh_req, wzh_res, wzh_next) {
  var wzh_startAt = Date.now();
  wzh_res.on('finish', function () {
    console.log('[请求] ' + wzh_req.method + ' ' + wzh_req.originalUrl +
      ' -> ' + wzh_res.statusCode + ' (' + (Date.now() - wzh_startAt) + 'ms)');
  });
  wzh_next();
});

// 前端静态资源：bubei-app/frontend 下的页面与资源可直接访问
wzh_app.use(wzh_express.static(wzh_path.join(__dirname, '..', 'frontend')));

/**
 * 功能名称：健康检查（内联）
 * 功能简介：GET /api/health 返回服务状态，便于启动后确认端口是否可访问。
 */
wzh_app.get('/api/health', function (wzh_req, wzh_res) {
  wzh_res.json({ code: 0, msg: 'ok', data: { service: 'wzh-bubei', port: wzh_PORT, time: new Date().toISOString() } });
});

// 全部业务接口统一 /api/bb 前缀
wzh_app.use('/api/bb', wzh_bbRouter);

// 未匹配路由：返回 JSON，避免前端 fetch 到 HTML 导致解析报错
wzh_app.use(function (wzh_req, wzh_res) {
  wzh_res.status(404).json({ code: 404, msg: '接口或页面不存在：' + wzh_req.originalUrl, data: null });
});

// 兜底错误处理：任何未捕获异常都返回统一 JSON；请求体 JSON 解析失败按 400 返回
wzh_app.use(function (wzh_err, wzh_req, wzh_res, wzh_next) {
  var wzh_status = Number(wzh_err.status || wzh_err.statusCode) || 500;
  var wzh_msg = wzh_status === 400
    ? '请求体 JSON 格式错误：' + wzh_err.message
    : '服务器内部错误：' + wzh_err.message;
  wzh_res.status(wzh_status).json({ code: wzh_status, msg: wzh_msg, data: null });
});

// 先确保数据库存在，再监听端口；端口被占用时给出明确提示
wzh_ready.then(function () {
  wzh_app.listen(wzh_PORT, function () {
    console.log('====================================');
    console.log('  仿「不背单词」后端已启动（王子涵 · 0807）');
    console.log('  服务地址： http://localhost:' + wzh_PORT);
    console.log('  健康检查： http://localhost:' + wzh_PORT + '/api/health');
    console.log('  接口前缀： http://localhost:' + wzh_PORT + '/api/bb');
    console.log('====================================');
  }).on('error', function (wzh_err) {
    console.error('端口监听失败：' + wzh_err.message);
    process.exit(1);
  });
}).catch(function (wzh_err) {
  console.error('数据库初始化失败：' + wzh_err.message);
  process.exit(1);
});
