/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_progressModel 学习进度与词汇记忆数据模型
 * 功能简介：集中「学习进度与词汇记忆」模块的全部参数化 SQL（学习计划、记忆记录、
 *           每日统计、学习设置/偏好、打卡、生词本、已掌握、笔记、自定义词书、
 *           句库、搜索历史、游戏最高分），并负责把散表数据组装成前端一次拉取的状态快照；
 *           所有覆盖式写入统一使用 INSERT ... ON DUPLICATE KEY UPDATE，重复提交幂等。
 */

const { wzh_query } = require('../config/wzh_db');

/* ------------------------------ 默认值与格式化 ------------------------------ */

/**
 * 功能名称：wzh_defaultSettings
 * 功能简介：返回学习设置的默认值副本；用户从未保存设置时直接返回这些值给前端。
 */
function wzh_defaultSettings() {
  return { accent: 'us', rate: 0.9, theme: 'paper', remind: true, remindTime: '20:00', newPerDay: 20 };
}

/**
 * 功能名称：wzh_defaultPrefs
 * 功能简介：返回学习偏好的默认值副本；用户从未保存偏好时直接返回这些值给前端。
 */
function wzh_defaultPrefs() {
  return { autoSpeak: true, spellHint: true, listenType: false, splitMnemonic: true, confuse: true, reviewLimit: 20 };
}

/**
 * 功能名称：wzh_toDay
 * 功能简介：把数据库返回的 DATE / DATETIME 统一裁剪成 YYYY-MM-DD 字符串；
 *           传入 Date 对象时按本地时区格式化，无法识别时返回空字符串。
 */
function wzh_toDay(wzh_value) {
  if (typeof wzh_value === 'string') {
    return wzh_value.slice(0, 10);
  }
  if (wzh_value instanceof Date && !Number.isNaN(wzh_value.getTime())) {
    var wzh_month = wzh_value.getMonth() + 1;
    var wzh_day = wzh_value.getDate();
    return wzh_value.getFullYear() + '-' + (wzh_month < 10 ? '0' + wzh_month : wzh_month) +
      '-' + (wzh_day < 10 ? '0' + wzh_day : wzh_day);
  }
  return '';
}

/**
 * 功能名称：wzh_parseRowId
 * 功能简介：把接口里的 id 文本解析成自增整数：兼容 custom_12、cw_12 与纯数字 12；
 *           非法或非正数时返回 null。
 */
function wzh_parseRowId(wzh_value) {
  var wzh_text = String(wzh_value === undefined || wzh_value === null ? '' : wzh_value).trim();
  if (wzh_text) {
    wzh_text = wzh_text.replace(/^custom_/i, '').replace(/^cw_/i, '');
  }
  var wzh_id = parseInt(wzh_text, 10);
  return Number.isFinite(wzh_id) && wzh_id > 0 ? wzh_id : null;
}

/**
 * 功能名称：wzh_number
 * 功能简介：把值转成数字，非有限数时返回兜底值，避免把 NaN 写进数据库。
 */
function wzh_number(wzh_value, wzh_fallback) {
  var wzh_num = Number(wzh_value);
  return Number.isFinite(wzh_num) ? wzh_num : wzh_fallback;
}

/* ------------------------------ 内部查询与组装 ------------------------------ */

/**
 * 功能名称：wzh_listCheckins
 * 功能简介：查询某用户全部打卡日期，返回按日期升序的 YYYY-MM-DD 字符串数组。
 */
async function wzh_listCheckins(wzh_userId) {
  var wzh_rows = await wzh_query(
    "SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day FROM wzh_wb_checkin WHERE user_id = ? ORDER BY day ASC",
    [Number(wzh_userId)]
  );
  return wzh_rows.map(function (wzh_row) {
    return wzh_toDay(wzh_row.day);
  });
}

/**
 * 功能名称：wzh_listWordbook
 * 功能简介：查询某用户的生词本，组装成以 wordId 为键的映射
 *           { wordId: { word, meaning, at } }，at 为收藏日期 YYYY-MM-DD。
 */
async function wzh_listWordbook(wzh_userId) {
  var wzh_rows = await wzh_query(
    "SELECT word_id, word, meaning, DATE_FORMAT(created_at, '%Y-%m-%d') AS at" +
    '  FROM wzh_wb_wordbook WHERE user_id = ? ORDER BY id ASC',
    [Number(wzh_userId)]
  );
  var wzh_map = {};
  wzh_rows.forEach(function (wzh_row) {
    wzh_map[wzh_row.word_id] = {
      word: wzh_row.word,
      meaning: wzh_row.meaning,
      at: wzh_toDay(wzh_row.at)
    };
  });
  return wzh_map;
}

