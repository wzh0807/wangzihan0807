/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_wbModel 背单词数据模型
 * 功能简介：集中背单词模块的全部 SQL（分类/词书/单词/用户/token/收藏/统计），
 *           统一通过 wzh_query 执行参数化查询；列表类函数返回 { total, page, size, list }。
 */

const { wzh_query } = require('../config/wzh_db');

/**
 * 功能名称：wzh_normalizePage
 * 功能简介：把分页参数规整为正整数：page 最小 1，size 限定 1~100，默认 10；
 *           返回 { page, size, offset }，避免 LIMIT 参数非法。
 */
function wzh_normalizePage(wzh_page, wzh_size) {
  var wzh_p = parseInt(wzh_page, 10);
  var wzh_s = parseInt(wzh_size, 10);
  if (!Number.isFinite(wzh_p) || wzh_p < 1) {
    wzh_p = 1;
  }
  if (!Number.isFinite(wzh_s) || wzh_s < 1) {
    wzh_s = 10;
  }
  if (wzh_s > 100) {
    wzh_s = 100;
  }
  return { page: wzh_p, size: wzh_s, offset: (wzh_p - 1) * wzh_s };
}

/* ------------------------------ 分类 ------------------------------ */

/**
 * 功能名称：wzh_listCategories
 * 功能简介：查询全部分类，并统计每个分类下的词书数量（count）；
 *           供前台分类 tab 与后台下拉框共用。
 */
function wzh_listCategories() {
  var wzh_sql = [
    'SELECT c.id, c.name, c.sort, COUNT(b.id) AS count',
    '  FROM wzh_wb_category c',
    '  LEFT JOIN wzh_wb_book b ON b.category_id = c.id',
    ' GROUP BY c.id, c.name, c.sort',
    ' ORDER BY c.sort ASC, c.id ASC'
  ].join(' ');
  return wzh_query(wzh_sql);
}

/* ------------------------------ 词书 ------------------------------ */

/**
 * 功能名称：wzh_listBooks
 * 功能简介：查询词书列表；传入 categoryId 时只返回该分类下的词书，
 *           否则返回全部，按权重（users）从高到低排序。
 */
function wzh_listBooks(wzh_categoryId) {
  var wzh_sql = [
    'SELECT id, name, category_id, level, cover, total_words, learned,',
    '       progress, rating, users, tags, description',
    '  FROM wzh_wb_book'
  ];
  var wzh_params = [];

  if (wzh_categoryId) {
    wzh_sql.push(' WHERE category_id = ?');
    wzh_params.push(wzh_categoryId);
  }
  wzh_sql.push(' ORDER BY users DESC, id ASC');

  return wzh_query(wzh_sql.join(' '), wzh_params);
}

/**
 * 功能名称：wzh_findBookById
 * 功能简介：按 id 查询单本词书的全部字段，不存在时返回 null。
 */
async function wzh_findBookById(wzh_id) {
  var wzh_rows = await wzh_query(
    'SELECT id, category_id, name, level, cover, total_words, learned, progress, rating, users, tags, description FROM wzh_wb_book WHERE id = ?',
    [wzh_id]
  );
  return wzh_rows[0] || null;
}

/**
 * 功能名称：wzh_adminListBooks
 * 功能简介：后台词书分页列表；支持按名称模糊搜索，附带分类名称 category_name。
 */
