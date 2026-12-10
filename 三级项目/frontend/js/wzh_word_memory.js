/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：本地单词记忆数据
 * 功能简介：管理生词本、已掌握标记、自定义笔记与自定义词书四类本地数据，
 *           全部保存在 localStorage，供单词详情、生词本页与学习引擎共用。
 */
(function (wzh_win) {
  'use strict';

  var wzh_mem_K_WORDBOOK = 'wzh_study_wordbook';
  var wzh_mem_K_MASTERED = 'wzh_study_mastered';
  var wzh_mem_K_NOTES = 'wzh_study_notes';
  var wzh_mem_K_BOOKS = 'wzh_study_custom_books';
  var wzh_mem_K_SENTENCES = 'wzh_study_sentences';
  var wzh_mem_K_SEED = 'wzh_study_demo_seed';

  /**
   * 功能名称：读取本地 JSON
   * 功能简介：解析指定键的 JSON，失败或为空时返回 fallback。
   */
  function wzh_mem_read(wzh_key, wzh_fallback) {
    try {
      var wzh_raw = wzh_win.localStorage.getItem(wzh_key);
      return wzh_raw ? (JSON.parse(wzh_raw) || wzh_fallback) : wzh_fallback;
    } catch (wzh_err) {
      console.error('[wzh_mem] 读取失败 ' + wzh_key, wzh_err);
      return wzh_fallback;
    }
  }

  /**
   * 功能名称：写入本地 JSON
   * 功能简介：序列化对象写入 localStorage，异常只记录日志不中断页面。
   */
  function wzh_mem_write(wzh_key, wzh_value) {
    try {
      wzh_win.localStorage.setItem(wzh_key, JSON.stringify(wzh_value));
    } catch (wzh_err) {
      console.error('[wzh_mem] 写入失败 ' + wzh_key, wzh_err);
    }
  }

  /* ---------- 生词本 ---------- */

  /**
   * 功能名称：读取生词本
   * 功能简介：返回 { 单词id: { word, meaning, at } }。
   */
  function wzh_mem_wordbook_get() {
    return wzh_mem_read(wzh_mem_K_WORDBOOK, {});
  }

  /**
   * 功能名称：加入生词本
   * 功能简介：按单词 id 记录单词、释义与加入时间；已存在时不重复写入。
   */
  function wzh_mem_wordbook_add(wzh_word) {
    if (!wzh_word || !wzh_word.id) return;
    var wzh_map = wzh_mem_wordbook_get();
    wzh_map[String(wzh_word.id)] = {
      word: wzh_word.word || '',
      meaning: wzh_word.meaning_short || wzh_word.meaning || '',
      at: new Date().toISOString().slice(0, 10)
    };
    wzh_mem_write(wzh_mem_K_WORDBOOK, wzh_map);
  }

  /**
   * 功能名称：移出生词本
   * 功能简介：按单词 id 删除记录。
   */
  function wzh_mem_wordbook_remove(wzh_id) {
    var wzh_map = wzh_mem_wordbook_get();
    delete wzh_map[String(wzh_id)];
    wzh_mem_write(wzh_mem_K_WORDBOOK, wzh_map);
  }

  /**
   * 功能名称：判断是否在生词本
   * 功能简介：返回布尔值。
   */
  function wzh_mem_wordbook_has(wzh_id) {
    return !!wzh_mem_wordbook_get()[String(wzh_id)];
  }

  /* ---------- 已掌握 ---------- */

  /**
   * 功能名称：读取已掌握单词
   * 功能简介：返回 { 单词id: 时间戳 }。
   */
  function wzh_mem_mastered_get() {
    return wzh_mem_read(wzh_mem_K_MASTERED, {});
  }

  /**
   * 功能名称：切换已掌握标记
   * 功能简介：已掌握则取消，未掌握则标记；返回切换后是否为已掌握。
   *           标记后学习与复习队列会跳过该单词。
   */
  function wzh_mem_mastered_toggle(wzh_id) {
    var wzh_map = wzh_mem_mastered_get();
    var wzh_key = String(wzh_id);
    if (wzh_map[wzh_key]) {
      delete wzh_map[wzh_key];
      wzh_mem_write(wzh_mem_K_MASTERED, wzh_map);
      return false;
    }
    wzh_map[wzh_key] = Date.now();
    wzh_mem_write(wzh_mem_K_MASTERED, wzh_map);
    return true;
  }

  /**
   * 功能名称：判断是否已掌握
   * 功能简介：返回布尔值。
   */
  function wzh_mem_mastered_is(wzh_id) {
    return !!wzh_mem_mastered_get()[String(wzh_id)];
  }

  /* ---------- 笔记 ---------- */

  /**
   * 功能名称：读取全部笔记
   * 功能简介：返回 { 单词id: { word, text, at } }。
   */
  function wzh_mem_notes_get() {
    return wzh_mem_read(wzh_mem_K_NOTES, {});
  }

  /**
   * 功能名称：保存单词笔记
   * 功能简介：文本为空时删除该条笔记，否则保存单词、内容与日期。
   */
  function wzh_mem_notes_save(wzh_id, wzh_word, wzh_text) {
    var wzh_map = wzh_mem_notes_get();
    var wzh_key = String(wzh_id);
    var wzh_clean = String(wzh_text || '').trim();
    if (!wzh_clean) {
      delete wzh_map[wzh_key];
    } else {
      wzh_map[wzh_key] = {
        word: wzh_word || '',
        text: wzh_clean,
        at: new Date().toISOString().slice(0, 10)
      };
    }
    wzh_mem_write(wzh_mem_K_NOTES, wzh_map);
  }

  /**
   * 功能名称：读取单个单词笔记
   * 功能简介：没有笔记时返回空字符串。
   */
  function wzh_mem_note_get(wzh_id) {
    var wzh_item = wzh_mem_notes_get()[String(wzh_id)];
    return wzh_item ? wzh_item.text : '';
  }

  /* ---------- 句库 ---------- */

  /**
   * 功能名称：读取句库
   * 功能简介：返回 [{ word, en, cn, at }]，没有数据时返回空数组。
   */
  function wzh_mem_sentences_get() {
    var wzh_list = wzh_mem_read(wzh_mem_K_SENTENCES, []);
    return Array.isArray(wzh_list) ? wzh_list : [];
  }

  /* ---------- 自定义词书 ---------- */

  /**
   * 功能名称：读取自定义词书
   * 功能简介：返回 [{ id, name, createdAt, words: [{ id, word, meaning }] }]。
   */
  function wzh_mem_books_get() {
    var wzh_list = wzh_mem_read(wzh_mem_K_BOOKS, []);
    return Array.isArray(wzh_list) ? wzh_list : [];
  }

  /**
   * 功能名称：创建自定义词书
   * 功能简介：用时间戳生成 id，名称去空格；创建成功后返回新词书对象。
   */
  function wzh_mem_book_create(wzh_name) {
    var wzh_list = wzh_mem_books_get();
    var wzh_book = {
      id: 'custom_' + Date.now(),
      name: String(wzh_name || '').trim() || '我的词书',
      createdAt: new Date().toISOString().slice(0, 10),
      words: []
    };
    wzh_list.push(wzh_book);
    wzh_mem_write(wzh_mem_K_BOOKS, wzh_list);
    return wzh_book;
  }

  /**
   * 功能名称：删除自定义词书
   * 功能简介：按词书 id 删除整本词书。
   */
  function wzh_mem_book_remove(wzh_id) {
    var wzh_list = wzh_mem_books_get().filter(function (wzh_book) {
      return String(wzh_book.id) !== String(wzh_id);
    });
    wzh_mem_write(wzh_mem_K_BOOKS, wzh_list);
  }

  /**
   * 功能名称：向自定义词书添加单词
   * 功能简介：按词书 id 追加 { id, word, meaning }，单词与释义都为空时忽略。
   */
  function wzh_mem_book_add_word(wzh_book_id, wzh_word, wzh_meaning) {
    var wzh_list = wzh_mem_books_get();
    var wzh_word_text = String(wzh_word || '').trim();
    var wzh_meaning_text = String(wzh_meaning || '').trim();
    if (!wzh_word_text) return false;
    var wzh_ok = false;
    wzh_list.forEach(function (wzh_book) {
      if (String(wzh_book.id) !== String(wzh_book_id)) return;
      wzh_book.words.push({
        id: 'cw_' + Date.now() + '_' + wzh_book.words.length,
        word: wzh_word_text,
        meaning: wzh_meaning_text
      });
      wzh_ok = true;
    });
    if (wzh_ok) wzh_mem_write(wzh_mem_K_BOOKS, wzh_list);
    return wzh_ok;
  }

  /**
   * 功能名称：从自定义词书移除单词
   * 功能简介：按词书 id 与单词 id 删除该词。
   */
  function wzh_mem_book_remove_word(wzh_book_id, wzh_word_id) {
    var wzh_list = wzh_mem_books_get();
    wzh_list.forEach(function (wzh_book) {
      if (String(wzh_book.id) !== String(wzh_book_id)) return;
      wzh_book.words = wzh_book.words.filter(function (wzh_item) {
        return String(wzh_item.id) !== String(wzh_word_id);
      });
    });
    wzh_mem_write(wzh_mem_K_BOOKS, wzh_list);
  }

  /**
   * 功能名称：把自定义词书转换为学习引擎的单词结构
   * 功能简介：补齐 book_id、meaning_short 等字段，让自定义词书也能进入学习卡片。
   */
  function wzh_mem_custom_words() {
    var wzh_result = [];
    wzh_mem_books_get().forEach(function (wzh_book) {
      (wzh_book.words || []).forEach(function (wzh_item) {
        wzh_result.push({
          id: wzh_item.id,
          book_id: wzh_book.id,
          word: wzh_item.word,
          phonetic_uk: '',
          phonetic_us: '',
          pos: [],
          meaning: wzh_item.meaning || '暂无释义',
          meaning_short: wzh_item.meaning || '暂无释义',
          root: '',
          derivatives: [],
          examples: [],
          frequency: 0,
          difficulty: 3
        });
      });
    });
    return wzh_result;
  }

  /**
   * 功能名称：写入演示记忆数据
   * 功能简介：首次打开且生词本、单词本、笔记、句库均为空时写入一组演示数据，
   *           避免「我的内容」出现 0；只执行一次，之后增删不受影响。
   */
  function wzh_mem_seed_demo() {
    if (wzh_mem_read(wzh_mem_K_SEED, false)) return;

    /**
     * 功能名称：偏移日期
     * 功能简介：返回今天往前 n 天的 YYYY-MM-DD，用于演示笔记与句子的分组。
     */
    function wzh_mem_day(wzh_offset) {
      var wzh_date = new Date();
      wzh_date.setDate(wzh_date.getDate() - wzh_offset);
      return wzh_date.getFullYear() + '-' +
        (wzh_date.getMonth() + 1 < 10 ? '0' : '') + (wzh_date.getMonth() + 1) + '-' +
        (wzh_date.getDate() < 10 ? '0' : '') + wzh_date.getDate();
    }

    var wzh_today = wzh_mem_day(0);

    // 生词本：6 个演示单词
    if (!Object.keys(wzh_mem_wordbook_get()).length) {
      wzh_mem_write(wzh_mem_K_WORDBOOK, {
        'backup-1': { word: 'unify', meaning: '统一', at: wzh_today },
        'backup-2': { word: 'bargain', meaning: '便宜货', at: wzh_today },
        'backup-3': { word: 'universal', meaning: '普遍的', at: wzh_today },
        'backup-5': { word: 'barrier', meaning: '障碍', at: wzh_mem_day(1) },
        'backup-12': { word: 'abandon', meaning: '放弃', at: wzh_mem_day(2) },
        'backup-19': { word: 'adapt', meaning: '适应', at: wzh_mem_day(2) }
      });
    }

    // 自建单词本：1 本，内置 8 个单词
    if (!wzh_mem_books_get().length) {
      wzh_mem_write(wzh_mem_K_BOOKS, [{
        id: 'custom_demo_1',
        name: '四级高频词',
        createdAt: wzh_today,
        words: [
          { id: 'backup-1', word: 'unify', meaning: '统一' },
          { id: 'backup-2', word: 'bargain', meaning: '便宜货' },
          { id: 'backup-3', word: 'universal', meaning: '普遍的' },
          { id: 'backup-4', word: 'universe', meaning: '宇宙' },
          { id: 'backup-5', word: 'barrier', meaning: '障碍' },
          { id: 'backup-6', word: 'domestic', meaning: '国内的' },
          { id: 'backup-7', word: 'event', meaning: '事件' },
          { id: 'backup-8', word: 'margin', meaning: '边缘' }
        ]
      }]);
    }

    // 笔记：3 条，分三天展示
    if (!Object.keys(wzh_mem_notes_get()).length) {
      wzh_mem_write(wzh_mem_K_NOTES, {
        'backup-2': {
          word: 'bargain',
          text: 'n. 便宜货；协议；讨价还价\n例：This coat is a real bargain. 这件外套真是便宜货。',
          at: wzh_today
        },
        'backup-1': {
          word: 'unify',
          text: 'v. 统一；使成一体\n词根：uni（一）+ -fy（使…）→ 使成为一体',
          at: wzh_mem_day(1)
        },
        'backup-5': {
          word: 'barrier',
          text: 'n. 障碍；屏障\n搭配：language barrier 语言障碍',
          at: wzh_mem_day(2)
        }
      });
    }

    // 句库：3 条例句
    if (!wzh_mem_sentences_get().length) {
      wzh_mem_write(wzh_mem_K_SENTENCES, [
        { word: 'bargain', en: 'This coat is a real bargain.', cn: '这件外套真是便宜货。', at: wzh_today },
        { word: 'unify', en: 'The new leader promised to unify the party.', cn: '新领袖承诺统一全党。', at: wzh_mem_day(1) },
        { word: 'barrier', en: 'Language can be a barrier to communication.', cn: '语言可能成为沟通障碍。', at: wzh_mem_day(2) }
      ]);
    }

    wzh_mem_write(wzh_mem_K_SEED, true);
  }

  wzh_mem_seed_demo();

  wzh_win.wzh_mem_wordbook_get = wzh_mem_wordbook_get;
  wzh_win.wzh_mem_wordbook_add = wzh_mem_wordbook_add;
  wzh_win.wzh_mem_wordbook_remove = wzh_mem_wordbook_remove;
  wzh_win.wzh_mem_wordbook_has = wzh_mem_wordbook_has;
  wzh_win.wzh_mem_mastered_get = wzh_mem_mastered_get;
  wzh_win.wzh_mem_mastered_toggle = wzh_mem_mastered_toggle;
  wzh_win.wzh_mem_mastered_is = wzh_mem_mastered_is;
  wzh_win.wzh_mem_notes_get = wzh_mem_notes_get;
  wzh_win.wzh_mem_notes_save = wzh_mem_notes_save;
  wzh_win.wzh_mem_note_get = wzh_mem_note_get;
  wzh_win.wzh_mem_sentences_get = wzh_mem_sentences_get;
  wzh_win.wzh_mem_books_get = wzh_mem_books_get;
  wzh_win.wzh_mem_book_create = wzh_mem_book_create;
  wzh_win.wzh_mem_book_remove = wzh_mem_book_remove;
  wzh_win.wzh_mem_book_add_word = wzh_mem_book_add_word;
  wzh_win.wzh_mem_book_remove_word = wzh_mem_book_remove_word;
  wzh_win.wzh_mem_custom_words = wzh_mem_custom_words;
})(window);
