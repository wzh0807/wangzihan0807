/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_bbCommon 接口公共工具
 * 功能简介：统一响应格式 {code,msg,data}、日期计算、JSON 字段解析、
 *           单词行转换、今日学习统计与连续打卡计算，供各控制器复用。
 */

const wzh_model = require('../models/wzh_bbModel');

/**
 * 功能名称：wzh_ok
 * 功能简介：输出成功响应，code=0；data 默认为 null，msg 默认为 ok。
 */
function wzh_ok(wzh_res, wzh_data, wzh_msg) {
  return wzh_res.json({ code: 0, msg: wzh_msg || 'ok', data: wzh_data === undefined ? null : wzh_data });
}

/**
 * 功能名称：wzh_fail
 * 功能简介：输出业务失败响应，code 默认 -1；默认 HTTP 200，便于前端统一读 body；
 *           需要返回 401/404 等状态时由调用方传入第 4 个参数 wzh_httpStatus。
 */
function wzh_fail(wzh_res, wzh_msg, wzh_code, wzh_httpStatus) {
  var wzh_body = { code: typeof wzh_code === 'number' ? wzh_code : -1, msg: wzh_msg, data: null };
  if (typeof wzh_httpStatus === 'number') {
    return wzh_res.status(wzh_httpStatus).json(wzh_body);
  }
  return wzh_res.json(wzh_body);
}

/**
 * 功能名称：wzh_wrap
 * 功能简介：包裹 async 控制器，把 Promise 异常转交给 Express 的 next，
 *           最终由 app.js 的错误中间件统一返回 JSON。
 */
function wzh_wrap(wzh_handler) {
  return function (wzh_req, wzh_res, wzh_next) {
    Promise.resolve(wzh_handler(wzh_req, wzh_res, wzh_next)).catch(wzh_next);
  };
}

/**
 * 功能名称：wzh_pad
 * 功能简介：数字补零成两位，供日期格式化使用。
 */
function wzh_pad(wzh_n) {
  return wzh_n < 10 ? '0' + wzh_n : String(wzh_n);
}

/**
 * 功能名称：wzh_dateStr
 * 功能简介：把 Date 转成本地时区的「YYYY-MM-DD」字符串。
 */
function wzh_dateStr(wzh_date) {
  return wzh_date.getFullYear() + '-' + wzh_pad(wzh_date.getMonth() + 1) + '-' + wzh_pad(wzh_date.getDate());
}

/**
 * 功能名称：wzh_today
 * 功能简介：返回服务器本地时区的今天日期字符串。
 */
function wzh_today() {
  return wzh_dateStr(new Date());
}

/**
 * 功能名称：wzh_addDays
 * 功能简介：在「YYYY-MM-DD」基础上加减天数，返回新的日期字符串；
 *           使用本地时间构造，避免时区偏移导致跨天。
 */
function wzh_addDays(wzh_day, wzh_days) {
  var wzh_parts = String(wzh_day).split('-');
  var wzh_date = new Date(Number(wzh_parts[0]), Number(wzh_parts[1]) - 1, Number(wzh_parts[2]));
  wzh_date.setDate(wzh_date.getDate() + Number(wzh_days || 0));
  return wzh_dateStr(wzh_date);
}

/**
 * 功能名称：wzh_parseJson
 * 功能简介：MySQL JSON 字段可能以字符串返回，这里统一解析成 JS 值；
 *           解析失败或为空时返回 fallback（默认空数组）。
 */
function wzh_parseJson(wzh_value, wzh_fallback) {
  var wzh_default = wzh_fallback === undefined ? [] : wzh_fallback;
  if (wzh_value === null || wzh_value === undefined || wzh_value === '') {
    return wzh_default;
  }
  if (typeof wzh_value === 'object') {
    return wzh_value;
  }
  try {
    return JSON.parse(wzh_value);
  } catch (wzh_err) {
    return wzh_default;
  }
}

/**
 * 功能名称：wzh_mapWord
 * 功能简介：把 wzh_bb_word 数据行转成前端使用的驼峰对象，
 *           pos/derivatives/examples 解析为数组，字段名保持英文。
 */
function wzh_mapWord(wzh_row) {
  return {
    id: wzh_row.id,
    bookId: wzh_row.book_id,
    word: wzh_row.word,
    phoneticUk: wzh_row.phonetic_uk || '',
    phoneticUs: wzh_row.phonetic_us || '',
    pos: wzh_parseJson(wzh_row.pos, []),
    meaning: wzh_row.meaning || '',
    meaningShort: wzh_row.meaning_short || '',
    root: wzh_row.root || '',
    derivatives: wzh_parseJson(wzh_row.derivatives, []),
    examples: wzh_parseJson(wzh_row.examples, []),
    difficulty: Number(wzh_row.difficulty || 1)
  };
}

/**
 * 功能名称：wzh_todayStats
 * 功能简介：统计某用户今日新学数、待复习数、累计已学数与已掌握数（委托模型层查询），
 *           统一转成数字返回。
 */
async function wzh_todayStats(wzh_userId) {
  var wzh_rows = await wzh_model.wzh_todayStats(wzh_userId);
  var wzh_row = wzh_rows[0] || {};
  return {
    newDone: Number(wzh_row.newDone || 0),
    reviewDue: Number(wzh_row.reviewDue || 0),
    learnedTotal: Number(wzh_row.learnedTotal || 0),
    masteredTotal: Number(wzh_row.masteredTotal || 0)
  };
}

/**
 * 功能名称：wzh_checkinDates
 * 功能简介：查询某用户的全部打卡日期，按日期升序返回字符串数组。
 */
async function wzh_checkinDates(wzh_userId) {
  var wzh_rows = await wzh_model.wzh_listCheckinDates(wzh_userId);
  return wzh_rows.map(function (wzh_row) {
    return String(wzh_row.checkin_date);
  });
}

/**
 * 功能名称：wzh_streakInfo
 * 功能简介：根据打卡日期计算连续天数与连续区间。
 *           今天已打卡则从今天往前数；今天未打卡但昨天打过，则从昨天往前数；
 *           返回 {streak, days}，days 为这段连续区间的日期（升序）。
 */
function wzh_streakInfo(wzh_dates) {
  var wzh_set = {};
  wzh_dates.forEach(function (wzh_day) {
    wzh_set[wzh_day] = true;
  });

  var wzh_todayStr = wzh_today();
  var wzh_cursor = wzh_set[wzh_todayStr] ? wzh_todayStr : wzh_addDays(wzh_todayStr, -1);
  var wzh_days = [];

  while (wzh_set[wzh_cursor]) {
    wzh_days.push(wzh_cursor);
    wzh_cursor = wzh_addDays(wzh_cursor, -1);
  }

  wzh_days.reverse();
  return { streak: wzh_days.length, days: wzh_days };
}

module.exports = {
  wzh_ok: wzh_ok,
  wzh_fail: wzh_fail,
  wzh_wrap: wzh_wrap,
  wzh_pad: wzh_pad,
  wzh_dateStr: wzh_dateStr,
  wzh_today: wzh_today,
  wzh_addDays: wzh_addDays,
  wzh_parseJson: wzh_parseJson,
  wzh_mapWord: wzh_mapWord,
  wzh_todayStats: wzh_todayStats,
  wzh_checkinDates: wzh_checkinDates,
  wzh_streakInfo: wzh_streakInfo
};
