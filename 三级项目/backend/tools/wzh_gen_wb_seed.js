/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_gen_wb_seed 背单词种子数据生成脚本
 * 功能简介：读取 1/项目/data/words.json 与 wordbooks.json，生成可直接导入 MySQL 的
 *           backend/wzh_wb_seed.sql：包含全部分类、词书、单词，以及 admin / demo 两个
 *           种子账号（密码 123456，用 crypto.scryptSync 真实加密）和少量演示收藏。
 * 使用方式：在任意目录执行 `node backend/tools/wzh_gen_wb_seed.js`，
 *           脚本会覆盖同目录上一级的 wzh_wb_seed.sql 并打印各类条数。
 */

const wzh_fs = require('fs');
const wzh_path = require('path');
const wzh_crypto = require('crypto');

// 数据源与输出文件都使用绝对路径，避免从不同目录执行时找不到文件
const wzh_ROOT = wzh_path.join(__dirname, '..', '..', '..');
const wzh_WORDS_FILE = wzh_path.join(wzh_ROOT, '1', '项目', 'data', 'words.json');
const wzh_BOOKS_FILE = wzh_path.join(wzh_ROOT, '1', '项目', 'data', 'wordbooks.json');
const wzh_OUT_FILE = wzh_path.join(__dirname, '..', 'wzh_wb_seed.sql');

/**
 * 功能名称：wzh_hashPassword
 * 功能简介：用 crypto.scryptSync 对密码加随机盐哈希，返回「salt:hash」字符串；
 *           与 config/wzh_auth.js 中的实现保持一致，保证生成库能直接登录。
 */
function wzh_hashPassword(wzh_password) {
  var wzh_salt = wzh_crypto.randomBytes(16).toString('hex');
  var wzh_hash = wzh_crypto.scryptSync(wzh_password, wzh_salt, 64).toString('hex');
  return wzh_salt + ':' + wzh_hash;
}

/**
 * 功能名称：wzh_sqlString
 * 功能简介：把任意值转成 SQL 字符串字面量：null/undefined 返回 NULL，
 *           其余转字符串并对反斜杠与单引号做转义（单引号双写），防止语法错误。
 */
