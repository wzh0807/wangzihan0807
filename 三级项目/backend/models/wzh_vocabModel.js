/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_vocabModel 词汇扩充数据模型
 * 功能简介：负责词汇的增删改查与批量导入，全部使用参数化 SQL；
 *           单条写入依赖唯一键 uk_book_word 防重，批量导入在事务中执行，
 *           任何一条校验失败都整批回滚，保证数据完整。
 *           所有函数支持传入自定义 db 执行器，便于测试注入连接。
 */

const { wzh_query, wzh_transaction } = require('../config/wzh_db');
const wzh_rules = require('./wzh_vocabRules');

// 默认执行器：真实连接池；测试可替换为绑定事务连接的包装对象
var wzh_vocabDb = {
  query: wzh_query,
  transaction: wzh_transaction
};

// 与 wzh_wb_word 表对应的可写字段，顺序固定，供插入/更新共用
var wzh_vocabColumns = [
  'book_id', 'category_id', 'unit', 'word', 'phonetic_uk', 'phonetic_us',
  'pos', 'meaning', 'meaning_short', 'root', 'derivatives', 'examples',
  'frequency', 'difficulty', 'tags'
];

/**
 * 功能名称：wzh_vocabPickDb
 * 功能简介：返回调用方传入的 db 执行器，未传时使用真实连接池。
 */
function wzh_vocabPickDb(wzh_db) {
  return wzh_db || wzh_vocabDb;
}

/**
 * 功能名称：wzh_vocabGenId
 * 功能简介：生成 32 位以内的词汇主键：v + 时间戳 36 进制 + 4 位随机串。
 */
