/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_progress 学习进度与词汇记忆路由
 * 功能简介：定义 /api/wb 下「学习进度与词汇记忆」的 20 条接口，整组先经过
 *           wzh_requireAuth 鉴权，再分发到 wzh_progressController 的对应函数。
 */

const wzh_express = require('express');
const wzh_progressCtrl = require('../controllers/wzh_progressController');
const { wzh_requireAuth } = require('../config/wzh_auth');

var wzh_progressRouter = wzh_express.Router();

// 本组接口全部需要登录，统一在路由层挂载鉴权中间件
wzh_progressRouter.use(wzh_requireAuth);

// 状态快照：一次拉取全部学习进度与词汇记忆数据
wzh_progressRouter.get('/state', wzh_progressCtrl.wzh_state);

// 学习计划 / 记忆记录 / 每日统计
wzh_progressRouter.put('/study/plan', wzh_progressCtrl.wzh_savePlan);
wzh_progressRouter.post('/study/record', wzh_progressCtrl.wzh_saveRecord);
wzh_progressRouter.delete('/study/record/:wordId', wzh_progressCtrl.wzh_removeRecord);
wzh_progressRouter.post('/study/day', wzh_progressCtrl.wzh_saveDay);

// 学习设置 / 学习偏好
wzh_progressRouter.put('/study/settings', wzh_progressCtrl.wzh_saveSettings);
wzh_progressRouter.put('/study/prefs', wzh_progressCtrl.wzh_savePrefs);

// 打卡
wzh_progressRouter.post('/checkin', wzh_progressCtrl.wzh_checkin);

// 生词本
wzh_progressRouter.post('/wordbook', wzh_progressCtrl.wzh_addWordbook);
wzh_progressRouter.delete('/wordbook/:wordId', wzh_progressCtrl.wzh_removeWordbook);

// 已掌握标记
wzh_progressRouter.post('/mastered/toggle', wzh_progressCtrl.wzh_toggleMastered);

// 单词笔记
wzh_progressRouter.put('/notes', wzh_progressCtrl.wzh_saveNote);
wzh_progressRouter.delete('/notes/:wordId', wzh_progressCtrl.wzh_removeNote);

// 自定义词书（:id 兼容 custom_1 与 1，:wordId 兼容 cw_1 与 1）
wzh_progressRouter.post('/custom-books', wzh_progressCtrl.wzh_createCustomBook);
wzh_progressRouter.delete('/custom-books/:id', wzh_progressCtrl.wzh_removeCustomBook);
wzh_progressRouter.post('/custom-books/:id/words', wzh_progressCtrl.wzh_addCustomWord);
wzh_progressRouter.delete('/custom-books/:id/words/:wordId', wzh_progressCtrl.wzh_removeCustomWord);

// 搜索历史
wzh_progressRouter.post('/history', wzh_progressCtrl.wzh_addHistory);
wzh_progressRouter.delete('/history', wzh_progressCtrl.wzh_clearHistory);

// 单词游戏最高分
wzh_progressRouter.post('/game/best', wzh_progressCtrl.wzh_saveGameBest);

module.exports = {
  wzh_progressRouter: wzh_progressRouter
};