/**
 * 功能名称：wzh_listMastered
 * 功能简介：查询某用户的已掌握单词，组装成映射 { wordId: 'YYYY-MM-DD' }。
 */
async function wzh_listMastered(wzh_userId) {
  var wzh_rows = await wzh_query(
    "SELECT word_id, DATE_FORMAT(created_at, '%Y-%m-%d') AS at FROM wzh_wb_mastered WHERE user_id = ? ORDER BY id ASC",
    [Number(wzh_userId)]
  );
  var wzh_map = {};
  wzh_rows.forEach(function (wzh_row) {
    wzh_map[wzh_row.word_id] = wzh_toDay(wzh_row.at);
  });
  return wzh_map;
}

/**
 * 功能名称：wzh_listNotes
 * 功能简介：查询某用户的单词笔记，组装成映射 { wordId: { word, text, at } }。
 */
async function wzh_listNotes(wzh_userId) {
  var wzh_rows = await wzh_query(
    "SELECT word_id, word, content, DATE_FORMAT(updated_at, '%Y-%m-%d') AS at" +
    '  FROM wzh_wb_note WHERE user_id = ? ORDER BY id ASC',
    [Number(wzh_userId)]
  );
  var wzh_map = {};
  wzh_rows.forEach(function (wzh_row) {
    wzh_map[wzh_row.word_id] = {
      word: wzh_row.word,
      text: wzh_row.content,
      at: wzh_toDay(wzh_row.at)
    };
  });
  return wzh_map;
}

/**
 * 功能名称：wzh_listBooks
 * 功能简介：查询某用户的自定义词书及其单词，返回
 *           [{ id: 'custom_1', name, createdAt, words: [{ id: 'cw_1', word, meaning }] }]。
 */
async function wzh_listBooks(wzh_userId) {
  var wzh_uid = Number(wzh_userId);
  var wzh_books = await wzh_query(
    "SELECT id, name, DATE_FORMAT(created_at, '%Y-%m-%d') AS created_at" +
    '  FROM wzh_wb_custom_book WHERE user_id = ? ORDER BY id ASC',
    [wzh_uid]
  );
  var wzh_words = await wzh_query([
    'SELECT w.id, w.book_id, w.word, w.meaning',
    '  FROM wzh_wb_custom_book_word w',
    '  JOIN wzh_wb_custom_book b ON b.id = w.book_id',
    ' WHERE b.user_id = ?',
    ' ORDER BY w.id ASC'
  ].join(' '), [wzh_uid]);

  return wzh_books.map(function (wzh_book) {
    return {
      id: 'custom_' + wzh_book.id,
      name: wzh_book.name,
      createdAt: wzh_toDay(wzh_book.created_at),
      words: wzh_words
        .filter(function (wzh_word) {
          return Number(wzh_word.book_id) === Number(wzh_book.id);
        })
        .map(function (wzh_word) {
          return {
            id: 'cw_' + wzh_word.id,
            word: wzh_word.word,
            meaning: wzh_word.meaning
          };
        })
    };
  });
}

/**
 * 功能名称：wzh_findBook
 * 功能简介：按 id 查询当前用户的一本自定义词书（含单词数组）；
 *           词书不存在或不属于该用户时返回 null，用于接口层判断越权。
 */
async function wzh_findBook(wzh_userId, wzh_bookId) {
  var wzh_uid = Number(wzh_userId);
  var wzh_id = wzh_parseRowId(wzh_bookId);
  if (!wzh_id) {
    return null;
  }

  var wzh_rows = await wzh_query(
    "SELECT id, name, DATE_FORMAT(created_at, '%Y-%m-%d') AS created_at" +
    '  FROM wzh_wb_custom_book WHERE id = ? AND user_id = ?',
    [wzh_id, wzh_uid]
  );
  if (!wzh_rows[0]) {
    return null;
  }

  var wzh_words = await wzh_query(
    'SELECT id, word, meaning FROM wzh_wb_custom_book_word WHERE book_id = ? ORDER BY id ASC',
    [wzh_id]
  );

  return {
    id: 'custom_' + wzh_rows[0].id,
    name: wzh_rows[0].name,
    createdAt: wzh_toDay(wzh_rows[0].created_at),
    words: wzh_words.map(function (wzh_word) {
      return {
        id: 'cw_' + wzh_word.id,
        word: wzh_word.word,
        meaning: wzh_word.meaning
      };
    })
  };
}

