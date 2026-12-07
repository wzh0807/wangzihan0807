/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_bbModel 数据访问层
 * 功能简介：集中封装 wzh_bubei 库的全部 SQL（用户、令牌、单词、进度、词书、错题、
 *           打卡、每日一句），统一使用参数化查询；控制器只调用本层函数，不直接拼 SQL。
 */

const { wzh_query } = require('../config/wzh_db');

/* ========================= 用户与令牌 ========================= */

/**
 * 功能名称：wzh_findUserByUsername
 * 功能简介：按用户名查询用户（含 password_hash，仅供登录校验使用），返回行数组。
 */
async function wzh_findUserByUsername(wzh_username) {
  return wzh_query(
    'SELECT id, username, nickname, avatar_color, password_hash FROM wzh_bb_user WHERE username = ?',
    [wzh_username]
  );
}

/**
 * 功能名称：wzh_findUserById
 * 功能简介：按主键查询用户公开字段（不含密码哈希），返回行数组。
 */
async function wzh_findUserById(wzh_userId) {
  return wzh_query(
    'SELECT id, username, nickname, avatar_color FROM wzh_bb_user WHERE id = ?',
    [wzh_userId]
  );
}

/**
 * 功能名称：wzh_createUser
 * 功能简介：新增用户，返回 INSERT 结果（含 insertId）；密码哈希由调用方生成。
 */
async function wzh_createUser(wzh_username, wzh_passwordHash, wzh_nickname, wzh_avatarColor) {
  return wzh_query(
    'INSERT INTO wzh_bb_user (username, password_hash, nickname, avatar_color) VALUES (?, ?, ?, ?)',
    [wzh_username, wzh_passwordHash, wzh_nickname, wzh_avatarColor]
  );
}

/**
 * 功能名称：wzh_saveToken
 * 功能简介：写入一条登录令牌记录（token 主键、所属用户、过期时间）。
 */
async function wzh_saveToken(wzh_token, wzh_userId, wzh_expireAt) {
  return wzh_query(
    'INSERT INTO wzh_bb_token (token, user_id, expire_at) VALUES (?, ?, ?)',
    [wzh_token, wzh_userId, wzh_expireAt]
  );
}

/**
 * 功能名称：wzh_findTokenUser
 * 功能简介：按 token 联查用户与过期时间，供鉴权中间件判断登录态，返回行数组。
 */
async function wzh_findTokenUser(wzh_token) {
  return wzh_query(
    'SELECT t.expire_at, u.id, u.username, u.nickname, u.avatar_color ' +
    'FROM wzh_bb_token t JOIN wzh_bb_user u ON u.id = t.user_id WHERE t.token = ?',
    [wzh_token]
  );
}

/**
 * 功能名称：wzh_deleteToken
 * 功能简介：删除指定令牌（退出登录或令牌过期时调用）。
 */
async function wzh_deleteToken(wzh_token) {
  return wzh_query('DELETE FROM wzh_bb_token WHERE token = ?', [wzh_token]);
}

/**
 * 功能名称：wzh_deleteExpiredTokens
 * 功能简介：删除某用户全部已过期令牌，避免令牌表无限增长。
 */
async function wzh_deleteExpiredTokens(wzh_userId) {
  return wzh_query('DELETE FROM wzh_bb_token WHERE user_id = ? AND expire_at <= NOW()', [wzh_userId]);
}

/* ========================= 单词 ========================= */

/**
 * 功能名称：wzh_findWordById
 * 功能简介：按单词 id 查询完整单词行，返回行数组。
 */
async function wzh_findWordById(wzh_wordId) {
  return wzh_query('SELECT * FROM wzh_bb_word WHERE id = ?', [wzh_wordId]);
}

/**
 * 功能名称：wzh_listWordsByBook
 * 功能简介：查询某本词书的全部单词；bookId 为空时返回全部单词。
 */
async function wzh_listWordsByBook(wzh_bookId) {
  if (wzh_bookId) {
    return wzh_query('SELECT * FROM wzh_bb_word WHERE book_id = ?', [wzh_bookId]);
  }
  return wzh_query('SELECT * FROM wzh_bb_word');
}

