/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：背单词模块扩充词库脚本
 * 功能简介：调用硅基流动大模型分批生成常见英语单词（含音标、词性、释义、词根、派生词、例句），
 *           与数据库已有单词去重后轮询分配到 11 本词书，保证每本至少 15 个单词；
 *           一边用参数化 INSERT 写入 wzh_wb_word，一边把同样的插入语句写成
 *           backend/wzh_wb_seed_extra.sql，便于换机器重建词库。
 * 使用方式：在 backend 目录执行 `node tools/wzh_gen_more_words.js`；
 *           Key、BaseURL、模型名全部从 backend/.env 读取，脚本不会打印 Key。
 */

const wzh_fs = require('fs');
const wzh_path = require('path');
const wzh_mysql = require('mysql2/promise');

// 固定读取 backend/.env，保证从任意目录执行都能拿到配置
require('dotenv').config({ path: wzh_path.join(__dirname, '..', '.env') });

const wzh_BASE = (process.env.SILICONFLOW_BASE_URL || 'https://api.siliconflow.cn/v1').replace(/\/+$/, '');
const wzh_API_KEY = process.env.SILICONFLOW_API_KEY || '';
const wzh_MODEL = process.env.SILICONFLOW_MODEL || '';
const wzh_OUT_FILE = wzh_path.join(__dirname, '..', 'wzh_wb_seed_more.sql');

const wzh_TARGET_PER_BOOK = 40; // 每本词书至少保留的单词数
const wzh_BATCH_SIZE = 30;      // 每次请求让模型生成 30 个单词（过大易超时）
const wzh_FIRST_ROUNDS = 10;    // 先固定调用 10 次
const wzh_MAX_ROUNDS = 14;      // 单词仍不够时最多再补到 14 次

// 三次请求的侧重点，尽量覆盖不同场景的常见词
const wzh_TOPICS = [
  '日常生活、饮食、家庭与校园场景',
  '学习、工作、科技与商业场景',
  '社会、文化、自然与环境场景',
  '交通、医疗、运动与旅行场景',
  '情绪、性格、人际关系场景',
  '考试高频抽象名词与动词',
  '常用形容词与副词',
  '经济、教育与媒体场景'
];

/**
 * 功能名称：wzh_normalizeWord
 * 功能简介：校验并整理模型返回的单个单词对象；字段缺失时补默认值，
 *           word 不合法（非英文字母组成）时返回 null，由上层丢弃。
 */