/**
 * 功能名称：wzh_listHistory
 * 功能简介：查询某用户最近 8 条搜索关键词，按时间倒序返回字符串数组。
 */
async function wzh_listHistory(wzh_userId) {
  var wzh_rows = await wzh_query([
    'SELECT keyword',
    '  FROM wzh_wb_search_history',
    ' WHERE user_id = ?',
    ' ORDER BY created_at DESC, id DESC',
    ' LIMIT 8'
  ].join(' '), [Number(wzh_userId)]);
  return wzh_rows.map(function (wzh_row) {
    return wzh_row.keyword;
  });
}

/**
 * 功能名称：wzh_getState
 * 功能简介：并行查询 13 组数据并组装成完整状态快照，供前端一次性覆盖本地缓存；
 *           包含 plan/records/days/settings/prefs/checkins/wordbook/mastered/notes/
 *           books/sentences/history/gameBest；plan 未设置时为 null，
 *           settings/prefs 未设置时返回默认值，其余集合为空对象或空数组。
 */
async function wzh_getState(wzh_userId) {
  var wzh_uid = Number(wzh_userId);
  var wzh_results = await Promise.all([
    wzh_query('SELECT book_id, new_per_day, review_limit FROM wzh_wb_study_plan WHERE user_id = ?', [wzh_uid]),
    wzh_query([
      'SELECT word_id, stage, due_date, first_date, last_date, reviews, lapses',
      '  FROM wzh_wb_study_record WHERE user_id = ? ORDER BY id ASC'
    ].join(' '), [wzh_uid]),
    wzh_query([
      "SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, new_count, review_count, known_count, quiz_total, quiz_right",
      '  FROM wzh_wb_study_day WHERE user_id = ? ORDER BY day ASC'
    ].join(' '), [wzh_uid]),
    wzh_query(
      'SELECT accent, rate, theme, remind, remind_time, new_per_day FROM wzh_wb_study_setting WHERE user_id = ?',
      [wzh_uid]
    ),
    wzh_query([
      'SELECT auto_speak, spell_hint, listen_type, split_mnemonic, confuse, review_limit',
      '  FROM wzh_wb_study_pref WHERE user_id = ?'
    ].join(' '), [wzh_uid]),
    wzh_listCheckins(wzh_uid),
    wzh_listWordbook(wzh_uid),
    wzh_listMastered(wzh_uid),
    wzh_listNotes(wzh_uid),
    wzh_listBooks(wzh_uid),
    wzh_query([
      "SELECT word, en_sentence, cn_sentence, DATE_FORMAT(created_at, '%Y-%m-%d') AS at",
      '  FROM wzh_wb_sentence WHERE user_id = ? ORDER BY id ASC'
    ].join(' '), [wzh_uid]),
    wzh_listHistory(wzh_uid),
    wzh_query('SELECT best_score FROM wzh_wb_game_best WHERE user_id = ?', [wzh_uid])
  ]);

  // 学习计划：没有记录时返回 null，前端据此进入「未设置计划」流程
  var wzh_plan = wzh_results[0][0]
    ? {
      bookId: wzh_results[0][0].book_id,
      newPerDay: Number(wzh_results[0][0].new_per_day),
      reviewLimit: Number(wzh_results[0][0].review_limit)
    }
    : null;

  var wzh_records = {};
  wzh_results[1].forEach(function (wzh_row) {
    wzh_records[wzh_row.word_id] = {
      stage: Number(wzh_row.stage),
      due: wzh_toDay(wzh_row.due_date),
      firstAt: wzh_toDay(wzh_row.first_date),
      lastAt: wzh_toDay(wzh_row.last_date),
      reviews: Number(wzh_row.reviews),
      lapses: Number(wzh_row.lapses)
    };
  });

  var wzh_days = {};
  wzh_results[2].forEach(function (wzh_row) {
    wzh_days[wzh_toDay(wzh_row.day)] = {
      new: Number(wzh_row.new_count),
      review: Number(wzh_row.review_count),
      known: Number(wzh_row.known_count),
      quizTotal: Number(wzh_row.quiz_total),
      quizRight: Number(wzh_row.quiz_right)
    };
  });

  // 设置与偏好：数据库没有记录时使用默认值
  var wzh_settings = wzh_defaultSettings();
  if (wzh_results[3][0]) {
    var wzh_settingRow = wzh_results[3][0];
    wzh_settings = {
      accent: wzh_settingRow.accent,
      rate: wzh_number(wzh_settingRow.rate, 0.9),
      theme: wzh_settingRow.theme,
      remind: !!Number(wzh_settingRow.remind),
      remindTime: wzh_settingRow.remind_time,
      newPerDay: Number(wzh_settingRow.new_per_day)
    };
  }

  var wzh_prefs = wzh_defaultPrefs();
  if (wzh_results[4][0]) {
    var wzh_prefRow = wzh_results[4][0];
    wzh_prefs = {
      autoSpeak: !!Number(wzh_prefRow.auto_speak),
      spellHint: !!Number(wzh_prefRow.spell_hint),
      listenType: !!Number(wzh_prefRow.listen_type),
      splitMnemonic: !!Number(wzh_prefRow.split_mnemonic),
      confuse: !!Number(wzh_prefRow.confuse),
      reviewLimit: Number(wzh_prefRow.review_limit)
    };
  }

  var wzh_sentences = wzh_results[10].map(function (wzh_row) {
    return {
      word: wzh_row.word,
      en: wzh_row.en_sentence,
      cn: wzh_row.cn_sentence,
      at: wzh_toDay(wzh_row.at)
    };
  });

  return {
    plan: wzh_plan,
    records: wzh_records,
    days: wzh_days,
    settings: wzh_settings,
    prefs: wzh_prefs,
    checkins: wzh_results[5],
    wordbook: wzh_results[6],
    mastered: wzh_results[7],
    notes: wzh_results[8],
    books: wzh_results[9],
    sentences: wzh_sentences,
    history: wzh_results[11],
    gameBest: wzh_results[12][0] ? Number(wzh_results[12][0].best_score) : 0
  };
}

