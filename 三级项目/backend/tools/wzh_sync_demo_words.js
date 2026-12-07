/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：静态演示词库同步脚本
 * 功能简介：从 MySQL（wzh_fullstack）读取全部单词，按 book_id 排序后生成
 *           frontend/js/wzh_wb_common.js 中的 wzh_wb_demo_words 数组，
 *           保证 GitHub Pages 静态预览时每本词书都能看到单词（当前每本 15 个）。
 * 使用方式：在 backend 目录执行 `node tools/wzh_sync_demo_words.js`；
 *           若本机 MySQL 不在 3306，可先设置环境变量 DB_PORT（如 3307）。
 */

const wzh_fs = require('fs');
const wzh_path = require('path');
const wzh_mysql = require('mysql2/promise');

require('dotenv').config({ path: wzh_path.join(__dirname, '..', '.env') });

const wzh_TARGET = wzh_path.join(__dirname, '..', '..', 'frontend', 'js', 'wzh_wb_common.js');

/**
 * 功能名称：wzh_parseArray
 * 功能简介：把数据库中的 JSON 字符串解析成数组；解析失败返回空数组，避免生成非法 JS。
 */
function wzh_parseArray(wzh_value) {
  if (Array.isArray(wzh_value)) return wzh_value;
  if (typeof wzh_value !== 'string' || !wzh_value.trim()) return [];
  try {
    const wzh_parsed = JSON.parse(wzh_value);
    return Array.isArray(wzh_parsed) ? wzh_parsed : [];
  } catch (wzh_err) {
    return [];
  }
}

/**
 * 功能名称：wzh_wordLiteral
 * 功能简介：把一个单词行格式化成 7 行 JS 对象字面量（双引号字符串，JSON.stringify 转义），
 *           字段顺序与前端演示数据保持一致。
 */
function wzh_wordLiteral(wzh_row) {
  const wzh_pos = wzh_parseArray(wzh_row.pos);
  const wzh_derivatives = wzh_parseArray(wzh_row.derivatives);
  const wzh_examples = wzh_parseArray(wzh_row.examples);
  return [
    '    {',
    '      id: ' + JSON.stringify(wzh_row.id) + ', word: ' + JSON.stringify(wzh_row.word) +
      ', phonetic_uk: ' + JSON.stringify(wzh_row.phonetic_uk || '') +
      ', phonetic_us: ' + JSON.stringify(wzh_row.phonetic_us || '') + ',',
    '      pos: ' + JSON.stringify(wzh_pos) + ', meaning: ' + JSON.stringify(wzh_row.meaning || '') +
      ', meaning_short: ' + JSON.stringify(wzh_row.meaning_short || '') + ',',
    '      root: ' + JSON.stringify(wzh_row.root || '') + ', derivatives: ' + JSON.stringify(wzh_derivatives) + ',',
    '      examples: ' + JSON.stringify(wzh_examples) + ',',
    '      frequency: ' + Number(wzh_row.frequency || 0) + ', difficulty: ' + Number(wzh_row.difficulty || 1) +
      ', book_id: ' + JSON.stringify(wzh_row.book_id || ''),
    '    }'
  ].join('\n');
}

/**
 * 功能名称：wzh_sync
 * 功能简介：连接数据库读取全部单词并替换 JS 中的演示词库数组；
 *           同时打印每本词书的单词数，替换前后会校验标记是否存在。
 */
async function wzh_sync() {
  const wzh_conn = await wzh_mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: typeof process.env.DB_PASSWORD === 'string' ? process.env.DB_PASSWORD : 'root',
    database: process.env.DB_NAME || 'wzh_fullstack',
    charset: 'utf8mb4'
  });

  try {
    const wzh_words = (await wzh_conn.query(
      'SELECT id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, ' +
      'derivatives, examples, frequency, difficulty ' +
      'FROM wzh_wb_word ORDER BY book_id ASC, id ASC'
    ))[0];

    const wzh_counts = {};
    wzh_words.forEach(function (wzh_row) {
      wzh_counts[wzh_row.book_id] = (wzh_counts[wzh_row.book_id] || 0) + 1;
    });

    const wzh_block = '  var wzh_wb_demo_words = [\n' +
      wzh_words.map(wzh_wordLiteral).join(',\n') + '\n  ];';

    const wzh_source = wzh_fs.readFileSync(wzh_TARGET, 'utf8');
    const wzh_start = wzh_source.indexOf('  var wzh_wb_demo_words = [');
    const wzh_endMark = '\n  ];\n\n  /* 为内置单词补齐 book_name';
    const wzh_end = wzh_source.indexOf(wzh_endMark, wzh_start);
    if (wzh_start < 0 || wzh_end < 0) {
      throw new Error('未找到 wzh_wb_demo_words 数组标记，已取消写入');
    }

    const wzh_output = wzh_source.slice(0, wzh_start) + wzh_block +
      wzh_source.slice(wzh_end + '\n  ];'.length);
    wzh_fs.writeFileSync(wzh_TARGET, wzh_output, 'utf8');

    console.log('[wzh_sync_demo_words] 已写入 ' + wzh_words.length + ' 个单词');
    Object.keys(wzh_counts).sort().forEach(function (wzh_bookId) {
      console.log('  ' + wzh_bookId + ': ' + wzh_counts[wzh_bookId] + ' 个');
    });
  } finally {
    await wzh_conn.end();
  }
}

wzh_sync().catch(function (wzh_err) {
  console.error('[wzh_sync_demo_words] 失败：' + wzh_err.message);
  process.exitCode = 1;
});
