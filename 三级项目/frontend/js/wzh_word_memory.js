/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：单词记忆数据（MySQL）
 * 功能简介：管理生词本、已掌握标记、自定义笔记、句库与自定义词书五类数据。
 *           读取统一来自 wzh_wb_common.js 维护的 /api/wb/state 内存快照，
 *           写入先更新快照再异步提交到 MySQL，页面渲染保持同步、无需等待网络。
 *           未登录时只展示空数据，写操作会引导去登录页。
 */
(function (wzh_win) {
  'use strict';

  /**
   * 功能名称：读取状态快照
   * 功能简介：返回公共脚本维护的 MySQL 状态缓存；公共脚本缺失时返回空对象兜底。
   */
  function wzh_mem_state() {
    return typeof wzh_win.wzh_state_get === 'function' ? wzh_win.wzh_state_get() : {};
  }

  /**
   * 功能名称：是否已登录
   * 功能简介：以本地 token 为准；未登录时写操作提示并跳转登录页，返回 false。
   */
  function wzh_mem_needLogin() {
    if (typeof wzh_win.wzh_wb_is_login === 'function' && wzh_win.wzh_wb_is_login()) return true;
    if (typeof wzh_win.wzh_wb_toast === 'function') wzh_win.wzh_wb_toast('请先登录后再保存学习数据', 'info');
    if (typeof wzh_win.wzh_wb_go_login === 'function') wzh_win.wzh_wb_go_login();
    return false;
  }

  /**
   * 功能名称：提交写请求
   * 功能简介：调用公共脚本的 PUT/POST/DELETE 封装把变更写入 MySQL；
   *           失败时打印错误并提示用户，不抛出异常影响页面渲染。
   */
  function wzh_mem_send(wzh_method, wzh_path, wzh_body) {
    var wzh_request = null;
    if (wzh_method === 'PUT' && typeof wzh_win.wzh_wb_put === 'function') {
      wzh_request = wzh_win.wzh_wb_put(wzh_path, wzh_body || {});
    } else if (wzh_method === 'DELETE' && typeof wzh_win.wzh_wb_del === 'function') {
      wzh_request = wzh_win.wzh_wb_del(wzh_path);
    } else if (typeof wzh_win.wzh_wb_post === 'function') {
      wzh_request = wzh_win.wzh_wb_post(wzh_path, wzh_body || {});
    }
    if (!wzh_request) return Promise.resolve(null);
    return wzh_request.catch(function (wzh_err) {
      console.error('[wzh_mem] 写入 MySQL 失败：' + wzh_path, wzh_err);
      if (typeof wzh_win.wzh_wb_toast === 'function') {
        wzh_win.wzh_wb_toast('保存失败：' + (wzh_err.message || '请稍后重试'), 'error');
      }
      return null;
    });
  }

  /**
   * 功能名称：今天的日期键
   * 功能简介：返回本地时区的 YYYY-MM-DD，用于乐观更新时补时间字段。
   */
  function wzh_mem_today() {
    var wzh_now = new Date();
    return wzh_now.getFullYear() + '-' +
      (wzh_now.getMonth() + 1 < 10 ? '0' : '') + (wzh_now.getMonth() + 1) + '-' +
      (wzh_now.getDate() < 10 ? '0' : '') + wzh_now.getDate();
  }

  /* ---------- 生词本 ---------- */

  /**
   * 功能名称：读取生词本
   * 功能简介：返回 { 单词id: { word, meaning, at } }，数据来自 MySQL 快照。
   */
  function wzh_mem_wordbook_get() {
    return wzh_mem_state().wordbook || {};
  }

  /**
   * 功能名称：加入生词本
   * 功能简介：先写入内存快照让界面立即刷新，再 POST /wordbook 持久化到 MySQL；
   *           已存在的单词只更新单词原文与释义。
   */
  function wzh_mem_wordbook_add(wzh_word) {
    if (!wzh_word || !wzh_word.id) return;
    if (!wzh_mem_needLogin()) return;

    var wzh_map = wzh_mem_wordbook_get();
    wzh_map[String(wzh_word.id)] = {
      word: wzh_word.word || '',
      meaning: wzh_word.meaning_short || wzh_word.meaning || '',
      at: wzh_mem_today()
    };
    wzh_mem_send('POST', '/wordbook', {
      wordId: String(wzh_word.id),
      word: wzh_word.word || '',
      meaning: wzh_word.meaning_short || wzh_word.meaning || ''
    }).then(function (wzh_data) {
      if (wzh_data && wzh_data.wordbook) wzh_win.wzh_state_set('wordbook', wzh_data.wordbook);
    });
  }

  /**
   * 功能名称：移出生词本
   * 功能简介：先从内存快照删除，再 DELETE /wordbook/:wordId 同步到 MySQL。
   */
  function wzh_mem_wordbook_remove(wzh_id) {
    if (!wzh_mem_needLogin()) return;
    var wzh_map = wzh_mem_wordbook_get();
    delete wzh_map[String(wzh_id)];
    wzh_mem_send('DELETE', '/wordbook/' + encodeURIComponent(String(wzh_id))).then(function (wzh_data) {
      if (wzh_data && wzh_data.wordbook) wzh_win.wzh_state_set('wordbook', wzh_data.wordbook);
    });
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
   * 功能简介：返回 { 单词id: 日期字符串 }，数据来自 MySQL 快照。
   */
  function wzh_mem_mastered_get() {
    return wzh_mem_state().mastered || {};
  }

  /**
   * 功能名称：切换已掌握标记
   * 功能简介：已掌握则取消，未掌握则标记；先改内存快照并返回切换结果，
   *           再 POST /mastered/toggle 写入 MySQL。标记后学习与复习队列会跳过该单词。
   */
  function wzh_mem_mastered_toggle(wzh_id) {
    var wzh_key = String(wzh_id);
    var wzh_map = wzh_mem_mastered_get();
    var wzh_on = !wzh_map[wzh_key];

    if (!wzh_mem_needLogin()) return !wzh_on;
    if (wzh_on) wzh_map[wzh_key] = wzh_mem_today();
    else delete wzh_map[wzh_key];

    wzh_mem_send('POST', '/mastered/toggle', { wordId: wzh_key, on: wzh_on }).then(function (wzh_data) {
      if (wzh_data && wzh_data.mastered) wzh_win.wzh_state_set('mastered', wzh_data.mastered);
    });
    return wzh_on;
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
   * 功能简介：返回 { 单词id: { word, text, at } }，数据来自 MySQL 快照。
   */
  function wzh_mem_notes_get() {
    return wzh_mem_state().notes || {};
  }

  /**
   * 功能名称：保存单词笔记
   * 功能简介：先更新内存快照（文本为空时删除该条），再 PUT /notes 写入 MySQL；
   *           服务端同样把空文本视为删除。
   */
  function wzh_mem_notes_save(wzh_id, wzh_word, wzh_text) {
    if (!wzh_mem_needLogin()) return;
    var wzh_map = wzh_mem_notes_get();
    var wzh_key = String(wzh_id);
    var wzh_clean = String(wzh_text || '').trim();

    if (!wzh_clean) {
      delete wzh_map[wzh_key];
    } else {
      wzh_map[wzh_key] = { word: wzh_word || '', text: wzh_clean, at: wzh_mem_today() };
    }

    wzh_mem_send('PUT', '/notes', {
      wordId: wzh_key,
      word: wzh_word || '',
      text: wzh_clean
    }).then(function (wzh_data) {
      if (wzh_data && wzh_data.notes) wzh_win.wzh_state_set('notes', wzh_data.notes);
    });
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
   * 功能简介：返回 [{ word, en, cn, at }]，数据来自 MySQL 快照，没有数据时返回空数组。
   */
  function wzh_mem_sentences_get() {
    var wzh_list = wzh_mem_state().sentences;
    return Array.isArray(wzh_list) ? wzh_list : [];
  }

  /* ---------- 自定义词书 ---------- */

  /**
   * 功能名称：读取自定义词书
   * 功能简介：返回 [{ id, name, createdAt, words: [{ id, word, meaning }] }]，
   *           id 由后端输出为 custom_<自增id> 与 cw_<自增id>。
   */
  function wzh_mem_books_get() {
    var wzh_list = wzh_mem_state().books;
    return Array.isArray(wzh_list) ? wzh_list : [];
  }

  /**
   * 功能名称：创建自定义词书
   * 功能简介：名称去空格后先乐观插入一条临时词书让界面立即显示，
   *           再 POST /custom-books 写入 MySQL；成功后用服务端词书替换临时项，
   *           失败则移除临时项。返回请求 Promise，便于调用方刷新。
   */
  function wzh_mem_book_create(wzh_name) {
    var wzh_nameText = String(wzh_name || '').trim();
    if (!wzh_nameText) return Promise.resolve(null);
    if (!wzh_mem_needLogin()) return Promise.resolve(null);

    var wzh_tempId = 'custom_pending_' + Date.now();
    var wzh_books = wzh_mem_books_get();
    wzh_books.push({ id: wzh_tempId, name: wzh_nameText, createdAt: wzh_mem_today(), words: [] });

    return wzh_mem_send('POST', '/custom-books', { name: wzh_nameText }).then(function (wzh_data) {
      var wzh_list = wzh_mem_books_get().filter(function (wzh_book) {
        return String(wzh_book.id) !== wzh_tempId;
      });
      if (wzh_data && wzh_data.book) wzh_list.push(wzh_data.book);
      wzh_win.wzh_state_set('books', wzh_list);
      return wzh_data && wzh_data.book ? wzh_data.book : null;
    });
  }

  /**
   * 功能名称：删除自定义词书
   * 功能简介：先从快照移除，再 DELETE /custom-books/:id；词书内单词由数据库外键级联删除。
   */
  function wzh_mem_book_remove(wzh_id) {
    if (!wzh_mem_needLogin()) return;
    var wzh_books = wzh_mem_books_get().filter(function (wzh_book) {
      return String(wzh_book.id) !== String(wzh_id);
    });
    wzh_win.wzh_state_set('books', wzh_books);

    wzh_mem_send('DELETE', '/custom-books/' + encodeURIComponent(String(wzh_id))).then(function (wzh_data) {
      if (wzh_data && Array.isArray(wzh_data.books)) wzh_win.wzh_state_set('books', wzh_data.books);
    });
  }

  /**
   * 功能名称：向自定义词书添加单词
   * 功能简介：单词为空时返回 false；否则先乐观追加一条临时记录，再 POST
   *           /custom-books/:id/words，成功后用服务端返回的词书覆盖快照。
   */
  function wzh_mem_book_add_word(wzh_book_id, wzh_word, wzh_meaning) {
    var wzh_word_text = String(wzh_word || '').trim();
    var wzh_meaning_text = String(wzh_meaning || '').trim();
    if (!wzh_word_text) return false;
    if (!wzh_mem_needLogin()) return false;

    var wzh_books = wzh_mem_books_get();
    wzh_books.forEach(function (wzh_book) {
      if (String(wzh_book.id) !== String(wzh_book_id)) return;
      wzh_book.words = wzh_book.words || [];
      wzh_book.words.push({ id: 'pending_' + Date.now(), word: wzh_word_text, meaning: wzh_meaning_text });
    });

    wzh_mem_send('POST', '/custom-books/' + encodeURIComponent(String(wzh_book_id)) + '/words', {
      word: wzh_word_text,
      meaning: wzh_meaning_text
    }).then(function (wzh_data) {
      if (!wzh_data || !wzh_data.book) return;
      var wzh_list = wzh_mem_books_get().map(function (wzh_book) {
        return String(wzh_book.id) === String(wzh_data.book.id) ? wzh_data.book : wzh_book;
      });
      wzh_win.wzh_state_set('books', wzh_list);
    });
    return true;
  }

  /**
   * 功能名称：从自定义词书移除单词
   * 功能简介：先按词书 id 与单词 id 更新内存快照，再
   *           DELETE /custom-books/:id/words/:wordId 同步到 MySQL。
   */
  function wzh_mem_book_remove_word(wzh_book_id, wzh_word_id) {
    if (!wzh_mem_needLogin()) return;
    var wzh_books = wzh_mem_books_get();
    wzh_books.forEach(function (wzh_book) {
      if (String(wzh_book.id) !== String(wzh_book_id)) return;
      wzh_book.words = (wzh_book.words || []).filter(function (wzh_item) {
        return String(wzh_item.id) !== String(wzh_word_id);
      });
    });

    wzh_mem_send('DELETE', '/custom-books/' + encodeURIComponent(String(wzh_book_id)) +
      '/words/' + encodeURIComponent(String(wzh_word_id))).then(function (wzh_data) {
      if (!wzh_data || !wzh_data.book) return;
      var wzh_list = wzh_mem_books_get().map(function (wzh_book) {
        return String(wzh_book.id) === String(wzh_data.book.id) ? wzh_data.book : wzh_book;
      });
      wzh_win.wzh_state_set('books', wzh_list);
    });
  }

  /**
   * 功能名称：把自定义词书转换为学习引擎的单词结构
   * 功能简介：补齐 book_id、meaning_short 等字段，让 MySQL 中的自定义词书也能进入学习卡片。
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
