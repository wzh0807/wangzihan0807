/**
 * 作者：王子涵
 * 建立时间：2026-12-07
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_bbAdminController 后台管理控制器
 * 功能简介：提供仪表盘统计、词书 / 单词 / 用户 3 个实体的分页列表、关键词搜索、
 *           新增、编辑、删除接口，供 admin.html 调用；所有接口需管理员身份。
 */

const { wzh_query } = require('../config/wzh_db');
const { wzh_ok, wzh_fail } = require('./wzh_bbCommon');

// 适配器：把 wzh_query 的返回行包装成 mysql2 的 [rows] 结构，
// 保持下方 SQL 调用写法统一（wzh_pool.query(...)[0] 即结果行）。
var wzh_pool = {
  query: async function (wzh_sql, wzh_params) {
    var wzh_rows = await wzh_query(wzh_sql, wzh_params);
    return [wzh_rows];
  }
};

/**
 * 功能名称：wzh_pageArgs
 * 功能简介：从查询串解析 page 与 size，page 最小 1，size 限制在 1-50，默认 8。
 */
function wzh_pageArgs(wzh_req) {
  var wzh_page = Math.max(1, parseInt(wzh_req.query.page, 10) || 1);
  var wzh_size = Math.min(50, Math.max(1, parseInt(wzh_req.query.size, 10) || 8));
  return { page: wzh_page, size: wzh_size, offset: (wzh_page - 1) * wzh_size };
}

/* ---------------- 仪表盘 ---------------- */

/**
 * 功能名称：wzh_dashboard
 * 功能简介：GET /api/bb/admin/stat/overview。返回词书/单词/用户/今日打卡总数、
 *           近 7 天打卡量、各词书单词数 Top10、单词难度分布，供图表渲染。
 */
async function wzh_dashboard(wzh_req, wzh_res) {
  var wzh_totals = await wzh_pool.query(
    'SELECT (SELECT COUNT(*) FROM wzh_bb_book) AS books,' +
    ' (SELECT COUNT(*) FROM wzh_bb_word) AS words,' +
    ' (SELECT COUNT(*) FROM wzh_bb_user) AS users,' +
    ' (SELECT COUNT(*) FROM wzh_bb_checkin WHERE checkin_date = CURDATE()) AS today_checkins'
  );
  var wzh_days = await wzh_pool.query(
    'SELECT DATE_FORMAT(checkin_date, "%m-%d") AS day, COUNT(*) AS total' +
    ' FROM wzh_bb_checkin WHERE checkin_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)' +
    ' GROUP BY checkin_date ORDER BY checkin_date ASC'
  );
  var wzh_books = await wzh_pool.query(
    'SELECT b.id, b.name, COUNT(w.id) AS total FROM wzh_bb_book b' +
    ' LEFT JOIN wzh_bb_word w ON w.book_id = b.id' +
    ' GROUP BY b.id, b.name ORDER BY total DESC, b.name ASC LIMIT 10'
  );
  var wzh_levels = await wzh_pool.query(
    'SELECT difficulty, COUNT(*) AS total FROM wzh_bb_word GROUP BY difficulty ORDER BY difficulty ASC'
  );

  wzh_ok(wzh_res, {
    totals: {
      books: Number(wzh_totals[0][0].books || 0),
      words: Number(wzh_totals[0][0].words || 0),
      users: Number(wzh_totals[0][0].users || 0),
      todayCheckins: Number(wzh_totals[0][0].today_checkins || 0)
    },
    checkinDays: wzh_days[0].map(function (wzh_row) {
      return { day: wzh_row.day, total: Number(wzh_row.total || 0) };
    }),
    bookWords: wzh_books[0].map(function (wzh_row) {
      return { id: wzh_row.id, name: wzh_row.name, total: Number(wzh_row.total || 0) };
    }),
    levels: wzh_levels[0].map(function (wzh_row) {
      return { level: Number(wzh_row.difficulty), total: Number(wzh_row.total || 0) };
    })
  });
}

/* ---------------- 词书管理 ---------------- */

/**
 * 功能名称：wzh_adminBookList
 * 功能简介：GET /api/bb/admin/books?page&size&kw。按名称/标签模糊搜索并分页，
 *           同时返回每本书的实际单词数。
 */