/**
 * 功能名称：wzh_listWordMeanings
 * 功能简介：查询全部单词的 id 与释义，供选择题生成干扰项。
 */
async function wzh_listWordMeanings() {
  return wzh_query('SELECT id, meaning FROM wzh_bb_word');
}

/**
 * 功能名称：wzh_listWordsByIds
 * 功能简介：按 id 数组批量查询单词摘要（id/word/meaning/释义/音标），
 *           空数组直接返回空结果，避免生成非法 IN ()。
 */
async function wzh_listWordsByIds(wzh_ids) {
  if (!wzh_ids || !wzh_ids.length) {
    return [];
  }
  var wzh_placeholders = wzh_ids.map(function () { return '?'; }).join(',');
  return wzh_query(
    'SELECT id, word, meaning, meaning_short, phonetic_uk, phonetic_us ' +
    'FROM wzh_bb_word WHERE id IN (' + wzh_placeholders + ')',
    wzh_ids
  );
}

/* ========================= 学习进度 ========================= */

/**
 * 功能名称：wzh_getProgress
 * 功能简介：查询某用户某单词的进度行（仅 stage），没有记录时返回空数组。
 */
async function wzh_getProgress(wzh_userId, wzh_wordId) {
  return wzh_query(
    'SELECT stage FROM wzh_bb_progress WHERE user_id = ? AND word_id = ?',
    [wzh_userId, wzh_wordId]
  );
}

/**
 * 功能名称：wzh_findProgressDetail
 * 功能简介：查询某用户某单词的完整学习进度（阶段、间隔、到期日、状态、对错次数、更新时间），
 *           没有记录时返回空数组，供单词详情页展示。
 */
async function wzh_findProgressDetail(wzh_userId, wzh_wordId) {
  return wzh_query(
    'SELECT stage, interval_days, due_date, status, correct_count, wrong_count, last_result, updated_at ' +
    'FROM wzh_bb_progress WHERE user_id = ? AND word_id = ?',
    [wzh_userId, wzh_wordId]
  );
}

/**
 * 功能名称：wzh_saveProgress
 * 功能简介：写入或更新学习进度（用户+单词唯一）；答对/答错次数按增量累加，
 *           同时刷新 updated_at，供今日统计使用。
 */
async function wzh_saveProgress(wzh_userId, wzh_wordId, wzh_data) {
  return wzh_query(
    'INSERT INTO wzh_bb_progress ' +
    '  (user_id, word_id, stage, interval_days, due_date, status, correct_count, wrong_count, last_result) ' +
    'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ' +
    'ON DUPLICATE KEY UPDATE stage = VALUES(stage), interval_days = VALUES(interval_days), ' +
    '  due_date = VALUES(due_date), status = VALUES(status), ' +
    '  correct_count = correct_count + VALUES(correct_count), ' +
    '  wrong_count = wrong_count + VALUES(wrong_count), ' +
    '  last_result = VALUES(last_result), updated_at = NOW()',
    [
      wzh_userId, wzh_wordId, wzh_data.stage, wzh_data.intervalDays, wzh_data.dueDate,
      wzh_data.status, wzh_data.correctInc, wzh_data.wrongInc, wzh_data.lastResult
    ]
  );
}

/**
 * 功能名称：wzh_listDueReviews
 * 功能简介：查询到期复习词（due_date<=今天且未掌握），按到期日与难度升序，
 *           联查进度 stage/status/interval/due，供今日队列使用。
 */
async function wzh_listDueReviews(wzh_userId, wzh_limit) {
  return wzh_query(
    'SELECT w.*, p.stage AS wzh_stage, p.status AS wzh_status, ' +
    '       p.interval_days AS wzh_interval, p.due_date AS wzh_due ' +
    '  FROM wzh_bb_progress p JOIN wzh_bb_word w ON w.id = p.word_id ' +
    ' WHERE p.user_id = ? AND p.due_date IS NOT NULL AND p.due_date <= CURDATE() ' +
    '   AND p.status <> \'mastered\' ' +
    ' ORDER BY p.due_date ASC, w.difficulty ASC, w.id ASC LIMIT ?',
    [wzh_userId, wzh_limit]
  );
}

