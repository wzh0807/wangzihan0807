/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_export_seed 种子导出脚本
 * 功能简介：从 wzh_fullstack 库读取 11 本词书与 165 个单词，生成带渐变封面与
 *           tag 的 INSERT 语句，写回项目根目录 wzh_bb_seed.sql 的两个占位标记之间；
 *           脚本可重复执行，便于复现种子数据（不打印数据库密码）。
 * 使用方式：在 backend 目录执行 node tools/wzh_export_seed.js
 */

const wzh_fs = require('fs');
const wzh_path = require('path');
const wzh_mysql = require('mysql2/promise');

// 固定读取 backend/.env；源库名默认 wzh_fullstack，可用 WZH_SOURCE_DB 覆盖
require('dotenv').config({ path: wzh_path.join(__dirname, '..', '.env') });

var wzh_sourceDb = process.env.WZH_SOURCE_DB || 'wzh_fullstack';
var wzh_seedPath = wzh_path.join(__dirname, '..', '..', 'wzh_bb_seed.sql');

// 词书展示配置：封面渐变、分类 tag、词书墙排序（键为源库词书 id）
var wzh_bookMeta = {
  cet4: { tag: '考试', coverStart: '#3ddc97', coverEnd: '#167a5b', sort: 1 },
  cet6: { tag: '考试', coverStart: '#5b8dff', coverEnd: '#2a3f9e', sort: 2 },
  gaokao: { tag: '考试', coverStart: '#f5c451', coverEnd: '#c07a2a', sort: 3 },
  kaoyan: { tag: '考试', coverStart: '#b47cff', coverEnd: '#5b2e9e', sort: 4 },
  zhongkao: { tag: '考试', coverStart: '#ff8a65', coverEnd: '#b3402a', sort: 5 },
  tem4: { tag: '考试', coverStart: '#90caf9', coverEnd: '#3a5f8a', sort: 6 },
  ielts: { tag: '留学', coverStart: '#4fd1c5', coverEnd: '#1f6f78', sort: 7 },
  toefl: { tag: '留学', coverStart: '#6ea8fe', coverEnd: '#1e4fa3', sort: 8 },
  gre: { tag: '留学', coverStart: '#e879f9', coverEnd: '#8b2a9e', sort: 9 },
  daily: { tag: '口语', coverStart: '#f9a8d4', coverEnd: '#b04a7a', sort: 10 },
  business: { tag: '职场', coverStart: '#a3e635', coverEnd: '#4d7c0f', sort: 11 }
};

/**
 * 功能名称：wzh_sqlText
 * 功能简介：把任意值转成安全的 SQL 文本：null 返回 NULL，其余转义反斜杠、
 *           单引号与换行后加单引号，防止生成的 seed 被特殊字符破坏。
 */
function wzh_sqlText(wzh_value) {
  if (wzh_value === null || wzh_value === undefined) {
    return 'NULL';
  }
  var wzh_text = String(wzh_value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r\n/g, '\\n')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\n');
  return "'" + wzh_text + "'";
}

/**
 * 功能名称：wzh_sqlNumber
 * 功能简介：把值转成合法的整数文本，非法值回落为 0。
 */
function wzh_sqlNumber(wzh_value) {
  var wzh_num = parseInt(wzh_value, 10);
  return Number.isFinite(wzh_num) ? String(wzh_num) : '0';
}

/**
 * 功能名称：wzh_buildBookInsert
 * 功能简介：根据源库词书行与实际词数生成一条多行 INSERT，
 *           返回 SQL 文本（含注释表头）。
 */
function wzh_buildBookInsert(wzh_books, wzh_wordCount) {
  var wzh_lines = wzh_books.map(function (wzh_book) {
    var wzh_meta = wzh_bookMeta[wzh_book.id] || { tag: '考试', coverStart: '#3ddc97', coverEnd: '#167a5b', sort: 99 };
    return '(' + [
      wzh_sqlText(wzh_book.id),
      wzh_sqlText(wzh_book.name),
      wzh_sqlText(wzh_book.level || ''),
      wzh_sqlText(wzh_meta.tag),
      wzh_sqlText(wzh_book.description || ''),
      wzh_sqlNumber(wzh_wordCount[wzh_book.id] || 0),
      wzh_sqlText(wzh_meta.coverStart),
      wzh_sqlText(wzh_meta.coverEnd),
      wzh_sqlNumber(wzh_meta.sort)
    ].join(', ') + ')';
  });

  return '-- 11 本词书：tag 与封面渐变为本项目自定义，total_words 取实际导入词数\n' +
    'INSERT INTO wzh_bb_book (id, name, level, tag, description, total_words, cover_start, cover_end, sort) VALUES\n' +
    wzh_lines.join(',\n') + ';\n';
}