function wzh_sqlString(wzh_value) {
  if (wzh_value === null || wzh_value === undefined) {
    return 'NULL';
  }
  var wzh_text = String(wzh_value).replace(/\\/g, '\\\\').replace(/'/g, "''");
  return "'" + wzh_text + "'";
}

/**
 * 功能名称：wzh_sqlNumber
 * 功能简介：把值转成有限数字，非法值回退到默认值，返回可直接拼进 SQL 的数字字符串。
 */
function wzh_sqlNumber(wzh_value, wzh_default) {
  var wzh_n = Number(wzh_value);
  return Number.isFinite(wzh_n) ? String(wzh_n) : String(wzh_default);
}

/**
 * 功能名称：wzh_jsonText
 * 功能简介：把数组/对象序列化为 JSON 字符串后转义；已经是字符串则原样返回，
 *           用于 pos / derivatives / examples 三个字段。
 */
function wzh_jsonText(wzh_value) {
  if (wzh_value === null || wzh_value === undefined) {
    return '';
  }
  return typeof wzh_value === 'string' ? wzh_value : JSON.stringify(wzh_value);
}

// 读取两份种子数据；require 会自动解析 JSON
var wzh_wordsJson = require(wzh_WORDS_FILE);
var wzh_booksJson = require(wzh_BOOKS_FILE);
var wzh_words = (wzh_wordsJson.data || []).slice();
var wzh_categories = (wzh_booksJson.data && wzh_booksJson.data.categories) || [];
var wzh_books = (wzh_booksJson.data && wzh_booksJson.data.books) || [];

var wzh_lines = [];

// 文件头注释块
wzh_lines.push('-- 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash');
wzh_lines.push('--');
wzh_lines.push('-- 功能名称：背单词模块种子数据');
wzh_lines.push('-- 功能简介：由 backend/tools/wzh_gen_wb_seed.js 读取 1/项目/data 下的 JSON 自动生成，');
wzh_lines.push('--           包含全部分类、词书、单词、种子账号与演示收藏；请先执行 wzh_wb_schema.sql。');
wzh_lines.push('-- 生成时间：' + new Date().toLocaleString('zh-CN'));
wzh_lines.push('');
wzh_lines.push('SET NAMES utf8mb4;');
wzh_lines.push('USE wzh_fullstack;');
wzh_lines.push('');
wzh_lines.push('-- 可重复执行：先清空 6 张表（顺序与建表依赖一致）');
wzh_lines.push('TRUNCATE TABLE wzh_wb_favorite;');
wzh_lines.push('TRUNCATE TABLE wzh_wb_token;');
wzh_lines.push('TRUNCATE TABLE wzh_wb_word;');
wzh_lines.push('TRUNCATE TABLE wzh_wb_book;');
wzh_lines.push('TRUNCATE TABLE wzh_wb_user;');
wzh_lines.push('TRUNCATE TABLE wzh_wb_category;');
wzh_lines.push('');

// 分类
wzh_lines.push('-- 1. 词书分类（来自 wordbooks.json 的 data.categories）');
wzh_lines.push('INSERT INTO wzh_wb_category (id, name, sort) VALUES');
wzh_lines.push(wzh_categories.map(function (wzh_c, wzh_i) {
  return '(' + wzh_sqlString(wzh_c.id) + ', ' + wzh_sqlString(wzh_c.name) + ', ' + wzh_i + ')';
}).join(',\n') + ';');
wzh_lines.push('');

// 词书
wzh_lines.push('-- 2. 词书（封面统一为本地路径 images/word/cover-{id}.svg，图片缺失时前端用 CSS 渐变兜底）');
wzh_lines.push('INSERT INTO wzh_wb_book');
wzh_lines.push('  (id, category_id, name, level, cover, total_words, learned, progress, rating, users, tags, description)');
wzh_lines.push('VALUES');
wzh_lines.push(wzh_books.map(function (wzh_b) {
  var wzh_tags = Array.isArray(wzh_b.tags) ? wzh_b.tags.join(',') : (wzh_b.tags || '');
  return '(' + [
    wzh_sqlString(wzh_b.id),
    wzh_sqlString(wzh_b.category),
    wzh_sqlString(wzh_b.name),
    wzh_sqlString(wzh_b.level),
    wzh_sqlString('images/word/cover-' + wzh_b.id + '.svg'),
    wzh_sqlNumber(wzh_b.totalWords, 0),
    wzh_sqlNumber(wzh_b.learned, 0),
    wzh_sqlNumber(wzh_b.progress, 0),
    wzh_sqlNumber(wzh_b.rating, 0),
    wzh_sqlNumber(wzh_b.users, 0),
    wzh_sqlString(wzh_tags),
    wzh_sqlString(wzh_b.desc)
  ].join(', ') + ')';
}).join(',\n') + ';');
wzh_lines.push('');

// 单词
wzh_lines.push('-- 3. 单词（pos / derivatives / examples 以 JSON 字符串入库）');
wzh_lines.push('INSERT INTO wzh_wb_word');
wzh_lines.push('  (id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short, root, derivatives, examples, frequency, difficulty)');
wzh_lines.push('VALUES');
wzh_lines.push(wzh_words.map(function (wzh_w) {
  return '(' + [
    wzh_sqlString(wzh_w.id),
    wzh_sqlString(wzh_w.bookId),
    wzh_sqlString(wzh_w.word),
    wzh_sqlString(wzh_w.phoneticUK),
    wzh_sqlString(wzh_w.phoneticUS),
    wzh_sqlString(wzh_jsonText(wzh_w.pos || [])),
    wzh_sqlString(wzh_w.meaning),
    wzh_sqlString(wzh_w.meaningShort),
    wzh_sqlString(wzh_w.root),
    wzh_sqlString(wzh_jsonText(wzh_w.derivatives || [])),
    wzh_sqlString(wzh_jsonText(wzh_w.examples || [])),
    wzh_sqlNumber(wzh_w.frequency, 0),
    wzh_sqlNumber(wzh_w.difficulty, 1)
  ].join(', ') + ')';
}).join(',\n') + ';');
wzh_lines.push('');

// 种子账号：显式写 id，保证收藏演示数据的 user_id 稳定
var wzh_adminHash = wzh_hashPassword('123456');
var wzh_demoHash = wzh_hashPassword('123456');
wzh_lines.push('-- 4. 种子账号：admin / 123456（管理员）、demo / 123456（普通用户），密码为 scrypt 真实哈希');
wzh_lines.push('INSERT INTO wzh_wb_user (id, username, password_hash, nickname, avatar, role) VALUES');
wzh_lines.push('(1, ' + wzh_sqlString('admin') + ', ' + wzh_sqlString(wzh_adminHash) + ', ' + wzh_sqlString('管理员') + ', NULL, ' + wzh_sqlString('admin') + '),');
wzh_lines.push('(2, ' + wzh_sqlString('demo') + ', ' + wzh_sqlString(wzh_demoHash) + ', ' + wzh_sqlString('王子涵') + ', NULL, ' + wzh_sqlString('user') + ');');
wzh_lines.push('');

// 演示收藏：取前 4 个单词，分散在最近几天，保证后台「近 7 天收藏」折线图有数据
var wzh_favWords = wzh_words.slice(0, 4).map(function (wzh_w) { return wzh_w.id; });
wzh_lines.push('-- 5. 演示收藏：demo 用户收藏前 4 个单词，时间分布在最近 4 天，便于后台统计图展示');
wzh_lines.push('INSERT INTO wzh_wb_favorite (user_id, word_id, created_at) VALUES');
wzh_lines.push(wzh_favWords.map(function (wzh_id, wzh_i) {
  return '(2, ' + wzh_sqlString(wzh_id) + ', DATE_SUB(NOW(), INTERVAL ' + wzh_i + ' DAY))';
}).join(',\n') + ';');
wzh_lines.push('');
wzh_lines.push('-- 验收查询');
wzh_lines.push("SELECT 'category' AS wzh_table, COUNT(*) AS wzh_count FROM wzh_wb_category");
wzh_lines.push("UNION ALL SELECT 'book', COUNT(*) FROM wzh_wb_book");
wzh_lines.push("UNION ALL SELECT 'word', COUNT(*) FROM wzh_wb_word");
wzh_lines.push("UNION ALL SELECT 'user', COUNT(*) FROM wzh_wb_user");
wzh_lines.push("UNION ALL SELECT 'favorite', COUNT(*) FROM wzh_wb_favorite;");
wzh_lines.push('');

wzh_fs.writeFileSync(wzh_OUT_FILE, wzh_lines.join('\n'), 'utf8');

console.log('已生成：' + wzh_OUT_FILE);
console.log('分类 ' + wzh_categories.length + ' 条，词书 ' + wzh_books.length + ' 条，单词 ' + wzh_words.length + ' 条，用户 2 条，收藏 ' + wzh_favWords.length + ' 条。');
