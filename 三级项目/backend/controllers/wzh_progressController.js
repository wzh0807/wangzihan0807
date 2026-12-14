/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_progressController 学习进度与词汇记忆控制器
 * 功能简介：处理 /api/wb 下需要登录的学习进度接口（状态快照、学习计划、记忆记录、
 *           每日统计、设置/偏好、打卡、生词本、已掌握、笔记、自定义词书、搜索历史、
 *           游戏最高分）；每个函数只做参数校验与响应封装，SQL 全部在 wzh_progressModel。
 *           校验失败返回 code=400，异常返回 code=500，成功返回 code=0。
 */

const wzh_model = require('../models/wzh_progressModel');

/* ------------------------------ 校验与响应工具 ------------------------------ */

/**
 * 功能名称：wzh_ok
 * 功能简介：统一成功响应：写入 { code: 0, msg, data } 并结束请求。
 */
function wzh_ok(wzh_res, wzh_data, wzh_msg) {
  return wzh_res.json({ code: 0, msg: wzh_msg || 'ok', data: wzh_data });
}

/**
 * 功能名称：wzh_bad
 * 功能简介：统一参数错误响应：写入 { code: 400, msg, data: null } 并结束请求。
 */
function wzh_bad(wzh_res, wzh_msg) {
  return wzh_res.json({ code: 400, msg: wzh_msg, data: null });
}

/**
 * 功能名称：wzh_fail
 * 功能简介：统一异常响应：把数据库异常包装成 { code: 500, msg, data: null }，
 *           msg 带上动作名称便于定位。
 */
function wzh_fail(wzh_res, wzh_action, wzh_err) {
  return wzh_res.json({ code: 500, msg: wzh_action + '失败：' + wzh_err.message, data: null });
}

/**
 * 功能名称：wzh_text
 * 功能简介：把任意值转成去掉首尾空白的字符串，并按 max 截断，避免超出字段长度。
 */
function wzh_text(wzh_value, wzh_max) {
  var wzh_str = String(wzh_value === undefined || wzh_value === null ? '' : wzh_value).trim();
  return wzh_str.slice(0, wzh_max);
}

/**
 * 功能名称：wzh_isDay
 * 功能简介：判断值是否为合法的 YYYY-MM-DD 日期字符串（同时校验月份与日期范围）。
 */
function wzh_isDay(wzh_value) {
  if (typeof wzh_value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(wzh_value)) {
    return false;
  }
  var wzh_date = new Date(wzh_value + 'T00:00:00');
  return !Number.isNaN(wzh_date.getTime()) && wzh_date.getDate() === Number(wzh_value.slice(8, 10));
}

/**
 * 功能名称：wzh_int
 * 功能简介：把值解析成 [min, max] 区间内的整数；不是整数或越界时返回 null，
 *           调用方据此返回参数错误（注意 0 是合法值，必须用 === null 判断）。
 */
function wzh_int(wzh_value, wzh_min, wzh_max) {
  var wzh_num = Number(wzh_value);
  if (!Number.isFinite(wzh_num) || Math.floor(wzh_num) !== wzh_num) {
    return null;
  }
  if (wzh_num < wzh_min || wzh_num > wzh_max) {
    return null;
  }
  return wzh_num;
}

/**
 * 功能名称：wzh_requestId
 * 功能简介：读取当前登录用户 id（由 wzh_requireAuth 挂载），统一转成数字。
 */
function wzh_requestId(wzh_req) {
  return Number(wzh_req.wzh_user && wzh_req.wzh_user.id);
}

/* ------------------------------ 状态快照 ------------------------------ */

/**
 * 功能名称：wzh_state
 * 功能简介：GET /api/wb/state，返回当前用户的学习进度与词汇记忆完整快照。
 */
async function wzh_state(wzh_req, wzh_res) {
  try {
    var wzh_stateData = await wzh_model.wzh_getState(wzh_requestId(wzh_req));
    wzh_ok(wzh_res, wzh_stateData);
  } catch (wzh_err) {
    wzh_fail(wzh_res, '学习进度读取', wzh_err);
  }
}

/* ------------------------------ 学习计划 / 记录 / 统计 ------------------------------ */

