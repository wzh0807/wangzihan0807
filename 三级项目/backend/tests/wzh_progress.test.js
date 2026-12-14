/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：学习进度与词汇记忆模块集成测试
 * 功能简介：连接真实 MySQL，用随机用户名插入一个临时用户，
 *           依次调用 wzh_progressModel 的计划/记录/每日统计/设置/偏好/打卡/生词本/
 *           已掌握/笔记/自定义词书/搜索历史/游戏最高分接口，
 *           再用 wzh_getState 断言快照数据一致，最后删除临时用户及其全部数据；
 *           MySQL 未启动或未执行 wzh_study_schema.sql 时自动跳过。
 * 运行方式：在 backend 目录执行 npm test（或 node --test tests/wzh_progress.test.js）
 */

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const wzh_mysql = require('mysql2/promise');
const wzh_model = require('../models/wzh_progressModel');
const { wzh_config, wzh_closePool } = require('../config/wzh_db');
const { wzh_hashPassword } = require('../config/wzh_auth');

var wzh_conn = null;
var wzh_skip = '';
var wzh_userId = 0;

// 与学习进度相关的全部表，测试结束时按此顺序按 user_id 清理
var wzh_TABLES = [
  'wzh_wb_token',
  'wzh_wb_favorite',
  'wzh_wb_study_plan',
  'wzh_wb_study_record',
  'wzh_wb_study_day',
  'wzh_wb_study_setting',
  'wzh_wb_study_pref',
  'wzh_wb_checkin',
  'wzh_wb_wordbook',
  'wzh_wb_mastered',
  'wzh_wb_note',
  'wzh_wb_game_best',
  'wzh_wb_search_history',
  'wzh_wb_sentence',
  'wzh_wb_custom_book'
];

/**
 * 功能名称：wzh_cleanupUser
 * 功能简介：按 user_id 删除临时用户在各业务表中的数据，最后删除用户本身；
 *           自定义词书的单词行由外键级联删除。
 */
async function wzh_cleanupUser(wzh_uid) {
  for (var wzh_i = 0; wzh_i < wzh_TABLES.length; wzh_i += 1) {
    await wzh_conn.query('DELETE FROM ' + wzh_TABLES[wzh_i] + ' WHERE user_id = ?', [wzh_uid]);
  }
  await wzh_conn.query('DELETE FROM wzh_wb_user WHERE id = ?', [wzh_uid]);
}

/**
 * 功能名称：准备临时用户
 * 功能简介：连接 MySQL，探测 wzh_wb_study_plan 表是否存在（未建表则记录跳过原因），
 *           用随机用户名插入一个临时用户供后续用例写入数据。
 */
before(async function () {
  try {
    wzh_conn = await wzh_mysql.createConnection({
      host: wzh_config.host,
      port: wzh_config.port,
      user: wzh_config.user,
      password: wzh_config.password,
      database: wzh_config.database,
      charset: 'utf8mb4',
      dateStrings: true
    });

    var wzh_tables = (await wzh_conn.query("SHOW TABLES LIKE 'wzh_wb_study_plan'"))[0];
    if (!wzh_tables.length) {
      wzh_skip = '缺少 wzh_wb_study_plan 等表，请先执行 wzh_study_schema.sql';
      await wzh_conn.end();
      wzh_conn = null;
      return;
    }

    var wzh_username = 'wzhprog' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var wzh_result = await wzh_conn.query(
      'INSERT INTO wzh_wb_user (username, password_hash, nickname, role) VALUES (?, ?, ?, ?)',
      [wzh_username, wzh_hashPassword('123456'), '学习进度测试临时用户', 'user']
    );
    wzh_userId = wzh_result[0].insertId;
  } catch (wzh_err) {
    wzh_skip = 'MySQL 未启动或连接失败：' + wzh_err.message;
    wzh_conn = null;
  }
});

/**
 * 功能名称：清理测试数据
 * 功能简介：删除临时用户及其全部进度数据，关闭测试连接与连接池，
 *           保证数据库回到测试前状态且 Node 进程可以正常退出。
 */
