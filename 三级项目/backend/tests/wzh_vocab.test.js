/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：词汇扩充模块单元测试
 * 功能简介：分两部分：
 *           1) 纯规则测试——校验、标签/例句整理、去重键与批量导入规划；
 *           2) 数据库集成测试——在事务中真实写入、查询、去重、更新、删除，
 *              测试结束回滚，不污染业务数据；MySQL 未启动或未执行升级脚本时自动跳过。
 * 运行方式：在 backend 目录执行 npm test 或 node --test tests/
 */

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const wzh_mysql = require('mysql2/promise');
const wzh_rules = require('../models/wzh_vocabRules');
const wzh_model = require('../models/wzh_vocabModel');
const { wzh_config } = require('../config/wzh_db');

var wzh_conn = null;
var wzh_db = null;
var wzh_skip = '';

/**
 * 功能名称：准备数据库事务
 * 功能简介：连接 MySQL 并开启事务，创建测试词书；若未执行升级脚本或连不上，
 *           记录跳过原因，后续集成测试自动跳过。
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
    await wzh_conn.beginTransaction();

    var wzh_cols = (await wzh_conn.query("SHOW COLUMNS FROM wzh_wb_word LIKE 'tags'"))[0];
    if (!wzh_cols.length) {
      wzh_skip = 'wzh_wb_word 缺少 tags 字段，请先执行 wzh_vocab_schema.sql';
      await wzh_conn.rollback();
      await wzh_conn.end();
      wzh_conn = null;
      return;
    }

    await wzh_conn.query("INSERT IGNORE INTO wzh_wb_book (id, name) VALUES ('test_vocab_book', '词汇扩充测试词书')");
    wzh_db = {
      query: async function (wzh_sql, wzh_params) {
        var wzh_result = await wzh_conn.query(wzh_sql, wzh_params || []);
        return wzh_result[0];
      },
      transaction: async function (wzh_handler) {
        // 模拟 mysql2 连接：query 返回 [结果行, 字段]，与真实连接保持一致
        return wzh_handler({
          query: async function (wzh_sql, wzh_params) {
            return [await wzh_db.query(wzh_sql, wzh_params), []];
          }
        });
      }
    };
  } catch (wzh_err) {
    wzh_skip = 'MySQL 未启动或连接失败：' + wzh_err.message;
    wzh_conn = null;
  }
});

/**
 * 功能名称：回滚测试数据
 * 功能简介：测试结束后回滚事务并关闭连接，保证数据库回到测试前状态。
 */
after(async function () {
  if (wzh_conn) {
    await wzh_conn.rollback();
    await wzh_conn.end();
  }
});

/* ------------------------------ 纯规则测试 ------------------------------ */

test('校验：合法词汇返回整理后的字段', function () {
  var wzh_result = wzh_rules.wzh_vocabNormalize({
    word: 'unify',
    book_id: 'cet4',
    pos: ['v.'],
    meaning: '统一；使成一体',
    meaning_short: '统一',
    difficulty: 2,
    tags: ['四级', '高频', '四级'],
    examples: [{ en: 'They agreed to unify the rules.', cn: '他们同意统一规则。' }]
  });
  assert.equal(wzh_result.ok, true);
  assert.equal(wzh_result.value.word, 'unify');
  assert.equal(wzh_result.value.tags, '四级,高频');
  assert.equal(wzh_result.value.pos, '["v."]');
  assert.equal(JSON.parse(wzh_result.value.examples)[0].cn, '他们同意统一规则。');
});

test('校验：缺少单词、词书或释义时报错', function () {
  var wzh_result = wzh_rules.wzh_vocabNormalize({ meaning: '释义' });
  assert.equal(wzh_result.ok, false);
  var wzh_text = wzh_result.errors.join(' ');
  assert.match(wzh_text, /word/);
  assert.match(wzh_text, /book_id/);
});

test('校验：难度越界与非法例句会被拒绝', function () {
  var wzh_badDifficulty = wzh_rules.wzh_vocabNormalize({
    word: 'abandon', book_id: 'cet4', meaning: '放弃', difficulty: 9
  });
  assert.equal(wzh_badDifficulty.ok, false);
  assert.match(wzh_badDifficulty.errors.join(' '), /difficulty/);

  var wzh_badExamples = wzh_rules.wzh_vocabNormalize({
    word: 'abandon', book_id: 'cet4', meaning: '放弃', examples: '不是JSON'
  });
  assert.equal(wzh_badExamples.ok, false);
  assert.match(wzh_badExamples.errors.join(' '), /examples/);
});

test('去重键：同一本词书内忽略大小写', function () {
  assert.equal(
    wzh_rules.wzh_vocabDedupeKey('CET4', 'Abandon'),
    wzh_rules.wzh_vocabDedupeKey('cet4', 'abandon')
  );
  assert.notEqual(
    wzh_rules.wzh_vocabDedupeKey('cet4', 'abandon'),
    wzh_rules.wzh_vocabDedupeKey('cet6', 'abandon')
  );
});