/**
 * 功能名称：wzh_savePlan
 * 功能简介：PUT /api/wb/study/plan，校验 bookId、newPerDay、reviewLimit 后整行保存计划，
 *           返回 { plan }。
 */
async function wzh_savePlan(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_bookId = wzh_text(wzh_body.bookId, 32);
  var wzh_newPerDay = wzh_int(wzh_body.newPerDay, 1, 255);
  var wzh_reviewLimit = wzh_int(wzh_body.reviewLimit, 0, 2000);

  if (!wzh_bookId) {
    return wzh_bad(wzh_res, '缺少词书 bookId');
  }
  if (wzh_newPerDay === null) {
    return wzh_bad(wzh_res, 'newPerDay 需为 1~255 的整数');
  }
  if (wzh_reviewLimit === null) {
    return wzh_bad(wzh_res, 'reviewLimit 需为 0~2000 的整数');
  }

  try {
    var wzh_plan = await wzh_model.wzh_savePlan(wzh_requestId(wzh_req), {
      bookId: wzh_bookId,
      newPerDay: wzh_newPerDay,
      reviewLimit: wzh_reviewLimit
    });
    wzh_ok(wzh_res, { plan: wzh_plan }, '学习计划已保存');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '学习计划保存', wzh_err);
  }
}

/**
 * 功能名称：wzh_saveRecord
 * 功能简介：POST /api/wb/study/record，校验 wordId 与 record 各字段后整行写入记忆记录，
 *           返回 { record }。
 */
async function wzh_saveRecord(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_wordId = wzh_text(wzh_body.wordId, 32);
  var wzh_source = wzh_body.record;

  if (!wzh_wordId) {
    return wzh_bad(wzh_res, '缺少单词 wordId');
  }
  if (!wzh_source || typeof wzh_source !== 'object') {
    return wzh_bad(wzh_res, '缺少记忆记录 record');
  }

  var wzh_stage = wzh_int(wzh_source.stage, 0, 255);
  var wzh_reviews = wzh_int(wzh_source.reviews, 0, 1000000);
  var wzh_lapses = wzh_int(wzh_source.lapses, 0, 1000000);
  if (wzh_stage === null) {
    return wzh_bad(wzh_res, 'record.stage 需为 0~255 的整数');
  }
  if (!wzh_isDay(wzh_source.due) || !wzh_isDay(wzh_source.firstAt) || !wzh_isDay(wzh_source.lastAt)) {
    return wzh_bad(wzh_res, 'record.due / firstAt / lastAt 需为 YYYY-MM-DD 日期');
  }
  if (wzh_reviews === null) {
    return wzh_bad(wzh_res, 'record.reviews 需为非负整数');
  }
  if (wzh_lapses === null) {
    return wzh_bad(wzh_res, 'record.lapses 需为非负整数');
  }

  try {
    var wzh_record = await wzh_model.wzh_saveRecord(wzh_requestId(wzh_req), {
      wordId: wzh_wordId,
      record: {
        stage: wzh_stage,
        due: wzh_source.due,
        firstAt: wzh_source.firstAt,
        lastAt: wzh_source.lastAt,
        reviews: wzh_reviews,
        lapses: wzh_lapses
      }
    });
    wzh_ok(wzh_res, { record: wzh_record }, '记忆记录已保存');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '记忆记录保存', wzh_err);
  }
}

/**
 * 功能名称：wzh_removeRecord
 * 功能简介：DELETE /api/wb/study/record/:wordId，删除一条记忆记录，
 *           供学习页撤销首次反馈使用；返回 { removed }。
 */
async function wzh_removeRecord(wzh_req, wzh_res) {
  var wzh_wordId = wzh_text(wzh_req.params.wordId, 32);
  if (!wzh_wordId) {
    return wzh_bad(wzh_res, '缺少单词 wordId');
  }

  try {
    var wzh_removed = await wzh_model.wzh_removeRecord(wzh_requestId(wzh_req), wzh_wordId);
    wzh_ok(wzh_res, { removed: wzh_removed }, '记忆记录已撤销');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '记忆记录撤销', wzh_err);
  }
}

/**
 * 功能名称：wzh_saveDay
 * 功能简介：POST /api/wb/study/day，校验日期与五个计数后整行写入每日统计，返回 { day }。
 */
