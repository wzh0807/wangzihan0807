/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_bbBookController 词书与打卡控制器
 * 功能简介：返回词书墙数据、单本词书详情（含前 20 词），以及每日打卡（当天幂等）。
 */

const wzh_model = require('../models/wzh_bbModel');
const {
  wzh_ok,
  wzh_fail,
  wzh_parseJson,
  wzh_mapWord,
  wzh_dateStr,
  wzh_checkinDates,
  wzh_streakInfo
} = require('./wzh_bbCommon');

/**
 * 功能名称：wzh_bookList
 * 功能简介：GET /api/bb/books。返回全部词书及当前用户在各书中的已学/已掌握数；
 *           用相关子查询避免 GROUP BY 与 ONLY_FULL_GROUP_BY 冲突。
 */
async function wzh_bookList(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;
  var wzh_rows = await wzh_model.wzh_listBooks(wzh_userId);

  var wzh_list = wzh_rows.map(function (wzh_row) {
    return {
      id: wzh_row.id,
      name: wzh_row.name,
      level: wzh_row.level,
      tag: wzh_row.tag,
      description: wzh_row.description,
      totalWords: Number(wzh_row.total_words || 0),
      learned: Number(wzh_row.learned || 0),
      mastered: Number(wzh_row.mastered || 0),
      coverStart: wzh_row.cover_start,
      coverEnd: wzh_row.cover_end,
      sort: Number(wzh_row.sort || 0)
    };
  });

  return wzh_ok(wzh_res, { list: wzh_list });
}

/**
 * 功能名称：wzh_bookDetail
 * 功能简介：GET /api/bb/books/:id。返回词书基础信息、该用户学习统计，
 *           以及按 id 排序的前 20 个单词摘要。
 */
async function wzh_bookDetail(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;
  var wzh_bookId = String(wzh_req.params.id || '').trim();

  var wzh_bookRows = await wzh_model.wzh_findBook(wzh_bookId);
  if (!wzh_bookRows.length) {
    return wzh_res.status(404).json({ code: 404, msg: '词书不存在：' + wzh_bookId, data: null });
  }

  var wzh_book = wzh_bookRows[0];
  var wzh_statRows = await wzh_model.wzh_bookStats(wzh_userId, wzh_bookId);

  var wzh_wordRows = await wzh_model.wzh_listBookWords(wzh_bookId, 20);

  return wzh_ok(wzh_res, {
    book: {
      id: wzh_book.id,
      name: wzh_book.name,
      level: wzh_book.level,
      tag: wzh_book.tag,
      description: wzh_book.description,
      totalWords: Number(wzh_book.total_words || 0),
      coverStart: wzh_book.cover_start,
      coverEnd: wzh_book.cover_end,
      sort: Number(wzh_book.sort || 0),
      learned: Number((wzh_statRows[0] || {}).learned || 0),
      mastered: Number((wzh_statRows[0] || {}).mastered || 0)
    },
    words: wzh_wordRows.map(function (wzh_row) {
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
        difficulty: Number(wzh_row.difficulty || 1)
      };
    })
  });
}

/**
 * 功能名称：wzh_wordDetail
 * 功能简介：GET /api/bb/words/:id。返回单词完整信息、所属词书、当前用户学习进度、
 *           是否已在错题本，以及同一词书的 6 个相关单词；单词不存在返回 404。
 */
async function wzh_wordDetail(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;
  var wzh_wordId = String(wzh_req.params.id || '').trim();

  var wzh_wordRows = await wzh_model.wzh_findWordById(wzh_wordId);
  if (!wzh_wordRows.length) {
    return wzh_res.status(404).json({ code: 404, msg: '单词不存在：' + wzh_wordId, data: null });
  }

  var wzh_word = wzh_mapWord(wzh_wordRows[0]);
  var wzh_bookRows = await wzh_model.wzh_findBook(wzh_word.bookId);
  var wzh_book = wzh_bookRows[0] || null;

  var wzh_progressRows = await wzh_model.wzh_findProgressDetail(wzh_userId, wzh_wordId);
  var wzh_progressRow = wzh_progressRows[0] || null;
  var wzh_wrongRows = await wzh_model.wzh_findWrongOne(wzh_userId, wzh_wordId);
  var wzh_wrongRow = wzh_wrongRows[0] || null;

  var wzh_relatedRows = wzh_word.bookId
    ? await wzh_model.wzh_listBookWordsExclude(wzh_word.bookId, wzh_wordId, 6)
    : [];

  return wzh_ok(wzh_res, {
    word: wzh_word,
    book: wzh_book ? {
      id: wzh_book.id,
      name: wzh_book.name,
      level: wzh_book.level,
      tag: wzh_book.tag,
      coverStart: wzh_book.cover_start,
      coverEnd: wzh_book.cover_end
    } : null,
    progress: wzh_progressRow ? {
      stage: Number(wzh_progressRow.stage || 0),
      intervalDays: Number(wzh_progressRow.interval_days || 0),
      dueDate: wzh_progressRow.due_date ? wzh_dateStr(new Date(wzh_progressRow.due_date)) : '',
      status: wzh_progressRow.status || 'new',
      correctCount: Number(wzh_progressRow.correct_count || 0),
      wrongCount: Number(wzh_progressRow.wrong_count || 0),
      lastResult: wzh_progressRow.last_result || '',
      lastStudiedAt: wzh_progressRow.updated_at ? wzh_dateStr(new Date(wzh_progressRow.updated_at)) : ''
    } : null,
    wrong: {
      inWrong: !!wzh_wrongRow,
      wrongCount: Number((wzh_wrongRow || {}).wrong_count || 0),
      lastWrongAt: wzh_wrongRow && wzh_wrongRow.last_wrong_at
        ? String(wzh_wrongRow.last_wrong_at).slice(0, 19)
        : ''
    },
    related: wzh_relatedRows.map(function (wzh_row) {
      return {
        id: wzh_row.id,
        word: wzh_row.word,
        phonetic: wzh_row.phonetic_us || wzh_row.phonetic_uk || '',
        meaningShort: wzh_row.meaning_short || wzh_row.meaning || ''
      };
    })
  });
}