async function wzh_adminBookList(wzh_req, wzh_res) {
  var wzh_p = wzh_pageArgs(wzh_req);
  var wzh_kw = String(wzh_req.query.kw || '').trim();
  var wzh_where = '';
  var wzh_params = [];
  if (wzh_kw) {
    wzh_where = ' WHERE name LIKE ? OR tag LIKE ? OR level LIKE ?';
    wzh_params = ['%' + wzh_kw + '%', '%' + wzh_kw + '%', '%' + wzh_kw + '%'];
  }
  var wzh_count = await wzh_pool.query('SELECT COUNT(*) AS total FROM wzh_bb_book' + wzh_where, wzh_params);
  var wzh_rows = await wzh_pool.query(
    'SELECT b.*, (SELECT COUNT(*) FROM wzh_bb_word w WHERE w.book_id = b.id) AS real_words' +
    ' FROM wzh_bb_book b' + wzh_where.replace(/name/g, 'b.name').replace(/tag/g, 'b.tag').replace(/level/g, 'b.level') +
    ' ORDER BY b.sort ASC, b.id ASC LIMIT ? OFFSET ?',
    wzh_params.concat([wzh_p.size, wzh_p.offset])
  );

  wzh_ok(wzh_res, {
    total: Number(wzh_count[0][0].total || 0),
    page: wzh_p.page,
    size: wzh_p.size,
    list: wzh_rows[0].map(function (wzh_row) {
      return {
        id: wzh_row.id,
        name: wzh_row.name,
        level: wzh_row.level,
        tag: wzh_row.tag,
        description: wzh_row.description,
        totalWords: Number(wzh_row.real_words || 0),
        coverStart: wzh_row.cover_start,
        coverEnd: wzh_row.cover_end,
        sort: Number(wzh_row.sort || 0)
      };
    })
  });
}

/**
 * 功能名称：wzh_adminBookSave
 * 功能简介：POST /api/bb/admin/books 新增、PUT /api/bb/admin/books/:id 编辑。
 *           校验 id/name 必填，写库后返回最新记录。
 */
async function wzh_adminBookSave(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_id = String(wzh_req.params.id || wzh_body.id || '').trim();
  var wzh_name = String(wzh_body.name || '').trim();
  if (!wzh_id || !wzh_name) {
    return wzh_fail(wzh_res, '词书 id 与名称不能为空', 4001);
  }
  var wzh_values = [
    wzh_name.slice(0, 64),
    String(wzh_body.level || '').slice(0, 32),
    String(wzh_body.tag || '考试').slice(0, 32),
    String(wzh_body.description || '').slice(0, 255),
    String(wzh_body.coverStart || '#3ddc97').slice(0, 16),
    String(wzh_body.coverEnd || '#167a5b').slice(0, 16),
    Number(wzh_body.sort || 0)
  ];

  var wzh_exist = await wzh_pool.query('SELECT id FROM wzh_bb_book WHERE id = ?', [wzh_id]);
  if (wzh_exist[0].length) {
    await wzh_pool.query(
      'UPDATE wzh_bb_book SET name=?, level=?, tag=?, description=?, cover_start=?, cover_end=?, sort=? WHERE id=?',
      wzh_values.concat([wzh_id])
    );
    return wzh_ok(wzh_res, { id: wzh_id, action: 'update' }, '已更新');
  }
  await wzh_pool.query(
    'INSERT INTO wzh_bb_book (id, name, level, tag, description, cover_start, cover_end, sort, total_words)' +
    ' VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)',
    [wzh_id].concat(wzh_values)
  );
  wzh_ok(wzh_res, { id: wzh_id, action: 'create' }, '已新增');
}

/**
 * 功能名称：wzh_adminBookDelete
 * 功能简介：DELETE /api/bb/admin/books/:id。删除词书（外键级联删除其单词）。
 */
async function wzh_adminBookDelete(wzh_req, wzh_res) {
  var wzh_id = String(wzh_req.params.id || '').trim();
  var wzh_ret = await wzh_pool.query('DELETE FROM wzh_bb_book WHERE id = ?', [wzh_id]);
  if (!wzh_ret[0].affectedRows) {
    return wzh_fail(wzh_res, '词书不存在', 4041);
  }
  wzh_ok(wzh_res, null, '已删除');
}

/* ---------------- 单词管理 ---------------- */

/**
 * 功能名称：wzh_adminWordList
 * 功能简介：GET /api/bb/admin/words?page&size&kw&book_id。按单词/释义模糊搜索、
 *           按词书过滤并分页，附带词书名称。
 */