async function wzh_saveDay(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_day = wzh_body.day;

  if (!wzh_day || typeof wzh_day !== 'object') {
    return wzh_bad(wzh_res, '缺少每日统计 day');
  }
  if (!wzh_isDay(wzh_day.date)) {
    return wzh_bad(wzh_res, 'day.date 需为 YYYY-MM-DD 日期');
  }

  var wzh_counts = {
    new: wzh_int(wzh_day.new, 0, 1000000),
    review: wzh_int(wzh_day.review, 0, 1000000),
    known: wzh_int(wzh_day.known, 0, 1000000),
    quizTotal: wzh_int(wzh_day.quizTotal, 0, 1000000),
    quizRight: wzh_int(wzh_day.quizRight, 0, 1000000)
  };
  var wzh_keys = ['new', 'review', 'known', 'quizTotal', 'quizRight'];
  for (var wzh_i = 0; wzh_i < wzh_keys.length; wzh_i += 1) {
    if (wzh_counts[wzh_keys[wzh_i]] === null) {
      return wzh_bad(wzh_res, 'day.' + wzh_keys[wzh_i] + ' 需为非负整数');
    }
  }

  try {
    var wzh_saved = await wzh_model.wzh_saveDay(wzh_requestId(wzh_req), {
      date: wzh_day.date,
      new: wzh_counts.new,
      review: wzh_counts.review,
      known: wzh_counts.known,
      quizTotal: wzh_counts.quizTotal,
      quizRight: wzh_counts.quizRight
    });
    wzh_ok(wzh_res, { day: wzh_saved }, '每日统计已保存');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '每日统计保存', wzh_err);
  }
}

/* ------------------------------ 设置 / 偏好 / 打卡 ------------------------------ */

/**
 * 功能名称：wzh_saveSettings
 * 功能简介：PUT /api/wb/study/settings，校验口音、语速、主题、提醒与每日新词数后
 *           整行保存设置，返回 { settings }。
 */
async function wzh_saveSettings(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_accent = wzh_body.accent;
  var wzh_theme = wzh_body.theme;
  var wzh_rate = Number(wzh_body.rate);
  var wzh_remindTime = wzh_text(wzh_body.remindTime, 5);
  var wzh_newPerDay = wzh_int(wzh_body.newPerDay, 1, 255);

  if (wzh_accent !== 'us' && wzh_accent !== 'uk') {
    return wzh_bad(wzh_res, 'accent 只能是 us 或 uk');
  }
  if (wzh_theme !== 'paper' && wzh_theme !== 'night') {
    return wzh_bad(wzh_res, 'theme 只能是 paper 或 night');
  }
  if (!Number.isFinite(wzh_rate) || wzh_rate < 0.5 || wzh_rate > 2) {
    return wzh_bad(wzh_res, 'rate 需为 0.5~2 的数字');
  }
  if (typeof wzh_body.remind !== 'boolean') {
    return wzh_bad(wzh_res, 'remind 需为布尔值');
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(wzh_remindTime)) {
    return wzh_bad(wzh_res, 'remindTime 需为 HH:mm 格式');
  }
  if (wzh_newPerDay === null) {
    return wzh_bad(wzh_res, 'newPerDay 需为 1~255 的整数');
  }

  try {
    var wzh_settings = await wzh_model.wzh_saveSettings(wzh_requestId(wzh_req), {
      accent: wzh_accent,
      rate: wzh_rate,
      theme: wzh_theme,
      remind: wzh_body.remind,
      remindTime: wzh_remindTime,
      newPerDay: wzh_newPerDay
    });
    wzh_ok(wzh_res, { settings: wzh_settings }, '学习设置已保存');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '学习设置保存', wzh_err);
  }
}

/**
 * 功能名称：wzh_savePrefs
 * 功能简介：PUT /api/wb/study/prefs，校验六个偏好开关后整行保存，返回 { prefs }。
 */
