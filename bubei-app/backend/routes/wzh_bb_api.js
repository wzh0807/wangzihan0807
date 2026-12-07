/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_bb_api 路由
 * 功能简介：定义 /api/bb 下全部接口的路径与方法；除注册、登录外统一挂
 *           wzh_requireAuth 鉴权，控制器异常由 wzh_wrap 转交 500 中间件。
 */

const wzh_express = require('express');
const { wzh_requireAuth } = require('../middleware/wzh_auth');
const { wzh_wrap } = require('../controllers/wzh_bbCommon');
const wzh_authCtrl = require('../controllers/wzh_bbAuthController');
const wzh_studyCtrl = require('../controllers/wzh_bbStudyController');
const wzh_quizCtrl = require('../controllers/wzh_bbQuizController');
const wzh_bookCtrl = require('../controllers/wzh_bbBookController');
const wzh_meCtrl = require('../controllers/wzh_bbMeController');
const wzh_adminCtrl = require('../controllers/wzh_bbAdminController');
const wzh_aiCtrl = require('../controllers/wzh_bbAiController');
const { wzh_requireAdmin } = require('../middleware/wzh_adminAuth');

var wzh_router = wzh_express.Router();

/* ---------------- 认证（注册/登录公开） ---------------- */
wzh_router.post('/auth/register', wzh_wrap(wzh_authCtrl.wzh_register));
wzh_router.post('/auth/login', wzh_wrap(wzh_authCtrl.wzh_login));
wzh_router.get('/auth/me', wzh_requireAuth, wzh_wrap(wzh_authCtrl.wzh_me));
wzh_router.post('/auth/logout', wzh_requireAuth, wzh_wrap(wzh_authCtrl.wzh_logout));

/* ---------------- 学习与复习 ---------------- */
wzh_router.get('/study/today', wzh_requireAuth, wzh_wrap(wzh_studyCtrl.wzh_todayQueue));
wzh_router.post('/study/answer', wzh_requireAuth, wzh_wrap(wzh_studyCtrl.wzh_answer));
wzh_router.get('/study/progress', wzh_requireAuth, wzh_wrap(wzh_studyCtrl.wzh_progress));

/* ---------------- 测试与错题 ---------------- */
wzh_router.get('/quiz', wzh_requireAuth, wzh_wrap(wzh_quizCtrl.wzh_quiz));
wzh_router.post('/quiz/submit', wzh_requireAuth, wzh_wrap(wzh_quizCtrl.wzh_quizSubmit));
wzh_router.get('/wrong', wzh_requireAuth, wzh_wrap(wzh_quizCtrl.wzh_wrongList));
wzh_router.post('/wrong/:wordId', wzh_requireAuth, wzh_wrap(wzh_bookCtrl.wzh_wordWrongAdd));
wzh_router.delete('/wrong/:wordId', wzh_requireAuth, wzh_wrap(wzh_quizCtrl.wzh_wrongDelete));

/* ---------------- 单词详情 ---------------- */
wzh_router.get('/words/:id', wzh_requireAuth, wzh_wrap(wzh_bookCtrl.wzh_wordDetail));

/* ---------------- 词书与打卡 ---------------- */
wzh_router.get('/books', wzh_requireAuth, wzh_wrap(wzh_bookCtrl.wzh_bookList));
wzh_router.get('/books/:id', wzh_requireAuth, wzh_wrap(wzh_bookCtrl.wzh_bookDetail));
wzh_router.post('/checkin', wzh_requireAuth, wzh_wrap(wzh_bookCtrl.wzh_checkin));
wzh_router.get('/checkin/:date', wzh_requireAuth, wzh_wrap(wzh_bookCtrl.wzh_checkinDay));

/* ---------------- 我的与每日一句 ---------------- */
wzh_router.get('/me/stats', wzh_requireAuth, wzh_wrap(wzh_meCtrl.wzh_meStats));
wzh_router.get('/me/calendar', wzh_requireAuth, wzh_wrap(wzh_meCtrl.wzh_calendar));
wzh_router.get('/daily/sentence', wzh_requireAuth, wzh_wrap(wzh_meCtrl.wzh_dailySentence));
wzh_router.get('/daily/sentences', wzh_requireAuth, wzh_wrap(wzh_meCtrl.wzh_sentenceList));

/* ---------------- AI 单词讲解 ---------------- */
wzh_router.post('/ai/explain', wzh_requireAuth, wzh_wrap(wzh_aiCtrl.wzh_explain));

/* ---------------- 后台管理（需管理员） ---------------- */
wzh_router.get('/admin/stat/overview', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_dashboard));
wzh_router.get('/admin/books', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_adminBookList));
wzh_router.post('/admin/books', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_adminBookSave));
wzh_router.put('/admin/books/:id', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_adminBookSave));
wzh_router.delete('/admin/books/:id', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_adminBookDelete));
wzh_router.get('/admin/words', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_adminWordList));
wzh_router.post('/admin/words', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_adminWordSave));
wzh_router.put('/admin/words/:id', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_adminWordSave));
wzh_router.delete('/admin/words/:id', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_adminWordDelete));
wzh_router.get('/admin/users', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_adminUserList));
wzh_router.put('/admin/users/:id', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_adminUserSave));
wzh_router.delete('/admin/users/:id', wzh_requireAdmin, wzh_wrap(wzh_adminCtrl.wzh_adminUserDelete));

module.exports = wzh_router;
