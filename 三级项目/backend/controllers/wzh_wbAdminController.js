/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_wbAdminController 背单词后台控制器
 * 功能简介：处理 /api/admin/wb 下的单词、词书、用户的增删改查（搜索 + 分页）、
 *           分类下拉与统计概览；仅供 role='admin' 的登录用户调用。
 */

const wzh_fs = require('fs');
const wzh_path = require('path');
const wzh_model = require('../models/wzh_wbModel');
const { wzh_hashPassword } = require('../config/wzh_auth');

/**
 * 功能名称：wzh_normalizeJsonField
 * 功能简介：把后台表单提交的 pos/derivatives/examples 统一转成 JSON 字符串：
 *           数组直接序列化；已是 JSON 字符串则保留；普通文本按换行或逗号拆成数组。
 */
function wzh_normalizeJsonField(wzh_value) {
  if (Array.isArray(wzh_value)) {
    return JSON.stringify(wzh_value);
  }
  if (wzh_value === null || wzh_value === undefined) {
    return '';
  }
  var wzh_text = String(wzh_value).trim();
  if (!wzh_text) {
    return '';
  }
  if (wzh_text.charAt(0) === '[' || wzh_text.charAt(0) === '{') {
    try {
      JSON.parse(wzh_text);
      return wzh_text;
    } catch (wzh_err) {
      // 不是合法 JSON，继续按普通文本拆分
    }
  }
  var wzh_list = wzh_text.split(/[\n,]/).map(function (wzh_item) {
    return wzh_item.trim();
  }).filter(Boolean);
  return JSON.stringify(wzh_list);
}

/**
 * 功能名称：wzh_normalizeTags
 * 功能简介：把 tags 统一成逗号分隔字符串：数组用逗号连接，字符串原样去空格。
 */
function wzh_normalizeTags(wzh_value) {
  if (Array.isArray(wzh_value)) {
    return wzh_value.join(',');
  }
  return wzh_value === null || wzh_value === undefined ? '' : String(wzh_value).trim();
}

/**
 * 功能名称：wzh_toInt
 * 功能简介：把值转成整数，非法时返回默认值，用于 frequency/difficulty 等数字字段。
 */
function wzh_toInt(wzh_value, wzh_default) {
  var wzh_n = parseInt(wzh_value, 10);
  return Number.isFinite(wzh_n) ? wzh_n : wzh_default;
}

/**
 * 功能名称：wzh_toNumber
 * 功能简介：把值转成浮点数，非法时返回默认值，用于 rating 字段。
 */
function wzh_toNumber(wzh_value, wzh_default) {
  var wzh_n = Number(wzh_value);
  return Number.isFinite(wzh_n) ? wzh_n : wzh_default;
}

/**
 * 功能名称：wzh_genId
 * 功能简介：为新单词/词书生成 32 位以内的字符串主键：前缀 + 时间戳 base36 + 4 位随机数。
 */