async function wzh_savePrefs(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_flags = ['autoSpeak', 'spellHint', 'listenType', 'splitMnemonic', 'confuse'];

  for (var wzh_i = 0; wzh_i < wzh_flags.length; wzh_i += 1) {
    if (typeof wzh_body[wzh_flags[wzh_i]] !== 'boolean') {
      return wzh_bad(wzh_res, wzh_flags[wzh_i] + ' 需为布尔值');
    }
  }

  var wzh_reviewLimit = wzh_int(wzh_body.reviewLimit, 1, 500);
  if (wzh_reviewLimit === null) {
    return wzh_bad(wzh_res, 'reviewLimit 需为 1~500 的整数');
  }

  try {
    var wzh_prefs = await wzh_model.wzh_savePrefs(wzh_requestId(wzh_req), {
      autoSpeak: wzh_body.autoSpeak,
      spellHint: wzh_body.spellHint,
      listenType: wzh_body.listenType,
      splitMnemonic: wzh_body.splitMnemonic,
      confuse: wzh_body.confuse,
      reviewLimit: wzh_reviewLimit
    });
    wzh_ok(wzh_res, { prefs: wzh_prefs }, '学习偏好已保存');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '学习偏好保存', wzh_err);
  }
}

/**
 * 功能名称：wzh_checkin
 * 功能简介：POST /api/wb/checkin，为指定日期打卡（同日重复打卡也返回成功），
 *           返回 { checkins } 完整打卡数组。
 */
async function wzh_checkin(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  if (!wzh_isDay(wzh_body.day)) {
    return wzh_bad(wzh_res, 'day 需为 YYYY-MM-DD 日期');
  }

  try {
    var wzh_checkins = await wzh_model.wzh_addCheckin(wzh_requestId(wzh_req), wzh_body.day);
    wzh_ok(wzh_res, { checkins: wzh_checkins }, '打卡成功');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '打卡', wzh_err);
  }
}

/* ------------------------------ 生词本 / 已掌握 / 笔记 ------------------------------ */

/**
 * 功能名称：wzh_addWordbook
 * 功能简介：POST /api/wb/wordbook，把单词加入生词本，返回完整生词本映射 { wordbook }。
 */
async function wzh_addWordbook(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_wordId = wzh_text(wzh_body.wordId, 32);
  var wzh_word = wzh_text(wzh_body.word, 64);

  if (!wzh_wordId) {
    return wzh_bad(wzh_res, '缺少单词 wordId');
  }
  if (!wzh_word) {
    return wzh_bad(wzh_res, '缺少单词原文 word');
  }

  try {
    var wzh_wordbook = await wzh_model.wzh_addWordbook(wzh_requestId(wzh_req), {
      wordId: wzh_wordId,
      word: wzh_word,
      meaning: wzh_text(wzh_body.meaning, 255)
    });
    wzh_ok(wzh_res, { wordbook: wzh_wordbook }, '已加入生词本');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '生词本写入', wzh_err);
  }
}

/**
 * 功能名称：wzh_removeWordbook
 * 功能简介：DELETE /api/wb/wordbook/:wordId，移出生词本，返回完整生词本映射 { wordbook }。
 */
async function wzh_removeWordbook(wzh_req, wzh_res) {
  var wzh_wordId = wzh_text(wzh_req.params.wordId, 32);
  if (!wzh_wordId) {
    return wzh_bad(wzh_res, '缺少单词 wordId');
  }

  try {
    var wzh_wordbook = await wzh_model.wzh_removeWordbook(wzh_requestId(wzh_req), wzh_wordId);
    wzh_ok(wzh_res, { wordbook: wzh_wordbook }, '已移出生词本');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '生词本移除', wzh_err);
  }
}

/**
 * 功能名称：wzh_toggleMastered
 * 功能简介：POST /api/wb/mastered/toggle，按 on 标记或取消已掌握，返回完整映射 { mastered }。
 */
async function wzh_toggleMastered(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_wordId = wzh_text(wzh_body.wordId, 32);

  if (!wzh_wordId) {
    return wzh_bad(wzh_res, '缺少单词 wordId');
  }
  if (typeof wzh_body.on !== 'boolean') {
    return wzh_bad(wzh_res, 'on 需为布尔值');
  }

  try {
    var wzh_mastered = await wzh_model.wzh_setMastered(wzh_requestId(wzh_req), wzh_wordId, wzh_body.on);
    wzh_ok(wzh_res, { mastered: wzh_mastered }, wzh_body.on ? '已标记掌握' : '已取消掌握');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '已掌握标记', wzh_err);
  }
}

/**
 * 功能名称：wzh_saveNote
 * 功能简介：PUT /api/wb/notes，保存单词笔记；text trim 后为空等价删除，返回 { notes }。
 */