function wzh_vocabGenId() {
  return ('v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).slice(0, 32);
}

/**
 * 功能名称：wzh_vocabWhere
 * 功能简介：根据筛选条件拼出 WHERE 片段与参数：
 *           支持关键词（单词或释义）、词书、分类、单元、难度、标签。
 */
function wzh_vocabWhere(wzh_opts) {
  var wzh_body = wzh_opts || {};
  var wzh_where = [];
  var wzh_params = [];

  var wzh_kw = String(wzh_body.kw || '').trim();
  if (wzh_kw) {
    wzh_where.push('(word LIKE ? OR meaning LIKE ?)');
    wzh_params.push('%' + wzh_kw + '%', '%' + wzh_kw + '%');
  }
  if (wzh_body.book_id) {
    wzh_where.push('book_id = ?');
    wzh_params.push(String(wzh_body.book_id));
  }
  if (wzh_body.category_id) {
    wzh_where.push('category_id = ?');
    wzh_params.push(String(wzh_body.category_id));
  }
  if (wzh_body.unit) {
    wzh_where.push('unit = ?');
    wzh_params.push(String(wzh_body.unit));
  }
  var wzh_difficulty = parseInt(wzh_body.difficulty, 10);
  if (Number.isFinite(wzh_difficulty) && wzh_difficulty >= 1 && wzh_difficulty <= 5) {
    wzh_where.push('difficulty = ?');
    wzh_params.push(wzh_difficulty);
  }
  if (wzh_body.tag) {
    wzh_where.push('FIND_IN_SET(?, tags)');
    wzh_params.push(String(wzh_body.tag));
  }

  return {
    sql: wzh_where.length ? ' WHERE ' + wzh_where.join(' AND ') : '',
    params: wzh_params
  };
}

/**
 * 功能名称：wzh_vocabList
 * 功能简介：分页查询词汇，支持关键词/词书/分类/单元/难度/标签筛选；
 *           返回 { total, page, size, list }。
 */
async function wzh_vocabList(wzh_opts, wzh_db) {
  var wzh_body = wzh_opts || {};
  var wzh_exec = wzh_vocabPickDb(wzh_db);
  var wzh_page = parseInt(wzh_body.page, 10);
  var wzh_size = parseInt(wzh_body.size, 10);
  if (!Number.isFinite(wzh_page) || wzh_page < 1) wzh_page = 1;
  if (!Number.isFinite(wzh_size) || wzh_size < 1) wzh_size = 20;
  if (wzh_size > 100) wzh_size = 100;

  var wzh_filter = wzh_vocabWhere(wzh_body);
  var wzh_countRows = await wzh_exec.query(
    'SELECT COUNT(*) AS total FROM wzh_wb_word' + wzh_filter.sql,
    wzh_filter.params
  );
  var wzh_rows = await wzh_exec.query(
    'SELECT id, book_id, category_id, unit, word, phonetic_uk, phonetic_us, pos,' +
    '       meaning, meaning_short, root, derivatives, examples, frequency,' +
    '       difficulty, tags, created_at, updated_at' +
    '  FROM wzh_wb_word' + wzh_filter.sql +
    ' ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?',
    wzh_filter.params.concat([wzh_size, (wzh_page - 1) * wzh_size])
  );

  return {
    total: Number(wzh_countRows[0].total),
    page: wzh_page,
    size: wzh_size,
    list: wzh_rows
  };
}

/**
 * 功能名称：wzh_vocabGet
 * 功能简介：按 id 查询单个词汇，不存在时返回 null。
 */
async function wzh_vocabGet(wzh_id, wzh_db) {
  var wzh_rows = await wzh_vocabPickDb(wzh_db).query(
    'SELECT id, book_id, category_id, unit, word, phonetic_uk, phonetic_us, pos,' +
    '       meaning, meaning_short, root, derivatives, examples, frequency,' +
    '       difficulty, tags, created_at, updated_at' +
    '  FROM wzh_wb_word WHERE id = ? LIMIT 1',
    [String(wzh_id)]
  );
  return wzh_rows[0] || null;
}

/**
 * 功能名称：wzh_vocabBookExists
 * 功能简介：校验词书是否存在，返回布尔值。
 */
async function wzh_vocabBookExists(wzh_bookId, wzh_db) {
  var wzh_rows = await wzh_vocabPickDb(wzh_db).query(
    'SELECT id FROM wzh_wb_book WHERE id = ? LIMIT 1',
    [String(wzh_bookId)]
  );
  return wzh_rows.length > 0;
}

/**
 * 功能名称：wzh_vocabFindDuplicate
 * 功能简介：检查同一本词书内是否已有同名单词（忽略大小写）；
 *           传入 excludeId 时排除自身，供更新使用。
 */
async function wzh_vocabFindDuplicate(wzh_bookId, wzh_word, wzh_excludeId, wzh_db) {
  var wzh_sql = 'SELECT id FROM wzh_wb_word WHERE book_id = ? AND LOWER(word) = LOWER(?)';
  var wzh_params = [String(wzh_bookId), String(wzh_word)];
  if (wzh_excludeId) {
    wzh_sql += ' AND id <> ?';
    wzh_params.push(String(wzh_excludeId));
  }
  var wzh_rows = await wzh_vocabPickDb(wzh_db).query(wzh_sql + ' LIMIT 1', wzh_params);
  return wzh_rows[0] || null;
}

/**
 * 功能名称：wzh_vocabInsert
 * 功能简介：把一条已校验的词汇写入数据库，返回生成的主键。
 */
async function wzh_vocabInsert(wzh_value, wzh_db) {
  var wzh_id = wzh_vocabGenId();
  var wzh_params = wzh_vocabColumns.map(function (wzh_key) {
    return wzh_value[wzh_key];
  });
  await wzh_vocabPickDb(wzh_db).query(
    'INSERT INTO wzh_wb_word (id, ' + wzh_vocabColumns.join(', ') + ')' +
    ' VALUES (?, ' + wzh_vocabColumns.map(function () { return '?'; }).join(', ') + ')',
    [wzh_id].concat(wzh_params)
  );
  return wzh_id;
}

/**
 * 功能名称：wzh_vocabCreate
 * 功能简介：新增一条词汇：先校验字段，再确认词书存在、同词书内不重名，
 *           最后写入并返回 { ok, id }；重复时返回 duplicated 标记。
 */
async function wzh_vocabCreate(wzh_input, wzh_db) {
  var wzh_exec = wzh_vocabPickDb(wzh_db);
  var wzh_check = wzh_rules.wzh_vocabNormalize(wzh_input);
  if (!wzh_check.ok) {
    return { ok: false, errors: wzh_check.errors };
  }
  if (!(await wzh_vocabBookExists(wzh_check.value.book_id, wzh_exec))) {
    return { ok: false, errors: ['所属词书不存在：' + wzh_check.value.book_id] };
  }
  var wzh_dup = await wzh_vocabFindDuplicate(wzh_check.value.book_id, wzh_check.value.word, '', wzh_exec);
  if (wzh_dup) {
    return { ok: false, duplicated: true, errors: ['该词书中已存在单词：' + wzh_check.value.word] };
  }
  var wzh_id = await wzh_vocabInsert(wzh_check.value, wzh_exec);
  return { ok: true, id: wzh_id };
}

/**
 * 功能名称：wzh_vocabUpdate
 * 功能简介：按 id 局部更新词汇：把入参合并到现有记录后重新校验，
 *           校验词书与重名（排除自身）再执行更新；返回 { ok }。
 */
async function wzh_vocabUpdate(wzh_id, wzh_input, wzh_db) {
  var wzh_exec = wzh_vocabPickDb(wzh_db);
  var wzh_existing = await wzh_vocabGet(wzh_id, wzh_exec);
  if (!wzh_existing) {
    return { ok: false, notFound: true, errors: ['词汇不存在：' + wzh_id] };
  }

  var wzh_body = wzh_input || {};
  var wzh_merged = {};
  Object.keys(wzh_existing).forEach(function (wzh_key) {
    wzh_merged[wzh_key] = wzh_existing[wzh_key];
  });
  Object.keys(wzh_body).forEach(function (wzh_key) {
    if (wzh_body[wzh_key] !== undefined) wzh_merged[wzh_key] = wzh_body[wzh_key];
  });

  var wzh_check = wzh_rules.wzh_vocabNormalize(wzh_merged);
  if (!wzh_check.ok) {
    return { ok: false, errors: wzh_check.errors };
  }
  if (!(await wzh_vocabBookExists(wzh_check.value.book_id, wzh_exec))) {
    return { ok: false, errors: ['所属词书不存在：' + wzh_check.value.book_id] };
  }
  var wzh_dup = await wzh_vocabFindDuplicate(
    wzh_check.value.book_id, wzh_check.value.word, String(wzh_id), wzh_exec
  );
  if (wzh_dup) {
    return { ok: false, duplicated: true, errors: ['该词书中已存在单词：' + wzh_check.value.word] };
  }

  var wzh_sets = wzh_vocabColumns.map(function (wzh_key) { return wzh_key + ' = ?'; });
  var wzh_params = wzh_vocabColumns.map(function (wzh_key) { return wzh_check.value[wzh_key]; });
  await wzh_exec.query(
    'UPDATE wzh_wb_word SET ' + wzh_sets.join(', ') + ' WHERE id = ?',
    wzh_params.concat([String(wzh_id)])
  );
  return { ok: true };
}

/**
 * 功能名称：wzh_vocabDelete
 * 功能简介：按 id 删除词汇，返回 { ok, deleted }；不存在时 deleted 为 false。
 */
async function wzh_vocabDelete(wzh_id, wzh_db) {
  var wzh_result = await wzh_vocabPickDb(wzh_db).query(
    'DELETE FROM wzh_wb_word WHERE id = ?',
    [String(wzh_id)]
  );
  var wzh_deleted = !!(wzh_result && wzh_result.affectedRows);
  return { ok: wzh_deleted, deleted: wzh_deleted };
}

/**
 * 功能名称：wzh_vocabExistingKeys
 * 功能简介：查询指定词书下已有单词的去重键集合，
 *           供批量导入在写入前判断哪些词已存在。
 */
async function wzh_vocabExistingKeys(wzh_bookIds, wzh_db) {
  var wzh_keys = {};
  if (!wzh_bookIds.length) return wzh_keys;
  var wzh_marks = wzh_bookIds.map(function () { return '?'; }).join(', ');
  var wzh_rows = await wzh_vocabPickDb(wzh_db).query(
    'SELECT book_id, word FROM wzh_wb_word WHERE book_id IN (' + wzh_marks + ')',
    wzh_bookIds
  );
  wzh_rows.forEach(function (wzh_row) {
    var wzh_key = wzh_rules.wzh_vocabDedupeKey(wzh_row.book_id, wzh_row.word);
    if (wzh_key) wzh_keys[wzh_key] = true;
  });
  return wzh_keys;
}

/**
 * 功能名称：wzh_vocabImport
 * 功能简介：批量导入词汇（单次最多 500 条）：先整体校验，再在事务中
 *           排除批次内重复与数据库已存在的词，一次性插入；
 *           任意一条数据非法或词书不存在时整批拒绝并回滚，保证原子性。
 *           返回 { ok, total, inserted, duplicated, invalid, errors }。
 */
async function wzh_vocabImport(wzh_items, wzh_db) {
  var wzh_exec = wzh_vocabPickDb(wzh_db);
  var wzh_list = Array.isArray(wzh_items) ? wzh_items : [];
  if (!wzh_list.length) {
    return { ok: false, errors: ['导入数据不能为空'] };
  }
  if (wzh_list.length > 500) {
    return { ok: false, errors: ['单次最多导入 500 条词汇'] };
  }

  // 第一轮：纯规则校验 + 批次内去重
  var wzh_plan = wzh_rules.wzh_vocabPlanImport({}, wzh_list);
  if (!wzh_plan.ok) {
    return {
      ok: false,
      errors: ['存在 ' + wzh_plan.invalid.length + ' 条非法数据，已整批取消导入'],
      invalid: wzh_plan.invalid
    };
  }

  var wzh_bookIds = [];
  wzh_plan.valid.forEach(function (wzh_item) {
    if (wzh_bookIds.indexOf(wzh_item.value.book_id) === -1) {
      wzh_bookIds.push(wzh_item.value.book_id);
    }
  });

  return wzh_exec.transaction(async function (wzh_conn) {
    // 统一包装成返回「结果行」的执行器，与 wzh_query 的返回结构保持一致
    var wzh_tx = {
      query: async function (wzh_sql, wzh_params) {
        var wzh_result = await wzh_conn.query(wzh_sql, wzh_params || []);
        return wzh_result[0];
      }
    };

    // 词书必须全部存在，否则整批取消
    var wzh_missing = [];
    for (var wzh_i = 0; wzh_i < wzh_bookIds.length; wzh_i += 1) {
      var wzh_exists = await wzh_vocabBookExists(wzh_bookIds[wzh_i], wzh_tx);
      if (!wzh_exists) wzh_missing.push(wzh_bookIds[wzh_i]);
    }
    if (wzh_missing.length) {
      return { ok: false, errors: ['词书不存在：' + wzh_missing.join('、')] };
    }

    // 第二轮：数据库已存在去重
    var wzh_existing = await wzh_vocabExistingKeys(wzh_bookIds, wzh_tx);
    var wzh_final = wzh_rules.wzh_vocabPlanImport(wzh_existing, wzh_list);
    if (!wzh_final.ok) {
      return { ok: false, errors: ['存在非法数据，已整批取消导入'], invalid: wzh_final.invalid };
    }
    if (!wzh_final.valid.length) {
      return {
        ok: true,
        total: wzh_list.length,
        inserted: 0,
        duplicated: wzh_final.duplicates,
        errors: []
      };
    }

    // 一次性插入全部可入库数据
    var wzh_values = [];
    var wzh_rowsSql = [];
    wzh_final.valid.forEach(function (wzh_item) {
      var wzh_rowParams = [wzh_vocabGenId()].concat(wzh_vocabColumns.map(function (wzh_key) {
        return wzh_item.value[wzh_key];
      }));
      wzh_values = wzh_values.concat(wzh_rowParams);
      wzh_rowsSql.push('(' + wzh_rowParams.map(function () { return '?'; }).join(', ') + ')');
    });
    await wzh_tx.query(
      'INSERT INTO wzh_wb_word (id, ' + wzh_vocabColumns.join(', ') + ') VALUES ' + wzh_rowsSql.join(', '),
      wzh_values
    );

    return {
      ok: true,
      total: wzh_list.length,
      inserted: wzh_final.valid.length,
      duplicated: wzh_final.duplicates,
      errors: []
    };
  });
}

module.exports = {
  wzh_vocabList: wzh_vocabList,
  wzh_vocabGet: wzh_vocabGet,
  wzh_vocabCreate: wzh_vocabCreate,
  wzh_vocabUpdate: wzh_vocabUpdate,
  wzh_vocabDelete: wzh_vocabDelete,
  wzh_vocabImport: wzh_vocabImport,
  wzh_vocabGenId: wzh_vocabGenId
};
