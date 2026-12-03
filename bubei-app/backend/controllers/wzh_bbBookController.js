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
  wzh_parseJson,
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
  wzh_checkin: wzh_checkin
};