/* ------------------------------ 学习计划 / 记录 / 统计 ------------------------------ */

/**
 * 功能名称：wzh_savePlan
 * 功能简介：整行覆盖保存某用户的学习计划（每个用户一条，主键 user_id），
 *           重复提交幂等；返回保存后的 { bookId, newPerDay, reviewLimit }。
 */
async function wzh_savePlan(wzh_userId, wzh_data) {
  var wzh_body = wzh_data || {};
  var wzh_plan = {
    bookId: String(wzh_body.bookId || ''),
    newPerDay: wzh_number(wzh_body.newPerDay, 20),
    reviewLimit: wzh_number(wzh_body.reviewLimit, 60)
  };

  await wzh_query([
    'INSERT INTO wzh_wb_study_plan (user_id, book_id, new_per_day, review_limit)',
    'VALUES (?, ?, ?, ?)',
    'ON DUPLICATE KEY UPDATE book_id = VALUES(book_id),',
    '  new_per_day = VALUES(new_per_day), review_limit = VALUES(review_limit)'
  ].join(' '), [Number(wzh_userId), wzh_plan.bookId, wzh_plan.newPerDay, wzh_plan.reviewLimit]);

  return wzh_plan;
}

/**
 * 功能名称：wzh_saveRecord
 * 功能简介：按 (user_id, word_id) 整行覆盖保存一条记忆记录，绝对写入不做合并，
 *           重复提交幂等；data 结构为 { wordId, record: { stage, due, firstAt,
 *           lastAt, reviews, lapses } }，返回规整后的记录对象。
 */
async function wzh_saveRecord(wzh_userId, wzh_data) {
  var wzh_body = wzh_data || {};
  var wzh_source = wzh_body.record || {};
  var wzh_record = {
    stage: wzh_number(wzh_source.stage, 0),
    due: wzh_toDay(wzh_source.due),
    firstAt: wzh_toDay(wzh_source.firstAt),
    lastAt: wzh_toDay(wzh_source.lastAt),
    reviews: wzh_number(wzh_source.reviews, 0),
    lapses: wzh_number(wzh_source.lapses, 0)
  };

  await wzh_query([
    'INSERT INTO wzh_wb_study_record',
    '  (user_id, word_id, stage, due_date, first_date, last_date, reviews, lapses)',
    'VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    'ON DUPLICATE KEY UPDATE stage = VALUES(stage), due_date = VALUES(due_date),',
    '  first_date = VALUES(first_date), last_date = VALUES(last_date),',
    '  reviews = VALUES(reviews), lapses = VALUES(lapses)'
  ].join(' '), [
    Number(wzh_userId),
    String(wzh_body.wordId || ''),
    wzh_record.stage,
    wzh_record.due,
    wzh_record.firstAt,
    wzh_record.lastAt,
    wzh_record.reviews,
    wzh_record.lapses
  ]);

  return wzh_record;
}

