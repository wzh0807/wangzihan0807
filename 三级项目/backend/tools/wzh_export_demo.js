/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_export_demo 前端静态演示数据导出脚本
 * 功能简介：从本机 MySQL（wzh_fullstack）读取全部分类（含词书数）、词书、单词与
 *           admin/demo 两个演示用户（不含密码哈希），并把收藏总量与近 7 天收藏数
 *           作为快照一并写入 frontend/data/wzh_wb_demo.json，供 GitHub Pages 静态模式使用。
 * 使用方式：在三级项目根目录执行 `node backend/tools/wzh_export_demo.js`；
 *           数据库凭据优先读取 backend/.env，缺省回退 root/root/127.0.0.1/3306。
 */

const wzh_fs = require('fs');
const wzh_path = require('path');
const wzh_mysql = require('mysql2/promise');

// 固定读取 backend/.env，避免从其他目录启动时读不到凭据
require('dotenv').config({ path: wzh_path.join(__dirname, '..', '.env') });

const wzh_OUT_FILE = wzh_path.join(__dirname, '..', '..', 'frontend', 'data', 'wzh_wb_demo.json');

/**
 * 功能名称：wzh_parseArray
 * 功能简介：把数据库中的 JSON 字符串安全解析为数组；已是数组则原样返回，
 *           解析失败或不是数组时返回空数组，保证导出文件结构统一。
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
 * 功能名称：wzh_pad
 * 功能简介：把 1~9 的数字补成两位字符串，用于生成 MM-DD 日期键。
 */
function wzh_pad(wzh_n) {
  return wzh_n < 10 ? '0' + wzh_n : String(wzh_n);
}

/**
 * 功能名称：wzh_buildLast7Days
 * 功能简介：把 SQL 统计出的「MM-DD → 条数」映射补成最近 7 天完整数组（无数据补 0）；
 *           返回 [{ date: 'MM-DD', count: n }]，与后台概览接口格式一致。
 */
function wzh_buildLast7Days(wzh_countMap) {
  const wzh_list = [];
  for (let wzh_i = 6; wzh_i >= 0; wzh_i--) {
    const wzh_day = new Date();
    wzh_day.setDate(wzh_day.getDate() - wzh_i);
    const wzh_key = wzh_pad(wzh_day.getMonth() + 1) + '-' + wzh_pad(wzh_day.getDate());
    wzh_list.push({ date: wzh_key, count: Number(wzh_countMap[wzh_key] || 0) });
  }
  return wzh_list;
}

/**
 * 功能名称：wzh_export
 * 功能简介：建立数据库连接，按依赖顺序查询分类、词书、单词、演示用户与收藏快照，
 *           组装成演示 JSON 后以 UTF-8 无 BOM 写入 frontend/data/wzh_wb_demo.json，
 *           同时在控制台打印各实体条数；任何查询失败都会抛出并终止脚本。
 */