after(async function () {
  if (wzh_conn) {
    if (wzh_userId) {
      await wzh_cleanupUser(wzh_userId);
    }
    await wzh_conn.end();
  }
  await wzh_closePool();
});

/* ------------------------------ 学习计划 / 设置 / 偏好 ------------------------------ */

test('状态快照：未写入任何数据时返回默认值与空集合', async function (t) {
  if (!wzh_conn) return t.skip(wzh_skip);

  var wzh_state = await wzh_model.wzh_getState(wzh_userId);
  assert.equal(wzh_state.plan, null);
  assert.deepEqual(wzh_state.records, {});
  assert.deepEqual(wzh_state.days, {});
  assert.deepEqual(wzh_state.checkins, []);
  assert.deepEqual(wzh_state.wordbook, {});
  assert.deepEqual(wzh_state.mastered, {});
  assert.deepEqual(wzh_state.notes, {});
  assert.deepEqual(wzh_state.books, []);
  assert.deepEqual(wzh_state.sentences, []);
  assert.deepEqual(wzh_state.history, []);
  assert.equal(wzh_state.gameBest, 0);
  assert.deepEqual(wzh_state.settings, {
    accent: 'us', rate: 0.9, theme: 'paper', remind: true, remindTime: '20:00', newPerDay: 20
  });
  assert.deepEqual(wzh_state.prefs, {
    autoSpeak: true, spellHint: true, listenType: false, splitMnemonic: true, confuse: true, reviewLimit: 20
  });
});

test('学习计划/设置/偏好：覆盖写入后快照与最后一次提交一致', async function (t) {
  if (!wzh_conn) return t.skip(wzh_skip);

  var wzh_plan = await wzh_model.wzh_savePlan(wzh_userId, { bookId: 'cet4', newPerDay: 20, reviewLimit: 60 });
  assert.deepEqual(wzh_plan, { bookId: 'cet4', newPerDay: 20, reviewLimit: 60 });

  // 再次提交不同值：主键冲突走 UPDATE，验证幂等覆盖
  await wzh_model.wzh_savePlan(wzh_userId, { bookId: 'cet6', newPerDay: 30, reviewLimit: 80 });
  await wzh_model.wzh_saveSettings(wzh_userId, {
    accent: 'uk', rate: 1.1, theme: 'night', remind: false, remindTime: '07:30', newPerDay: 25
  });
  await wzh_model.wzh_savePrefs(wzh_userId, {
    autoSpeak: false, spellHint: false, listenType: true, splitMnemonic: false, confuse: false, reviewLimit: 30
  });

  var wzh_state = await wzh_model.wzh_getState(wzh_userId);
  assert.deepEqual(wzh_state.plan, { bookId: 'cet6', newPerDay: 30, reviewLimit: 80 });
  assert.deepEqual(wzh_state.settings, {
    accent: 'uk', rate: 1.1, theme: 'night', remind: false, remindTime: '07:30', newPerDay: 25
  });
  assert.deepEqual(wzh_state.prefs, {
    autoSpeak: false, spellHint: false, listenType: true, splitMnemonic: false, confuse: false, reviewLimit: 30
  });
});

/* ------------------------------ 记录 / 统计 / 打卡 ------------------------------ */

