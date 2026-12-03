/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_auth 鉴权工具与中间件
 * 功能简介：提供 scrypt 加盐密码哈希/校验、HMAC 令牌生成、过期时间计算，
 *           以及 wzh_requireAuth 中间件；token 记录存于 wzh_bb_token 表。
 */

const wzh_crypto = require('crypto');
const wzh_model = require('../models/wzh_bbModel');

// 令牌有效期：默认 7 天，可在 .env 中用 TOKEN_TTL_DAYS 覆盖
var wzh_ttlDays = Number(process.env.TOKEN_TTL_DAYS || 7);
if (!Number.isFinite(wzh_ttlDays) || wzh_ttlDays <= 0) {
  wzh_ttlDays = 7;
}

// 令牌签名密钥：从 .env 读取，缺失时使用仅限本地开发的兜底值
var wzh_tokenSecret = process.env.TOKEN_SECRET || 'wzh_bubei_local_dev_secret';

/**
 * 功能名称：wzh_hashPassword
 * 功能简介：生成 16 字节随机盐，用 scryptSync 计算 64 字节哈希，
 *           返回「盐:哈希」十六进制字符串，写入 wzh_bb_user.password_hash。
 */
function wzh_hashPassword(wzh_password) {
  var wzh_salt = wzh_crypto.randomBytes(16).toString('hex');
  var wzh_hash = wzh_crypto.scryptSync(String(wzh_password), wzh_salt, 64).toString('hex');
  return wzh_salt + ':' + wzh_hash;
}

/**
 * 功能名称：wzh_verifyPassword
 * 功能简介：从存储值中拆出盐重新计算哈希，用 timingSafeEqual 定长比较；
 *           格式不合法或密码不匹配时返回 false。
 */
function wzh_verifyPassword(wzh_password, wzh_stored) {
  if (typeof wzh_stored !== 'string' || wzh_stored.indexOf(':') === -1) {
    return false;
  }
  var wzh_parts = wzh_stored.split(':');
  try {
    var wzh_actual = wzh_crypto.scryptSync(String(wzh_password), wzh_parts[0], 64).toString('hex');
    var wzh_a = Buffer.from(wzh_actual, 'hex');
    var wzh_b = Buffer.from(wzh_parts[1], 'hex');
    return wzh_a.length === wzh_b.length && wzh_crypto.timingSafeEqual(wzh_a, wzh_b);
  } catch (wzh_err) {
    return false;
  }
}

/**
 * 功能名称：wzh_generateToken
 * 功能简介：生成 32 字节随机数，用 TOKEN_SECRET 做 HMAC-SHA256 后转成
 *           64 位十六进制字符串，作为登录令牌；不直接暴露原始随机数。
 */
function wzh_generateToken() {
  var wzh_random = wzh_crypto.randomBytes(32);
  return wzh_crypto.createHmac('sha256', wzh_tokenSecret).update(wzh_random).digest('hex');
}

/**
 * 功能名称：wzh_tokenExpireAt
 * 功能简介：返回 N 天后的「YYYY-MM-DD HH:mm:ss」字符串，供 wzh_bb_token.expire_at 使用。
 */
function wzh_tokenExpireAt() {
  var wzh_date = new Date(Date.now() + wzh_ttlDays * 24 * 60 * 60 * 1000);
  function wzh_pad(wzh_n) {
    return wzh_n < 10 ? '0' + wzh_n : String(wzh_n);
  }
  return wzh_date.getFullYear() + '-' + wzh_pad(wzh_date.getMonth() + 1) + '-' + wzh_pad(wzh_date.getDate()) +
    ' ' + wzh_pad(wzh_date.getHours()) + ':' + wzh_pad(wzh_date.getMinutes()) + ':' + wzh_pad(wzh_date.getSeconds());
}

/**
 * 功能名称：wzh_parseToken
 * 功能简介：从 Authorization: Bearer <token> 中取令牌，兼容 X-Token 请求头；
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
 * 功能简介：鉴权中间件。按 token 联查用户并校验过期时间；
 *           通过时把用户挂到 req.wzh_user、令牌挂到 req.wzh_token；
 *           缺失/无效/过期统一返回 HTTP 401 且 body.code=401（过期记录顺手删除）。
 */
async function wzh_requireAuth(wzh_req, wzh_res, wzh_next) {
  var wzh_token = wzh_parseToken(wzh_req);
  if (!wzh_token) {
    return wzh_res.status(401).json({ code: 401, msg: '登录已过期，请重新登录', data: null });
  }

  try {
    var wzh_rows = await wzh_model.wzh_findTokenUser(wzh_token);
    var wzh_row = wzh_rows[0];
    if (!wzh_row) {
      return wzh_res.status(401).json({ code: 401, msg: '登录已过期，请重新登录', data: null });
    }

    var wzh_expireTime = new Date(String(wzh_row.expire_at).replace(' ', 'T')).getTime();
    if (!Number.isFinite(wzh_expireTime) || wzh_expireTime <= Date.now()) {
      await wzh_model.wzh_deleteToken(wzh_token);
      return wzh_res.status(401).json({ code: 401, msg: '登录已过期，请重新登录', data: null });
    }

    wzh_req.wzh_user = {
      id: wzh_row.id,
      username: wzh_row.username,
      nickname: wzh_row.nickname,
      avatarColor: wzh_row.avatar_color
    };
    wzh_req.wzh_token = wzh_token;
    wzh_next();
  } catch (wzh_err) {
    wzh_res.status(500).json({ code: 500, msg: '登录校验失败：' + wzh_err.message, data: null });
  }
}

module.exports = {
  wzh_hashPassword: wzh_hashPassword,
  wzh_verifyPassword: wzh_verifyPassword,
  wzh_generateToken: wzh_generateToken,
  wzh_tokenExpireAt: wzh_tokenExpireAt,
  wzh_parseToken: wzh_parseToken,
  wzh_requireAuth: wzh_requireAuth
};