async function wzh_export() {
  const wzh_conn = await wzh_mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: typeof process.env.DB_PASSWORD === 'string' ? process.env.DB_PASSWORD : 'root',
    database: process.env.DB_NAME || 'wzh_fullstack',
    charset: 'utf8mb4',
    dateStrings: true
  });

  try {
    // 分类：附带每个分类下的词书数量
    const wzh_categories = (await wzh_conn.query([
      'SELECT c.id, c.name, c.sort, COUNT(b.id) AS count',
      '  FROM wzh_wb_category c',
      '  LEFT JOIN wzh_wb_book b ON b.category_id = c.id',
      ' GROUP BY c.id, c.name, c.sort',
      ' ORDER BY c.sort ASC, c.id ASC'
    ].join(' ')))[0].map(function (wzh_row) {
      return { id: wzh_row.id, name: wzh_row.name, sort: Number(wzh_row.sort || 0), count: Number(wzh_row.count || 0) };
    });

    // 词书：字段与前台 /api/wb/books 保持一致
    const wzh_books = (await wzh_conn.query([
      'SELECT id, name, category_id, level, cover, total_words, learned, progress,',
      '       rating, users, tags, description, created_at',
      '  FROM wzh_wb_book',
      ' ORDER BY users DESC, id ASC'
    ].join(' ')))[0];

    // 单词：pos/derivatives/examples 由 JSON 字符串还原成数组，便于前端直接渲染
    const wzh_words = (await wzh_conn.query([
      'SELECT id, book_id, word, phonetic_uk, phonetic_us, pos, meaning, meaning_short,',
      '       root, derivatives, examples, frequency, difficulty, created_at',
      '  FROM wzh_wb_word',
      ' ORDER BY id ASC'
    ].join(' ')))[0].map(function (wzh_row) {
      return {
        id: wzh_row.id,
        book_id: wzh_row.book_id,
        word: wzh_row.word,
        phonetic_uk: wzh_row.phonetic_uk,
        phonetic_us: wzh_row.phonetic_us,
        pos: wzh_parseArray(wzh_row.pos),
        meaning: wzh_row.meaning,
        meaning_short: wzh_row.meaning_short,
        root: wzh_row.root,
        derivatives: wzh_parseArray(wzh_row.derivatives),
        examples: wzh_parseArray(wzh_row.examples),
        frequency: Number(wzh_row.frequency || 0),
        difficulty: Number(wzh_row.difficulty || 1),
        created_at: wzh_row.created_at
      };
    });

    // 两个演示用户：只导出公开字段，绝不写入 password_hash
    const wzh_users = (await wzh_conn.query([
      "SELECT id, username, nickname, avatar, role, created_at",
      '  FROM wzh_wb_user',
      " WHERE username IN ('admin', 'demo')",
      ' ORDER BY id ASC'
    ].join(' ')))[0].map(function (wzh_row) {
      return {
        id: wzh_row.id,
        username: wzh_row.username,
        nickname: wzh_row.nickname,
        avatar: wzh_row.avatar,
        role: wzh_row.role,
        created_at: wzh_row.created_at
      };
    });

    // 收藏快照：总量 + 近 7 天每日收藏数，供静态后台仪表盘绘图
    const wzh_favTotal = Number((await wzh_conn.query('SELECT COUNT(*) AS total FROM wzh_wb_favorite'))[0][0].total || 0);
    const wzh_favRows = (await wzh_conn.query([
      "SELECT DATE_FORMAT(created_at, '%m-%d') AS date, COUNT(*) AS count",
      '  FROM wzh_wb_favorite',
      ' WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)',
      " GROUP BY DATE_FORMAT(created_at, '%m-%d')"
    ].join(' ')))[0];
    const wzh_countMap = {};
    wzh_favRows.forEach(function (wzh_row) {
      wzh_countMap[wzh_row.date] = Number(wzh_row.count || 0);
    });

    const wzh_payload = {
      generatedAt: new Date().toISOString(),
      categories: wzh_categories,
      books: wzh_books,
      words: wzh_words,
      users: wzh_users,
      favoriteSnapshot: {
        total: wzh_favTotal,
        last7Days: wzh_buildLast7Days(wzh_countMap)
      }
    };

    wzh_fs.mkdirSync(wzh_path.dirname(wzh_OUT_FILE), { recursive: true });
    wzh_fs.writeFileSync(wzh_OUT_FILE, JSON.stringify(wzh_payload, null, 2), 'utf8');

    console.log('[wzh_export_demo] 导出完成：' + wzh_OUT_FILE);
    console.log('[wzh_export_demo] 分类 ' + wzh_categories.length + ' 个，词书 ' + wzh_books.length +
      ' 本，单词 ' + wzh_words.length + ' 个，演示用户 ' + wzh_users.length +
      ' 个，收藏 ' + wzh_favTotal + ' 条');
  } finally {
    await wzh_conn.end();
  }
}

wzh_export().catch(function (wzh_err) {
  console.error('[wzh_export_demo] 导出失败：' + wzh_err.message);
  process.exitCode = 1;
});