test('记忆记录与每日统计：绝对写入、打卡幂等', async function (t) {
  if (!wzh_conn) return t.skip(wzh_skip);

  await wzh_model.wzh_saveRecord(wzh_userId, {
    wordId: 'w001',
    record: { stage: 1, due: '2026-12-14', firstAt: '2026-12-13', lastAt: '2026-12-13', reviews: 1, lapses: 0 }
  });
  // 同一条记录再次提交：整行覆盖，不应累加
  var wzh_record = await wzh_model.wzh_saveRecord(wzh_userId, {
    wordId: 'w001',
    record: { stage: 2, due: '2026-12-16', firstAt: '2026-12-13', lastAt: '2026-12-15', reviews: 3, lapses: 1 }
  });
  assert.deepEqual(wzh_record, {
    stage: 2, due: '2026-12-16', firstAt: '2026-12-13', lastAt: '2026-12-15', reviews: 3, lapses: 1
  });

  var wzh_day = await wzh_model.wzh_saveDay(wzh_userId, {
    date: '2026-12-13', new: 20, review: 5, known: 12, quizTotal: 10, quizRight: 8
  });
  assert.deepEqual(wzh_day, {
    date: '2026-12-13', new: 20, review: 5, known: 12, quizTotal: 10, quizRight: 8
  });

  // 同一天打卡两次：唯一键保证不报错、不重复
  await wzh_model.wzh_addCheckin(wzh_userId, '2026-12-13');
  var wzh_checkins = await wzh_model.wzh_addCheckin(wzh_userId, '2026-12-13');
  assert.deepEqual(wzh_checkins, ['2026-12-13']);

  var wzh_state = await wzh_model.wzh_getState(wzh_userId);
  assert.deepEqual(wzh_state.records.w001, {
    stage: 2, due: '2026-12-16', firstAt: '2026-12-13', lastAt: '2026-12-15', reviews: 3, lapses: 1
  });
  assert.deepEqual(wzh_state.days['2026-12-13'], {
    new: 20, review: 5, known: 12, quizTotal: 10, quizRight: 8
  });
  assert.deepEqual(wzh_state.checkins, ['2026-12-13']);
});

/* ------------------------------ 生词本 / 已掌握 / 笔记 ------------------------------ */

test('生词本、已掌握与笔记：写入/删除后快照同步', async function (t) {
  if (!wzh_conn) return t.skip(wzh_skip);

  var wzh_wordbook = await wzh_model.wzh_addWordbook(wzh_userId, {
    wordId: 'w001', word: 'abandon', meaning: '放弃'
  });
  assert.equal(wzh_wordbook.w001.word, 'abandon');
  assert.equal(wzh_wordbook.w001.meaning, '放弃');
  assert.match(wzh_wordbook.w001.at, /^\d{4}-\d{2}-\d{2}$/);

  // 重复加入同一单词：唯一键走 UPDATE，仍然只有一条
  wzh_wordbook = await wzh_model.wzh_addWordbook(wzh_userId, {
    wordId: 'w001', word: 'abandon', meaning: '放弃；抛弃'
  });
  assert.equal(Object.keys(wzh_wordbook).length, 1);
  assert.equal(wzh_wordbook.w001.meaning, '放弃；抛弃');

  var wzh_mastered = await wzh_model.wzh_setMastered(wzh_userId, 'w001', true);
  assert.match(wzh_mastered.w001, /^\d{4}-\d{2}-\d{2}$/);

  var wzh_notes = await wzh_model.wzh_saveNote(wzh_userId, {
    wordId: 'w001', word: 'abandon', text: '  词根 a + band  '
  });
  assert.equal(wzh_notes.w001.text, '词根 a + band');

  // 文本 trim 后为空等价删除
  wzh_notes = await wzh_model.wzh_saveNote(wzh_userId, {
    wordId: 'w001', word: 'abandon', text: '   '
  });
  assert.equal(wzh_notes.w001, undefined);

  // 重新写回，供最后的状态快照断言
  await wzh_model.wzh_saveNote(wzh_userId, { wordId: 'w001', word: 'abandon', text: '词根 a + band' });

  var wzh_state = await wzh_model.wzh_getState(wzh_userId);
  assert.equal(wzh_state.wordbook.w001.meaning, '放弃；抛弃');
  assert.ok(wzh_state.mastered.w001);
  assert.equal(wzh_state.notes.w001.text, '词根 a + band');
  assert.equal(wzh_state.notes.w001.word, 'abandon');

  // 取消掌握、移出生词本、删除笔记
  assert.equal((await wzh_model.wzh_setMastered(wzh_userId, 'w001', false)).w001, undefined);
  assert.equal((await wzh_model.wzh_removeWordbook(wzh_userId, 'w001')).w001, undefined);
  assert.equal((await wzh_model.wzh_removeNote(wzh_userId, 'w001')).w001, undefined);
});