/**
 * 功能名称：wzh_removeRecord
 * 功能简介：删除某个用户的一条单词记忆记录，用于学习页「撤销上一次反馈」时
 *           把首次出现的单词彻底回滚；返回受影响行数。
 */
async function wzh_removeRecord(wzh_userId, wzh_wordId) {
  var wzh_result = await wzh_query(
    'DELETE FROM wzh_wb_study_record WHERE user_id = ? AND word_id = ?',
    [Number(wzh_userId), String(wzh_wordId || '')]
  );
  return wzh_result.affectedRows || 0;
}

/**
 * 功能名称：wzh_saveDay
 * 功能简介：按 (user_id, day) 整行覆盖保存某天的学习统计，绝对写入不做累加，
 *           重复提交幂等；data 结构为 { date, new, review, known, quizTotal, quizRight }，
 *           返回规整后的统计对象。
 */
async function wzh_saveDay(wzh_userId, wzh_data) {
  var wzh_body = wzh_data || {};
  var wzh_day = {
    date: wzh_toDay(wzh_body.date),
    new: wzh_number(wzh_body.new, 0),
    review: wzh_number(wzh_body.review, 0),
    known: wzh_number(wzh_body.known, 0),
    quizTotal: wzh_number(wzh_body.quizTotal, 0),
    quizRight: wzh_number(wzh_body.quizRight, 0)
  };

  await wzh_query([
    'INSERT INTO wzh_wb_study_day (user_id, day, new_count, review_count, known_count, quiz_total, quiz_right)',
    'VALUES (?, ?, ?, ?, ?, ?, ?)',
    'ON DUPLICATE KEY UPDATE new_count = VALUES(new_count), review_count = VALUES(review_count),',
    '  known_count = VALUES(known_count), quiz_total = VALUES(quiz_total), quiz_right = VALUES(quiz_right)'
  ].join(' '), [
    Number(wzh_userId),
    wzh_day.date,
    wzh_day.new,
    wzh_day.review,
    wzh_day.known,
    wzh_day.quizTotal,
    wzh_day.quizRight
  ]);

  return wzh_day;
}

/* ------------------------------ 设置 / 偏好 / 打卡 ------------------------------ */

/**
 * 功能名称：wzh_saveSettings
 * 功能简介：整行覆盖保存学习设置（每个用户一条，主键 user_id），重复提交幂等；
 *           未传字段使用默认值，返回保存后的设置对象。
 */
async function wzh_saveSettings(wzh_userId, wzh_data) {
  var wzh_body = wzh_data || {};
  var wzh_settings = {
    accent: wzh_body.accent === 'uk' ? 'uk' : 'us',
    rate: wzh_number(wzh_body.rate, 0.9),
    theme: wzh_body.theme === 'night' ? 'night' : 'paper',
    remind: wzh_body.remind ? true : false,
    remindTime: String(wzh_body.remindTime || '20:00').trim() || '20:00',
    newPerDay: wzh_number(wzh_body.newPerDay, 20)
  };

  await wzh_query([
    'INSERT INTO wzh_wb_study_setting (user_id, accent, rate, theme, remind, remind_time, new_per_day)',
    'VALUES (?, ?, ?, ?, ?, ?, ?)',
    'ON DUPLICATE KEY UPDATE accent = VALUES(accent), rate = VALUES(rate), theme = VALUES(theme),',
    '  remind = VALUES(remind), remind_time = VALUES(remind_time), new_per_day = VALUES(new_per_day)'
  ].join(' '), [
    Number(wzh_userId),
    wzh_settings.accent,
    wzh_settings.rate,
    wzh_settings.theme,
    wzh_settings.remind ? 1 : 0,
    wzh_settings.remindTime,
    wzh_settings.newPerDay
  ]);

  return wzh_settings;
}

/**
 * 功能名称：wzh_savePrefs
 * 功能简介：整行覆盖保存学习偏好（每个用户一条，主键 user_id），重复提交幂等；
 *           未传字段使用默认值，返回保存后的偏好对象。
 */