/**
 * 功能名称：wzh_listUnlearned
 * 功能简介：查询该用户从未学过的单词（无进度行），按难度/词书/id 升序取前 N 条。
 */
async function wzh_listUnlearned(wzh_userId, wzh_limit) {
  return wzh_query(
    'SELECT w.* FROM wzh_bb_word w ' +
    ' LEFT JOIN wzh_bb_progress p ON p.word_id = w.id AND p.user_id = ? ' +
    ' WHERE p.id IS NULL ' +
    ' ORDER BY w.difficulty ASC, w.book_id ASC, w.id ASC LIMIT ?',
    [wzh_userId, wzh_limit]
  );
}

/**
 * 功能名称：wzh_todayStats
 * 功能简介：统计今日新学数（今天首次作答的进度行）、待复习数、累计已学数与已掌握数。
 *           一条 SQL 用四个子查询完成，避免多次往返数据库。
 */
async function wzh_todayStats(wzh_userId) {
  return wzh_query(
    'SELECT ' +
    ' (SELECT COUNT(*) FROM wzh_bb_progress WHERE user_id = ? AND DATE(updated_at) = CURDATE() ' +
    '    AND (correct_count + wrong_count) = 1) AS newDone, ' +
    ' (SELECT COUNT(*) FROM wzh_bb_progress WHERE user_id = ? AND due_date IS NOT NULL ' +
    '    AND due_date <= CURDATE() AND status <> \'mastered\') AS reviewDue, ' +
    ' (SELECT COUNT(*) FROM wzh_bb_progress WHERE user_id = ?) AS learnedTotal, ' +
    ' (SELECT COUNT(*) FROM wzh_bb_progress WHERE user_id = ? AND status = \'mastered\') AS masteredTotal',
    [wzh_userId, wzh_userId, wzh_userId, wzh_userId]
  );
}

/**
 * 功能名称：wzh_progressStats
 * 功能简介：统计某用户（可按词书过滤）的总词数、已学数、已掌握数，
 *           返回 {total, learned, mastered} 三个数字。
 */
async function wzh_progressStats(wzh_userId, wzh_bookId) {
  var wzh_totalRows;
  var wzh_statRows;
  if (wzh_bookId) {
    wzh_totalRows = await wzh_query('SELECT COUNT(*) AS total FROM wzh_bb_word WHERE book_id = ?', [wzh_bookId]);
    wzh_statRows = await wzh_query(
      'SELECT COUNT(*) AS learned, COALESCE(SUM(p.status = \'mastered\'), 0) AS mastered ' +
      '  FROM wzh_bb_progress p JOIN wzh_bb_word w ON w.id = p.word_id ' +
      ' WHERE p.user_id = ? AND w.book_id = ?',
      [wzh_userId, wzh_bookId]
    );
  } else {
    wzh_totalRows = await wzh_query('SELECT COUNT(*) AS total FROM wzh_bb_word');
    wzh_statRows = await wzh_query(
      'SELECT COUNT(*) AS learned, COALESCE(SUM(status = \'mastered\'), 0) AS mastered ' +
      '  FROM wzh_bb_progress WHERE user_id = ?',
      [wzh_userId]
    );
  }

  return {
    total: Number((wzh_totalRows[0] || {}).total || 0),
    learned: Number((wzh_statRows[0] || {}).learned || 0),
    mastered: Number((wzh_statRows[0] || {}).mastered || 0)
  };
}

/**
 * 功能名称：wzh_answerTotals
 * 功能简介：汇总某用户全部进度的已学数、已掌握数、累计答对/答错次数，
 *           用于计算历史正确率。
 */