async function wzh_saveNote(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_wordId = wzh_text(wzh_body.wordId, 32);

  if (!wzh_wordId) {
    return wzh_bad(wzh_res, '缺少单词 wordId');
  }
  if (typeof wzh_body.text !== 'string') {
    return wzh_bad(wzh_res, '笔记正文 text 需为字符串');
  }
  if (wzh_body.text.length > 5000) {
    return wzh_bad(wzh_res, '笔记正文不能超过 5000 字');
  }

  try {
    var wzh_notes = await wzh_model.wzh_saveNote(wzh_requestId(wzh_req), {
      wordId: wzh_wordId,
      word: wzh_text(wzh_body.word, 64),
      text: wzh_body.text
    });
    wzh_ok(wzh_res, { notes: wzh_notes }, '笔记已保存');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '笔记保存', wzh_err);
  }
}

/**
 * 功能名称：wzh_removeNote
 * 功能简介：DELETE /api/wb/notes/:wordId，删除单词笔记，返回完整笔记映射 { notes }。
 */
async function wzh_removeNote(wzh_req, wzh_res) {
  var wzh_wordId = wzh_text(wzh_req.params.wordId, 32);
  if (!wzh_wordId) {
    return wzh_bad(wzh_res, '缺少单词 wordId');
  }

  try {
    var wzh_notes = await wzh_model.wzh_removeNote(wzh_requestId(wzh_req), wzh_wordId);
    wzh_ok(wzh_res, { notes: wzh_notes }, '笔记已删除');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '笔记删除', wzh_err);
  }
}

/* ------------------------------ 自定义词书 ------------------------------ */

/**
 * 功能名称：wzh_createCustomBook
 * 功能简介：POST /api/wb/custom-books，按名称新建自定义词书，返回 { book }（含 words: []）。
 */
async function wzh_createCustomBook(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_name = wzh_text(wzh_body.name, 64);

  if (!wzh_name) {
    return wzh_bad(wzh_res, '缺少词书名称 name');
  }

  try {
    var wzh_book = await wzh_model.wzh_createBook(wzh_requestId(wzh_req), wzh_name);
    wzh_ok(wzh_res, { book: wzh_book }, '自定义词书已创建');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '自定义词书创建', wzh_err);
  }
}

/**
 * 功能名称：wzh_removeCustomBook
 * 功能简介：DELETE /api/wb/custom-books/:id，删除自定义词书（:id 兼容 custom_1 与 1），
 *           返回剩余词书数组 { books }。
 */
async function wzh_removeCustomBook(wzh_req, wzh_res) {
  var wzh_id = wzh_text(wzh_req.params.id, 32);
  if (!wzh_id) {
    return wzh_bad(wzh_res, '缺少词书 id');
  }

  try {
    var wzh_books = await wzh_model.wzh_removeBook(wzh_requestId(wzh_req), wzh_id);
    wzh_ok(wzh_res, { books: wzh_books }, '自定义词书已删除');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '自定义词书删除', wzh_err);
  }
}

/**
 * 功能名称：wzh_addCustomWord
 * 功能简介：POST /api/wb/custom-books/:id/words，向自定义词书添加单词；
 *           词书不存在或不属于当前用户时返回 400；成功返回 { book }。
 */
async function wzh_addCustomWord(wzh_req, wzh_res) {
  var wzh_id = wzh_text(wzh_req.params.id, 32);
  var wzh_body = wzh_req.body || {};
  var wzh_word = wzh_text(wzh_body.word, 64);

  if (!wzh_id) {
    return wzh_bad(wzh_res, '缺少词书 id');
  }
  if (!wzh_word) {
    return wzh_bad(wzh_res, '缺少单词 word');
  }

  try {
    var wzh_book = await wzh_model.wzh_addBookWord(wzh_requestId(wzh_req), wzh_id, {
      word: wzh_word,
      meaning: wzh_text(wzh_body.meaning, 255)
    });
    if (!wzh_book) {
      return wzh_bad(wzh_res, '自定义词书不存在：' + wzh_id);
    }
    wzh_ok(wzh_res, { book: wzh_book }, '单词已加入自定义词书');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '自定义词书单词写入', wzh_err);
  }
}