async function wzh_savePrefs(wzh_userId, wzh_data) {
  var wzh_body = wzh_data || {};
  var wzh_prefs = {
    autoSpeak: wzh_body.autoSpeak ? true : false,
    spellHint: wzh_body.spellHint ? true : false,
    listenType: wzh_body.listenType ? true : false,
    splitMnemonic: wzh_body.splitMnemonic ? true : false,
    confuse: wzh_body.confuse ? true : false,
    reviewLimit: wzh_number(wzh_body.reviewLimit, 20)
  };

  await wzh_query([
    'INSERT INTO wzh_wb_study_pref',
    '  (user_id, auto_speak, spell_hint, listen_type, split_mnemonic, confuse, review_limit)',
    'VALUES (?, ?, ?, ?, ?, ?, ?)',
    'ON DUPLICATE KEY UPDATE auto_speak = VALUES(auto_speak), spell_hint = VALUES(spell_hint),',
    '  listen_type = VALUES(listen_type), split_mnemonic = VALUES(split_mnemonic),',
    '  confuse = VALUES(confuse), review_limit = VALUES(review_limit)'
  ].join(' '), [
    Number(wzh_userId),
    wzh_prefs.autoSpeak ? 1 : 0,
    wzh_prefs.spellHint ? 1 : 0,
    wzh_prefs.listenType ? 1 : 0,
    wzh_prefs.splitMnemonic ? 1 : 0,
    wzh_prefs.confuse ? 1 : 0,
    wzh_prefs.reviewLimit
  ]);

  return wzh_prefs;
}

/**
 * 功能名称：wzh_addCheckin
 * 功能简介：为某用户某天打卡；唯一键保证同一天重复打卡不报错（幂等），
 *           返回该用户更新后的完整打卡日期数组。
 */
async function wzh_addCheckin(wzh_userId, wzh_day) {
  var wzh_uid = Number(wzh_userId);
  await wzh_query([
    'INSERT INTO wzh_wb_checkin (user_id, day) VALUES (?, ?)',
    'ON DUPLICATE KEY UPDATE day = VALUES(day)'
  ].join(' '), [wzh_uid, wzh_toDay(wzh_day)]);
  return wzh_listCheckins(wzh_uid);
}

/* ------------------------------ 生词本 / 已掌握 / 笔记 ------------------------------ */

/**
 * 功能名称：wzh_addWordbook
 * 功能简介：把单词加入生词本；同一用户同一单词只保留一条，重复添加时更新单词原文与释义，
 *           data 结构为 { wordId, word, meaning }；返回完整生词本映射。
 */
async function wzh_addWordbook(wzh_userId, wzh_data) {
  var wzh_body = wzh_data || {};
  var wzh_uid = Number(wzh_userId);
  await wzh_query([
    'INSERT INTO wzh_wb_wordbook (user_id, word_id, word, meaning) VALUES (?, ?, ?, ?)',
    'ON DUPLICATE KEY UPDATE word = VALUES(word), meaning = VALUES(meaning)'
  ].join(' '), [wzh_uid, String(wzh_body.wordId || ''), String(wzh_body.word || ''), String(wzh_body.meaning || '')]);
  return wzh_listWordbook(wzh_uid);
}

/**
 * 功能名称：wzh_removeWordbook
 * 功能简介：从生词本移除一个单词（不存在也不报错）；返回完整生词本映射。
 */
async function wzh_removeWordbook(wzh_userId, wzh_wordId) {
  var wzh_uid = Number(wzh_userId);
  await wzh_query('DELETE FROM wzh_wb_wordbook WHERE user_id = ? AND word_id = ?', [wzh_uid, String(wzh_wordId)]);
  return wzh_listWordbook(wzh_uid);
}

/**
 * 功能名称：wzh_setMastered
 * 功能简介：标记或取消标记已掌握（on 为 true 时写入，false 时删除），
 *           唯一键保证重复标记幂等；返回完整已掌握映射。
 */
async function wzh_setMastered(wzh_userId, wzh_wordId, wzh_on) {
  var wzh_uid = Number(wzh_userId);
  if (wzh_on) {
    await wzh_query([
      'INSERT INTO wzh_wb_mastered (user_id, word_id) VALUES (?, ?)',
      'ON DUPLICATE KEY UPDATE word_id = VALUES(word_id)'
    ].join(' '), [wzh_uid, String(wzh_wordId)]);
  } else {
    await wzh_query('DELETE FROM wzh_wb_mastered WHERE user_id = ? AND word_id = ?', [wzh_uid, String(wzh_wordId)]);
  }
  return wzh_listMastered(wzh_uid);
}

/**
 * 功能名称：wzh_saveNote
 * 功能简介：保存单词笔记；正文 trim 后为空时等价于删除该笔记；
 *           data 结构为 { wordId, word, text }；返回完整笔记映射。
 */