async function wzh_answerTotals(wzh_userId) {
  return wzh_query(
    'SELECT COUNT(*) AS total_learned, COALESCE(SUM(status = \'mastered\'), 0) AS mastered, ' +
    '       COALESCE(SUM(correct_count), 0) AS correct_total, COALESCE(SUM(wrong_count), 0) AS wrong_total ' +
    '  FROM wzh_bb_progress WHERE user_id = ?',
    [wzh_userId]
  );
}

/* ========================= 词书 ========================= */

/**
 * 功能名称：wzh_listBooks
 * 功能简介：查询全部词书及当前用户在各书的已学/已掌握数，
 *           用相关子查询避免 ONLY_FULL_GROUP_BY 报错。
 */
async function wzh_listBooks(wzh_userId) {
  return wzh_query(
    'SELECT b.id, b.name, b.level, b.tag, b.description, b.total_words, ' +
    '       b.cover_start, b.cover_end, b.sort, ' +
    '  (SELECT COUNT(*) FROM wzh_bb_progress p JOIN wzh_bb_word w ON w.id = p.word_id ' +
    '    WHERE w.book_id = b.id AND p.user_id = ?) AS learned, ' +
    '  (SELECT COUNT(*) FROM wzh_bb_progress p JOIN wzh_bb_word w ON w.id = p.word_id ' +
    '    WHERE w.book_id = b.id AND p.user_id = ? AND p.status = \'mastered\') AS mastered ' +
    '  FROM wzh_bb_book b ORDER BY b.sort ASC, b.id ASC',
    [wzh_userId, wzh_userId]
  );
}

/**
 * 功能名称：wzh_findBook
 * 功能简介：按词书 id 查询词书基础信息，返回行数组。
 */
async function wzh_findBook(wzh_bookId) {
  return wzh_query(
    'SELECT id, name, level, tag, description, total_words, cover_start, cover_end, sort ' +
    'FROM wzh_bb_book WHERE id = ?',
    [wzh_bookId]
  );
}

/**
 * 功能名称：wzh_bookStats
 * 功能简介：统计某用户在某本词书的已学数与已掌握数，返回一行。
 */
async function wzh_bookStats(wzh_userId, wzh_bookId) {
  return wzh_query(
    'SELECT COUNT(*) AS learned, COALESCE(SUM(p.status = \'mastered\'), 0) AS mastered ' +
    '  FROM wzh_bb_progress p JOIN wzh_bb_word w ON w.id = p.word_id ' +
    ' WHERE p.user_id = ? AND w.book_id = ?',
    [wzh_userId, wzh_bookId]
  );
}

/**
 * 功能名称：wzh_listBookWords
 * 功能简介：查询某本词书前 N 个单词摘要，按 id 升序，供词书详情展示。
 */
async function wzh_listBookWords(wzh_bookId, wzh_limit) {
  return wzh_query(
    'SELECT id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, difficulty ' +
    'FROM wzh_bb_word WHERE book_id = ? ORDER BY id ASC LIMIT ?',
    [wzh_bookId, wzh_limit]
  );
}

/**
 * 功能名称：wzh_listBookWordsExclude
 * 功能简介：查询某词书中除指定单词外的前 N 个单词摘要，用于单词详情页的「相关单词」。
 */
async function wzh_listBookWordsExclude(wzh_bookId, wzh_excludeId, wzh_limit) {
  return wzh_query(
    'SELECT id, word, meaning_short, meaning, phonetic_us, phonetic_uk ' +
    'FROM wzh_bb_word WHERE book_id = ? AND id <> ? ORDER BY id ASC LIMIT ?',
    [wzh_bookId, wzh_excludeId, wzh_limit]
  );
}

/* ========================= 错题 ========================= */

/**
 * 功能名称：wzh_upsertWrong
 * 功能简介：错题写入或累加（用户+单词唯一）；已存在则错误次数 +1 并刷新时间。
 */
async function wzh_upsertWrong(wzh_userId, wzh_wordId) {
  return wzh_query(
    'INSERT INTO wzh_bb_wrong (user_id, word_id, wrong_count, last_wrong_at) VALUES (?, ?, 1, NOW()) ' +
    'ON DUPLICATE KEY UPDATE wrong_count = wrong_count + 1, last_wrong_at = NOW()',
    [wzh_userId, wzh_wordId]
  );
}