/**
 * 功能名称：wzh_removeCustomWord
 * 功能简介：DELETE /api/wb/custom-books/:id/words/:wordId，从自定义词书删除单词
 *           （两个 id 都兼容 custom_1 / cw_1 与纯数字），返回更新后的 { book }。
 */
async function wzh_removeCustomWord(wzh_req, wzh_res) {
  var wzh_id = wzh_text(wzh_req.params.id, 32);
  var wzh_wordId = wzh_text(wzh_req.params.wordId, 32);

  if (!wzh_id) {
    return wzh_bad(wzh_res, '缺少词书 id');
  }
  if (!wzh_wordId) {
    return wzh_bad(wzh_res, '缺少词书单词 id');
  }

  try {
    var wzh_book = await wzh_model.wzh_removeBookWord(wzh_requestId(wzh_req), wzh_id, wzh_wordId);
    if (!wzh_book) {
      return wzh_bad(wzh_res, '自定义词书不存在：' + wzh_id);
    }
    wzh_ok(wzh_res, { book: wzh_book }, '单词已从自定义词书移除');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '自定义词书单词删除', wzh_err);
  }
}

/* ------------------------------ 搜索历史 / 游戏最高分 ------------------------------ */

/**
 * 功能名称：wzh_addHistory
 * 功能简介：POST /api/wb/history，记录搜索关键词（重复关键词只刷新时间），
 *           只保留最近 8 条，返回 { history }。
 */
async function wzh_addHistory(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_keyword = wzh_text(wzh_body.keyword, 64);

  if (!wzh_keyword) {
    return wzh_bad(wzh_res, '缺少搜索关键词 keyword');
  }

  try {
    var wzh_history = await wzh_model.wzh_addHistory(wzh_requestId(wzh_req), wzh_keyword);
    wzh_ok(wzh_res, { history: wzh_history }, '搜索历史已记录');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '搜索历史写入', wzh_err);
  }
}

/**
 * 功能名称：wzh_clearHistory
 * 功能简介：DELETE /api/wb/history，清空搜索历史，固定返回 { history: [] }。
 */
async function wzh_clearHistory(wzh_req, wzh_res) {
  try {
    await wzh_model.wzh_clearHistory(wzh_requestId(wzh_req));
    wzh_ok(wzh_res, { history: [] }, '搜索历史已清空');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '搜索历史清空', wzh_err);
  }
}

/**
 * 功能名称：wzh_saveGameBest
 * 功能简介：POST /api/wb/game/best，提交单词游戏得分，只保留历史最高，返回 { best }。
 */
async function wzh_saveGameBest(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_score = wzh_int(wzh_body.score, 0, 1000000);

  if (wzh_score === null) {
    return wzh_bad(wzh_res, 'score 需为 0~1000000 的整数');
  }

  try {
    var wzh_best = await wzh_model.wzh_saveGameBest(wzh_requestId(wzh_req), wzh_score);
    wzh_ok(wzh_res, { best: wzh_best }, '最高分已更新');
  } catch (wzh_err) {
    wzh_fail(wzh_res, '游戏最高分保存', wzh_err);
  }
}

module.exports = {
  wzh_state: wzh_state,
  wzh_savePlan: wzh_savePlan,
  wzh_saveRecord: wzh_saveRecord,
  wzh_removeRecord: wzh_removeRecord,
  wzh_saveDay: wzh_saveDay,
  wzh_saveSettings: wzh_saveSettings,
  wzh_savePrefs: wzh_savePrefs,
  wzh_checkin: wzh_checkin,
  wzh_addWordbook: wzh_addWordbook,
  wzh_removeWordbook: wzh_removeWordbook,
  wzh_toggleMastered: wzh_toggleMastered,
  wzh_saveNote: wzh_saveNote,
  wzh_removeNote: wzh_removeNote,
  wzh_createCustomBook: wzh_createCustomBook,
  wzh_removeCustomBook: wzh_removeCustomBook,
  wzh_addCustomWord: wzh_addCustomWord,
  wzh_removeCustomWord: wzh_removeCustomWord,
  wzh_addHistory: wzh_addHistory,
  wzh_clearHistory: wzh_clearHistory,
  wzh_saveGameBest: wzh_saveGameBest
};
