/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_bbMeController 我的/统计控制器
 * 功能简介：提供个人学习统计、打卡热力日历与每日一句接口。
 */

const wzh_model = require('../models/wzh_bbModel');
const {
  wzh_ok,
  wzh_fail,
  wzh_pad,
  wzh_today,
  wzh_checkinDates,
  wzh_streakInfo
} = require('./wzh_bbCommon');

/**
 * 功能名称：wzh_meStats
 * 功能简介：GET /api/bb/me/stats。汇总连续打卡、累计打卡、已学/已掌握、
 *           今日新学与复习、历史正确率、错题数与今日是否已打卡。
 */
async function wzh_meStats(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;
  var wzh_todayStr = wzh_today();

  // 今日新学/复习按进度表当天更新且答题次数区分，和打卡记录口径一致
  var wzh_todayRows = await wzh_model.wzh_checkinCounts(wzh_userId);
  var wzh_todayRow = wzh_todayRows[0] || {};
  var wzh_dates = await wzh_checkinDates(wzh_userId);
  var wzh_streak = wzh_streakInfo(wzh_dates);

  var wzh_progressRows = await wzh_model.wzh_answerTotals(wzh_userId);
  var wzh_progress = wzh_progressRows[0] || {};

  var wzh_wrongRows = await wzh_model.wzh_countWrong(wzh_userId);

  var wzh_correctTotal = Number(wzh_progress.correct_total || 0);
  var wzh_wrongTotal = Number(wzh_progress.wrong_total || 0);
  var wzh_answerTotal = wzh_correctTotal + wzh_wrongTotal;
  var wzh_accuracy = wzh_answerTotal ? Math.round((wzh_correctTotal / wzh_answerTotal) * 100) : 0;

  return wzh_ok(wzh_res, {
    streak: wzh_streak.streak,
    totalCheckin: wzh_dates.length,
    totalLearned: Number(wzh_progress.total_learned || 0),
    mastered: Number(wzh_progress.mastered || 0),
    todayNew: Number(wzh_todayRow.new_count || 0),
    todayReview: Number(wzh_todayRow.review_count || 0),
    accuracy: wzh_accuracy,
    wrongCount: Number((wzh_wrongRows[0] || {}).wrong_count || 0),
    checkedToday: wzh_dates.indexOf(wzh_todayStr) !== -1
  });
}

/**
 * 功能名称：wzh_calendar
 * 功能简介：GET /api/bb/me/calendar?month=2026-12。返回指定月份每天的打卡
 *           新学/复习数；无打卡的日期也补 0，方便前端直接绘制热力图。
 */
async function wzh_calendar(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;
  var wzh_month = String(wzh_req.query.month || '').trim();

  if (!/^\d{4}-\d{2}$/.test(wzh_month)) {
    var wzh_now = new Date();
    wzh_month = wzh_now.getFullYear() + '-' + wzh_pad(wzh_now.getMonth() + 1);
  }

  var wzh_year = Number(wzh_month.slice(0, 4));
  var wzh_monthNum = Number(wzh_month.slice(5, 7));
  if (!Number.isFinite(wzh_year) || !Number.isFinite(wzh_monthNum) || wzh_monthNum < 1 || wzh_monthNum > 12) {
    return wzh_fail(wzh_res, 'month 格式应为 YYYY-MM');
  }

  var wzh_dayCount = new Date(wzh_year, wzh_monthNum, 0).getDate();
  var wzh_firstDay = wzh_month + '-01';
  var wzh_lastDay = wzh_month + '-' + wzh_pad(wzh_dayCount);

  var wzh_rows = await wzh_model.wzh_listCheckinRange(wzh_userId, wzh_firstDay, wzh_lastDay);

  var wzh_map = {};
  wzh_rows.forEach(function (wzh_row) {
    wzh_map[String(wzh_row.checkin_date)] = {
      newCount: Number(wzh_row.new_count || 0),
      reviewCount: Number(wzh_row.review_count || 0)
    };
  });

  var wzh_days = [];
  for (var wzh_d = 1; wzh_d <= wzh_dayCount; wzh_d++) {
    var wzh_date = wzh_month + '-' + wzh_pad(wzh_d);
    var wzh_item = wzh_map[wzh_date] || { newCount: 0, reviewCount: 0 };
    wzh_days.push({
      date: wzh_date,
      newCount: wzh_item.newCount,
      reviewCount: wzh_item.reviewCount
    });
  }

  return wzh_ok(wzh_res, { month: wzh_month, days: wzh_days });
}

/**
 * 功能名称：wzh_dailySentence
 * 功能简介：GET /api/bb/daily/sentence。按今天是本年第几天对句子总数取模，
 *           保证同一天返回同一句、每天轮换。
 */
async function wzh_dailySentence(wzh_req, wzh_res) {
  var wzh_rows = await wzh_model.wzh_listSentences();
  if (!wzh_rows.length) {
    return wzh_ok(wzh_res, { sentence: null });
  }

  var wzh_now = new Date();
  var wzh_start = new Date(wzh_now.getFullYear(), 0, 0);
  var wzh_dayOfYear = Math.floor((wzh_now.getTime() - wzh_start.getTime()) / (24 * 60 * 60 * 1000));
  var wzh_index = wzh_dayOfYear % wzh_rows.length;
  var wzh_row = wzh_rows[wzh_index];

  return wzh_ok(wzh_res, {
    id: wzh_row.id,
    en: wzh_row.en,
    cn: wzh_row.cn,
    author: wzh_row.author,
    date: wzh_today()
  });
}

/**
 * 功能名称：wzh_sentenceList
 * 功能简介：GET /api/bb/daily/sentences。返回全部每日一句（含 id、英文、中文、作者），
 *           供「每日一句合集」页面展示与朗读。
 */
async function wzh_sentenceList(wzh_req, wzh_res) {
  var wzh_rows = await wzh_model.wzh_listSentences();

  return wzh_ok(wzh_res, {
    list: wzh_rows.map(function (wzh_row) {
      return {
        id: wzh_row.id,
        en: wzh_row.en,
        cn: wzh_row.cn,
        author: wzh_row.author,
        sort: Number(wzh_row.sort || 0)
      };
    })
  });
}

module.exports = {
  wzh_meStats: wzh_meStats,
  wzh_calendar: wzh_calendar,
  wzh_dailySentence: wzh_dailySentence,
  wzh_sentenceList: wzh_sentenceList
};