/**
 * 功能名称：wzh_listWrong
 * 功能简介：联查单词表返回某用户错题本，按最近答错时间倒序。
 */
async function wzh_listWrong(wzh_userId) {
  return wzh_query(
    'SELECT r.word_id, r.wrong_count, r.last_wrong_at, w.word, w.meaning, w.phonetic_uk, w.phonetic_us ' +
    '  FROM wzh_bb_wrong r JOIN wzh_bb_word w ON w.id = r.word_id ' +
    ' WHERE r.user_id = ? ORDER BY r.last_wrong_at DESC, r.id DESC',
    [wzh_userId]
  );
}

/**
 * 功能名称：wzh_deleteWrong
 * 功能简介：删除某用户的一条错题记录，返回 DELETE 结果（含 affectedRows）。
 */
async function wzh_deleteWrong(wzh_userId, wzh_wordId) {
  return wzh_query(
    'DELETE FROM wzh_bb_wrong WHERE user_id = ? AND word_id = ?',
    [wzh_userId, wzh_wordId]
  );
}

/**
 * 功能名称：wzh_findWrongOne
 * 功能简介：查询某用户某单词的错题记录（错误次数与最近答错时间），没有返回空数组。
 */
async function wzh_findWrongOne(wzh_userId, wzh_wordId) {
  return wzh_query(
    'SELECT wrong_count, last_wrong_at FROM wzh_bb_wrong WHERE user_id = ? AND word_id = ?',
    [wzh_userId, wzh_wordId]
  );
}

/**
 * 功能名称：wzh_countWrong
 * 功能简介：统计某用户错题本中的单词条数（去重后条数）。
 */
async function wzh_countWrong(wzh_userId) {
  return wzh_query('SELECT COUNT(*) AS wrong_count FROM wzh_bb_wrong WHERE user_id = ?', [wzh_userId]);
}

/* ========================= 打卡 ========================= */

/**
 * 功能名称：wzh_listCheckinDates
 * 功能简介：查询某用户全部打卡日期，按日期升序返回行数组。
 */
async function wzh_listCheckinDates(wzh_userId) {
  return wzh_query(
    'SELECT checkin_date FROM wzh_bb_checkin WHERE user_id = ? ORDER BY checkin_date ASC',
    [wzh_userId]
  );
}

/**
 * 功能名称：wzh_insertCheckin
 * 功能简介：写入当天打卡（用户+日期唯一）；用 INSERT IGNORE 保证当天重复调用幂等。
 */
async function wzh_insertCheckin(wzh_userId, wzh_newCount, wzh_reviewCount) {
  return wzh_query(
    'INSERT IGNORE INTO wzh_bb_checkin (user_id, checkin_date, new_count, review_count) ' +
    'VALUES (?, CURDATE(), ?, ?)',
    [wzh_userId, wzh_newCount, wzh_reviewCount]
  );
}

/**
 * 功能名称：wzh_checkinCounts
 * 功能简介：统计今天首次作答（新学）与多次作答（复习）的词数，用于写入打卡记录。
 */
async function wzh_checkinCounts(wzh_userId) {
  return wzh_query(
    'SELECT ' +
    ' (SELECT COUNT(*) FROM wzh_bb_progress WHERE user_id = ? AND DATE(updated_at) = CURDATE() ' +
    '    AND (correct_count + wrong_count) = 1) AS new_count, ' +
    ' (SELECT COUNT(*) FROM wzh_bb_progress WHERE user_id = ? AND DATE(updated_at) = CURDATE() ' +
    '    AND (correct_count + wrong_count) > 1) AS review_count',
    [wzh_userId, wzh_userId]
  );
}

/**
 * 功能名称：wzh_findCheckinDay
 * 功能简介：查询某用户指定日期的打卡记录（新学数、复习数），没有记录返回空数组。
 */