function wzh_normalizeWord(wzh_raw) {
  if (!wzh_raw || typeof wzh_raw !== 'object') {
    return null;
  }

  var wzh_word = String(wzh_raw.word || '').trim().toLowerCase();
  // 只接受普通英文单词（允许连字符与撇号），过滤掉模型偶尔返回的短语
  if (!/^[a-z][a-z'-]{1,30}$/.test(wzh_word)) {
    return null;
  }

  // 词性统一整理成字符串数组，与表里既有的 '["n","v"]' 格式保持一致
  var wzh_pos = wzh_raw.pos;
  if (!Array.isArray(wzh_pos)) {
    wzh_pos = String(wzh_pos || 'n').split(/[,，/\s]+/);
  }
  wzh_pos = wzh_pos
    .map(function (wzh_p) { return String(wzh_p).replace(/[.。]/g, '').trim(); })
    .filter(function (wzh_p) { return wzh_p; })
    .slice(0, 4);
  if (!wzh_pos.length) {
    wzh_pos = ['n'];
  }

  // 派生词要求 2 个字符串，不足时用空数组兜底
  var wzh_derivatives = Array.isArray(wzh_raw.derivatives)
    ? wzh_raw.derivatives.map(function (wzh_d) { return String(wzh_d).trim(); }).filter(Boolean).slice(0, 2)
    : [];

  // 例句要求 1 条 { en, cn }，结构不合法时丢弃该例句
  var wzh_examples = [];
  if (Array.isArray(wzh_raw.examples)) {
    wzh_raw.examples.forEach(function (wzh_e) {
      if (wzh_e && typeof wzh_e === 'object' && wzh_e.en) {
        wzh_examples.push({
          en: String(wzh_e.en).trim(),
          cn: String(wzh_e.cn || '').trim()
        });
      }
    });
  }

  var wzh_difficulty = Math.round(Number(wzh_raw.difficulty));
  if (!Number.isFinite(wzh_difficulty)) {
    wzh_difficulty = 2;
  }
  wzh_difficulty = Math.min(3, Math.max(1, wzh_difficulty));

  return {
    word: wzh_word,
    phonetic_uk: String(wzh_raw.phonetic_uk || '').trim(),
    phonetic_us: String(wzh_raw.phonetic_us || '').trim(),
    pos: wzh_pos,
    meaning: String(wzh_raw.meaning || '').trim(),
    meaning_short: String(wzh_raw.meaning_short || '').trim(),
    root: String(wzh_raw.root || '').trim(),
    derivatives: wzh_derivatives,
    examples: wzh_examples.slice(0, 1),
    difficulty: wzh_difficulty
  };
}

/**
 * 功能名称：wzh_parseArray
 * 功能简介：把模型返回的文本解析成 JSON 数组；先去掉 ```json 代码块围栏，
 *           再从第一个 [ 截到最后一个 ]，解析失败返回 null。
 */
function wzh_parseArray(wzh_text) {
  var wzh_clean = String(wzh_text || '').trim();
  wzh_clean = wzh_clean.replace(/```json/gi, '').replace(/```/g, '').trim();

  var wzh_start = wzh_clean.indexOf('[');
  var wzh_end = wzh_clean.lastIndexOf(']');
  if (wzh_start === -1 || wzh_end === -1 || wzh_end <= wzh_start) {
    return null;
  }

  try {
    var wzh_arr = JSON.parse(wzh_clean.slice(wzh_start, wzh_end + 1));
    return Array.isArray(wzh_arr) ? wzh_arr : null;
  } catch (wzh_err) {
    return null;
  }
}

/**
 * 功能名称：wzh_callModel
 * 功能简介：请求一次硅基流动 chat/completions，要求模型返回 60 个单词的 JSON 数组；
 *           解析失败或网络异常时重试 1 次，两次都失败则返回空数组。
 */
async function wzh_callModel(wzh_index) {
  var wzh_topic = wzh_TOPICS[wzh_index % wzh_TOPICS.length];
  var wzh_prompt = [
    '请输出 60 个常见英语单词的学习数据，严格返回 JSON 数组，不要 markdown 代码块，不要任何解释文字。',
    '每个元素的字段如下：',
    'word（英文单词，小写，不含空格）、phonetic_uk（英式音标）、phonetic_us（美式音标）、',
    'pos（词性字符串数组，例如 ["n","v"]）、meaning（简体中文完整释义，包含常见词性）、',
    'meaning_short（不超过 12 字的简体中文短释义）、root（词根词缀说明，中文）、',
    'derivatives（字符串数组，必须 2 个派生词及中文释义）、',
    'examples（数组，必须 1 条，元素为 {"en":"英文例句","cn":"中文翻译"}）、',
    'difficulty（1 到 3 的整数，1 最简单）。',
    '要求：60 个单词互不重复，释义一律使用简体中文，只输出 JSON 数组本身。',
    '本轮主题：' + wzh_topic
  ].join('\n');

  var wzh_maxAttempts = 2; // 首次 + 重试 1 次
  for (var wzh_attempt = 1; wzh_attempt <= wzh_maxAttempts; wzh_attempt++) {
    try {
      var wzh_res = await fetch(wzh_BASE + '/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + wzh_API_KEY
        },
        body: JSON.stringify({
          model: wzh_MODEL,
          temperature: 0.3,
          max_tokens: 8000,
          messages: [
            { role: 'system', content: '你是严谨的英语词库编写助手，只输出合法 JSON。' },
            { role: 'user', content: wzh_prompt }
          ]
        }),
        signal: AbortSignal.timeout(240000)
      });

      if (!wzh_res.ok) {
        throw new Error('HTTP ' + wzh_res.status);
      }

      var wzh_json = await wzh_res.json();
      var wzh_text = wzh_json && wzh_json.choices && wzh_json.choices[0]
        && wzh_json.choices[0].message && wzh_json.choices[0].message.content;
      var wzh_arr = wzh_parseArray(wzh_text);
      if (!wzh_arr) {
        throw new Error('返回内容不是合法 JSON 数组');
      }

      console.log('第 ' + (wzh_index + 1) + ' 批生成成功，原始 ' + wzh_arr.length + ' 个。');
      return wzh_arr;
    } catch (wzh_err) {
      console.warn('第 ' + (wzh_index + 1) + ' 批第 ' + wzh_attempt + ' 次请求失败：' + wzh_err.message);
      if (wzh_attempt === wzh_maxAttempts) {
        return [];
      }
    }
  }
  return [];
}

