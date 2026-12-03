/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_bbStudyController 学习与复习控制器
 * 功能简介：提供今日学习队列、答题推进（简化 SM-2 算法）与词书学习进度统计。
 */

const wzh_model = require('../models/wzh_bbModel');
const {
  wzh_ok,
  wzh_fail,
  wzh_mapWord,
  wzh_today,
  wzh_addDays,
  wzh_todayStats
} = require('./wzh_bbCommon');

// 每日新词目标与单次队列上限
var wzh_NEW_TARGET = 10;
var wzh_QUEUE_MAX = 20;
// 简化 SM-2 间隔表：索引为 stage（0-6）
var wzh_INTERVALS = [1, 2, 4, 7, 15, 30, 60];

/**
 * 功能名称：wzh_todayQueue
 * 功能简介：GET /api/bb/study/today。先取到期复习词（due_date<=今天），
 *           再用未学新词补足 20 条；每条附带 isNew 与 progress:{stage,status}。
 */
async function wzh_todayQueue(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;
  var wzh_stats = await wzh_todayStats(wzh_userId);

  var wzh_reviewRows = await wzh_model.wzh_listDueReviews(wzh_userId, wzh_QUEUE_MAX);

  var wzh_remain = wzh_QUEUE_MAX - wzh_reviewRows.length;
  var wzh_newRows = [];
  if (wzh_remain > 0) {
    wzh_newRows = await wzh_model.wzh_listUnlearned(wzh_userId, wzh_remain);
  }

  var wzh_queue = wzh_reviewRows.map(function (wzh_row) {
    var wzh_item = wzh_mapWord(wzh_row);
    wzh_item.isNew = false;
    wzh_item.progress = {
      stage: Number(wzh_row.wzh_stage || 0),
      status: wzh_row.wzh_status,
      intervalDays: Number(wzh_row.wzh_interval || 0),
      dueDate: wzh_row.wzh_due
    };
    return wzh_item;
  });

  wzh_newRows.forEach(function (wzh_row) {
    var wzh_item = wzh_mapWord(wzh_row);
    wzh_item.isNew = true;
    wzh_item.progress = { stage: 0, status: 'new', intervalDays: 0, dueDate: null };
    wzh_queue.push(wzh_item);
  });

  return wzh_ok(wzh_res, {
    newTarget: wzh_NEW_TARGET,
    newDone: wzh_stats.newDone,
    reviewDue: wzh_stats.reviewDue,
    learnedTotal: wzh_stats.learnedTotal,
    queue: wzh_queue
  });
}

/**
 * 功能名称：wzh_answer
 * 功能简介：POST /api/bb/study/answer。按 known 推进阶段：
 *           认识则 stage+1、间隔取 [1,2,4,7,15,30,60][stage]、stage>=5 记为 mastered；
 *           不认识则 stage-1（最低 0）、间隔 1 天、记为 learning、明天到期。
 *           返回最新 progress 与今日统计。
 */
async function wzh_answer(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;
  var wzh_body = wzh_req.body || {};
  var wzh_wordId = String(wzh_body.wordId || '').trim();
  var wzh_known = wzh_body.known === true || wzh_body.known === 'true';

  if (!wzh_wordId) {
    return wzh_fail(wzh_res, '缺少 wordId');
  }

  var wzh_wordRows = await wzh_model.wzh_findWordById(wzh_wordId);
  if (!wzh_wordRows.length) {
    return wzh_fail(wzh_res, '单词不存在：' + wzh_wordId);
  }

  var wzh_progressRows = await wzh_model.wzh_getProgress(wzh_userId, wzh_wordId);
  var wzh_oldStage = wzh_progressRows.length ? Number(wzh_progressRows[0].stage) : 0;

  var wzh_stage;
  var wzh_interval;
  var wzh_status;
  var wzh_due;
  var wzh_correctInc;
  var wzh_wrongInc;

  if (wzh_known) {
    wzh_stage = Math.min(6, wzh_oldStage + 1);
    wzh_interval = wzh_INTERVALS[wzh_stage];
    wzh_status = wzh_stage >= 5 ? 'mastered' : 'review';
    wzh_due = wzh_addDays(wzh_today(), wzh_interval);
    wzh_correctInc = 1;
    wzh_wrongInc = 0;
  } else {
    wzh_stage = Math.max(0, wzh_oldStage - 1);
    wzh_interval = 1;
    wzh_status = 'learning';
    wzh_due = wzh_addDays(wzh_today(), 1);
    wzh_correctInc = 0;
    wzh_wrongInc = 1;
  }

  // 有进度则更新，无进度则插入；correct_count/wrong_count 采用累加
  await wzh_model.wzh_saveProgress(wzh_userId, wzh_wordId, {
    stage: wzh_stage,
    intervalDays: wzh_interval,
    dueDate: wzh_due,
    status: wzh_status,
    correctInc: wzh_correctInc,
    wrongInc: wzh_wrongInc,
    lastResult: wzh_known ? 'known' : 'unknown'
  });

  var wzh_stats = await wzh_todayStats(wzh_userId);

  return wzh_ok(wzh_res, {
    progress: {
      stage: wzh_stage,
      intervalDays: wzh_interval,
      dueDate: wzh_due,
      status: wzh_status
    },
    today: {
      newDone: wzh_stats.newDone,
      reviewDue: wzh_stats.reviewDue
    }
  });
}

/**
 * 功能名称：wzh_progress
 * 功能简介：GET /api/bb/study/progress?book_id=。统计某用户（可按词书过滤）的
 *           总词数、已学数、已掌握数与学习中数量。
 */
async function wzh_progress(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;
  var wzh_bookId = String(wzh_req.query.book_id || '').trim();
  var wzh_stats = await wzh_model.wzh_progressStats(wzh_userId, wzh_bookId);

  return wzh_ok(wzh_res, {
    total: wzh_stats.total,
    learned: wzh_stats.learned,
    mastered: wzh_stats.mastered,
    learning: Math.max(0, wzh_stats.learned - wzh_stats.mastered)
  });
}

module.exports = {
  wzh_todayQueue: wzh_todayQueue,
  wzh_answer: wzh_answer,
  wzh_progress: wzh_progress
};