async function wzh_findCheckinDay(wzh_userId, wzh_date) {
  return wzh_query(
    'SELECT checkin_date, new_count, review_count FROM wzh_bb_checkin WHERE user_id = ? AND checkin_date = ?',
    [wzh_userId, wzh_date]
  );
}

/**
 * 功能名称：wzh_listDayProgress
 * 功能简介：查询某用户某天有作答记录的单词（联查词表），按更新时间倒序取前 30 条，
 *           供打卡日详情列表展示与跳转单词详情。
 */
async function wzh_listDayProgress(wzh_userId, wzh_date) {
  return wzh_query(
    'SELECT p.word_id, p.status, p.correct_count, p.wrong_count, w.word, w.meaning_short, w.meaning ' +
    'FROM wzh_bb_progress p JOIN wzh_bb_word w ON w.id = p.word_id ' +
    'WHERE p.user_id = ? AND DATE(p.updated_at) = ? ORDER BY p.updated_at DESC LIMIT 30',
    [wzh_userId, wzh_date]
  );
}

/**
 * 功能名称：wzh_listCheckinRange
 * 功能简介：查询某用户指定日期区间内的打卡记录（日期、新学数、复习数），按日期升序。
 */
async function wzh_listCheckinRange(wzh_userId, wzh_from, wzh_to) {
  return wzh_query(
    'SELECT checkin_date, new_count, review_count FROM wzh_bb_checkin ' +
    ' WHERE user_id = ? AND checkin_date BETWEEN ? AND ? ORDER BY checkin_date ASC',
    [wzh_userId, wzh_from, wzh_to]
  );
}

/* ========================= 每日一句 ========================= */

/**
 * 功能名称：wzh_listSentences
 * 功能简介：查询全部每日一句，按 sort/id 升序，供按日期取模轮换。
 */
async function wzh_listSentences() {
  return wzh_query('SELECT id, en, cn, author, sort FROM wzh_bb_sentence ORDER BY sort ASC, id ASC');
}

module.exports = {
  wzh_findUserByUsername: wzh_findUserByUsername,
  wzh_findUserById: wzh_findUserById,
  wzh_createUser: wzh_createUser,
  wzh_saveToken: wzh_saveToken,
  wzh_findTokenUser: wzh_findTokenUser,
  wzh_deleteToken: wzh_deleteToken,
  wzh_deleteExpiredTokens: wzh_deleteExpiredTokens,
  wzh_findWordById: wzh_findWordById,
  wzh_listWordsByBook: wzh_listWordsByBook,
  wzh_listWordMeanings: wzh_listWordMeanings,
  wzh_listWordsByIds: wzh_listWordsByIds,
  wzh_getProgress: wzh_getProgress,
  wzh_saveProgress: wzh_saveProgress,
  wzh_listDueReviews: wzh_listDueReviews,
  wzh_listUnlearned: wzh_listUnlearned,
  wzh_todayStats: wzh_todayStats,
  wzh_progressStats: wzh_progressStats,
  wzh_answerTotals: wzh_answerTotals,
  wzh_listBooks: wzh_listBooks,
  wzh_findBook: wzh_findBook,
  wzh_bookStats: wzh_bookStats,
  wzh_listBookWords: wzh_listBookWords,
  wzh_listBookWordsExclude: wzh_listBookWordsExclude,
  wzh_findProgressDetail: wzh_findProgressDetail,
  wzh_upsertWrong: wzh_upsertWrong,
  wzh_listWrong: wzh_listWrong,
  wzh_findWrongOne: wzh_findWrongOne,
  wzh_deleteWrong: wzh_deleteWrong,
  wzh_countWrong: wzh_countWrong,
  wzh_listCheckinDates: wzh_listCheckinDates,
  wzh_findCheckinDay: wzh_findCheckinDay,
  wzh_listDayProgress: wzh_listDayProgress,
  wzh_insertCheckin: wzh_insertCheckin,
  wzh_checkinCounts: wzh_checkinCounts,
  wzh_listCheckinRange: wzh_listCheckinRange,
  wzh_listSentences: wzh_listSentences
};
