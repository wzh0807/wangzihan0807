/**
 * 作者：王子涵
 * 建立时间：2026-12-07
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：管理员鉴权中间件
 * 功能简介：在 wzh_requireAuth 通过后进一步校验用户名是否为管理员
 *           （默认 admin，可用 .env 的 ADMIN_USER 覆盖）；非管理员返回 403。
 */

const { wzh_requireAuth } = require('./wzh_auth');

var wzh_adminUser = process.env.ADMIN_USER || 'admin';

/**
 * 功能名称：wzh_requireAdmin
 * 功能简介：先执行登录校验，通过后比对 req.wzh_user.username 与管理员用户名，
 *           一致则放行，否则返回 403；未登录时由 wzh_requireAuth 返回 401。
 */
function wzh_requireAdmin(wzh_req, wzh_res, wzh_next) {
  wzh_requireAuth(wzh_req, wzh_res, function () {
    if (wzh_req.wzh_user && wzh_req.wzh_user.username === wzh_adminUser) {
      return wzh_next();
    }
    wzh_res.status(403).json({ code: 403, msg: '需要管理员权限', data: null });
  });
}

module.exports = { wzh_requireAdmin: wzh_requireAdmin };