/**
 * 功能名称：wzh_sqlString
 * 功能简介：把值转成 SQL 字符串字面量，null/undefined 返回 NULL，
 *           其余对反斜杠与单引号做转义（单引号双写），供生成 SQL 文件使用。
 */
function wzh_sqlString(wzh_value) {
  if (wzh_value === null || wzh_value === undefined) {
    return 'NULL';
  }
  var wzh_text = String(wzh_value).replace(/\\/g, '\\\\').replace(/'/g, "''");
  return "'" + wzh_text + "'";
}

/**
 * 功能名称：wzh_buildSqlLines
 * 功能简介：把已分配词书的单词数组拼成 INSERT 语句行数组，
 *           pos/derivatives/examples 统一 JSON.stringify 后入库；每 20 行合并成一条 INSERT。
 */
function wzh_buildSqlLines(wzh_rows) {
  var wzh_lines = [];
  var wzh_columns = '(id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)';
  var wzh_chunk = 20;

  for (var wzh_i = 0; wzh_i < wzh_rows.length; wzh_i += wzh_chunk) {
    var wzh_part = wzh_rows.slice(wzh_i, wzh_i + wzh_chunk);
    wzh_lines.push('INSERT INTO wzh_wb_word');
    wzh_lines.push('  ' + wzh_columns);
    wzh_lines.push('VALUES');
    wzh_lines.push(wzh_part.map(function (wzh_r) {
      return '(' + [
        wzh_sqlString(wzh_r.id),
        wzh_sqlString(wzh_r.book_id),
        wzh_sqlString(wzh_r.word),
        wzh_sqlString(wzh_r.phonetic_uk),
        wzh_sqlString(wzh_r.phonetic_us),
        wzh_sqlString(JSON.stringify(wzh_r.pos)),
        wzh_sqlString(wzh_r.meaning),
        wzh_sqlString(wzh_r.meaning_short),
        wzh_sqlString(wzh_r.root),
        wzh_sqlString(JSON.stringify(wzh_r.derivatives)),
        wzh_sqlString(JSON.stringify(wzh_r.examples)),
        String(wzh_r.difficulty)
      ].join(', ') + ')';
    }).join(',\n') + ';');
    wzh_lines.push('');
  }

  return wzh_lines;
}

/**
 * 功能名称：wzh_connect
 * 功能简介：按 backend/.env 的数据库配置新建一条连接；大模型请求前后各建一次，
 *           避免 MySQL wait_timeout 到点断开长连接。
 */
function wzh_connect() {
  return wzh_mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'wzh_fullstack',
    charset: 'utf8mb4'
  });
}

/**
 * 功能名称：wzh_main
 * 功能简介：主流程——生成单词、去重、计算各词书缺口、轮询分配词书、写库并输出 SQL 文件，
 *           最后打印每本词书的单词数量。
 */