/**
 * 功能名称：wzh_buildWordInsert
 * 功能简介：把源库全部单词生成一条多行 INSERT；JSON 字段原样作为字符串写入，
 *           交由 MySQL 的 JSON 类型做合法性校验。
 */
function wzh_buildWordInsert(wzh_words) {
  var wzh_lines = wzh_words.map(function (wzh_word) {
    return '(' + [
      wzh_sqlText(wzh_word.id),
      wzh_sqlText(wzh_word.book_id),
      wzh_sqlText(wzh_word.word),
      wzh_sqlText(wzh_word.phonetic_uk || ''),
      wzh_sqlText(wzh_word.phonetic_us || ''),
      wzh_sqlText(wzh_word.pos || '[]'),
      wzh_sqlText(wzh_word.meaning || ''),
      wzh_sqlText(wzh_word.meaning_short || ''),
      wzh_sqlText(wzh_word.root || ''),
      wzh_sqlText(wzh_word.derivatives || '[]'),
      wzh_sqlText(wzh_word.examples || '[]'),
      wzh_sqlNumber(wzh_word.difficulty || 1)
    ].join(', ') + ')';
  });

  return '-- 165 个单词：字段与源库对应，pos/derivatives/examples 为 JSON 文本\n' +
    'INSERT INTO wzh_bb_word (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, difficulty) VALUES\n' +
    wzh_lines.join(',\n') + ';\n';
}

/**
 * 功能名称：wzh_replaceBlock
 * 功能简介：把 seed 文件中「标记开始行」与「标记结束行」之间的内容
 *           替换为新生成的 SQL；标记不存在时抛错，避免误写整个文件。
 */
function wzh_replaceBlock(wzh_content, wzh_startMark, wzh_endMark, wzh_block) {
  var wzh_startIndex = wzh_content.indexOf(wzh_startMark);
  var wzh_endIndex = wzh_content.indexOf(wzh_endMark);
  if (wzh_startIndex === -1 || wzh_endIndex === -1 || wzh_endIndex < wzh_startIndex) {
    throw new Error('seed 模板缺少标记：' + wzh_startMark + ' / ' + wzh_endMark);
  }
  var wzh_before = wzh_content.slice(0, wzh_startIndex + wzh_startMark.length);
  var wzh_after = wzh_content.slice(wzh_endIndex);
  return wzh_before + '\n' + wzh_block + wzh_after;
}

/**
 * 功能名称：wzh_main
 * 功能简介：连接源库读取词书与单词，统计每本书实际词数，生成 SQL 并写回 seed 文件，
 *           最后打印行数用于核对；任何异常都直接抛出由进程退出码体现。
 */
async function wzh_main() {
  var wzh_conn = await wzh_mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: wzh_sourceDb,
    charset: 'utf8mb4'
  });

  try {
    var wzh_bookResult = await wzh_conn.query(
      'SELECT id, name, level, description FROM wzh_wb_book ORDER BY id ASC'
    );
    var wzh_books = wzh_bookResult[0];

    var wzh_wordResult = await wzh_conn.query(
      'SELECT id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, ' +
      '       derivatives, examples, difficulty FROM wzh_wb_word ORDER BY book_id ASC, id ASC'
    );
    var wzh_words = wzh_wordResult[0];

    // 每本词书的实际词数，作为 total_words 写入，进度条才有意义
    var wzh_countMap = {};
    wzh_words.forEach(function (wzh_word) {
      wzh_countMap[wzh_word.book_id] = (wzh_countMap[wzh_word.book_id] || 0) + 1;
    });

    var wzh_seedContent = wzh_fs.readFileSync(wzh_seedPath, 'utf8');
    wzh_seedContent = wzh_replaceBlock(
      wzh_seedContent,
      '-- >>> WZH_BOOKS_START',
      '-- >>> WZH_BOOKS_END',
      wzh_buildBookInsert(wzh_books, wzh_countMap)
    );
    wzh_seedContent = wzh_replaceBlock(
      wzh_seedContent,
      '-- >>> WZH_WORDS_START',
      '-- >>> WZH_WORDS_END',
      wzh_buildWordInsert(wzh_words)
    );

    wzh_fs.writeFileSync(wzh_seedPath, wzh_seedContent, 'utf8');

    console.log('已从 ' + wzh_sourceDb + ' 导出种子：');
    console.log('  词书 ' + wzh_books.length + ' 本');
    console.log('  单词 ' + wzh_words.length + ' 个');
    console.log('  输出文件 ' + wzh_seedPath);
  } finally {
    await wzh_conn.end();
  }
}

wzh_main().catch(function (wzh_err) {
  console.error('导出失败：' + wzh_err.message);
  process.exit(1);
});