async function wzh_adminListBooks(wzh_opts) {
  var wzh_body = wzh_opts || {};
  var wzh_pager = wzh_normalizePage(wzh_body.page, wzh_body.size);
  var wzh_kw = String(wzh_body.kw || '').trim();
  var wzh_where = '';
  var wzh_whereParams = [];

  if (wzh_kw) {
    wzh_where = ' WHERE b.name LIKE ?';
    wzh_whereParams.push('%' + wzh_kw + '%');
  }

  var wzh_countRows = await wzh_query(
    'SELECT COUNT(*) AS total FROM wzh_wb_book b' + wzh_where,
    wzh_whereParams
  );

  var wzh_list = await wzh_query([
    'SELECT b.id, b.category_id, c.name AS category_name, b.name, b.level, b.cover,',
    '       b.total_words, b.learned, b.progress, b.rating, b.users, b.tags, b.description, b.created_at',
    '  FROM wzh_wb_book b',
    '  LEFT JOIN wzh_wb_category c ON c.id = b.category_id' + wzh_where,
    ' ORDER BY b.created_at DESC, b.id ASC',
    ' LIMIT ? OFFSET ?'
  ].join(' '), wzh_whereParams.concat([wzh_pager.size, wzh_pager.offset]));

  return { total: Number(wzh_countRows[0].total), page: wzh_pager.page, size: wzh_pager.size, list: wzh_list };
}

/**
 * 功能名称：wzh_createBook
 * 功能简介：插入一本词书，全部业务字段由控制器整理后传入；返回插入结果。
 */