async function wzh_adminWordList(wzh_req, wzh_res) {
  var wzh_p = wzh_pageArgs(wzh_req);
  var wzh_kw = String(wzh_req.query.kw || '').trim();
  var wzh_bookId = String(wzh_req.query.book_id || '').trim();
  var wzh_conds = [];
  var wzh_params = [];
  if (wzh_kw) {
    wzh_conds.push('(w.word LIKE ? OR w.meaning LIKE ?)');
    wzh_params.push('%' + wzh_kw + '%', '%' + wzh_kw + '%');
  }
  if (wzh_bookId) {
    wzh_conds.push('w.book_id = ?');
    wzh_params.push(wzh_bookId);
  }
  var wzh_where = wzh_conds.length ? ' WHERE ' + wzh_conds.join(' AND ') : '';

  var wzh_count = await wzh_pool.query('SELECT COUNT(*) AS total FROM wzh_bb_word w' + wzh_where, wzh_params);
  var wzh_rows = await wzh_pool.query(
    'SELECT w.*, b.name AS book_name FROM wzh_bb_word w' +
    ' LEFT JOIN wzh_bb_book b ON b.id = w.book_id' + wzh_where +
    ' ORDER BY w.id ASC LIMIT ? OFFSET ?',
    wzh_params.concat([wzh_p.size, wzh_p.offset])
  );

  wzh_ok(wzh_res, {
    total: Number(wzh_count[0][0].total || 0),
    page: wzh_p.page,
    size: wzh_p.size,
    list: wzh_rows[0].map(function (wzh_row) {
      return {
        id: wzh_row.id,
        word: wzh_row.word,
        phoneticUk: wzh_row.phonetic_uk,
        phoneticUs: wzh_row.phonetic_us,
        meaning: wzh_row.meaning,
        meaningShort: wzh_row.meaning_short,
        difficulty: Number(wzh_row.difficulty || 1),
        bookId: wzh_row.book_id,
        bookName: wzh_row.book_name || ''
      };
    })
  });
}

/**
 * 功能名称：wzh_adminWordSave
 * 功能简介：POST /api/bb/admin/words 新增、PUT /api/bb/admin/words/:id 编辑。
 *           必填 word、meaning、book_id；词性/派生词/例句按 JSON 存储。
 */
async function wzh_adminWordSave(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_id = String(wzh_req.params.id || wzh_body.id || '').trim();
  var wzh_word = String(wzh_body.word || '').trim();
  var wzh_meaning = String(wzh_body.meaning || '').trim();
  var wzh_bookId = String(wzh_body.bookId || wzh_body.book_id || '').trim();
  if (!wzh_id || !wzh_word || !wzh_meaning || !wzh_bookId) {
    return wzh_fail(wzh_res, 'id、单词、释义、词书均不能为空', 4002);
  }
  var wzh_book = await wzh_pool.query('SELECT id FROM wzh_bb_book WHERE id = ?', [wzh_bookId]);
  if (!wzh_book[0].length) {
    return wzh_fail(wzh_res, '所属词书不存在', 4003);
  }
  var wzh_pos = Array.isArray(wzh_body.pos) ? wzh_body.pos : [];
  var wzh_derivatives = Array.isArray(wzh_body.derivatives) ? wzh_body.derivatives : [];
  var wzh_examples = Array.isArray(wzh_body.examples) ? wzh_body.examples : [];
  var wzh_values = [
    wzh_word.slice(0, 64),
    String(wzh_body.phoneticUk || '').slice(0, 64),
    String(wzh_body.phoneticUs || '').slice(0, 64),
    JSON.stringify(wzh_pos),
    wzh_meaning.slice(0, 255),
    String(wzh_body.meaningShort || '').slice(0, 64),
    String(wzh_body.root || '').slice(0, 128),
    JSON.stringify(wzh_derivatives),
    JSON.stringify(wzh_examples),
    Math.min(3, Math.max(1, Number(wzh_body.difficulty || 1))),
    wzh_bookId
  ];

  var wzh_exist = await wzh_pool.query('SELECT id FROM wzh_bb_word WHERE id = ?', [wzh_id]);
  if (wzh_exist[0].length) {
    await wzh_pool.query(
      'UPDATE wzh_bb_word SET word=?, phonetic_uk=?, phonetic_us=?, pos=?, meaning=?, meaning_short=?,' +
      ' root=?, derivatives=?, examples=?, difficulty=?, book_id=? WHERE id=?',
      wzh_values.concat([wzh_id])
    );
    return wzh_ok(wzh_res, { id: wzh_id, action: 'update' }, '已更新');
  }
  await wzh_pool.query(
    'INSERT INTO wzh_bb_word (word, phonetic_uk, phonetic_us, pos, meaning, meaning_short,' +
    ' root, derivatives, examples, difficulty, book_id, id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    wzh_values.concat([wzh_id])
  );
  wzh_ok(wzh_res, { id: wzh_id, action: 'create' }, '已新增');
}

/**
 * 功能名称：wzh_adminWordDelete
 * 功能简介：DELETE /api/bb/admin/words/:id。删除单词，级联清理进度与错题。
 */
async function wzh_adminWordDelete(wzh_req, wzh_res) {
  var wzh_id = String(wzh_req.params.id || '').trim();
  var wzh_ret = await wzh_pool.query('DELETE FROM wzh_bb_word WHERE id = ?', [wzh_id]);
  if (!wzh_ret[0].affectedRows) {
    return wzh_fail(wzh_res, '单词不存在', 4042);
  }
  wzh_ok(wzh_res, null, '已删除');
}

