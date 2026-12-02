/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_auth 鉴权工具与中间件
 * 功能简介：提供 scrypt 密码哈希/校验、token 生成、过期时间计算，
 *           以及 wzh_requireAuth / wzh_requireAdmin 两个 Express 中间件；
 *           token 与用户的查询统一交给 wzh_wbModel 处理。
 */

const wzh_crypto = require('crypto');
const { wzh_findTokenUser, wzh_deleteToken } = require('../models/wzh_wbModel');

// token 有效期：7 天（毫秒）
const wzh_TOKEN_TTL = 7 * 24 * 60 * 60 * 1000;

/**
 * 功能名称：wzh_hashPassword
 * 功能简介：生成 16 字节随机盐，用 scryptSync 计算 64 字节哈希，
 *           返回「salt:hash」十六进制字符串，供 wzh_wb_user.password_hash 存储。
 */
function wzh_hashPassword(wzh_password) {
  var wzh_salt = wzh_crypto.randomBytes(16).toString('hex');
  var wzh_hash = wzh_crypto.scryptSync(String(wzh_password), wzh_salt, 64).toString('hex');
  return wzh_salt + ':' + wzh_hash;
}

/**
 * 功能名称：wzh_verifyPassword
 * 功能简介：从「salt:hash」中取出盐重新计算哈希，用 timingSafeEqual 做定长比较；
 *           格式不合法或密码不匹配时返回 false。
 */
function wzh_verifyPassword(wzh_password, wzh_stored) {
  if (typeof wzh_stored !== 'string' || wzh_stored.indexOf(':') === -1) {
    return false;
  }
  var wzh_parts = wzh_stored.split(':');
  var wzh_salt = wzh_parts[0];
  var wzh_expected = wzh_parts[1];

  try {
    var wzh_actual = wzh_crypto.scryptSync(String(wzh_password), wzh_salt, 64).toString('hex');
    var wzh_a = Buffer.from(wzh_actual, 'hex');
    var wzh_b = Buffer.from(wzh_expected, 'hex');
    return wzh_a.length === wzh_b.length && wzh_crypto.timingSafeEqual(wzh_a, wzh_b);
  } catch (wzh_err) {
    return false;
  }
}

/**
 * 功能名称：wzh_generateToken
 * 功能简介：生成 32 字节随机数并转成 64 位十六进制字符串，作为登录令牌。
 */
function wzh_generateToken() {
  return wzh_crypto.randomBytes(32).toString('hex');
}

/**
 * 功能名称：wzh_formatDateTime
 * 功能简介：把 Date 格式化为 MySQL DATETIME 可接受的「YYYY-MM-DD HH:mm:ss」（本地时区）。
 */
function wzh_formatDateTime(wzh_date) {
  function wzh_pad(wzh_n) {
    return wzh_n < 10 ? '0' + wzh_n : String(wzh_n);
  }
  return wzh_date.getFullYear() + '-' + wzh_pad(wzh_date.getMonth() + 1) + '-' + wzh_pad(wzh_date.getDate()) +
    ' ' + wzh_pad(wzh_date.getHours()) + ':' + wzh_pad(wzh_date.getMinutes()) + ':' + wzh_pad(wzh_date.getSeconds());
}

/**
 * 功能名称：wzh_tokenExpiry
 * 功能简介：返回 7 天后的 DATETIME 字符串，供写入 wzh_wb_token.expires_at。
 */
function wzh_tokenExpiry() {
  return wzh_formatDateTime(new Date(Date.now() + wzh_TOKEN_TTL));
}

/**
 * 功能名称：wzh_parseToken
 * 功能简介：从请求头取 token：优先 Authorization: Bearer <token>，兼容 X-Token；
 *           都没有时返回空字符串。
 */
function wzh_parseToken(wzh_req) {
  var wzh_auth = wzh_req.headers.authorization || '';
  if (/^Bearer\s+/i.test(wzh_auth)) {
    return wzh_auth.replace(/^Bearer\s+/i, '').trim();
  }
  var wzh_xToken = wzh_req.headers['x-token'];
  return typeof wzh_xToken === 'string' ? wzh_xToken.trim() : '';
}

/**
 * 功能名称：wzh_requireAuth
 * 功能简介：鉴权中间件。校验 token 对应的用户是否存在、是否过期；
 *           通过时把用户挂到 req.wzh_user、token 挂到 req.wzh_token；
 *           缺失/无效/过期统一返回 code=401（过期 token 会顺手删除）。
 */
async function wzh_requireAuth(wzh_req, wzh_res, wzh_next) {
  var wzh_token = wzh_parseToken(wzh_req);
  if (!wzh_token) {
    return wzh_res.json({ code: 401, msg: '请先登录', data: null });
  }

  try {
    var wzh_row = await wzh_findTokenUser(wzh_token);
    if (!wzh_row) {
      return wzh_res.json({ code: 401, msg: '登录状态无效，请重新登录', data: null });
    }

    var wzh_expireTime = new Date(String(wzh_row.expires_at).replace(' ', 'T')).getTime();
    if (!Number.isFinite(wzh_expireTime) || wzh_expireTime <= Date.now()) {
      await wzh_deleteToken(wzh_token);
      return wzh_res.json({ code: 401, msg: '登录已过期，请重新登录', data: null });
    }

    wzh_req.wzh_user = {
      id: wzh_row.user_id,
      username: wzh_row.username,
      nickname: wzh_row.nickname,
      avatar: wzh_row.avatar,
      role: wzh_row.role,
      created_at: wzh_row.created_at
    };
    wzh_req.wzh_token = wzh_token;
    wzh_next();
  } catch (wzh_err) {
    wzh_res.json({ code: 401, msg: '登录校验失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_requireAdmin
 * 功能简介：在 wzh_requireAuth 基础上校验 role==='admin'；
 *           非管理员返回 code=401，前端据此跳转管理员登录页。
 */
function wzh_requireAdmin(wzh_req, wzh_res, wzh_next) {
  wzh_requireAuth(wzh_req, wzh_res, function () {
    if (!wzh_req.wzh_user || wzh_req.wzh_user.role !== 'admin') {
      return wzh_res.json({ code: 401, msg: '无管理员权限，请使用管理员账号登录', data: null });
    }
    wzh_next();
  });
}

module.exports = {
  wzh_hashPassword: wzh_hashPassword,
  wzh_verifyPassword: wzh_verifyPassword,
  wzh_generateToken: wzh_generateToken,
  wzh_tokenExpiry: wzh_tokenExpiry,
  wzh_parseToken: wzh_parseToken,
  wzh_requireAuth: wzh_requireAuth,
  wzh_requireAdmin: wzh_requireAdmin
};