function wzh_genId(wzh_prefix) {
  return wzh_prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/* ------------------------------ 单词管理 ------------------------------ */

/**
 * 功能名称：wzh_adminWords
 * 功能简介：GET /api/admin/wb/words，按 kw 搜索并分页返回单词列表。
 */
async function wzh_adminWords(wzh_req, wzh_res) {
  try {
    var wzh_data = await wzh_model.wzh_adminListWords({
      kw: wzh_req.query.kw,
      page: wzh_req.query.page,
      size: wzh_req.query.size
    });
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_data });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '单词列表获取失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_adminCreateWord
 * 功能简介：POST /api/admin/wb/words，新增单词；未传 id 时自动生成，book_id 需存在。
 */
async function wzh_adminCreateWord(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_word = String(wzh_body.word || '').trim();
  if (!wzh_word) {
    return wzh_res.json({ code: -1, msg: '单词拼写 word 不能为空', data: null });
  }

  try {
    var wzh_bookId = wzh_body.book_id ? String(wzh_body.book_id).trim() : '';
    if (wzh_bookId) {
      var wzh_book = await wzh_model.wzh_findBookById(wzh_bookId);
      if (!wzh_book) {
        return wzh_res.json({ code: -1, msg: '所属词书不存在：' + wzh_bookId, data: null });
      }
    }

    var wzh_id = wzh_body.id ? String(wzh_body.id).trim() : wzh_genId('w');
    var wzh_exists = await wzh_model.wzh_findWordById(wzh_id);
    if (wzh_exists) {
      return wzh_res.json({ code: -1, msg: '单词 id 已存在：' + wzh_id, data: null });
    }

    await wzh_model.wzh_createWord({
      id: wzh_id,
      book_id: wzh_bookId,
      word: wzh_word,
      phonetic_uk: String(wzh_body.phonetic_uk || '').trim(),
      phonetic_us: String(wzh_body.phonetic_us || '').trim(),
      pos: wzh_normalizeJsonField(wzh_body.pos),
      meaning: String(wzh_body.meaning || '').trim(),
      meaning_short: String(wzh_body.meaning_short || '').trim(),
      root: String(wzh_body.root || '').trim(),
      derivatives: wzh_normalizeJsonField(wzh_body.derivatives),
      examples: wzh_normalizeJsonField(wzh_body.examples),
      frequency: wzh_toInt(wzh_body.frequency, 0),
      difficulty: wzh_toInt(wzh_body.difficulty, 1)
    });

    wzh_res.json({ code: 0, msg: '单词新增成功', data: { id: wzh_id } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '单词新增失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_adminUpdateWord
 * 功能简介：PUT /api/admin/wb/words/:id，按 id 更新单词；未传字段沿用旧值，避免误清空。
 */
async function wzh_adminUpdateWord(wzh_req, wzh_res) {
  var wzh_id = String(wzh_req.params.id || '').trim();
  var wzh_body = wzh_req.body || {};

  try {
    var wzh_old = await wzh_model.wzh_findWordById(wzh_id);
    if (!wzh_old) {
      return wzh_res.json({ code: -1, msg: '单词不存在：' + wzh_id, data: null });
    }

    var wzh_bookId = wzh_body.book_id !== undefined ? String(wzh_body.book_id || '').trim() : wzh_old.book_id;
    if (wzh_bookId) {
      var wzh_book = await wzh_model.wzh_findBookById(wzh_bookId);
      if (!wzh_book) {
        return wzh_res.json({ code: -1, msg: '所属词书不存在：' + wzh_bookId, data: null });
      }
    }

    var wzh_word = wzh_body.word !== undefined ? String(wzh_body.word).trim() : wzh_old.word;
    if (!wzh_word) {
      return wzh_res.json({ code: -1, msg: '单词拼写 word 不能为空', data: null });
    }

    function wzh_pick(wzh_key, wzh_fallback) {
      if (wzh_body[wzh_key] === undefined) {
        return wzh_fallback;
      }
      return wzh_body[wzh_key] === null ? '' : String(wzh_body[wzh_key]).trim();
    }

    await wzh_model.wzh_updateWord(wzh_id, {
      book_id: wzh_bookId,
      word: wzh_word,
      phonetic_uk: wzh_pick('phonetic_uk', wzh_old.phonetic_uk),
      phonetic_us: wzh_pick('phonetic_us', wzh_old.phonetic_us),
      pos: wzh_body.pos !== undefined ? wzh_normalizeJsonField(wzh_body.pos) : wzh_old.pos,
      meaning: wzh_pick('meaning', wzh_old.meaning),
      meaning_short: wzh_pick('meaning_short', wzh_old.meaning_short),
      root: wzh_pick('root', wzh_old.root),
      derivatives: wzh_body.derivatives !== undefined ? wzh_normalizeJsonField(wzh_body.derivatives) : wzh_old.derivatives,
      examples: wzh_body.examples !== undefined ? wzh_normalizeJsonField(wzh_body.examples) : wzh_old.examples,
      frequency: wzh_body.frequency !== undefined ? wzh_toInt(wzh_body.frequency, 0) : wzh_old.frequency,
      difficulty: wzh_body.difficulty !== undefined ? wzh_toInt(wzh_body.difficulty, 1) : wzh_old.difficulty
    });

    wzh_res.json({ code: 0, msg: '单词更新成功', data: { id: wzh_id } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '单词更新失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_adminDeleteWord
 * 功能简介：DELETE /api/admin/wb/words/:id，删除单词及其收藏记录。
 */
async function wzh_adminDeleteWord(wzh_req, wzh_res) {
  var wzh_id = String(wzh_req.params.id || '').trim();
  try {
    var wzh_old = await wzh_model.wzh_findWordById(wzh_id);
    if (!wzh_old) {
      return wzh_res.json({ code: -1, msg: '单词不存在：' + wzh_id, data: null });
    }
    await wzh_model.wzh_deleteWord(wzh_id);
    wzh_res.json({ code: 0, msg: '单词已删除', data: { id: wzh_id } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '单词删除失败：' + wzh_err.message, data: null });
  }
}

/* ------------------------------ 词书管理 ------------------------------ */

/**
 * 功能名称：wzh_adminBooks
 * 功能简介：GET /api/admin/wb/books，按 kw 搜索并分页返回词书（含分类名称）。
 */
async function wzh_adminBooks(wzh_req, wzh_res) {
  try {
    var wzh_data = await wzh_model.wzh_adminListBooks({
      kw: wzh_req.query.kw,
      page: wzh_req.query.page,
      size: wzh_req.query.size
    });
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_data });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '词书列表获取失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_adminCreateBook
 * 功能简介：POST /api/admin/wb/books，新增词书；未传 id 时自动生成。
 */
async function wzh_adminCreateBook(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_name = String(wzh_body.name || '').trim();
  if (!wzh_name) {
    return wzh_res.json({ code: -1, msg: '词书名称 name 不能为空', data: null });
  }

  try {
    var wzh_id = wzh_body.id ? String(wzh_body.id).trim() : wzh_genId('bk');
    var wzh_exists = await wzh_model.wzh_findBookById(wzh_id);
    if (wzh_exists) {
      return wzh_res.json({ code: -1, msg: '词书 id 已存在：' + wzh_id, data: null });
    }

    await wzh_model.wzh_createBook({
      id: wzh_id,
      category_id: String(wzh_body.category_id || '').trim(),
      name: wzh_name,
      level: String(wzh_body.level || '').trim(),
      cover: String(wzh_body.cover || '').trim() || ('images/word/cover-' + wzh_id + '.svg'),
      total_words: wzh_toInt(wzh_body.total_words, 0),
      learned: wzh_toInt(wzh_body.learned, 0),
      progress: wzh_toInt(wzh_body.progress, 0),
      rating: wzh_toNumber(wzh_body.rating, 0),
      users: wzh_toInt(wzh_body.users, 0),
      tags: wzh_normalizeTags(wzh_body.tags),
      description: String(wzh_body.description || '').trim()
    });

    wzh_res.json({ code: 0, msg: '词书新增成功', data: { id: wzh_id } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '词书新增失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_adminUpdateBook
 * 功能简介：PUT /api/admin/wb/books/:id，按 id 更新词书；未传字段沿用旧值。
 */
async function wzh_adminUpdateBook(wzh_req, wzh_res) {
  var wzh_id = String(wzh_req.params.id || '').trim();
  var wzh_body = wzh_req.body || {};

  try {
    var wzh_old = await wzh_model.wzh_findBookById(wzh_id);
    if (!wzh_old) {
      return wzh_res.json({ code: -1, msg: '词书不存在：' + wzh_id, data: null });
    }

    var wzh_name = wzh_body.name !== undefined ? String(wzh_body.name).trim() : wzh_old.name;
    if (!wzh_name) {
      return wzh_res.json({ code: -1, msg: '词书名称 name 不能为空', data: null });
    }

    function wzh_pickBook(wzh_key, wzh_fallback) {
      if (wzh_body[wzh_key] === undefined) {
        return wzh_fallback;
      }
      return wzh_body[wzh_key] === null ? '' : String(wzh_body[wzh_key]).trim();
    }

    await wzh_model.wzh_updateBook(wzh_id, {
      category_id: wzh_pickBook('category_id', wzh_old.category_id),
      name: wzh_name,
      level: wzh_pickBook('level', wzh_old.level),
      cover: wzh_pickBook('cover', wzh_old.cover),
      total_words: wzh_body.total_words !== undefined ? wzh_toInt(wzh_body.total_words, 0) : wzh_old.total_words,
      learned: wzh_body.learned !== undefined ? wzh_toInt(wzh_body.learned, 0) : wzh_old.learned,
      progress: wzh_body.progress !== undefined ? wzh_toInt(wzh_body.progress, 0) : wzh_old.progress,
      rating: wzh_body.rating !== undefined ? wzh_toNumber(wzh_body.rating, 0) : wzh_old.rating,
      users: wzh_body.users !== undefined ? wzh_toInt(wzh_body.users, 0) : wzh_old.users,
      tags: wzh_body.tags !== undefined ? wzh_normalizeTags(wzh_body.tags) : wzh_old.tags,
      description: wzh_pickBook('description', wzh_old.description)
    });

    wzh_res.json({ code: 0, msg: '词书更新成功', data: { id: wzh_id } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '词书更新失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_adminDeleteBook
 * 功能简介：DELETE /api/admin/wb/books/:id，删除词书及其下属单词。
 */
async function wzh_adminDeleteBook(wzh_req, wzh_res) {
  var wzh_id = String(wzh_req.params.id || '').trim();
  try {
    var wzh_old = await wzh_model.wzh_findBookById(wzh_id);
    if (!wzh_old) {
      return wzh_res.json({ code: -1, msg: '词书不存在：' + wzh_id, data: null });
    }
    await wzh_model.wzh_deleteBook(wzh_id);
    wzh_res.json({ code: 0, msg: '词书已删除', data: { id: wzh_id } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '词书删除失败：' + wzh_err.message, data: null });
  }
}

/* ------------------------------ 用户管理 ------------------------------ */

/**
 * 功能名称：wzh_adminUsers
 * 功能简介：GET /api/admin/wb/users，按用户名/昵称搜索并分页返回用户（不含密码哈希）。
 */
async function wzh_adminUsers(wzh_req, wzh_res) {
  try {
    var wzh_data = await wzh_model.wzh_adminListUsers({
      kw: wzh_req.query.kw,
      page: wzh_req.query.page,
      size: wzh_req.query.size
    });
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_data });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '用户列表获取失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_adminCreateUser
 * 功能简介：POST /api/admin/wb/users，新增用户；用户名唯一，密码必填且加密入库。
 */
async function wzh_adminCreateUser(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_username = String(wzh_body.username || '').trim();
  var wzh_password = typeof wzh_body.password === 'string' ? wzh_body.password : '';
  var wzh_role = wzh_body.role === 'admin' ? 'admin' : 'user';

  if (!/^[A-Za-z0-9_]{3,20}$/.test(wzh_username)) {
    return wzh_res.json({ code: -1, msg: '用户名需为 3~20 位字母、数字或下划线', data: null });
  }
  if (wzh_password.length < 6) {
    return wzh_res.json({ code: -1, msg: '密码长度至少 6 位', data: null });
  }

  try {
    var wzh_exists = await wzh_model.wzh_findUserByUsername(wzh_username);
    if (wzh_exists) {
      return wzh_res.json({ code: -1, msg: '用户名已存在：' + wzh_username, data: null });
    }

    var wzh_result = await wzh_model.wzh_createUser({
      username: wzh_username,
      password_hash: wzh_hashPassword(wzh_password),
      nickname: String(wzh_body.nickname || '').trim() || wzh_username,
      avatar: String(wzh_body.avatar || '').trim(),
      role: wzh_role
    });

    wzh_res.json({ code: 0, msg: '用户新增成功', data: { id: wzh_result.insertId } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '用户新增失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_adminUpdateUser
 * 功能简介：PUT /api/admin/wb/users/:id，更新用户；密码为空则保留原哈希，非空则重新加密。
 */
async function wzh_adminUpdateUser(wzh_req, wzh_res) {
  var wzh_id = Number(wzh_req.params.id);
  var wzh_body = wzh_req.body || {};

  if (!Number.isFinite(wzh_id) || wzh_id < 1) {
    return wzh_res.json({ code: -1, msg: '用户 id 不合法', data: null });
  }

  try {
    var wzh_old = await wzh_model.wzh_findUserById(wzh_id);
    if (!wzh_old) {
      return wzh_res.json({ code: -1, msg: '用户不存在：' + wzh_id, data: null });
    }

    var wzh_username = wzh_body.username !== undefined ? String(wzh_body.username).trim() : wzh_old.username;
    if (!/^[A-Za-z0-9_]{3,20}$/.test(wzh_username)) {
      return wzh_res.json({ code: -1, msg: '用户名需为 3~20 位字母、数字或下划线', data: null });
    }
    if (wzh_username !== wzh_old.username) {
      var wzh_dup = await wzh_model.wzh_findUserByUsername(wzh_username);
      if (wzh_dup && Number(wzh_dup.id) !== wzh_id) {
        return wzh_res.json({ code: -1, msg: '用户名已存在：' + wzh_username, data: null });
      }
    }

    var wzh_password = typeof wzh_body.password === 'string' ? wzh_body.password : '';
    if (wzh_password && wzh_password.length < 6) {
      return wzh_res.json({ code: -1, msg: '新密码长度至少 6 位', data: null });
    }

    var wzh_role = wzh_body.role !== undefined
      ? (wzh_body.role === 'admin' ? 'admin' : 'user')
      : (wzh_old.role || 'user');

    await wzh_model.wzh_updateUser(wzh_id, {
      username: wzh_username,
      nickname: wzh_body.nickname !== undefined ? String(wzh_body.nickname).trim() : wzh_old.nickname,
      avatar: wzh_body.avatar !== undefined ? String(wzh_body.avatar).trim() : wzh_old.avatar,
      role: wzh_role,
      password_hash: wzh_password ? wzh_hashPassword(wzh_password) : wzh_old.password_hash
    });

    wzh_res.json({ code: 0, msg: '用户更新成功', data: { id: wzh_id } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '用户更新失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_adminDeleteUser
 * 功能简介：DELETE /api/admin/wb/users/:id，删除用户及其 token/收藏；
 *           禁止删除当前登录的管理员自己。
 */
async function wzh_adminDeleteUser(wzh_req, wzh_res) {
  var wzh_id = Number(wzh_req.params.id);
  if (!Number.isFinite(wzh_id) || wzh_id < 1) {
    return wzh_res.json({ code: -1, msg: '用户 id 不合法', data: null });
  }
  if (Number(wzh_req.wzh_user.id) === wzh_id) {
    return wzh_res.json({ code: -1, msg: '不能删除当前登录的账号', data: null });
  }

  try {
    var wzh_old = await wzh_model.wzh_findUserById(wzh_id);
    if (!wzh_old) {
      return wzh_res.json({ code: -1, msg: '用户不存在：' + wzh_id, data: null });
    }
    await wzh_model.wzh_deleteUser(wzh_id);
    wzh_res.json({ code: 0, msg: '用户已删除', data: { id: wzh_id } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '用户删除失败：' + wzh_err.message, data: null });
  }
}

/* ------------------------------ 分类与统计 ------------------------------ */

/**
 * 功能名称：wzh_adminCategories
 * 功能简介：GET /api/admin/wb/categories，返回分类下拉数据（含各分类词书数，无需分页）。
 */
async function wzh_adminCategories(wzh_req, wzh_res) {
  try {
    var wzh_list = await wzh_model.wzh_listCategories();
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_list });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '分类获取失败：' + wzh_err.message, data: [] });
  }
}

/**
 * 功能名称：wzh_adminStatsOverview
 * 功能简介：GET /api/admin/wb/stats/overview，返回四类总量、各分类词书数，
 *           以及近 7 天每日收藏数（无数据补 0，日期格式 MM-DD）。
 */
async function wzh_adminStatsOverview(wzh_req, wzh_res) {
  try {
    var wzh_totals = await wzh_model.wzh_statsTotals();
    var wzh_categories = await wzh_model.wzh_listCategories();
    var wzh_rows = await wzh_model.wzh_favoriteLast7Days();

    var wzh_countMap = {};
    wzh_rows.forEach(function (wzh_row) {
      wzh_countMap[wzh_row.date] = Number(wzh_row.count || 0);
    });

    function wzh_pad(wzh_n) {
      return wzh_n < 10 ? '0' + wzh_n : String(wzh_n);
    }

    var wzh_last7Days = [];
    for (var wzh_i = 6; wzh_i >= 0; wzh_i--) {
      var wzh_day = new Date();
      wzh_day.setDate(wzh_day.getDate() - wzh_i);
      var wzh_key = wzh_pad(wzh_day.getMonth() + 1) + '-' + wzh_pad(wzh_day.getDate());
      wzh_last7Days.push({ date: wzh_key, count: wzh_countMap[wzh_key] || 0 });
    }

    wzh_res.json({
      code: 0,
      msg: 'ok',
      data: {
        totals: {
          words: wzh_totals.words,
          books: wzh_totals.books,
          users: wzh_totals.users,
          favorites: wzh_totals.favorites
        },
        categoryCounts: wzh_categories.map(function (wzh_c) {
          return { name: wzh_c.name, count: Number(wzh_c.count || 0) };
        }),
        last7Days: wzh_last7Days
      }
    });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '统计概览获取失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_adminUploadImage
 * 功能简介：接收前端以 Base64 提交的图片（data:image/xxx;base64,...），
 *           校验格式与体积后写入 frontend/images/word/ 并返回相对路径，
 *           供词书封面等字段直接使用；仅管理员可调用。
 */
function wzh_adminUploadImage(wzh_req, wzh_res) {
  try {
    var wzh_dataUrl = String((wzh_req.body && wzh_req.body.data) || '');
    var wzh_match = wzh_dataUrl.match(/^data:image\/([a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
    if (!wzh_match) {
      wzh_res.json({ code: -1, msg: '图片数据格式不正确，请重新选择文件', data: null });
      return;
    }

    var wzh_ext = wzh_match[1].toLowerCase();
    if (wzh_ext === 'jpeg') wzh_ext = 'jpg';
    if (wzh_ext === 'svg+xml') wzh_ext = 'svg';
    if (['png', 'jpg', 'gif', 'webp', 'svg'].indexOf(wzh_ext) === -1) {
      wzh_res.json({ code: -1, msg: '仅支持 png / jpg / gif / webp / svg 图片', data: null });
      return;
    }

    var wzh_buffer = Buffer.from(wzh_match[2], 'base64');
    if (!wzh_buffer.length) {
      wzh_res.json({ code: -1, msg: '图片内容为空，请重新选择', data: null });
      return;
    }
    if (wzh_buffer.length > 3 * 1024 * 1024) {
      wzh_res.json({ code: -1, msg: '图片超过 3MB，请压缩后再上传', data: null });
      return;
    }

    var wzh_dir = wzh_path.join(__dirname, '..', '..', 'frontend', 'images', 'word');
    wzh_fs.mkdirSync(wzh_dir, { recursive: true });
    var wzh_fileName = 'cover-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '.' + wzh_ext;
    wzh_fs.writeFileSync(wzh_path.join(wzh_dir, wzh_fileName), wzh_buffer);
    console.log('[admin] 图片已保存：images/word/' + wzh_fileName);

    wzh_res.json({ code: 0, msg: 'ok', data: { url: 'images/word/' + wzh_fileName } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '图片保存失败：' + wzh_err.message, data: null });
  }
}

module.exports = {
  wzh_adminUploadImage: wzh_adminUploadImage,
  wzh_adminWords: wzh_adminWords,
  wzh_adminCreateWord: wzh_adminCreateWord,
  wzh_adminUpdateWord: wzh_adminUpdateWord,
  wzh_adminDeleteWord: wzh_adminDeleteWord,
  wzh_adminBooks: wzh_adminBooks,
  wzh_adminCreateBook: wzh_adminCreateBook,
  wzh_adminUpdateBook: wzh_adminUpdateBook,
  wzh_adminDeleteBook: wzh_adminDeleteBook,
  wzh_adminUsers: wzh_adminUsers,
  wzh_adminCreateUser: wzh_adminCreateUser,
  wzh_adminUpdateUser: wzh_adminUpdateUser,
  wzh_adminDeleteUser: wzh_adminDeleteUser,
  wzh_adminCategories: wzh_adminCategories,
  wzh_adminStatsOverview: wzh_adminStatsOverview
};