async function wzh_saveNote(wzh_userId, wzh_data) {
  var wzh_body = wzh_data || {};
  var wzh_uid = Number(wzh_userId);
  var wzh_wordId = String(wzh_body.wordId || '');
  var wzh_text = String(wzh_body.text === undefined || wzh_body.text === null ? '' : wzh_body.text).trim();

  if (!wzh_text) {
    await wzh_query('DELETE FROM wzh_wb_note WHERE user_id = ? AND word_id = ?', [wzh_uid, wzh_wordId]);
    return wzh_listNotes(wzh_uid);
  }

  await wzh_query([
    'INSERT INTO wzh_wb_note (user_id, word_id, word, content) VALUES (?, ?, ?, ?)',
    'ON DUPLICATE KEY UPDATE word = VALUES(word), content = VALUES(content)'
  ].join(' '), [wzh_uid, wzh_wordId, String(wzh_body.word || ''), wzh_text]);

  return wzh_listNotes(wzh_uid);
}

/**
 * 功能名称：wzh_removeNote
 * 功能简介：删除一个单词笔记（不存在也不报错）；返回完整笔记映射。
 */
async function wzh_removeNote(wzh_userId, wzh_wordId) {
  var wzh_uid = Number(wzh_userId);
  await wzh_query('DELETE FROM wzh_wb_note WHERE user_id = ? AND word_id = ?', [wzh_uid, String(wzh_wordId)]);
  return wzh_listNotes(wzh_uid);
}

/* ------------------------------ 自定义词书 ------------------------------ */

/**
 * 功能名称：wzh_createBook
 * 功能简介：新建一本自定义词书并返回 { id: 'custom_<自增id>', name, createdAt, words: [] }。
 */
async function wzh_createBook(wzh_userId, wzh_name) {
  var wzh_uid = Number(wzh_userId);
  var wzh_result = await wzh_query(
    'INSERT INTO wzh_wb_custom_book (user_id, name) VALUES (?, ?)',
    [wzh_uid, String(wzh_name || '')]
  );
  return wzh_findBook(wzh_uid, wzh_result.insertId);
}

/**
 * 功能名称：wzh_removeBook
 * 功能简介：删除一本自定义词书；词书内单词由外键 fk_book_word_book 级联删除；
 *           返回该用户剩余的自定义词书数组。
 */
async function wzh_removeBook(wzh_userId, wzh_bookId) {
  var wzh_uid = Number(wzh_userId);
  var wzh_id = wzh_parseRowId(wzh_bookId);
  if (wzh_id) {
    await wzh_query('DELETE FROM wzh_wb_custom_book WHERE id = ? AND user_id = ?', [wzh_id, wzh_uid]);
  }
  return wzh_listBooks(wzh_uid);
}

/**
 * 功能名称：wzh_addBookWord
 * 功能简介：向自定义词书中添加一个单词，返回更新后的词书（含 words 数组）；
 *           词书不存在或不属于该用户时返回 null。该表没有唯一键，允许重复添加同一单词。
 */
async function wzh_addBookWord(wzh_userId, wzh_bookId, wzh_data) {
  var wzh_uid = Number(wzh_userId);
  var wzh_id = wzh_parseRowId(wzh_bookId);
  if (!wzh_id) {
    return null;
  }

  var wzh_owned = await wzh_query(
    'SELECT id FROM wzh_wb_custom_book WHERE id = ? AND user_id = ?',
    [wzh_id, wzh_uid]
  );
  if (!wzh_owned[0]) {
    return null;
  }

  var wzh_body = wzh_data || {};
  await wzh_query(
    'INSERT INTO wzh_wb_custom_book_word (book_id, word, meaning) VALUES (?, ?, ?)',
    [wzh_id, String(wzh_body.word || ''), String(wzh_body.meaning || '')]
  );

  return wzh_findBook(wzh_uid, wzh_id);
}

/**
 * 功能名称：wzh_removeBookWord
 * 功能简介：从自定义词书中删除一个单词（wordId 兼容 cw_1 与 1），
 *           通过联表删除同时校验词书归属；返回更新后的词书，词书不存在时返回 null。
 */
