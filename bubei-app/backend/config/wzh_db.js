/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_db 数据库连接模块
 * 功能简介：读取 backend/.env 中的 MySQL 凭据，先用临时连接确保 wzh_bubei 库存在，
 *           再创建 mysql2 连接池；对外提供 wzh_query（参数化查询）与 wzh_ready（初始化 Promise）。
 */

const wzh_path = require('path');
const wzh_mysql = require('mysql2/promise');

// 固定读取 backend/.env，避免从仓库其他目录启动时读不到配置
require('dotenv').config({ path: wzh_path.join(__dirname, '..', '.env') });

var wzh_dbName = process.env.DB_NAME || 'wzh_bubei';

// 不带 database 的基础配置：用于首次建库
var wzh_baseConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  charset: 'utf8mb4',
  dateStrings: true
};

// 业务连接池：懒连接，第一次 query 时才真正建连
var wzh_pool = wzh_mysql.createPool(Object.assign({}, wzh_baseConfig, {
  database: wzh_dbName,
  waitForConnections: true,
  connectionLimit: 8,
  queueLimit: 0
}));

/**
 * 功能名称：wzh_ensureDatabase
 * 功能简介：用不带库名的临时连接执行 CREATE DATABASE IF NOT EXISTS，
 *           保证新机器上首次启动也能自动建库；完成后立即关闭临时连接。
 */
async function wzh_ensureDatabase() {
  var wzh_conn = await wzh_mysql.createConnection(wzh_baseConfig);
  try {
    await wzh_conn.query(
      'CREATE DATABASE IF NOT EXISTS `' + wzh_dbName + '` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
    );
  } finally {
    await wzh_conn.end();
  }
}

// 初始化 Promise：所有查询在执行前都会等待它完成
var wzh_ready = wzh_ensureDatabase();

/**
 * 功能名称：wzh_query
 * 功能简介：等待建库完成后执行一条参数化 SQL，返回结果行；
 *           使用占位符 ? 传参，杜绝字符串拼接导致的 SQL 注入。
 */
async function wzh_query(wzh_sql, wzh_params) {
  await wzh_ready;
  var wzh_result = await wzh_pool.query(wzh_sql, wzh_params || []);
  return wzh_result[0];
}

module.exports = {
  wzh_query: wzh_query,
  wzh_ready: wzh_ready,
  wzh_dbName: wzh_dbName
};