function wzh_createBook(wzh_data) {
  var wzh_sql = [
    'INSERT INTO wzh_wb_book',
    '  (id, category_id, name, level, cover, total_words, learned, progress, rating, users, tags, description)',
    'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ].join(' ');
  return wzh_query(wzh_sql, [
    wzh_data.id,
    wzh_data.category_id || null,
    wzh_data.name,
    wzh_data.level || null,
    wzh_data.cover || null,
    wzh_data.total_words || 0,
    wzh_data.learned || 0,
    wzh_data.progress || 0,
    wzh_data.rating || 0,
    wzh_data.users || 0,
    wzh_data.tags || null,
    wzh_data.description || null
  ]);
}

/**
 * 功能名称：wzh_updateBook
 * 功能简介：按 id 覆盖更新词书全部业务字段（控制器先与旧值合并，避免漏传字段被清空）。
 */
function wzh_updateBook(wzh_id, wzh_data) {
  var wzh_sql = [
    'UPDATE wzh_wb_book',
    '   SET category_id = ?, name = ?, level = ?, cover = ?, total_words = ?, learned = ?,',
    '       progress = ?, rating = ?, users = ?, tags = ?, description = ?',
    ' WHERE id = ?'
  ].join(' ');
  return wzh_query(wzh_sql, [
    wzh_data.category_id || null,
    wzh_data.name,
    wzh_data.level || null,
    wzh_data.cover || null,
    wzh_data.total_words || 0,
    wzh_data.learned || 0,
    wzh_data.progress || 0,
    wzh_data.rating || 0,
    wzh_data.users || 0,
    wzh_data.tags || null,
    wzh_data.description || null,
    wzh_id
  ]);
}

/**
 * 功能名称：wzh_deleteBook
 * 功能简介：按 id 删除词书；同时删除该词书下单词及其收藏记录，避免留下孤立数据。
 */
async function wzh_deleteBook(wzh_id) {
  await wzh_query(
    'DELETE FROM wzh_wb_favorite WHERE word_id IN (SELECT id FROM wzh_wb_word WHERE book_id = ?)',
    [wzh_id]
  );
  await wzh_query('DELETE FROM wzh_wb_word WHERE book_id = ?', [wzh_id]);
  return wzh_query('DELETE FROM wzh_wb_book WHERE id = ?', [wzh_id]);
}

/* ------------------------------ 单词 ------------------------------ */

/**
 * 功能名称：wzh_listWords
 * 功能简介：前台单词分页列表，支持 book_id 过滤与关键词模糊搜索（单词/释义）；
 *           返回 { total, page, size, list }，list 只含摘要字段。
 */
async function wzh_listWords(wzh_opts) {
  var wzh_body = wzh_opts || {};
  var wzh_pager = wzh_normalizePage(wzh_body.page, wzh_body.size);
  var wzh_conditions = [];
  var wzh_params = [];

  if (wzh_body.book_id) {
    wzh_conditions.push('book_id = ?');
    wzh_params.push(String(wzh_body.book_id));
  }

  var wzh_kw = String(wzh_body.kw || '').trim();
  if (wzh_kw) {
    wzh_conditions.push('(word LIKE ? OR meaning LIKE ? OR meaning_short LIKE ?)');
    var wzh_like = '%' + wzh_kw + '%';
    wzh_params.push(wzh_like, wzh_like, wzh_like);
  }

  var wzh_where = wzh_conditions.length ? ' WHERE ' + wzh_conditions.join(' AND ') : '';

  var wzh_countRows = await wzh_query(
    'SELECT COUNT(*) AS total FROM wzh_wb_word' + wzh_where,
    wzh_params
  );

  var wzh_list = await wzh_query([
    'SELECT id, word, phonetic_uk, meaning_short, book_id, difficulty',
    '  FROM wzh_wb_word' + wzh_where,
    ' ORDER BY id ASC',
    ' LIMIT ? OFFSET ?'
  ].join(' '), wzh_params.concat([wzh_pager.size, wzh_pager.offset]));

  return { total: Number(wzh_countRows[0].total), page: wzh_pager.page, size: wzh_pager.size, list: wzh_list };
}

/**
 * 功能名称：wzh_listStudyWords
 * 功能简介：学习/复习/测验使用的完整单词列表，可按 book_id 过滤；
 *           返回全字段（JSON 字段由控制器解析），供卡片展示例句与词根。
 */
async function wzh_listStudyWords(wzh_bookId) {
  var wzh_sql = 'SELECT * FROM wzh_wb_word';
  var wzh_params = [];
  if (wzh_bookId) {
    wzh_sql += ' WHERE book_id = ?';
    wzh_params.push(String(wzh_bookId));
  }
  wzh_sql += ' ORDER BY book_id ASC, id ASC';
  return wzh_query(wzh_sql, wzh_params);
}

/**
 * 功能名称：wzh_adminListWords
 * 功能简介：后台单词分页列表，支持关键词搜索，附带所属词书名称 book_name。
 */
async function wzh_adminListWords(wzh_opts) {
  var wzh_body = wzh_opts || {};
  var wzh_pager = wzh_normalizePage(wzh_body.page, wzh_body.size);
  var wzh_kw = String(wzh_body.kw || '').trim();
  var wzh_where = '';
  var wzh_whereParams = [];

  if (wzh_kw) {
    wzh_where = ' WHERE (w.word LIKE ? OR w.meaning LIKE ? OR w.meaning_short LIKE ?)';
    var wzh_like = '%' + wzh_kw + '%';
    wzh_whereParams.push(wzh_like, wzh_like, wzh_like);
  }

  var wzh_countRows = await wzh_query(
    'SELECT COUNT(*) AS total FROM wzh_wb_word w' + wzh_where,
    wzh_whereParams
  );

  var wzh_list = await wzh_query([
    'SELECT w.id, w.book_id, b.name AS book_name, w.word, w.phonetic_uk, w.phonetic_us,',
    '       w.pos, w.meaning, w.meaning_short, w.root, w.derivatives, w.examples,',
    '       w.frequency, w.difficulty, w.created_at',
    '  FROM wzh_wb_word w',
    '  LEFT JOIN wzh_wb_book b ON b.id = w.book_id' + wzh_where,
    ' ORDER BY w.created_at DESC, w.id ASC',
    ' LIMIT ? OFFSET ?'
  ].join(' '), wzh_whereParams.concat([wzh_pager.size, wzh_pager.offset]));

  return { total: Number(wzh_countRows[0].total), page: wzh_pager.page, size: wzh_pager.size, list: wzh_list };
}

/**
 * 功能名称：wzh_findWordById
 * 功能简介：按 id 查询单词全部字段，不存在时返回 null。
 */
async function wzh_findWordById(wzh_id) {
  var wzh_rows = await wzh_query('SELECT * FROM wzh_wb_word WHERE id = ?', [wzh_id]);
  return wzh_rows[0] || null;
}

/**
 * 功能名称：wzh_findWordByText
 * 功能简介：按单词拼写查询一条记录（用于 AI 讲解取词根/例句），不区分大小写；
 *           没有匹配时返回 null。
 */
async function wzh_findWordByText(wzh_word) {
  var wzh_rows = await wzh_query('SELECT * FROM wzh_wb_word WHERE word = ? LIMIT 1', [String(wzh_word)]);
  return wzh_rows[0] || null;
}

/**
 * 功能名称：wzh_findRelatedWords
 * 功能简介：查询同词书下的其他单词，用于详情页「相关推荐」；排除当前单词，取 4 条摘要。
 */
function wzh_findRelatedWords(wzh_bookId, wzh_excludeId, wzh_limit) {
  var wzh_n = parseInt(wzh_limit, 10);
  if (!Number.isFinite(wzh_n) || wzh_n < 1) {
    wzh_n = 4;
  }
  return wzh_query([
    'SELECT id, word, meaning_short',
    '  FROM wzh_wb_word',
    ' WHERE book_id = ? AND id <> ?',
    ' ORDER BY id ASC',
    ' LIMIT ?'
  ].join(' '), [wzh_bookId || '', wzh_excludeId || '', wzh_n]);
}

/**
 * 功能名称：wzh_findQuizDistractors
 * 功能简介：随机取若干条其他单词的释义，作为四选一题目的干扰项；
 *           排除当前单词，优先使用 meaning_short，没有则回退 meaning。
 */
function wzh_findQuizDistractors(wzh_excludeId, wzh_limit) {
  var wzh_n = parseInt(wzh_limit, 10);
  if (!Number.isFinite(wzh_n) || wzh_n < 1) {
    wzh_n = 12;
  }
  return wzh_query([
    'SELECT id, word, pos, meaning, meaning_short',
    '  FROM wzh_wb_word',
    ' WHERE id <> ?',
    "   AND COALESCE(NULLIF(TRIM(meaning_short), ''), NULLIF(TRIM(meaning), '')) IS NOT NULL",
    ' ORDER BY RAND()',
    ' LIMIT ?'
  ].join(' '), [wzh_excludeId || '', wzh_n]);
}

/**
 * 功能名称：wzh_createWord
 * 功能简介：插入一个单词；pos/derivatives/examples 由控制器序列化为 JSON 字符串后传入。
 */
function wzh_createWord(wzh_data) {
  var wzh_sql = [
    'INSERT INTO wzh_wb_word',
    '  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty)',
    'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ].join(' ');
  return wzh_query(wzh_sql, [
    wzh_data.id,
    wzh_data.book_id || null,
    wzh_data.word,
    wzh_data.phonetic_uk || null,
    wzh_data.phonetic_us || null,
    wzh_data.pos || null,
    wzh_data.meaning || null,
    wzh_data.meaning_short || null,
    wzh_data.root || null,
    wzh_data.derivatives || null,
    wzh_data.examples || null,
    wzh_data.frequency || 0,
    wzh_data.difficulty || 1
  ]);
}

/**
 * 功能名称：wzh_updateWord
 * 功能简介：按 id 覆盖更新单词全部业务字段（控制器先与旧值合并）。
 */
function wzh_updateWord(wzh_id, wzh_data) {
  var wzh_sql = [
    'UPDATE wzh_wb_word',
    '   SET book_id = ?, word = ?, phonetic_uk = ?, phonetic_us = ?, pos = ?, meaning = ?,',
    '       meaning_short = ?, root = ?, derivatives = ?, examples = ?, frequency = ?, difficulty = ?',
    ' WHERE id = ?'
  ].join(' ');
  return wzh_query(wzh_sql, [
    wzh_data.book_id || null,
    wzh_data.word,
    wzh_data.phonetic_uk || null,
    wzh_data.phonetic_us || null,
    wzh_data.pos || null,
    wzh_data.meaning || null,
    wzh_data.meaning_short || null,
    wzh_data.root || null,
    wzh_data.derivatives || null,
    wzh_data.examples || null,
    wzh_data.frequency || 0,
    wzh_data.difficulty || 1,
    wzh_id
  ]);
}

/**
 * 功能名称：wzh_deleteWord
 * 功能简介：按 id 删除单词，并清理该单词的收藏记录。
 */
async function wzh_deleteWord(wzh_id) {
  await wzh_query('DELETE FROM wzh_wb_favorite WHERE word_id = ?', [wzh_id]);
  return wzh_query('DELETE FROM wzh_wb_word WHERE id = ?', [wzh_id]);
}

/* ------------------------------ 用户 ------------------------------ */

/**
 * 功能名称：wzh_findUserByUsername
 * 功能简介：按用户名查询用户（含 password_hash），登录与重名校验使用。
 */
async function wzh_findUserByUsername(wzh_username) {
  var wzh_rows = await wzh_query('SELECT * FROM wzh_wb_user WHERE username = ?', [String(wzh_username)]);
  return wzh_rows[0] || null;
}

/**
 * 功能名称：wzh_findUserById
 * 功能简介：按 id 查询用户（含 password_hash），后台编辑用户时用于合并旧值。
 */
async function wzh_findUserById(wzh_id) {
  var wzh_rows = await wzh_query('SELECT * FROM wzh_wb_user WHERE id = ?', [Number(wzh_id)]);
  return wzh_rows[0] || null;
}

/**
 * 功能名称：wzh_adminListUsers
 * 功能简介：后台用户分页列表，支持用户名/昵称模糊搜索；不返回 password_hash。
 */
async function wzh_adminListUsers(wzh_opts) {
  var wzh_body = wzh_opts || {};
  var wzh_pager = wzh_normalizePage(wzh_body.page, wzh_body.size);
  var wzh_kw = String(wzh_body.kw || '').trim();
  var wzh_where = '';
  var wzh_whereParams = [];

  if (wzh_kw) {
    wzh_where = ' WHERE (username LIKE ? OR nickname LIKE ?)';
    var wzh_like = '%' + wzh_kw + '%';
    wzh_whereParams.push(wzh_like, wzh_like);
  }

  var wzh_countRows = await wzh_query(
    'SELECT COUNT(*) AS total FROM wzh_wb_user' + wzh_where,
    wzh_whereParams
  );

  var wzh_list = await wzh_query([
    'SELECT id, username, nickname, avatar, role, created_at',
    '  FROM wzh_wb_user' + wzh_where,
    ' ORDER BY id ASC',
    ' LIMIT ? OFFSET ?'
  ].join(' '), wzh_whereParams.concat([wzh_pager.size, wzh_pager.offset]));

  return { total: Number(wzh_countRows[0].total), page: wzh_pager.page, size: wzh_pager.size, list: wzh_list };
}

/**
 * 功能名称：wzh_createUser
 * 功能简介：插入一个用户，password_hash 必须是已哈希的「salt:hash」字符串。
 */
function wzh_createUser(wzh_data) {
  return wzh_query(
    'INSERT INTO wzh_wb_user (username, password_hash, nickname, avatar, role) VALUES (?, ?, ?, ?, ?)',
    [
      wzh_data.username,
      wzh_data.password_hash,
      wzh_data.nickname || null,
      wzh_data.avatar || null,
      wzh_data.role || 'user'
    ]
  );
}

/**
 * 功能名称：wzh_updateUser
 * 功能简介：按 id 更新用户名、昵称、头像、角色与密码哈希；
 *           控制器在未改密码时传回原哈希，保证登录不受影响。
 */
function wzh_updateUser(wzh_id, wzh_data) {
  return wzh_query(
    'UPDATE wzh_wb_user SET username = ?, nickname = ?, avatar = ?, role = ?, password_hash = ? WHERE id = ?',
    [
      wzh_data.username,
      wzh_data.nickname || null,
      wzh_data.avatar || null,
      wzh_data.role || 'user',
      wzh_data.password_hash,
      Number(wzh_id)
    ]
  );
}

/**
 * 功能名称：wzh_deleteUser
 * 功能简介：删除用户，并级联清理其 token、收藏，以及学习进度与词汇记忆相关的全部数据
 *           （计划/记录/每日统计/设置/偏好/打卡/生词本/已掌握/笔记/自定义词书/
 *           搜索历史/游戏最高分/句库）；自定义词书的单词由外键级联删除。
 */
async function wzh_deleteUser(wzh_id) {
  var wzh_uid = Number(wzh_id);
  await wzh_query('DELETE FROM wzh_wb_token WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_favorite WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_study_plan WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_study_record WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_study_day WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_study_setting WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_study_pref WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_checkin WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_wordbook WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_mastered WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_note WHERE user_id = ?', [wzh_uid]);
  // 自定义词书删除后，其单词行由外键 fk_book_word_book 的 ON DELETE CASCADE 自动清理
  await wzh_query('DELETE FROM wzh_wb_custom_book WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_search_history WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_game_best WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_sentence WHERE user_id = ?', [wzh_uid]);
  await wzh_query('DELETE FROM wzh_wb_message WHERE user_id = ?', [wzh_uid]);
  return wzh_query('DELETE FROM wzh_wb_user WHERE id = ?', [wzh_uid]);
}

/* ------------------------------ token ------------------------------ */

/**
 * 功能名称：wzh_insertToken
 * 功能简介：写入一条登录令牌记录（token 唯一，expires_at 为 DATETIME 字符串）。
 */
function wzh_insertToken(wzh_userId, wzh_token, wzh_expiresAt) {
  return wzh_query(
    'INSERT INTO wzh_wb_token (user_id, token, expires_at) VALUES (?, ?, ?)',
    [Number(wzh_userId), wzh_token, wzh_expiresAt]
  );
}

/**
 * 功能名称：wzh_findTokenUser
 * 功能简介：按 token 联表查询用户基本信息与过期时间；token 不存在时返回 null。
 */
async function wzh_findTokenUser(wzh_token) {
  var wzh_rows = await wzh_query([
    'SELECT t.token, t.expires_at,',
    '       u.id AS user_id, u.username, u.nickname, u.avatar, u.role, u.created_at',
    '  FROM wzh_wb_token t',
    '  JOIN wzh_wb_user u ON u.id = t.user_id',
    ' WHERE t.token = ?'
  ].join(' '), [wzh_token]);
  return wzh_rows[0] || null;
}

/**
 * 功能名称：wzh_deleteToken
 * 功能简介：删除指定 token（退出登录或过期清理）。
 */
function wzh_deleteToken(wzh_token) {
  return wzh_query('DELETE FROM wzh_wb_token WHERE token = ?', [wzh_token]);
}

/* ------------------------------ 收藏 ------------------------------ */

/**
 * 功能名称：wzh_findFavorite
 * 功能简介：查询某用户是否已收藏某单词，返回记录或 null。
 */
async function wzh_findFavorite(wzh_userId, wzh_wordId) {
  var wzh_rows = await wzh_query(
    'SELECT id FROM wzh_wb_favorite WHERE user_id = ? AND word_id = ?',
    [Number(wzh_userId), wzh_wordId]
  );
  return wzh_rows[0] || null;
}

/**
 * 功能名称：wzh_addFavorite
 * 功能简介：新增一条收藏记录；唯一索引保证同一用户同一单词不会重复。
 */
function wzh_addFavorite(wzh_userId, wzh_wordId) {
  return wzh_query(
    'INSERT INTO wzh_wb_favorite (user_id, word_id) VALUES (?, ?)',
    [Number(wzh_userId), wzh_wordId]
  );
}

/**
 * 功能名称：wzh_removeFavorite
 * 功能简介：删除一条收藏记录。
 */
function wzh_removeFavorite(wzh_userId, wzh_wordId) {
  return wzh_query(
    'DELETE FROM wzh_wb_favorite WHERE user_id = ? AND word_id = ?',
    [Number(wzh_userId), wzh_wordId]
  );
}

/**
 * 功能名称：wzh_listFavorites
 * 功能简介：分页查询某用户的收藏，联表带出单词摘要字段与收藏时间，按时间倒序。
 */
async function wzh_listFavorites(wzh_userId, wzh_page, wzh_size) {
  var wzh_pager = wzh_normalizePage(wzh_page, wzh_size);
  var wzh_uid = Number(wzh_userId);

  var wzh_countRows = await wzh_query(
    'SELECT COUNT(*) AS total FROM wzh_wb_favorite WHERE user_id = ?',
    [wzh_uid]
  );

  var wzh_list = await wzh_query([
    'SELECT w.id, w.word, w.phonetic_uk, w.meaning_short, w.book_id, w.difficulty,',
    '       f.created_at',
    '  FROM wzh_wb_favorite f',
    '  JOIN wzh_wb_word w ON w.id = f.word_id',
    ' WHERE f.user_id = ?',
    ' ORDER BY f.created_at DESC, f.id DESC',
    ' LIMIT ? OFFSET ?'
  ].join(' '), [wzh_uid, wzh_pager.size, wzh_pager.offset]);

  return { total: Number(wzh_countRows[0].total), page: wzh_pager.page, size: wzh_pager.size, list: wzh_list };
}

/* ------------------------------ 统计 ------------------------------ */

/**
 * 功能名称：wzh_statsTotals
 * 功能简介：一次查询返回单词、词书、用户、收藏四类总量，用于前台统计与后台概览。
 */
async function wzh_statsTotals() {
  var wzh_rows = await wzh_query([
    'SELECT',
    '  (SELECT COUNT(*) FROM wzh_wb_word) AS words,',
    '  (SELECT COUNT(*) FROM wzh_wb_book) AS books,',
    '  (SELECT COUNT(*) FROM wzh_wb_user) AS users,',
    '  (SELECT COUNT(*) FROM wzh_wb_favorite) AS favorites'
  ].join(' '));
  var wzh_row = wzh_rows[0] || {};
  return {
    words: Number(wzh_row.words || 0),
    books: Number(wzh_row.books || 0),
    users: Number(wzh_row.users || 0),
    favorites: Number(wzh_row.favorites || 0)
  };
}

/**
 * 功能名称：wzh_favoriteLast7Days
 * 功能简介：按「MM-DD」统计最近 7 天每天的收藏数量，返回 [{ date, count }]；
 *           没有收藏的日期由控制器补 0。
 */
function wzh_favoriteLast7Days() {
  var wzh_sql = [
    "SELECT DATE_FORMAT(created_at, '%m-%d') AS date, COUNT(*) AS count",
    '  FROM wzh_wb_favorite',
    ' WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)',
    " GROUP BY DATE_FORMAT(created_at, '%m-%d')",
    ' ORDER BY date ASC'
  ].join(' ');
  return wzh_query(wzh_sql);
}

/* ------------------------------ 站内消息 ------------------------------ */

/**
 * 功能名称：wzh_listMessages
 * 功能简介：查询某用户最近的消息，按时间倒序返回数组，最多 limit 条（默认 50）；
 *           同时把 is_read 转成布尔值并把时间格式化为 YYYY-MM-DD HH:mm。
 */
async function wzh_listMessages(wzh_userId, wzh_limit) {
  var wzh_rows = await wzh_query([
    'SELECT id, type, title, content, is_read,',
    "       DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS time",
    '  FROM wzh_wb_message',
    ' WHERE user_id = ?',
    ' ORDER BY created_at DESC, id DESC',
    ' LIMIT ?'
  ].join(' '), [Number(wzh_userId), Number(wzh_limit) || 50]);

  return wzh_rows.map(function (wzh_row) {
    return {
      id: Number(wzh_row.id),
      type: wzh_row.type,
      title: wzh_row.title,
      content: wzh_row.content,
      isRead: !!Number(wzh_row.is_read),
      time: wzh_row.time
    };
  });
}

/**
 * 功能名称：wzh_countUnread
 * 功能简介：统计某用户的未读消息数量，供个人中心角标显示。
 */
async function wzh_countUnread(wzh_userId) {
  var wzh_rows = await wzh_query(
    'SELECT COUNT(*) AS total FROM wzh_wb_message WHERE user_id = ? AND is_read = 0',
    [Number(wzh_userId)]
  );
  return Number(wzh_rows[0].total) || 0;
}

/**
 * 功能名称：wzh_markMessageRead
 * 功能简介：把某用户的一条消息标记为已读，返回受影响行数；
 *           只允许操作自己的消息，避免越权改他人消息。
 */
async function wzh_markMessageRead(wzh_userId, wzh_id) {
  var wzh_result = await wzh_query(
    'UPDATE wzh_wb_message SET is_read = 1 WHERE id = ? AND user_id = ?',
    [Number(wzh_id), Number(wzh_userId)]
  );
  return wzh_result.affectedRows || 0;
}

/**
 * 功能名称：wzh_markAllMessagesRead
 * 功能简介：把某用户的全部未读消息标记为已读，返回受影响行数。
 */
async function wzh_markAllMessagesRead(wzh_userId) {
  var wzh_result = await wzh_query(
    'UPDATE wzh_wb_message SET is_read = 1 WHERE user_id = ? AND is_read = 0',
    [Number(wzh_userId)]
  );
  return wzh_result.affectedRows || 0;
}

/**
 * 功能名称：wzh_addMessage
 * 功能简介：为指定用户插入一条消息，返回新消息 id；注册欢迎语等系统消息使用。
 */
async function wzh_addMessage(wzh_userId, wzh_data) {
  var wzh_body = wzh_data || {};
  var wzh_result = await wzh_query(
    'INSERT INTO wzh_wb_message (user_id, type, title, content) VALUES (?, ?, ?, ?)',
    [
      Number(wzh_userId),
      ['system', 'study', 'account'].indexOf(wzh_body.type) !== -1 ? wzh_body.type : 'system',
      String(wzh_body.title || '系统消息').slice(0, 120),
      String(wzh_body.content || '').slice(0, 500)
    ]
  );
  return wzh_result.insertId;
}

module.exports = {
  // 分类
  wzh_listCategories: wzh_listCategories,
  // 词书
  wzh_listBooks: wzh_listBooks,
  wzh_findBookById: wzh_findBookById,
  wzh_adminListBooks: wzh_adminListBooks,
  wzh_createBook: wzh_createBook,
  wzh_updateBook: wzh_updateBook,
  wzh_deleteBook: wzh_deleteBook,
  // 单词
  wzh_listWords: wzh_listWords,
  wzh_listStudyWords: wzh_listStudyWords,
  wzh_adminListWords: wzh_adminListWords,
  wzh_findWordById: wzh_findWordById,
  wzh_findWordByText: wzh_findWordByText,
  wzh_findRelatedWords: wzh_findRelatedWords,
  wzh_findQuizDistractors: wzh_findQuizDistractors,
  wzh_createWord: wzh_createWord,
  wzh_updateWord: wzh_updateWord,
  wzh_deleteWord: wzh_deleteWord,
  // 用户
  wzh_findUserByUsername: wzh_findUserByUsername,
  wzh_findUserById: wzh_findUserById,
  wzh_adminListUsers: wzh_adminListUsers,
  wzh_createUser: wzh_createUser,
  wzh_updateUser: wzh_updateUser,
  wzh_deleteUser: wzh_deleteUser,
  // token
  wzh_insertToken: wzh_insertToken,
  wzh_findTokenUser: wzh_findTokenUser,
  wzh_deleteToken: wzh_deleteToken,
  // 收藏
  wzh_findFavorite: wzh_findFavorite,
  wzh_addFavorite: wzh_addFavorite,
  wzh_removeFavorite: wzh_removeFavorite,
  wzh_listFavorites: wzh_listFavorites,
  // 站内消息
  wzh_listMessages: wzh_listMessages,
  wzh_countUnread: wzh_countUnread,
  wzh_markMessageRead: wzh_markMessageRead,
  wzh_markAllMessagesRead: wzh_markAllMessagesRead,
  wzh_addMessage: wzh_addMessage,
  // 统计
  wzh_statsTotals: wzh_statsTotals,
  wzh_favoriteLast7Days: wzh_favoriteLast7Days
};
