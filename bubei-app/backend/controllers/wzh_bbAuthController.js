/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_bbAuthController 认证控制器
 * 功能简介：处理注册、登录、当前用户与退出登录；密码用 scrypt 加盐存储，
 *           登录成功写入 wzh_bb_token，返回 token 与公开用户信息。
 */

const wzh_model = require('../models/wzh_bbModel');
const {
  wzh_hashPassword,
  wzh_verifyPassword,
  wzh_generateToken,
  wzh_tokenExpireAt
} = require('../middleware/wzh_auth');
const { wzh_ok, wzh_fail } = require('./wzh_bbCommon');

// 头像底色候选：注册时按用户名散列取色，避免全站同一颜色
var wzh_avatarPalette = ['#3ddc97', '#f5c451', '#5b8dff', '#b47cff', '#4fd1c5', '#ff8a65'];

/**
 * 功能名称：wzh_pickAvatarColor
 * 功能简介：按用户名字符码求和取模，从调色板挑一个头像颜色，保证同名同色。
 */
function wzh_pickAvatarColor(wzh_username) {
  var wzh_sum = 0;
  var wzh_name = String(wzh_username || '');
  for (var wzh_i = 0; wzh_i < wzh_name.length; wzh_i++) {
    wzh_sum += wzh_name.charCodeAt(wzh_i);
  }
  return wzh_avatarPalette[wzh_sum % wzh_avatarPalette.length];
}

/**
 * 功能名称：wzh_publicUser
 * 功能简介：裁剪用户对象，只返回 id/username/nickname/avatarColor，
 *           绝不把 password_hash 暴露给前端。
 */
function wzh_publicUser(wzh_row) {
  return {
    id: wzh_row.id,
    username: wzh_row.username,
    nickname: wzh_row.nickname,
    avatarColor: wzh_row.avatar_color
  };
}

/**
 * 功能名称：wzh_register
 * 功能简介：POST /api/bb/auth/register。校验用户名与密码格式、查重后写入用户，
 *           随即签发 token；成功返回 {token,user}，失败返回中文提示。
 */
async function wzh_register(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_username = String(wzh_body.username || '').trim();
  var wzh_password = String(wzh_body.password || '');
  var wzh_nickname = String(wzh_body.nickname || '').trim();

  if (!/^[A-Za-z0-9_]{3,20}$/.test(wzh_username)) {
    return wzh_fail(wzh_res, '用户名需为 3-20 位字母、数字或下划线');
  }
  if (wzh_password.length < 6 || wzh_password.length > 32) {
    return wzh_fail(wzh_res, '密码长度需为 6-32 位');
  }
  if (wzh_nickname.length > 20) {
    return wzh_fail(wzh_res, '昵称不能超过 20 个字符');
  }
  if (!wzh_nickname) {
    wzh_nickname = wzh_username;
  }

  var wzh_exists = await wzh_model.wzh_findUserByUsername(wzh_username);
  if (wzh_exists.length) {
    return wzh_fail(wzh_res, '用户名已被注册');
  }

  var wzh_insert = await wzh_model.wzh_createUser(
    wzh_username,
    wzh_hashPassword(wzh_password),
    wzh_nickname,
    wzh_pickAvatarColor(wzh_username)
  );

  var wzh_userRows = await wzh_model.wzh_findUserById(wzh_insert.insertId);
  var wzh_user = wzh_userRows[0];

  var wzh_token = wzh_generateToken();
  await wzh_model.wzh_saveToken(wzh_token, wzh_user.id, wzh_tokenExpireAt());

  return wzh_ok(wzh_res, { token: wzh_token, user: wzh_publicUser(wzh_user) }, '注册成功');
}

/**
 * 功能名称：wzh_login
 * 功能简介：POST /api/bb/auth/login。按用户名查用户并校验 scrypt 密码，
 *           成功时清理该用户过期 token 并签发新 token，返回 {token,user}。
 */
async function wzh_login(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_username = String(wzh_body.username || '').trim();
  var wzh_password = String(wzh_body.password || '');

  if (!wzh_username || !wzh_password) {
    return wzh_fail(wzh_res, '请输入用户名和密码');
  }

  var wzh_rows = await wzh_model.wzh_findUserByUsername(wzh_username);
  var wzh_user = wzh_rows[0];
  if (!wzh_user || !wzh_verifyPassword(wzh_password, wzh_user.password_hash)) {
    return wzh_fail(wzh_res, '用户名或密码错误', 401, 401);
  }

  // 顺手清理该用户已过期的令牌，避免表无限增长
  await wzh_model.wzh_deleteExpiredTokens(wzh_user.id);

  var wzh_token = wzh_generateToken();
  await wzh_model.wzh_saveToken(wzh_token, wzh_user.id, wzh_tokenExpireAt());

  return wzh_ok(wzh_res, { token: wzh_token, user: wzh_publicUser(wzh_user) }, '登录成功');
}

/**
 * 功能名称：wzh_me
 * 功能简介：GET /api/bb/auth/me。鉴权中间件已把用户挂到 req.wzh_user，
 *           这里只返回 {user:{id,username,nickname}}。
 */
async function wzh_me(wzh_req, wzh_res) {
  var wzh_user = wzh_req.wzh_user;
  return wzh_ok(wzh_res, {
    user: {
      id: wzh_user.id,
      username: wzh_user.username,
      nickname: wzh_user.nickname
    }
  });
}

/**
 * 功能名称：wzh_logout
 * 功能简介：POST /api/bb/auth/logout。删除当前 token 记录，使令牌立即失效。
 */
async function wzh_logout(wzh_req, wzh_res) {
  await wzh_model.wzh_deleteToken(wzh_req.wzh_token);
  return wzh_ok(wzh_res, { logout: true }, '已退出登录');
}

module.exports = {
  wzh_register: wzh_register,
  wzh_login: wzh_login,
  wzh_me: wzh_me,
  wzh_logout: wzh_logout
};