/**
 * 功能名称：wzh_wordWrongAdd
 * 功能简介：POST /api/bb/wrong/:wordId。把一个单词手动加入错题本（已存在则错误次数 +1），
 *           单词不存在返回 404；成功返回最新错误次数。
 */
async function wzh_wordWrongAdd(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;
  var wzh_wordId = String(wzh_req.params.wordId || '').trim();

  var wzh_wordRows = await wzh_model.wzh_findWordById(wzh_wordId);
  if (!wzh_wordRows.length) {
    return wzh_res.status(404).json({ code: 404, msg: '单词不存在：' + wzh_wordId, data: null });
  }

  await wzh_model.wzh_upsertWrong(wzh_userId, wzh_wordId);
  var wzh_wrongRows = await wzh_model.wzh_findWrongOne(wzh_userId, wzh_wordId);
  var wzh_wrongRow = wzh_wrongRows[0] || {};

  return wzh_ok(wzh_res, {
    inWrong: true,
    wrongCount: Number(wzh_wrongRow.wrong_count || 0),
    lastWrongAt: wzh_wrongRow.last_wrong_at ? String(wzh_wrongRow.last_wrong_at).slice(0, 19) : ''
  });
}

/**
 * 功能名称：wzh_checkinDay
 * 功能简介：GET /api/bb/checkin/:date。返回指定日期（YYYY-MM-DD）的打卡新学/复习数
 *           以及当天作答过的单词列表，供「我的」与签到页的日期详情弹层展示。
 */
async function wzh_checkinDay(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;
  var wzh_date = String(wzh_req.params.date || '').trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(wzh_date)) {
    return wzh_fail(wzh_res, 'date 格式应为 YYYY-MM-DD', 4001);
  }

  var wzh_dayRows = await wzh_model.wzh_findCheckinDay(wzh_userId, wzh_date);
  var wzh_dayRow = wzh_dayRows[0] || null;

  var wzh_wordRows = await wzh_model.wzh_listDayProgress(wzh_userId, wzh_date);

  return wzh_ok(wzh_res, {
    date: wzh_date,
    checked: !!wzh_dayRow,
    newCount: Number((wzh_dayRow || {}).new_count || 0),
    reviewCount: Number((wzh_dayRow || {}).review_count || 0),
    words: wzh_wordRows.map(function (wzh_row) {
      return {
        id: wzh_row.word_id,
        word: wzh_row.word,
        meaningShort: wzh_row.meaning_short || wzh_row.meaning || '',
        status: wzh_row.status || '',
        correctCount: Number(wzh_row.correct_count || 0),
        wrongCount: Number(wzh_row.wrong_count || 0)
      };
    })
  });
}

/**
 * 功能名称：wzh_checkin
 * 功能简介：POST /api/bb/checkin。以「用户+日期」唯一键写入打卡，
 *           当天重复调用不新增、不报错（INSERT IGNORE 幂等）；
 *           返回连续天数、打卡日期区间与累计打卡数。
 */
async function wzh_checkin(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;

  var wzh_countRows = await wzh_model.wzh_checkinCounts(wzh_userId);
  var wzh_countRow = wzh_countRows[0] || {};

  await wzh_model.wzh_insertCheckin(
    wzh_userId,
    Number(wzh_countRow.new_count || 0),
    Number(wzh_countRow.review_count || 0)
  );

  var wzh_dates = await wzh_checkinDates(wzh_userId);
  var wzh_streak = wzh_streakInfo(wzh_dates);

  return wzh_ok(wzh_res, {
    streak: wzh_streak.streak,
    checked: true,
    days: wzh_streak.days,
    totalCheckin: wzh_dates.length
  });
}

module.exports = {
  wzh_bookList: wzh_bookList,
  wzh_bookDetail: wzh_bookDetail,
  wzh_wordDetail: wzh_wordDetail,
  wzh_wordWrongAdd: wzh_wordWrongAdd,
  wzh_checkinDay: wzh_checkinDay,
  wzh_checkin: wzh_checkin
};