/* ------------------------------ 自定义词书 ------------------------------ */

test('自定义词书：新建、加词、删词、删书完整闭环', async function (t) {
  if (!wzh_conn) return t.skip(wzh_skip);

  var wzh_book = await wzh_model.wzh_createBook(wzh_userId, '我的词书');
  assert.match(wzh_book.id, /^custom_\d+$/);
  assert.equal(wzh_book.name, '我的词书');
  assert.match(wzh_book.createdAt, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(wzh_book.words, []);

  var wzh_added = await wzh_model.wzh_addBookWord(wzh_userId, wzh_book.id, { word: 'x', meaning: 'y' });
  assert.equal(wzh_added.words.length, 1);
  assert.match(wzh_added.words[0].id, /^cw_\d+$/);
  assert.equal(wzh_added.words[0].word, 'x');

  // 不属于当前用户的词书 id：应返回 null，避免越权写入
  assert.equal(await wzh_model.wzh_addBookWord(wzh_userId, 'custom_999999', { word: 'z' }), null);

  // 纯数字 id 同样兼容
  var wzh_bookIdNumber = String(wzh_book.id).replace('custom_', '');
  var wzh_again = await wzh_model.wzh_addBookWord(wzh_userId, wzh_bookIdNumber, { word: 'z', meaning: 'w' });
  assert.equal(wzh_again.words.length, 2);

  // 纯数字 cw id 同样兼容
  var wzh_removed = await wzh_model.wzh_removeBookWord(
    wzh_userId,
    wzh_book.id,
    String(wzh_added.words[0].id).replace('cw_', '')
  );
  assert.equal(wzh_removed.words.length, 1);
  assert.equal(wzh_removed.words[0].word, 'z');

  var wzh_state = await wzh_model.wzh_getState(wzh_userId);
  assert.equal(wzh_state.books.length, 1);
  assert.equal(wzh_state.books[0].id, wzh_book.id);
  assert.equal(wzh_state.books[0].words.length, 1);

  // 删书：单词行由外键级联清理，返回剩余词书数组
  var wzh_books = await wzh_model.wzh_removeBook(wzh_userId, wzh_book.id);
  assert.deepEqual(wzh_books, []);
});

/* ------------------------------ 搜索历史 / 游戏最高分 ------------------------------ */

test('搜索历史：重复关键词只刷新时间，只保留最近 8 条', async function (t) {
  if (!wzh_conn) return t.skip(wzh_skip);

  var wzh_history = [];
  for (var wzh_i = 1; wzh_i <= 10; wzh_i += 1) {
    wzh_history = await wzh_model.wzh_addHistory(wzh_userId, 'kw' + wzh_i);
  }
  assert.equal(wzh_history.length, 8);
  assert.equal(wzh_history[0], 'kw10');
  assert.equal(wzh_history.indexOf('kw1'), -1);
  assert.equal(wzh_history.indexOf('kw2'), -1);

  // 重复搜索同一关键词：不新增条目（created_at 精度为秒，只断言条数与收录）
  wzh_history = await wzh_model.wzh_addHistory(wzh_userId, 'kw5');
  assert.equal(wzh_history.length, 8);
  assert.ok(wzh_history.indexOf('kw5') !== -1);

  assert.deepEqual(await wzh_model.wzh_clearHistory(wzh_userId), []);
  var wzh_state = await wzh_model.wzh_getState(wzh_userId);
  assert.deepEqual(wzh_state.history, []);
});

test('游戏最高分：只增不减', async function (t) {
  if (!wzh_conn) return t.skip(wzh_skip);

  assert.equal(await wzh_model.wzh_saveGameBest(wzh_userId, 42), 42);
  // 低于历史最高分：不下降
  assert.equal(await wzh_model.wzh_saveGameBest(wzh_userId, 17), 42);
  assert.equal(await wzh_model.wzh_saveGameBest(wzh_userId, 88), 88);

  var wzh_state = await wzh_model.wzh_getState(wzh_userId);
  assert.equal(wzh_state.gameBest, 88);
});