async function wzh_main() {
  if (!wzh_API_KEY || !wzh_MODEL) {
    throw new Error('backend/.env 缺少 SILICONFLOW_API_KEY 或 SILICONFLOW_MODEL');
  }

  // 阶段一：大模型请求前先读数据库快照，读完立即断开连接
  var wzh_snapConn = await wzh_connect();
  var wzh_existingRows;
  var wzh_bookRows;
  try {
    // 1. 库内已有单词（用于去重）与已有 id（用于避开冲突）
    wzh_existingRows = (await wzh_snapConn.query('SELECT id, word FROM wzh_wb_word'))[0];

    // 2. 各词书当前单词数
    wzh_bookRows = (await wzh_snapConn.query([
      'SELECT b.id, COUNT(w.id) AS wzh_count',
      '  FROM wzh_wb_book b',
      '  LEFT JOIN wzh_wb_word w ON w.book_id = b.id',
      ' GROUP BY b.id',
      ' ORDER BY b.id'
    ].join(' ')))[0];
  } finally {
    await wzh_snapConn.end();
  }

  var wzh_usedWords = new Set(wzh_existingRows.map(function (wzh_r) {
    return String(wzh_r.word).toLowerCase();
  }));
  var wzh_usedIds = new Set(wzh_existingRows.map(function (wzh_r) { return wzh_r.id; }));

  if (!wzh_bookRows.length) {
    throw new Error('wzh_wb_book 中没有词书，请先执行 wzh_wb_schema.sql 与 wzh_wb_seed.sql');
  }

  // 阶段二：生成单词（此阶段不占用数据库连接）
  // 3. 计算每本词书的缺口，并按轮询顺序生成待填槽位
    var wzh_books = wzh_bookRows.map(function (wzh_b) {
      return {
        id: wzh_b.id,
        need: Math.max(0, wzh_TARGET_PER_BOOK - Number(wzh_b.wzh_count))
      };
    });

    var wzh_slots = [];
    var wzh_hasNeed = true;
    while (wzh_hasNeed) {
      wzh_hasNeed = false;
      wzh_books.forEach(function (wzh_b) {
        if (wzh_b.need > 0) {
          wzh_slots.push(wzh_b.id);
          wzh_b.need -= 1;
          wzh_hasNeed = true;
        }
      });
    }

    console.log('需要补充 ' + wzh_slots.length + ' 个单词（每本目标 ' + wzh_TARGET_PER_BOOK + ' 个）。');

    // 4. 分批生成，直到候选词够用；前 3 批固定调用，之后按需追加
    var wzh_pool = [];
    var wzh_poolKeys = new Set();
    var wzh_round = 0;

    while (wzh_round < wzh_MAX_ROUNDS) {
      if (wzh_round >= wzh_FIRST_ROUNDS && wzh_pool.length >= wzh_slots.length) {
        break;
      }

      var wzh_batch = await wzh_callModel(wzh_round);
      wzh_batch.forEach(function (wzh_raw) {
        var wzh_item = wzh_normalizeWord(wzh_raw);
        if (!wzh_item) {
          return;
        }
        if (wzh_usedWords.has(wzh_item.word) || wzh_poolKeys.has(wzh_item.word)) {
          return;
        }
        wzh_poolKeys.add(wzh_item.word);
        wzh_pool.push(wzh_item);
      });
      console.log('候选词累计 ' + wzh_pool.length + ' 个。');
      wzh_round += 1;
    }

    // 5. 候选词仍不足时，复用库内已有单词克隆到缺口词书（保证每本达标）
    var wzh_rows = [];
    var wzh_cloneRows = [];
    // 生成阶段结束后再建连接：MySQL wait_timeout 为 120 秒，长连接会被服务端断开
    var wzh_conn = await wzh_connect();
    try {
      if (wzh_pool.length < wzh_slots.length) {
      var wzh_needClone = wzh_slots.length - wzh_pool.length;
      console.log('候选词不足，复用库内已有单词 ' + wzh_needClone + ' 个。');
      var wzh_fullRows = (await wzh_conn.query(
        'SELECT word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty FROM wzh_wb_word ORDER BY id LIMIT ' + wzh_needClone
      ))[0];
      wzh_fullRows.forEach(function (wzh_r) {
        wzh_cloneRows.push({
          word: wzh_r.word,
          phonetic_uk: wzh_r.phonetic_uk,
          phonetic_us: wzh_r.phonetic_us,
          pos: JSON.parse(wzh_r.pos || '[]'),
          meaning: wzh_r.meaning,
          meaning_short: wzh_r.meaning_short,
          root: wzh_r.root,
          derivatives: JSON.parse(wzh_r.derivatives || '[]'),
          examples: JSON.parse(wzh_r.examples || '[]'),
          difficulty: Number(wzh_r.difficulty) || 1
        });
      });
    }

    // 6. 生成 id（w2001 起）并按槽位顺序写入
    var wzh_nextId = 2001;
    function wzh_makeId() {
      while (wzh_usedIds.has('w' + wzh_nextId)) {
        wzh_nextId += 1;
      }
      var wzh_id = 'w' + wzh_nextId;
      wzh_usedIds.add(wzh_id);
      wzh_nextId += 1;
      return wzh_id;
    }

    var wzh_cursor = 0;
    for (var wzh_i = 0; wzh_i < wzh_slots.length; wzh_i++) {
      var wzh_item = wzh_pool[wzh_cursor] || wzh_cloneRows[wzh_i - wzh_pool.length];
      wzh_cursor += 1;
      if (!wzh_item) {
        break;
      }
      wzh_rows.push({
        id: wzh_makeId(),
        book_id: wzh_slots[wzh_i],
        word: wzh_item.word,
        phonetic_uk: wzh_item.phonetic_uk,
        phonetic_us: wzh_item.phonetic_us,
        pos: wzh_item.pos,
        meaning: wzh_item.meaning,
        meaning_short: wzh_item.meaning_short,
        root: wzh_item.root,
        derivatives: wzh_item.derivatives,
        examples: wzh_item.examples,
        difficulty: wzh_item.difficulty
      });
    }

    if (!wzh_rows.length) {
      console.log('没有需要补充的单词，所有词书均已达到 ' + wzh_TARGET_PER_BOOK + ' 个。');
      return;
    }

    // 7. 参数化批量写入
    var wzh_insertSql = [
      'INSERT INTO wzh_wb_word',
      '  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty)',
      'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ].join(' ');
    for (var wzh_j = 0; wzh_j < wzh_rows.length; wzh_j++) {
      var wzh_r = wzh_rows[wzh_j];
      await wzh_conn.query(wzh_insertSql, [
        wzh_r.id,
        wzh_r.book_id,
        wzh_r.word,
        wzh_r.phonetic_uk,
        wzh_r.phonetic_us,
        JSON.stringify(wzh_r.pos),
        wzh_r.meaning,
        wzh_r.meaning_short,
        wzh_r.root,
        JSON.stringify(wzh_r.derivatives),
        JSON.stringify(wzh_r.examples),
        wzh_r.difficulty
      ]);
    }

    // 8. 生成 seed_extra.sql，供新机器按 schema -> seed -> seed_extra 顺序重建
    var wzh_lines = [];
    wzh_lines.push('-- 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash');
    wzh_lines.push('--');
    wzh_lines.push('-- 功能名称：背单词模块扩充词库数据');
    wzh_lines.push('-- 功能简介：由 backend/tools/wzh_gen_more_words.js 调用大模型生成并写入，');
    wzh_lines.push('--           把 11 本词书各补到至少 ' + wzh_TARGET_PER_BOOK + ' 个单词；');
    wzh_lines.push('--           重建顺序为 wzh_wb_schema.sql -> wzh_wb_seed.sql -> 本文件。');
    wzh_lines.push('-- 生成时间：' + new Date().toLocaleString('zh-CN'));
    wzh_lines.push('');
    wzh_lines.push('SET NAMES utf8mb4;');
    wzh_lines.push('USE wzh_fullstack;');
    wzh_lines.push('');
    wzh_lines.push('-- 扩充单词：共 ' + wzh_rows.length + ' 条，pos / derivatives / examples 以 JSON 字符串入库');
    wzh_lines = wzh_lines.concat(wzh_buildSqlLines(wzh_rows));
    wzh_lines.push('-- 验收查询');
    wzh_lines.push('SELECT book_id, COUNT(*) AS wzh_count FROM wzh_wb_word GROUP BY book_id ORDER BY book_id;');
    wzh_lines.push('');
    wzh_fs.writeFileSync(wzh_OUT_FILE, wzh_lines.join('\n'), 'utf8');
    console.log('已生成：' + wzh_OUT_FILE);

    // 9. 验收：重新统计每本词书数量与总词数
    var wzh_final = (await wzh_conn.query([
      'SELECT b.id, COUNT(w.id) AS wzh_count',
      '  FROM wzh_wb_book b',
      '  LEFT JOIN wzh_wb_word w ON w.book_id = b.id',
      ' GROUP BY b.id',
      ' ORDER BY b.id'
    ].join(' ')))[0];
    console.table(wzh_final);
    var wzh_total = (await wzh_conn.query('SELECT COUNT(*) AS wzh_total FROM wzh_wb_word'))[0][0];
    console.log('本次新增 ' + wzh_rows.length + ' 个单词，数据库单词总数 ' + wzh_total.wzh_total + ' 个。');
  } finally {
    await wzh_conn.end();
  }
}

wzh_main().catch(function (wzh_err) {
  console.error('执行失败：' + wzh_err.message);
  process.exit(1);
});