async function wzh_removeBookWord(wzh_userId, wzh_bookId, wzh_wordId) {
  var wzh_uid = Number(wzh_userId);
  var wzh_id = wzh_parseRowId(wzh_bookId);
  var wzh_wordRowId = wzh_parseRowId(wzh_wordId);
  if (!wzh_id) {
    return null;
  }

  var wzh_book = await wzh_findBook(wzh_uid, wzh_id);
  if (!wzh_book) {
    return null;
  }
  if (wzh_wordRowId) {
    await wzh_query([
      'DELETE w FROM wzh_wb_custom_book_word w',
      '  JOIN wzh_wb_custom_book b ON b.id = w.book_id',
      ' WHERE w.id = ? AND b.id = ? AND b.user_id = ?'
    ].join(' '), [wzh_wordRowId, wzh_id, wzh_uid]);
  }

  return wzh_findBook(wzh_uid, wzh_id);
}

/* ------------------------------ 搜索历史 / 游戏最高分 ------------------------------ */

/**
 * 功能名称：wzh_addHistory
 * 功能简介：记录一次搜索关键词；同一关键词只刷新时间戳（幂等），
 *           写完后删除第 9 条及更早的记录，保证只保留最近 8 条；返回最近 8 条数组。
 */
async function wzh_addHistory(wzh_userId, wzh_keyword) {
  var wzh_uid = Number(wzh_userId);
  await wzh_query([
    'INSERT INTO wzh_wb_search_history (user_id, keyword, created_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
    'ON DUPLICATE KEY UPDATE created_at = CURRENT_TIMESTAMP'
  ].join(' '), [wzh_uid, String(wzh_keyword || '')]);

  // 只保留最近 8 条：派生表先取 8 个 id，再删除不在其中的更早记录
  await wzh_query([
    'DELETE FROM wzh_wb_search_history',
    ' WHERE user_id = ?',
    '   AND id NOT IN (',
    '     SELECT id FROM (',
    '       SELECT id FROM wzh_wb_search_history',
    '        WHERE user_id = ?',
    '        ORDER BY created_at DESC, id DESC',
    '        LIMIT 8',
    '     ) AS wzh_keep',
    '   )'
  ].join(' '), [wzh_uid, wzh_uid]);

  return wzh_listHistory(wzh_uid);
}

/**
 * 功能名称：wzh_clearHistory
 * 功能简介：清空某用户的全部搜索历史，返回空数组。
 */
async function wzh_clearHistory(wzh_userId) {
  await wzh_query('DELETE FROM wzh_wb_search_history WHERE user_id = ?', [Number(wzh_userId)]);
  return [];
}

/**
 * 功能名称：wzh_saveGameBest
 * 功能简介：提交一局单词游戏得分，只增不减（GREATEST 取历史最高），
 *           重复提交幂等；返回当前历史最高分。
 */
async function wzh_saveGameBest(wzh_userId, wzh_score) {
  var wzh_uid = Number(wzh_userId);
  await wzh_query([
    'INSERT INTO wzh_wb_game_best (user_id, best_score) VALUES (?, ?)',
    'ON DUPLICATE KEY UPDATE best_score = GREATEST(best_score, VALUES(best_score))'
  ].join(' '), [wzh_uid, wzh_number(wzh_score, 0)]);

  var wzh_rows = await wzh_query('SELECT best_score FROM wzh_wb_game_best WHERE user_id = ?', [wzh_uid]);
  return wzh_rows[0] ? Number(wzh_rows[0].best_score) : 0;
}

module.exports = {
  wzh_getState: wzh_getState,
  // 学习计划 / 记录 / 统计
  wzh_savePlan: wzh_savePlan,
  wzh_saveRecord: wzh_saveRecord,
  wzh_removeRecord: wzh_removeRecord,
  wzh_saveDay: wzh_saveDay,
  // 设置 / 偏好 / 打卡
  wzh_saveSettings: wzh_saveSettings,
  wzh_savePrefs: wzh_savePrefs,
  wzh_addCheckin: wzh_addCheckin,
  // 生词本 / 已掌握 / 笔记
  wzh_addWordbook: wzh_addWordbook,
  wzh_removeWordbook: wzh_removeWordbook,
  wzh_setMastered: wzh_setMastered,
  wzh_saveNote: wzh_saveNote,
  wzh_removeNote: wzh_removeNote,
  // 自定义词书
  wzh_createBook: wzh_createBook,
  wzh_removeBook: wzh_removeBook,
  wzh_addBookWord: wzh_addBookWord,
  wzh_removeBookWord: wzh_removeBookWord,
  // 搜索历史 / 游戏最高分
  wzh_addHistory: wzh_addHistory,
  wzh_clearHistory: wzh_clearHistory,
  wzh_saveGameBest: wzh_saveGameBest
};