test('导入规划：区分批次内重复、库内已存在与非法数据', function () {
  var wzh_existing = { 'cet4::unify': true };
  var wzh_plan = wzh_rules.wzh_vocabPlanImport(wzh_existing, [
    { word: 'bargain', book_id: 'cet4', meaning: '便宜货' },
    { word: 'BARGAIN', book_id: 'cet4', meaning: '重复' },
    { word: 'unify', book_id: 'cet4', meaning: '已存在' },
    { word: 'universal', book_id: 'cet4', meaning: '' }
  ]);
  assert.equal(wzh_plan.ok, false);
  assert.equal(wzh_plan.valid.length, 1);
  assert.equal(wzh_plan.duplicates.length, 2);
  assert.equal(wzh_plan.invalid.length, 1);
  assert.equal(wzh_plan.invalid[0].word, 'universal');
});

/* ------------------------------ 数据库集成测试 ------------------------------ */

test('写入与查询：新增后可按 id 与关键词查到', async function (t) {
  if (!wzh_db) return t.skip(wzh_skip);

  var wzh_created = await wzh_model.wzh_vocabCreate({
    word: 'wzhvocabone',
    book_id: 'test_vocab_book',
    category_id: 'cet',
    unit: '第一单元',
    pos: ['n.'],
    meaning: '测试单词一',
    meaning_short: '测试一',
    difficulty: 2,
    tags: ['测试', '扩充'],
    examples: [{ en: 'This is a test word.', cn: '这是一个测试单词。' }]
  }, wzh_db);
  assert.equal(wzh_created.ok, true);
  assert.ok(wzh_created.id);

  var wzh_row = await wzh_model.wzh_vocabGet(wzh_created.id, wzh_db);
  assert.equal(wzh_row.word, 'wzhvocabone');
  assert.equal(wzh_row.tags, '测试,扩充');

  var wzh_page = await wzh_model.wzh_vocabList({ kw: 'wzhvocab', book_id: 'test_vocab_book' }, wzh_db);
  assert.ok(wzh_page.total >= 1);
  assert.ok(wzh_page.list.some(function (wzh_item) { return wzh_item.id === wzh_created.id; }));
});

test('去重：同词书内不同大小写重复词被拒绝', async function (t) {
  if (!wzh_db) return t.skip(wzh_skip);

  var wzh_dup = await wzh_model.wzh_vocabCreate({
    word: 'WZHVOCABONE',
    book_id: 'test_vocab_book',
    meaning: '重复单词'
  }, wzh_db);
  assert.equal(wzh_dup.ok, false);
  assert.equal(wzh_dup.duplicated, true);
});

test('批量导入：跳过重复、只写入新词，非法批次整批拒绝', async function (t) {
  if (!wzh_db) return t.skip(wzh_skip);

  var wzh_batch = [
    { word: 'wzhvocabtwo', book_id: 'test_vocab_book', meaning: '测试单词二', tags: ['测试'] },
    { word: 'WZHVOCABTWO', book_id: 'test_vocab_book', meaning: '批次内重复' },
    { word: 'wzhvocabone', book_id: 'test_vocab_book', meaning: '库内已存在' },
    { word: 'wzhvocabthree', book_id: 'test_vocab_book', meaning: '测试单词三', difficulty: 3 }
  ];
  var wzh_result = await wzh_model.wzh_vocabImport(wzh_batch, wzh_db);
  assert.equal(wzh_result.ok, true);
  assert.equal(wzh_result.inserted, 2);
  assert.equal(wzh_result.duplicated.length, 2);

  var wzh_count = await wzh_db.query(
    'SELECT COUNT(*) AS total FROM wzh_wb_word WHERE book_id = ? AND word IN (?, ?)',
    ['test_vocab_book', 'wzhvocabtwo', 'wzhvocabthree']
  );
  assert.equal(Number(wzh_count[0].total), 2);

  var wzh_before = await wzh_db.query(
    'SELECT COUNT(*) AS total FROM wzh_wb_word WHERE book_id = ?',
    ['test_vocab_book']
  );
  var wzh_bad = await wzh_model.wzh_vocabImport([
    { word: 'wzhvocabfour', book_id: 'test_vocab_book', meaning: '' }
  ], wzh_db);
  assert.equal(wzh_bad.ok, false);
  assert.equal(wzh_bad.invalid.length, 1);

  var wzh_after = await wzh_db.query(
    'SELECT COUNT(*) AS total FROM wzh_wb_word WHERE book_id = ?',
    ['test_vocab_book']
  );
  assert.equal(Number(wzh_after[0].total), Number(wzh_before[0].total));
});

test('修改与删除：更新释义后生效，删除后查不到', async function (t) {
  if (!wzh_db) return t.skip(wzh_skip);

  var wzh_created = await wzh_model.wzh_vocabCreate({
    word: 'wzhvocabupdate',
    book_id: 'test_vocab_book',
    meaning: '旧释义'
  }, wzh_db);
  assert.equal(wzh_created.ok, true);

  var wzh_updated = await wzh_model.wzh_vocabUpdate(wzh_created.id, {
    meaning: '更新后的释义',
    difficulty: 4
  }, wzh_db);
  assert.equal(wzh_updated.ok, true);

  var wzh_row = await wzh_model.wzh_vocabGet(wzh_created.id, wzh_db);
  assert.equal(wzh_row.meaning, '更新后的释义');
  assert.equal(Number(wzh_row.difficulty), 4);

  var wzh_deleted = await wzh_model.wzh_vocabDelete(wzh_created.id, wzh_db);
  assert.equal(wzh_deleted.ok, true);
  assert.equal(await wzh_model.wzh_vocabGet(wzh_created.id, wzh_db), null);
});