/* ---------------- 用户管理 ---------------- */

/**
 * 功能名称：wzh_adminUserList
 * 功能简介：GET /api/bb/admin/users?page&size&kw。按用户名/昵称搜索并分页，
 *           返回学习词数、错题数与打卡次数，不返回密码哈希。
 */
async function wzh_adminUserList(wzh_req, wzh_res) {
  var wzh_p = wzh_pageArgs(wzh_req);
  var wzh_kw = String(wzh_req.query.kw || '').trim();
  var wzh_where = '';
  var wzh_params = [];
  if (wzh_kw) {
    wzh_where = ' WHERE username LIKE ? OR nickname LIKE ?';
    wzh_params = ['%' + wzh_kw + '%', '%' + wzh_kw + '%'];
  }
  var wzh_count = await wzh_pool.query('SELECT COUNT(*) AS total FROM wzh_bb_user' + wzh_where, wzh_params);
  var wzh_rows = await wzh_pool.query(
    'SELECT u.id, u.username, u.nickname, u.avatar_color, DATE_FORMAT(u.created_at, "%Y-%m-%d") AS created_at,' +
    ' (SELECT COUNT(*) FROM wzh_bb_progress p WHERE p.user_id = u.id) AS learned,' +
    ' (SELECT COUNT(*) FROM wzh_bb_wrong w2 WHERE w2.user_id = u.id) AS wrongs,' +
    ' (SELECT COUNT(*) FROM wzh_bb_checkin c WHERE c.user_id = u.id) AS checkins' +
    ' FROM wzh_bb_user u' + wzh_where + ' ORDER BY u.id ASC LIMIT ? OFFSET ?',
    wzh_params.concat([wzh_p.size, wzh_p.offset])
  );

  wzh_ok(wzh_res, {
    total: Number(wzh_count[0][0].total || 0),
    page: wzh_p.page,
    size: wzh_p.size,
    list: wzh_rows[0].map(function (wzh_row) {
      return {
        id: wzh_row.id,
        username: wzh_row.username,
        nickname: wzh_row.nickname,
        avatarColor: wzh_row.avatar_color,
        createdAt: wzh_row.created_at,
        learned: Number(wzh_row.learned || 0),
        wrongs: Number(wzh_row.wrongs || 0),
        checkins: Number(wzh_row.checkins || 0)
      };
    })
  });
}

/**
 * 功能名称：wzh_adminUserSave
 * 功能简介：PUT /api/bb/admin/users/:id。仅允许修改昵称与头像底色。
 */
async function wzh_adminUserSave(wzh_req, wzh_res) {
  var wzh_id = Number(wzh_req.params.id);
  var wzh_body = wzh_req.body || {};
  var wzh_nickname = String(wzh_body.nickname || '').trim();
  if (!wzh_id || !wzh_nickname) {
    return wzh_fail(wzh_res, '用户 id 与昵称不能为空', 4004);
  }
  await wzh_pool.query(
    'UPDATE wzh_bb_user SET nickname = ?, avatar_color = ? WHERE id = ?',
    [wzh_nickname.slice(0, 32), String(wzh_body.avatarColor || '#3ddc97').slice(0, 16), wzh_id]
  );
  wzh_ok(wzh_res, null, '已更新');
}

/**
 * 功能名称：wzh_adminUserDelete
 * 功能简介：DELETE /api/bb/admin/users/:id。禁止删除管理员账号自身；
 *           级联删除令牌、进度、错题与打卡。
 */
async function wzh_adminUserDelete(wzh_req, wzh_res) {
  var wzh_id = Number(wzh_req.params.id);
  if (wzh_id === wzh_req.wzh_user.id) {
    return wzh_fail(wzh_res, '不能删除当前登录的管理员账号', 4005);
  }
  var wzh_ret = await wzh_pool.query('DELETE FROM wzh_bb_user WHERE id = ?', [wzh_id]);
  if (!wzh_ret[0].affectedRows) {
    return wzh_fail(wzh_res, '用户不存在', 4043);
  }
  wzh_ok(wzh_res, null, '已删除');
}

module.exports = {
  wzh_dashboard: wzh_dashboard,
  wzh_adminBookList: wzh_adminBookList,
  wzh_adminBookSave: wzh_adminBookSave,
  wzh_adminBookDelete: wzh_adminBookDelete,
  wzh_adminWordList: wzh_adminWordList,
  wzh_adminWordSave: wzh_adminWordSave,
  wzh_adminWordDelete: wzh_adminWordDelete,
  wzh_adminUserList: wzh_adminUserList,
  wzh_adminUserSave: wzh_adminUserSave,
  wzh_adminUserDelete: wzh_adminUserDelete
};
