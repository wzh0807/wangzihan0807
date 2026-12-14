/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_wb 背单词路由
 * 功能简介：定义 /api/wb（公开 + 登录）与 /api/admin/wb（管理员）两组路由，
 *           只做路径分发与鉴权挂载，业务逻辑在对应控制器中。
 */

const wzh_express = require('express');
const wzh_ctrl = require('../controllers/wzh_wbController');
const wzh_adminCtrl = require('../controllers/wzh_wbAdminController');
const wzh_vocabCtrl = require('../controllers/wzh_vocabController');
const { wzh_progressRouter } = require('./wzh_progress');
const { wzh_requireAuth, wzh_requireAdmin } = require('../config/wzh_auth');

/* ---------------- 前台 /api/wb ---------------- */
var wzh_wbPublicRouter = wzh_express.Router();

// 公开数据
wzh_wbPublicRouter.get('/categories', wzh_ctrl.wzh_categories);
wzh_wbPublicRouter.get('/books', wzh_ctrl.wzh_books);
wzh_wbPublicRouter.get('/words/list', wzh_ctrl.wzh_wordsList);
wzh_wbPublicRouter.get('/words/study', wzh_ctrl.wzh_studyWords);
wzh_wbPublicRouter.get('/words/detail', wzh_ctrl.wzh_wordDetail);
// 四选一答案选项：学习页/详情页点击「看答案」前拉取
wzh_wbPublicRouter.get('/words/quiz', wzh_ctrl.wzh_wordsQuiz);
wzh_wbPublicRouter.get('/words/search', wzh_ctrl.wzh_wordsSearch);
wzh_wbPublicRouter.get('/stats', wzh_ctrl.wzh_stats);
wzh_wbPublicRouter.post('/ai/explain', wzh_ctrl.wzh_aiExplain);

// 词汇扩充：公开只读查询（学习/练习模块也复用这两条）
wzh_wbPublicRouter.get('/vocab', wzh_vocabCtrl.wzh_vocabList);
wzh_wbPublicRouter.get('/vocab/:id', wzh_vocabCtrl.wzh_vocabDetail);

// 注册登录
wzh_wbPublicRouter.post('/auth/register', wzh_ctrl.wzh_register);
wzh_wbPublicRouter.post('/auth/login', wzh_ctrl.wzh_login);
wzh_wbPublicRouter.get('/auth/me', wzh_requireAuth, wzh_ctrl.wzh_me);
wzh_wbPublicRouter.post('/auth/logout', wzh_requireAuth, wzh_ctrl.wzh_logout);

// 收藏（需登录）
wzh_wbPublicRouter.post('/favorites/toggle', wzh_requireAuth, wzh_ctrl.wzh_favoriteToggle);
wzh_wbPublicRouter.get('/favorites', wzh_requireAuth, wzh_ctrl.wzh_favorites);

// 站内消息（需登录）：列表 + 单条已读 + 全部已读
wzh_wbPublicRouter.get('/messages', wzh_requireAuth, wzh_ctrl.wzh_messages);
wzh_wbPublicRouter.post('/messages/read-all', wzh_requireAuth, wzh_ctrl.wzh_readAllMessages);
wzh_wbPublicRouter.post('/messages/:id/read', wzh_requireAuth, wzh_ctrl.wzh_readMessage);

// 学习进度与词汇记忆（需登录）：state / study / checkin / wordbook / mastered / notes /
// custom-books / history / game，鉴权在 wzh_progress 路由内部统一挂载
wzh_wbPublicRouter.use(wzh_progressRouter);

/* ---------------- 后台 /api/admin/wb ---------------- */
var wzh_wbAdminRouter = wzh_express.Router();

// 后台整个分组都要求管理员身份
wzh_wbAdminRouter.use(wzh_requireAdmin);

// 单词管理
wzh_wbAdminRouter.post('/upload', wzh_adminCtrl.wzh_adminUploadImage);
wzh_wbAdminRouter.get('/words', wzh_adminCtrl.wzh_adminWords);
wzh_wbAdminRouter.post('/words', wzh_adminCtrl.wzh_adminCreateWord);
wzh_wbAdminRouter.put('/words/:id', wzh_adminCtrl.wzh_adminUpdateWord);
wzh_wbAdminRouter.delete('/words/:id', wzh_adminCtrl.wzh_adminDeleteWord);

// 词汇扩充管理：新增、修改、删除与批量导入（批量导入需先匹配 /vocab/import）
wzh_wbAdminRouter.post('/vocab/import', wzh_vocabCtrl.wzh_vocabImport);
wzh_wbAdminRouter.post('/vocab', wzh_vocabCtrl.wzh_vocabCreate);
wzh_wbAdminRouter.put('/vocab/:id', wzh_vocabCtrl.wzh_vocabUpdate);
wzh_wbAdminRouter.delete('/vocab/:id', wzh_vocabCtrl.wzh_vocabDelete);

// 词书管理
wzh_wbAdminRouter.get('/books', wzh_adminCtrl.wzh_adminBooks);
wzh_wbAdminRouter.post('/books', wzh_adminCtrl.wzh_adminCreateBook);
wzh_wbAdminRouter.put('/books/:id', wzh_adminCtrl.wzh_adminUpdateBook);
wzh_wbAdminRouter.delete('/books/:id', wzh_adminCtrl.wzh_adminDeleteBook);

// 用户管理
wzh_wbAdminRouter.get('/users', wzh_adminCtrl.wzh_adminUsers);
wzh_wbAdminRouter.post('/users', wzh_adminCtrl.wzh_adminCreateUser);
wzh_wbAdminRouter.put('/users/:id', wzh_adminCtrl.wzh_adminUpdateUser);
wzh_wbAdminRouter.delete('/users/:id', wzh_adminCtrl.wzh_adminDeleteUser);

// 分类下拉与统计概览
wzh_wbAdminRouter.get('/categories', wzh_adminCtrl.wzh_adminCategories);
wzh_wbAdminRouter.get('/stats/overview', wzh_adminCtrl.wzh_adminStatsOverview);

module.exports = {
  wzh_wbPublicRouter: wzh_wbPublicRouter,
  wzh_wbAdminRouter: wzh_wbAdminRouter
};
