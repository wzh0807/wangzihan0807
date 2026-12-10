/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：背单词学习引擎
 * 功能简介：实现不背单词式学习闭环——学习计划、卡片学习（发音/例句/词根）、
 *           认识/模糊/不认识三档反馈、间隔重复复习队列、学习打卡统计、
 *           四选一与拼写测验、学习报告渲染。学习记录保存在 localStorage，
 *           单词内容来自 /api/wb/words/study（静态托管时使用内置演示数据）。
 */
(function (wzh_doc, wzh_win) {
  'use strict';

  var wzh_st_KEY_PLAN = 'wzh_study_plan';
  var wzh_st_KEY_RECORDS = 'wzh_study_records';
  var wzh_st_KEY_DAYS = 'wzh_study_days';
  var wzh_st_KEY_SETTINGS = 'wzh_study_settings';

  // 简化的间隔重复阶梯：0/1/2/4/7/15/30 天
  var wzh_st_INTERVALS = [0, 1, 2, 4, 7, 15, 30];
  var wzh_st_ALL_WORDS = null;
  var wzh_st_ALL_BOOKS = null;

  /* ---------- 基础工具 ---------- */

  /**
   * 功能名称：日期格式化
   * 功能简介：把 Date 转成本地时区的 YYYY-MM-DD 字符串，作为学习记录的唯一日期键。
   */
  function wzh_st_date(wzh_value) {
    var wzh_d = wzh_value ? new Date(wzh_value) : new Date();
    var wzh_m = wzh_d.getMonth() + 1;
    var wzh_day = wzh_d.getDate();
    return wzh_d.getFullYear() + '-' + (wzh_m < 10 ? '0' + wzh_m : wzh_m) + '-' + (wzh_day < 10 ? '0' + wzh_day : wzh_day);
  }

  /**
   * 功能名称：今天的日期键
   * 功能简介：返回本地时区的 YYYY-MM-DD。
   */
  function wzh_st_today() {
    return wzh_st_date();
  }

  /**
   * 功能名称：日期偏移
   * 功能简介：在 YYYY-MM-DD 上加减天数，返回新的日期键，用于计算复习到期日。
   */
  function wzh_st_date_add(wzh_days) {
    var wzh_d = new Date();
    wzh_d.setDate(wzh_d.getDate() + (Number(wzh_days) || 0));
    return wzh_st_date(wzh_d);
  }

  /**
   * 功能名称：读取本地 JSON
   * 功能简介：读取 localStorage 指定键并解析，异常或空值时返回 fallback。
   */
  function wzh_st_read(wzh_key, wzh_fallback) {
    try {
      var wzh_raw = wzh_win.localStorage.getItem(wzh_key);
      if (!wzh_raw) return wzh_fallback;
      var wzh_val = JSON.parse(wzh_raw);
      return wzh_val || wzh_fallback;
    } catch (wzh_err) {
      console.error('[wzh_study] 读取本地数据失败：' + wzh_key, wzh_err);
      return wzh_fallback;
    }
  }

  /**
   * 功能名称：写入本地 JSON
   * 功能简介：把对象序列化写入 localStorage，并同步一份到 wzh_wb_token 之外的学习键。
   */
  function wzh_st_write(wzh_key, wzh_value) {
    try {
      wzh_win.localStorage.setItem(wzh_key, JSON.stringify(wzh_value));
    } catch (wzh_err) {
      console.error('[wzh_study] 写入本地数据失败：' + wzh_key, wzh_err);
      wzh_wb_toast('本地存储不可用，学习记录可能无法保存', 'error');
    }
  }

  /**
   * 功能名称：读取学习计划
   * 功能简介：返回 { bookId, newPerDay, reviewLimit }，未设置时返回 null。
   */
  function wzh_st_plan_get() {
    var wzh_plan = wzh_st_read(wzh_st_KEY_PLAN, null);
    if (!wzh_plan || !wzh_plan.bookId) return null;
    return {
      bookId: String(wzh_plan.bookId),
      newPerDay: Number(wzh_plan.newPerDay) || 20,
      reviewLimit: Number(wzh_plan.reviewLimit) || 60
    };
  }

  /**
   * 功能名称：保存学习计划
   * 功能简介：规范化后写入 localStorage，返回保存后的计划对象。
   */
  function wzh_st_plan_save(wzh_plan) {
    var wzh_safe = {
      bookId: String(wzh_plan.bookId || ''),
      newPerDay: Number(wzh_plan.newPerDay) || 20,
      reviewLimit: Number(wzh_plan.reviewLimit) || 60
    };
    wzh_st_write(wzh_st_KEY_PLAN, wzh_safe);
    return wzh_safe;
  }

  /**
   * 功能名称：读取全部学习记录
   * 功能简介：返回 { 单词id: { stage, due, firstAt, lastAt, reviews, lapses } }。
   */
  function wzh_st_records_get() {
    return wzh_st_read(wzh_st_KEY_RECORDS, {});
  }

  /**
   * 功能名称：记录一次记忆反馈
   * 功能简介：按认识/模糊/不认识更新单词的记忆阶段与下次复习日期，
   *           同时累加当天的学习统计；返回更新后的记录。
   */
  function wzh_st_record(wzh_word_id, wzh_grade) {
    var wzh_records = wzh_st_records_get();
    var wzh_key = String(wzh_word_id);
    var wzh_old = wzh_records[wzh_key];
    var wzh_is_new = !wzh_old;
    var wzh_stage = wzh_old ? Number(wzh_old.stage) || 0 : 0;
    var wzh_due = wzh_st_today();

    if (wzh_grade === 'known') {
      wzh_stage = Math.min(wzh_stage + 1, wzh_st_INTERVALS.length - 1);
      wzh_due = wzh_st_date_add(wzh_st_INTERVALS[wzh_stage]);
    } else if (wzh_grade === 'fuzzy') {
      wzh_due = wzh_st_date_add(1);
    } else {
      wzh_stage = 0;
      wzh_due = wzh_st_today();
    }

    wzh_records[wzh_key] = {
      stage: wzh_stage,
      due: wzh_due,
      firstAt: wzh_old ? wzh_old.firstAt : wzh_st_today(),
      lastAt: wzh_st_today(),
      reviews: (wzh_old ? Number(wzh_old.reviews) || 0 : 0) + 1,
      lapses: (wzh_old ? Number(wzh_old.lapses) || 0 : 0) + (wzh_grade === 'forgot' ? 1 : 0)
    };
    wzh_st_write(wzh_st_KEY_RECORDS, wzh_records);

    wzh_st_day_add(wzh_is_new ? 'new' : 'review', wzh_grade === 'known');
    return wzh_records[wzh_key];
  }

  /**
   * 功能名称：读取学习设置
   * 功能简介：返回 { accent, rate, theme, remind, newPerDay }，缺省为美音、0.9 语速、
   *           纸质主题、每日提醒开启、每日 20 词；未设置时自动补默认值。
   */
  function wzh_st_settings_get() {
    var wzh_saved = wzh_st_read(wzh_st_KEY_SETTINGS, {}) || {};
    return {
      accent: wzh_saved.accent === 'uk' ? 'uk' : 'us',
      rate: Number(wzh_saved.rate) || 0.9,
      theme: wzh_saved.theme === 'night' ? 'night' : 'paper',
      remind: wzh_saved.remind !== false,
      remindTime: /^\d{2}:\d{2}$/.test(wzh_saved.remindTime || '') ? wzh_saved.remindTime : '20:00',
      newPerDay: Number(wzh_saved.newPerDay) || 20
    };
  }

  /**
   * 功能名称：保存学习设置
   * 功能简介：规范化设置并写入 localStorage，同时立即应用夜间主题；
   *           返回保存后的设置对象。
   */
  function wzh_st_settings_save(wzh_settings) {
    var wzh_safe = {
      accent: wzh_settings.accent === 'uk' ? 'uk' : 'us',
      rate: Number(wzh_settings.rate) || 0.9,
      theme: wzh_settings.theme === 'night' ? 'night' : 'paper',
      remind: wzh_settings.remind !== false,
      remindTime: /^\d{2}:\d{2}$/.test(wzh_settings.remindTime || '') ? wzh_settings.remindTime : '20:00',
      newPerDay: Number(wzh_settings.newPerDay) || 20
    };
    wzh_st_write(wzh_st_KEY_SETTINGS, wzh_safe);
    wzh_st_apply_theme(wzh_safe);
    return wzh_safe;
  }

  /**
   * 功能名称：应用主题
   * 功能简介：按设置给 body 加/去 wzh_theme_night 类，实现夜间阅读模式；
   *           不传参数时读取本地设置。
   */
  function wzh_st_apply_theme(wzh_settings) {
    var wzh_set = wzh_settings || wzh_st_settings_get();
    if (!wzh_doc.body) return;
    wzh_doc.body.classList.toggle('wzh_theme_night', wzh_set.theme === 'night');
  }

  /**
   * 功能名称：读取每日统计
   * 功能简介：返回 { 'YYYY-MM-DD': { new, review, known, quizTotal, quizRight } }。
   */
  function wzh_st_days_get() {
    return wzh_st_read(wzh_st_KEY_DAYS, {});
  }

  /**
   * 功能名称：累加当天统计
   * 功能简介：new/review 计数加一，认识时 known 加一；没有当天记录时自动初始化。
   */
  function wzh_st_day_add(wzh_kind, wzh_known) {
    var wzh_days = wzh_st_days_get();
    var wzh_key = wzh_st_today();
    var wzh_day = wzh_days[wzh_key] || { new: 0, review: 0, known: 0, quizTotal: 0, quizRight: 0 };
    wzh_day[wzh_kind] = (Number(wzh_day[wzh_kind]) || 0) + 1;
    if (wzh_kind !== 'quiz' && wzh_known) wzh_day.known = (Number(wzh_day.known) || 0) + 1;
    wzh_days[wzh_key] = wzh_day;
    wzh_st_write(wzh_st_KEY_DAYS, wzh_days);
  }

  /**
   * 功能名称：写入测验结果
   * 功能简介：把一次测验的题数与答对数累加到当天统计。
   */
  function wzh_st_day_add_quiz(wzh_total, wzh_right) {
    var wzh_days = wzh_st_days_get();
    var wzh_key = wzh_st_today();
    var wzh_day = wzh_days[wzh_key] || { new: 0, review: 0, known: 0, quizTotal: 0, quizRight: 0 };
    wzh_day.quizTotal = (Number(wzh_day.quizTotal) || 0) + wzh_total;
    wzh_day.quizRight = (Number(wzh_day.quizRight) || 0) + wzh_right;
    wzh_days[wzh_key] = wzh_day;
    wzh_st_write(wzh_st_KEY_DAYS, wzh_days);
  }

  /**
   * 功能名称：计算连续打卡天数
   * 功能简介：从今天（或昨天）向前逐日检查是否有学习行为，返回连续天数。
   */
  function wzh_st_streak() {
    var wzh_days = wzh_st_days_get();
    var wzh_streak = 0;
    var wzh_cursor = new Date();
    var wzh_has_today = wzh_st_day_active(wzh_days[wzh_st_date(wzh_cursor)]);
    if (!wzh_has_today) wzh_cursor.setDate(wzh_cursor.getDate() - 1);
    while (true) {
      var wzh_key = wzh_st_date(wzh_cursor);
      if (!wzh_st_day_active(wzh_days[wzh_key])) break;
      wzh_streak += 1;
      wzh_cursor.setDate(wzh_cursor.getDate() - 1);
      if (wzh_streak > 3650) break;
    }
    return wzh_streak;
  }

  /**
   * 功能名称：判断某天是否有学习行为
   * 功能简介：新学、复习或测验任一大于 0 即视为打卡。
   */
  function wzh_st_day_active(wzh_day) {
    if (!wzh_day) return false;
    return (Number(wzh_day.new) || 0) + (Number(wzh_day.review) || 0) + (Number(wzh_day.quizTotal) || 0) > 0;
  }

  /**
   * 功能名称：今日统计
   * 功能简介：返回今天的 { new, review, known, quizTotal, quizRight }，无记录时全为 0。
   */
  function wzh_st_today_stats() {
    var wzh_day = wzh_st_days_get()[wzh_st_today()];
    return {
      new: Number(wzh_day && wzh_day.new) || 0,
      review: Number(wzh_day && wzh_day.review) || 0,
      known: Number(wzh_day && wzh_day.known) || 0,
      quizTotal: Number(wzh_day && wzh_day.quizTotal) || 0,
      quizRight: Number(wzh_day && wzh_day.quizRight) || 0
    };
  }

  /**
   * 功能名称：到期复习数量
   * 功能简介：统计记录中下次复习日期不晚于今天的单词数量。
   */
  function wzh_st_due_count() {
    var wzh_records = wzh_st_records_get();
    var wzh_today = wzh_st_today();
    var wzh_count = 0;
    Object.keys(wzh_records).forEach(function (wzh_id) {
      if (String(wzh_records[wzh_id].due || '') <= wzh_today) wzh_count += 1;
    });
    return wzh_count;
  }

  /* ---------- 发音 ---------- */

  /**
   * 功能名称：朗读英文
   * 功能简介：使用浏览器 SpeechSynthesis 朗读单词或例句；accent 为 uk 时用英音，
   *           其余用美音；不支持时给出中文提示。
   */
  function wzh_st_speak(wzh_text, wzh_accent) {
    var wzh_clean = String(wzh_text || '').trim();
    if (!wzh_clean) return;
    if (!('speechSynthesis' in wzh_win) || typeof wzh_win.SpeechSynthesisUtterance !== 'function') {
      wzh_wb_toast('当前浏览器不支持语音朗读，请换用 Chrome / Edge', 'info');
      return;
    }
    var wzh_settings = wzh_st_settings_get();
    try {
      wzh_win.speechSynthesis.cancel();
      var wzh_utter = new wzh_win.SpeechSynthesisUtterance(wzh_clean);
      wzh_utter.lang = (wzh_accent || wzh_settings.accent) === 'uk' ? 'en-GB' : 'en-US';
      wzh_utter.rate = wzh_settings.rate;
      wzh_utter.pitch = 1;
      wzh_win.speechSynthesis.speak(wzh_utter);
    } catch (wzh_err) {
      console.error('[wzh_study] 语音朗读失败', wzh_err);
    }
  }

  /**
   * 功能名称：连续朗读
   * 功能简介：按数组顺序依次朗读多条文本（单词 + 例句），利用 onend 串行衔接，
   *           中途再次调用会先取消上一条队列，避免声音重叠。
   */
  function wzh_st_speak_sequence(wzh_texts) {
    var wzh_list = (wzh_texts || []).map(function (wzh_item) {
      return String(wzh_item || '').trim();
    }).filter(Boolean);
    if (!wzh_list.length) return;
    if (!('speechSynthesis' in wzh_win)) {
      wzh_wb_toast('当前浏览器不支持语音朗读，请换用 Chrome / Edge', 'info');
      return;
    }
    var wzh_settings = wzh_st_settings_get();
    wzh_win.speechSynthesis.cancel();
    var wzh_index = 0;

    /**
     * 功能名称：朗读下一条
     * 功能简介：播完当前文本后递归播放数组中的下一条，直到结束。
     */
    function wzh_next() {
      if (wzh_index >= wzh_list.length) return;
      var wzh_utter = new wzh_win.SpeechSynthesisUtterance(wzh_list[wzh_index]);
      wzh_utter.lang = wzh_settings.accent === 'uk' ? 'en-GB' : 'en-US';
      wzh_utter.rate = wzh_settings.rate;
      wzh_utter.onend = function () {
        wzh_index += 1;
        wzh_win.setTimeout(wzh_next, 220);
      };
      wzh_win.speechSynthesis.speak(wzh_utter);
    }
    wzh_next();
  }

  /* ---------- 数据加载 ---------- */

  /**
   * 功能名称：加载全部单词
   * 功能简介：请求 /api/wb/words/study 获取完整单词（含音标、例句、词根），
   *           首次加载后缓存在内存，重复调用直接复用。
   */
  function wzh_st_load_words() {
    if (wzh_st_ALL_WORDS) return Promise.resolve(wzh_st_ALL_WORDS);
    return wzh_wb_get('/words/study', {}).then(function (wzh_data) {
      var wzh_api_words = Array.isArray(wzh_data) ? wzh_data : ((wzh_data && wzh_data.list) || []);
      // 合并用户自建词书里的单词，让自定义词书也能进入学习队列
      var wzh_custom = typeof wzh_win.wzh_mem_custom_words === 'function' ? wzh_win.wzh_mem_custom_words() : [];
      wzh_st_ALL_WORDS = wzh_api_words.concat(wzh_custom);
      return wzh_st_ALL_WORDS;
    });
  }

  /**
   * 功能名称：加载词书列表
   * 功能简介：请求 /api/wb/books 获取词书，首次加载后缓存。
   */
  function wzh_st_load_books() {
    if (wzh_st_ALL_BOOKS) return Promise.resolve(wzh_st_ALL_BOOKS);
    return wzh_wb_get('/books', {}).then(function (wzh_data) {
      var wzh_api_books = Array.isArray(wzh_data) ? wzh_data : [];
      // 追加本地自建词书，便于在学习计划里直接选择
      var wzh_custom = typeof wzh_win.wzh_mem_books_get === 'function' ? wzh_win.wzh_mem_books_get() : [];
      wzh_custom.forEach(function (wzh_book) {
        wzh_api_books.push({
          id: wzh_book.id,
          name: wzh_book.name,
          description: '我的自定义词书',
          total_words: (wzh_book.words || []).length
        });
      });
      wzh_st_ALL_BOOKS = wzh_api_books;
      return wzh_st_ALL_BOOKS;
    });
  }

  /**
   * 功能名称：构造学习队列
   * 功能简介：先安排到期复习词（最多 reviewLimit 个），再补充该书未学新词
   *           （不超过每日新词上限减去今天已学数），返回 { list, dueCount, newCount }。
   */
  function wzh_st_build_queue(wzh_words, wzh_plan) {
    var wzh_records = wzh_st_records_get();
    var wzh_mastered = wzh_win.wzh_mem_mastered_get ? wzh_win.wzh_mem_mastered_get() : {};
    var wzh_by_id = {};
    wzh_words.forEach(function (wzh_word) { wzh_by_id[String(wzh_word.id)] = wzh_word; });

    var wzh_today = wzh_st_today();
    var wzh_due = [];
    Object.keys(wzh_records).forEach(function (wzh_id) {
      var wzh_rec = wzh_records[wzh_id];
      // 已掌握的单词不再进入复习队列
      if (wzh_mastered[wzh_id]) return;
      if (String(wzh_rec.due || '') <= wzh_today && wzh_by_id[wzh_id]) {
        wzh_due.push(wzh_by_id[wzh_id]);
      }
    });
    wzh_due = wzh_due.slice(0, wzh_plan.reviewLimit);

    var wzh_stats = wzh_st_today_stats();
    var wzh_remain = Math.max(0, wzh_plan.newPerDay - wzh_stats.new);
    var wzh_new = wzh_words.filter(function (wzh_word) {
      return String(wzh_word.book_id) === String(wzh_plan.bookId) &&
        !wzh_records[String(wzh_word.id)] && !wzh_mastered[String(wzh_word.id)];
    }).slice(0, wzh_remain);

    var wzh_list = wzh_due.map(function (wzh_word) {
      return { wzh_word: wzh_word, wzh_mode: 'review' };
    }).concat(wzh_new.map(function (wzh_word) {
      return { wzh_word: wzh_word, wzh_mode: 'new' };
    }));

    return { list: wzh_list, dueCount: wzh_due.length, newCount: wzh_new.length };
  }

  /* ---------- 通用渲染 ---------- */

  /**
   * 功能名称：音标格式化
   * 功能简介：空值返回空串，缺少斜杠时补成 /…/，用于卡片上的英式/美式音标。
   */
  function wzh_st_phonetic(wzh_value) {
    var wzh_text = String(wzh_value || '').trim();
    if (!wzh_text) return '';
    if (/^[\/\[]/.test(wzh_text)) return wzh_text;
    return '/' + wzh_text + '/';
  }

  /**
   * 功能名称：安全数组
   * 功能简介：把接口里的数组 / JSON 字符串 / 逗号分隔字符串统一转成数组。
   */
  function wzh_st_array(wzh_value) {
    if (Array.isArray(wzh_value)) return wzh_value;
    if (!wzh_value) return [];
    if (typeof wzh_value === 'string') {
      try {
        var wzh_parsed = JSON.parse(wzh_value);
        if (Array.isArray(wzh_parsed)) return wzh_parsed;
      } catch (wzh_err) {
        /* 非 JSON 时按分隔符拆分 */
      }
      return wzh_value.split(/[,，;；]/).filter(function (wzh_item) { return String(wzh_item).trim(); });
    }
    return [];
  }

  /**
   * 功能名称：渲染单词卡片主体
   * 功能简介：输出大字单词、英式/美式音标与发音按钮；释义、例句、词根
   *           放在折叠区，由调用方决定何时展示。
   */
  function wzh_st_card_html(wzh_word) {
    var wzh_us = wzh_st_phonetic(wzh_word.phonetic_us) || wzh_st_phonetic(wzh_word.phonetic_uk);
    var wzh_accent_label = wzh_st_phonetic(wzh_word.phonetic_us) ? '美' : '英';
    return '<h1 class="wzh_st_word">' + wzh_wb_escape(wzh_word.word || '—') + '</h1>' +
      '<div class="wzh_st_phonetics">' +
      (wzh_us ? '<span class="wzh_st_phonetic"><b>' + wzh_accent_label + '</b>' + wzh_wb_escape(wzh_us) +
        '<button class="wzh_st_speak" type="button" data-wzh-speak="us" data-wzh-text="' +
        wzh_wb_escape(wzh_word.word || '') + '" aria-label="朗读发音">' +
        '<img src="images/icons/wzh-sound.svg" alt=""></button></span>' : '') +
      '</div>';
  }

  /**
   * 功能名称：渲染释义块
   * 功能简介：把释义按分号拆成多条，配合词性渲染成参考界面里的半透明释义块；
   *           词性不足时沿用第一个词性。
   */
  function wzh_st_meanings_html(wzh_word) {
    var wzh_pos = wzh_st_array(wzh_word.pos).map(function (wzh_item) {
      return typeof wzh_item === 'string' ? wzh_item : (wzh_item.pos || '');
    }).filter(Boolean);
    var wzh_parts = String(wzh_word.meaning || wzh_word.meaning_short || '暂无释义')
      .split(/[；;]/).map(function (wzh_text) { return wzh_text.trim(); }).filter(Boolean);
    if (!wzh_parts.length) wzh_parts = ['暂无释义'];

    return '<div class="wzh_st_meaning_list">' + wzh_parts.map(function (wzh_text, wzh_index) {
      // 词性数量不足时不重复标注，只给第一条加上
      var wzh_label = wzh_pos[wzh_index] || (wzh_index === 0 ? (wzh_pos[0] || '') : '');
      return '<div class="wzh_st_meaning_block">' +
        (wzh_label ? '<em>' + wzh_wb_escape(wzh_label) + '.</em>' : '') +
        '<p>' + wzh_wb_escape(wzh_text) + '</p></div>';
    }).join('') + '</div>';
  }

  /**
   * 功能名称：渲染释义与例句词根
   * 功能简介：输出词性标签、完整释义、例句（含翻译）、词根词缀与派生词；
   *           每个例句带朗读按钮。
   */
  function wzh_st_detail_html(wzh_word) {
    var wzh_pos = wzh_st_array(wzh_word.pos).map(function (wzh_item) {
      return wzh_wb_escape(typeof wzh_item === 'string' ? wzh_item : (wzh_item.pos || ''));
    }).filter(Boolean);

    var wzh_examples = wzh_st_array(wzh_word.examples);
    var wzh_example_html = '';
    wzh_examples.forEach(function (wzh_item) {
      var wzh_en = typeof wzh_item === 'string' ? wzh_item : (wzh_item.en || '');
      var wzh_cn = typeof wzh_item === 'string' ? '' : (wzh_item.cn || '');
      if (!wzh_en) return;
      // 例句里高亮目标单词，方便建立词形记忆
      var wzh_escaped = wzh_wb_escape(wzh_en);
      var wzh_word_text = String(wzh_word.word || '');
      if (wzh_word_text) {
        var wzh_re = new RegExp('\\b(' + wzh_word_text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\b', 'gi');
        wzh_escaped = wzh_escaped.replace(wzh_re, '<b class="wzh_st_hit">$1</b>');
      }
      wzh_example_html += '<div class="wzh_st_example">' +
        '<div class="wzh_st_example_en">' + wzh_escaped +
        '<button class="wzh_st_speak" type="button" data-wzh-speak="us" data-wzh-text="' +
        wzh_wb_escape(wzh_en) + '" aria-label="朗读例句" style="margin-left:6px;vertical-align:middle">' +
        '<img src="images/icons/wzh-sound.svg" alt=""></button></div>' +
        (wzh_cn ? '<div class="wzh_st_example_cn">' + wzh_wb_escape(wzh_cn) + '</div>' : '') +
        '</div>';
    });

    var wzh_derivs = wzh_st_array(wzh_word.derivatives).map(function (wzh_item) {
      return typeof wzh_item === 'string' ? wzh_item : (wzh_item.word || '');
    }).filter(Boolean);

    return (wzh_example_html ? '<div class="wzh_st_block"><div class="wzh_st_block_title">' +
        '<img src="images/icons/wb-book.svg" alt="">例句' +
        '<button class="wzh_st_seq" type="button" data-wzh-seq="1">连读</button>' +
        '</div>' + wzh_example_html + '</div>' : '') +
      (wzh_word.root ? '<div class="wzh_st_block"><div class="wzh_st_block_title">' +
        '<img src="images/icons/wb-word.svg" alt="">词根词缀</div>' +
        '<div class="wzh_st_root">' + wzh_wb_escape(wzh_word.root) + '</div></div>' : '') +
      (wzh_derivs.length ? '<div class="wzh_st_block"><div class="wzh_st_block_title">' +
        '<img src="images/icons/wb-stack.svg" alt="">派生词</div><div class="wzh_st_derivs">' +
        wzh_derivs.map(function (wzh_d) { return '<span>' + wzh_wb_escape(wzh_d) + '</span>'; }).join('') +
        '</div></div>' : '');
  }

  /* ---------- 学习页 ---------- */

  /**
   * 功能名称：学习页状态
   * 功能简介：保存当前队列、索引、是否已揭示与统计，供事件处理读写。
   */
  var wzh_st_study_state = {
    wzh_queue: [],
    wzh_index: 0,
    wzh_revealed: false,
    wzh_done_new: 0,
    wzh_done_review: 0,
    wzh_mode: 'study'
  };

  function wzh_st_by_id(wzh_id) {
    return wzh_doc.getElementById(wzh_id);
  }

  /**
   * 功能名称：渲染学习计划面板
   * 功能简介：展示词书选择、每日新词数与复习上限选项，保存后重新开始学习。
   */
  function wzh_st_render_plan(wzh_books, wzh_plan) {
    var wzh_root = wzh_st_by_id('wzh_st_root');
    if (!wzh_root) return;
    var wzh_current = wzh_plan || { bookId: (wzh_books[0] && wzh_books[0].id) || '', newPerDay: wzh_st_settings_get().newPerDay, reviewLimit: 60 };
    var wzh_book_options = wzh_books.map(function (wzh_book) {
      return '<option value="' + wzh_wb_escape(wzh_book.id) + '"' +
        (String(wzh_book.id) === String(wzh_current.bookId) ? ' selected' : '') + '>' +
        wzh_wb_escape(wzh_book.name) + '</option>';
    }).join('');

    wzh_root.innerHTML =
      '<div class="wzh_st_topbar">' +
      '<a class="wzh_st_close" href="index.html" aria-label="返回首页">×</a>' +
      '<div class="wzh_st_topbar_title">学习计划</div>' +
      '</div>' +
      '<section class="wzh_st_plan">' +
      '<div class="wzh_st_plan_title">今天想背多少？</div>' +
      '<div class="wzh_st_plan_sub">计划只决定每天的新词上限，到期单词会自动进入复习。</div>' +
      '<div class="wzh_st_field"><label class="wzh_st_field_label" for="wzh_st_plan_book">选择词书</label>' +
      '<select class="wzh_select" id="wzh_st_plan_book">' + wzh_book_options + '</select></div>' +
      '<div class="wzh_st_field"><span class="wzh_st_field_label">每日新词</span>' +
      '<div class="wzh_st_options" id="wzh_st_plan_new">' +
      [10, 20, 30].map(function (wzh_num) {
        return '<button class="wzh_st_option' + (wzh_num === wzh_current.newPerDay ? ' wzh_st_option_active' : '') +
          '" type="button" data-wzh-new="' + wzh_num + '">' + wzh_num + ' 词</button>';
      }).join('') + '</div></div>' +
      '<div class="wzh_st_field"><span class="wzh_st_field_label">每日复习上限</span>' +
      '<div class="wzh_st_options" id="wzh_st_plan_review">' +
      [30, 60, 100].map(function (wzh_num) {
        return '<button class="wzh_st_option' + (wzh_num === wzh_current.reviewLimit ? ' wzh_st_option_active' : '') +
          '" type="button" data-wzh-review="' + wzh_num + '">' + wzh_num + ' 词</button>';
      }).join('') + '</div></div>' +
      '<button class="wzh_btn wzh_btn_primary wzh_btn_block" id="wzh_st_plan_start" type="button" style="margin-top:22px">开始学习</button>' +
      '</section>';

    var wzh_pick_new = wzh_current.newPerDay;
    var wzh_pick_review = wzh_current.reviewLimit;

    wzh_doc.getElementById('wzh_st_plan_new').addEventListener('click', function (wzh_event) {
      var wzh_btn = wzh_event.target.closest('[data-wzh-new]');
      if (!wzh_btn) return;
      wzh_pick_new = Number(wzh_btn.getAttribute('data-wzh-new'));
      Array.prototype.forEach.call(this.children, function (wzh_child) {
        wzh_child.classList.toggle('wzh_st_option_active', wzh_child === wzh_btn);
      });
    });
    wzh_doc.getElementById('wzh_st_plan_review').addEventListener('click', function (wzh_event) {
      var wzh_btn = wzh_event.target.closest('[data-wzh-review]');
      if (!wzh_btn) return;
      wzh_pick_review = Number(wzh_btn.getAttribute('data-wzh-review'));
      Array.prototype.forEach.call(this.children, function (wzh_child) {
        wzh_child.classList.toggle('wzh_st_option_active', wzh_child === wzh_btn);
      });
    });
    wzh_doc.getElementById('wzh_st_plan_start').addEventListener('click', function () {
      wzh_st_plan_save({
        bookId: wzh_doc.getElementById('wzh_st_plan_book').value,
        newPerDay: wzh_pick_new,
        reviewLimit: wzh_pick_review
      });
      wzh_st_start_study();
    });
  }

  /**
   * 功能名称：开始学习
   * 功能简介：读取计划与全部单词，构造复习+新词队列；无计划时显示计划面板。
   */
  function wzh_st_start_study() {
    var wzh_plan = wzh_st_plan_get();
    Promise.all([wzh_st_load_words(), wzh_st_load_books()]).then(function (wzh_res) {
      var wzh_words = wzh_res[0] || [];
      var wzh_books = wzh_res[1] || [];
      if (!wzh_plan) {
        wzh_st_render_plan(wzh_books, null);
        return;
      }
      var wzh_book = null;
      wzh_books.forEach(function (wzh_item) { if (String(wzh_item.id) === String(wzh_plan.bookId)) wzh_book = wzh_item; });
      var wzh_queue = wzh_st_build_queue(wzh_words, wzh_plan);
      wzh_st_study_state = {
        wzh_queue: wzh_queue.list,
        wzh_index: 0,
        wzh_revealed: false,
        wzh_done_new: 0,
        wzh_done_review: 0,
        wzh_mode: 'study',
        wzh_plan: wzh_plan,
        wzh_book: wzh_book,
        wzh_started_at: Date.now()
      };
      if (!wzh_queue.list.length) {
        wzh_st_render_finish('今天的学习已完成', '新词已达标，也没有到期复习，明天再来吧。');
        return;
      }
      wzh_st_render_study_shell();
      wzh_st_render_current();
    }).catch(function (wzh_err) {
      console.error('[wzh_study] 学习数据加载失败', wzh_err);
      var wzh_root = wzh_st_by_id('wzh_st_root');
      if (wzh_root) {
        wzh_root.innerHTML = wzh_wb_state_html('error', '学习内容加载失败', wzh_err.message || '请检查后端服务是否启动。', true);
      }
    });
  }

  /**
   * 功能名称：渲染学习页框架
   * 功能简介：输出顶部栏、进度条、卡片容器与底部三档反馈按钮区域。
   */
  function wzh_st_render_study_shell() {
    var wzh_root = wzh_st_by_id('wzh_st_root');
    if (!wzh_root) return;
    var wzh_state = wzh_st_study_state;
    var wzh_book_name = (wzh_state.wzh_book && wzh_state.wzh_book.name) || '学习';

    wzh_root.innerHTML =
      '<div class="wzh_st_topbar">' +
      '<a class="wzh_st_close" href="index.html" aria-label="退出学习">‹</a>' +
      '<span class="wzh_st_counter" id="wzh_st_counter">1 / ' + wzh_state.wzh_queue.length + '</span>' +
      '<div class="wzh_st_topbar_title"></div>' +
      '<button class="wzh_st_counter" id="wzh_st_plan_edit" type="button" style="border:0;background:none;font-size:16px;letter-spacing:2px;color:var(--wzh_text)">⋯</button>' +
      '</div>' +
      '<div class="wzh_st_progress"><i class="wzh_st_progress_fill" id="wzh_st_progress"></i></div>' +
      '<section class="wzh_st_card" id="wzh_st_card"></section>' +
      '<div id="wzh_st_actions"></div>';

    wzh_doc.getElementById('wzh_st_plan_edit').addEventListener('click', function () {
      wzh_st_load_books().then(function (wzh_books) {
        wzh_st_render_plan(wzh_books, wzh_st_plan_get());
      });
    });

    // 用 onclick 赋值而不是 addEventListener，避免多次渲染后重复绑定
    wzh_root.onclick = wzh_st_on_click;

    // 手势：左右滑动切换记忆反馈，滑动前先播放消退动画
    wzh_root.ontouchstart = function (wzh_event) {
      var wzh_touch = wzh_event.touches && wzh_event.touches[0];
      if (!wzh_touch) return;
      wzh_st_study_state.wzh_start_x = wzh_touch.clientX;
      wzh_st_study_state.wzh_start_y = wzh_touch.clientY;
    };
    wzh_root.ontouchend = function (wzh_event) {
      var wzh_state = wzh_st_study_state;
      var wzh_touch = wzh_event.changedTouches && wzh_event.changedTouches[0];
      if (!wzh_touch || !wzh_state.wzh_revealed) return;
      var wzh_dx = wzh_touch.clientX - (wzh_state.wzh_start_x || 0);
      var wzh_dy = wzh_touch.clientY - (wzh_state.wzh_start_y || 0);
      var wzh_grade = '';
      // 上滑 = 认识，下滑 = 不认识，左右滑也可用
      if (Math.abs(wzh_dy) > 70 && Math.abs(wzh_dy) > Math.abs(wzh_dx) * 1.4) {
        wzh_grade = wzh_dy < 0 ? 'known' : 'forgot';
      } else if (Math.abs(wzh_dx) > 70 && Math.abs(wzh_dx) > Math.abs(wzh_dy) * 1.4) {
        wzh_grade = wzh_dx > 0 ? 'known' : 'forgot';
      }
      if (!wzh_grade) return;

      var wzh_card = wzh_st_by_id('wzh_st_card');
      if (wzh_card) {
        wzh_card.classList.add('wzh_st_swipe_' + (wzh_grade === 'known' ? 'right' : 'left'));
      }
      wzh_win.setTimeout(function () {
        if (wzh_card) wzh_card.classList.remove('wzh_st_swipe_right', 'wzh_st_swipe_left');
        wzh_st_grade_current(wzh_grade);
      }, 180);
    };
  }

  /**
   * 功能名称：渲染当前单词卡片
   * 功能简介：根据是否已揭示，输出单词本体或完整释义；未揭示时只显示“显示释义”按钮，
   *           揭示后显示三档记忆反馈。
   */
  function wzh_st_render_current() {
    var wzh_state = wzh_st_study_state;
    var wzh_item = wzh_state.wzh_queue[wzh_state.wzh_index];
    if (!wzh_item) {
      wzh_st_render_finish('学习完成', '今天的单词都过了一遍，记得明天回来复习。');
      return;
    }
    var wzh_word = wzh_item.wzh_word;
    var wzh_card = wzh_st_by_id('wzh_st_card');
    var wzh_actions = wzh_st_by_id('wzh_st_actions');
    if (!wzh_card || !wzh_actions) return;

    var wzh_counter = wzh_st_by_id('wzh_st_counter');
    if (wzh_counter) wzh_counter.textContent = (wzh_state.wzh_index + 1) + ' / ' + wzh_state.wzh_queue.length;
    var wzh_progress = wzh_st_by_id('wzh_st_progress');
    if (wzh_progress) wzh_progress.style.width = Math.round((wzh_state.wzh_index / wzh_state.wzh_queue.length) * 100) + '%';

    wzh_card.innerHTML =
      wzh_st_card_html(wzh_word) +
      '<div class="wzh_st_recall_hint">先回想词义再选择，想不起来「看答案」</div>' +
      wzh_st_meanings_html(wzh_word) +
      '<div class="wzh_st_reveal_area' + (wzh_state.wzh_revealed ? ' wzh_st_reveal_anim' : '') +
      '" id="wzh_st_reveal">' +
      (wzh_state.wzh_revealed ? wzh_st_detail_html(wzh_word) : '') + '</div>';

    if (!wzh_state.wzh_revealed) {
      wzh_actions.innerHTML =
        '<button class="wzh_st_answer_btn" id="wzh_st_reveal_btn" type="button">看答案' +
        '<span class="wzh_st_answer_line"></span></button>';
      var wzh_reveal_btn = wzh_st_by_id('wzh_st_reveal_btn');
      if (wzh_reveal_btn) {
        wzh_reveal_btn.addEventListener('click', function () {
          wzh_st_study_state.wzh_revealed = true;
          wzh_st_render_current();
        });
      }
    } else {
      wzh_actions.innerHTML =
        '<div class="wzh_st_grades">' +
        '<button class="wzh_st_grade wzh_st_grade_forgot" type="button" data-wzh-grade="forgot">不认识<small>上滑/下滑</small></button>' +
        '<button class="wzh_st_grade wzh_st_grade_fuzzy" type="button" data-wzh-grade="fuzzy">模糊<small>明天再练</small></button>' +
        '<button class="wzh_st_grade wzh_st_grade_known" type="button" data-wzh-grade="known">认识<small>按间隔复习</small></button>' +
        '</div>' +
        '<div class="wzh_st_hint">上滑或右滑 = 认识 · 下滑或左滑 = 不认识</div>';
    }

    // 自动朗读一次单词，帮助建立听觉记忆
    if (!wzh_state.wzh_spoken) {
      wzh_state.wzh_spoken = true;
      wzh_st_speak(wzh_word.word, 'us');
    }
  }

  /**
   * 功能名称：学习页点击事件
   * 功能简介：处理发音按钮与三档反馈：写入记录、累加统计、进入下一个单词；
   *           选择“不认识”时把单词追加到队尾再练一次。
   */
  function wzh_st_on_click(wzh_event) {
    var wzh_speak_btn = wzh_event.target.closest('[data-wzh-speak]');
    if (wzh_speak_btn) {
      wzh_st_speak(wzh_speak_btn.getAttribute('data-wzh-text'), wzh_speak_btn.getAttribute('data-wzh-speak'));
      wzh_speak_btn.classList.add('wzh_st_speaking');
      wzh_win.setTimeout(function () { wzh_speak_btn.classList.remove('wzh_st_speaking'); }, 600);
      return;
    }

    // 例句连读：单词 + 全部例句依次朗读
    var wzh_seq_btn = wzh_event.target.closest('[data-wzh-seq]');
    if (wzh_seq_btn) {
      var wzh_current = wzh_st_study_state.wzh_queue[wzh_st_study_state.wzh_index];
      if (!wzh_current) return;
      var wzh_texts = [wzh_current.wzh_word.word];
      wzh_st_array(wzh_current.wzh_word.examples).forEach(function (wzh_item) {
        if (typeof wzh_item === 'string') wzh_texts.push(wzh_item);
        else if (wzh_item && wzh_item.en) wzh_texts.push(wzh_item.en);
      });
      wzh_st_speak_sequence(wzh_texts);
      return;
    }

    var wzh_grade_btn = wzh_event.target.closest('[data-wzh-grade]');
    if (wzh_grade_btn) {
      wzh_st_grade_current(wzh_grade_btn.getAttribute('data-wzh-grade'));
      return;
    }

    // 点击卡片空白处也可揭示释义，减少对按钮的依赖
    if (wzh_event.target.closest('.wzh_st_card') && !wzh_st_study_state.wzh_revealed) {
      wzh_st_study_state.wzh_revealed = true;
      wzh_st_render_current();
    }
  }

  /**
   * 功能名称：提交当前单词的记忆反馈
   * 功能简介：写入记录与当天统计、推进队列；选择“不认识”时把单词追加到队尾再练一次，
   *           队列走完则显示结算面板。
   */
  function wzh_st_grade_current(wzh_grade) {
    var wzh_state = wzh_st_study_state;
    var wzh_item = wzh_state.wzh_queue[wzh_state.wzh_index];
    if (!wzh_item || !wzh_grade) return;

    var wzh_is_new = wzh_item.wzh_mode === 'new';
    wzh_st_record(wzh_item.wzh_word.id, wzh_grade);
    if (wzh_is_new) wzh_state.wzh_done_new += 1;
    else wzh_state.wzh_done_review += 1;

    // 不认识：插到队尾，本轮再出现一次
    if (wzh_grade === 'forgot') {
      wzh_state.wzh_queue.push(wzh_item);
    }

    wzh_state.wzh_index += 1;
    wzh_state.wzh_revealed = false;
    wzh_state.wzh_spoken = false;

    if (wzh_state.wzh_index >= wzh_state.wzh_queue.length) {
      wzh_st_render_finish('学习完成', '今天的单词都过了一遍，记得明天回来复习。');
      return;
    }
    wzh_st_render_current();
  }

  /**
   * 功能名称：渲染完成面板
   * 功能简介：展示今日新学、复习与连续打卡天数，并提供去测验、看报告与回首页入口。
   */
  function wzh_st_render_finish(wzh_title, wzh_sub) {
    var wzh_root = wzh_st_by_id('wzh_st_root');
    if (!wzh_root) return;
    var wzh_state = wzh_st_study_state;
    var wzh_stats = wzh_st_today_stats();
    var wzh_new_done = wzh_state.wzh_done_new || wzh_stats.new;
    var wzh_review_done = wzh_state.wzh_done_review || wzh_stats.review;
    var wzh_tomorrow = 0;
    var wzh_tomorrow_key = wzh_st_date_add(1);
    var wzh_all_records = wzh_st_records_get();
    Object.keys(wzh_all_records).forEach(function (wzh_id) {
      if (wzh_all_records[wzh_id].due === wzh_tomorrow_key) wzh_tomorrow += 1;
    });
    var wzh_minutes = Math.max(1, Math.round((Date.now() - (wzh_state.wzh_started_at || Date.now())) / 60000));

    wzh_root.innerHTML =
      '<div class="wzh_st_topbar">' +
      '<a class="wzh_st_close" href="index.html" aria-label="返回首页">×</a>' +
      '<div class="wzh_st_topbar_title">学习结果</div>' +
      '</div>' +
      '<section class="wzh_st_finish">' +
      '<div class="wzh_st_finish_mark">✓</div>' +
      '<div class="wzh_st_finish_title">' + wzh_wb_escape(wzh_title) + '</div>' +
      '<div class="wzh_st_finish_sub">' + wzh_wb_escape(wzh_sub) + '</div>' +
      '<div class="wzh_st_summary">' +
      '<div><b>' + wzh_new_done + '</b><span>今日新学</span></div>' +
      '<div><b>' + wzh_review_done + '</b><span>今日复习</span></div>' +
      '<div><b>' + wzh_st_streak() + '</b><span>连续打卡（天）</span></div>' +
      '</div>' +
      '<div class="wzh_st_finish_meta">本次用时 ' + wzh_minutes + ' 分钟 · 明日预计复习 ' + wzh_tomorrow + ' 词</div>' +
      '<a class="wzh_btn wzh_btn_primary wzh_btn_block" href="test.html" style="margin-top:18px">做一组测验</a>' +
      '<a class="wzh_btn wzh_btn_ghost wzh_btn_block" href="report.html" style="margin-top:10px">查看学习报告</a>' +
      '<a class="wzh_btn wzh_btn_ghost wzh_btn_block" href="index.html" style="margin-top:10px">回首页</a>' +
      '</section>';
  }

  /**
   * 功能名称：学习页初始化
   * 功能简介：等待公共脚本就绪后开始学习流程。
   */
  function wzh_st_init_study() {
    wzh_st_start_study();
  }

  /* ---------- 复习页 ---------- */

  /**
   * 功能名称：复习页初始化
   * 功能简介：读取计划与全部单词，只把到期单词加入队列；没有到期词时显示空状态。
   */
  function wzh_st_init_review() {
    var wzh_root = wzh_st_by_id('wzh_st_root');
    if (wzh_root) wzh_root.innerHTML = '<div class="wzh_inline_loading" style="padding-top:50px"><span class="wzh_spinner"></span>正在整理复习队列…</div>';

    Promise.all([wzh_st_load_words(), wzh_st_load_books()]).then(function (wzh_res) {
      var wzh_words = wzh_res[0] || [];
      var wzh_books = wzh_res[1] || [];
      var wzh_plan = wzh_st_plan_get() || { bookId: '', newPerDay: 20, reviewLimit: 60 };
      var wzh_records = wzh_st_records_get();
      var wzh_mastered = wzh_win.wzh_mem_mastered_get ? wzh_win.wzh_mem_mastered_get() : {};
      var wzh_today = wzh_st_today();
      var wzh_by_id = {};
      wzh_words.forEach(function (wzh_word) { wzh_by_id[String(wzh_word.id)] = wzh_word; });

      var wzh_due = [];
      Object.keys(wzh_records).forEach(function (wzh_id) {
        if (wzh_mastered[wzh_id]) return;
        if (String(wzh_records[wzh_id].due || '') <= wzh_today && wzh_by_id[wzh_id]) {
          wzh_due.push({ wzh_word: wzh_by_id[wzh_id], wzh_mode: 'review' });
        }
      });
      wzh_due = wzh_due.slice(0, wzh_plan.reviewLimit);

      if (!wzh_due.length) {
        wzh_root.innerHTML =
          '<div class="wzh_st_topbar">' +
          '<a class="wzh_st_close" href="index.html" aria-label="返回首页">×</a>' +
          '<div class="wzh_st_topbar_title">复习</div>' +
          '</div>' +
          '<section class="wzh_st_finish">' +
          '<div class="wzh_st_finish_mark" style="color:#8a6a22;background:#fdf8ec;border-color:#e9d9b5">空</div>' +
          '<div class="wzh_st_finish_title">今天没有到期复习</div>' +
          '<div class="wzh_st_finish_sub">先去学几个新词，之后它们会按 1 / 2 / 4 / 7 / 15 / 30 天自动回来。</div>' +
          '<a class="wzh_btn wzh_btn_primary wzh_btn_block" href="study.html" style="margin-top:18px">去学新词</a>' +
          '</section>';
        return;
      }

      wzh_st_study_state = {
        wzh_queue: wzh_due,
        wzh_index: 0,
        wzh_revealed: false,
        wzh_done_new: 0,
        wzh_done_review: 0,
        wzh_mode: 'review',
        wzh_plan: wzh_plan,
        wzh_book: null
      };
      wzh_st_render_study_shell();
      var wzh_title = wzh_doc.querySelector('.wzh_st_topbar_title');
      if (wzh_title) wzh_title.textContent = '复习 · 到期 ' + wzh_due.length + ' 词';
      wzh_st_render_current();
    }).catch(function (wzh_err) {
      console.error('[wzh_study] 复习队列加载失败', wzh_err);
      if (wzh_root) wzh_root.innerHTML = wzh_wb_state_html('error', '复习队列加载失败', wzh_err.message || '请检查后端服务。', true);
    });
  }

  /* ---------- 测验页 ---------- */

  var wzh_st_quiz_state = {
    wzh_questions: [],
    wzh_index: 0,
    wzh_right: 0,
    wzh_answered: false
  };

  /**
   * 功能名称：生成测验题目
   * 功能简介：从已学单词中随机抽取最多 10 个，混合“英译中”“中译英”“拼写”
   *           三种题型，并为选择题生成 3 个干扰项；不足时用全部单词补足。
   */
  function wzh_st_build_questions(wzh_words, wzh_records) {
    var wzh_learned = wzh_words.filter(function (wzh_word) {
      return !!wzh_records[String(wzh_word.id)] && wzh_word.meaning_short;
    });
    var wzh_pool = wzh_learned.length >= 4 ? wzh_learned : wzh_words.filter(function (wzh_word) {
      return !!wzh_word.meaning_short;
    });

    var wzh_shuffled = wzh_pool.slice();
    for (var wzh_i = wzh_shuffled.length - 1; wzh_i > 0; wzh_i--) {
      var wzh_j = Math.floor(Math.random() * (wzh_i + 1));
      var wzh_tmp = wzh_shuffled[wzh_i];
      wzh_shuffled[wzh_i] = wzh_shuffled[wzh_j];
      wzh_shuffled[wzh_j] = wzh_tmp;
    }
    var wzh_picked = wzh_shuffled.slice(0, 10);
    var wzh_types = ['en2cn', 'cn2en', 'spell', 'listen', 'listen2cn'];

    return wzh_picked.map(function (wzh_word, wzh_idx) {
      var wzh_type = wzh_types[wzh_idx % wzh_types.length];
      var wzh_options = [];
      if (wzh_type === 'en2cn' || wzh_type === 'cn2en' || wzh_type === 'listen2cn') {
        wzh_options = [wzh_type === 'cn2en' ? wzh_word.word : wzh_word.meaning_short];
        var wzh_others = wzh_words.filter(function (wzh_item) {
          return String(wzh_item.id) !== String(wzh_word.id) && wzh_item.meaning_short;
        });
        for (var wzh_k = 0; wzh_k < 3; wzh_k++) {
          var wzh_rand = wzh_others[Math.floor(Math.random() * wzh_others.length)];
          if (!wzh_rand) break;
          var wzh_text = wzh_type === 'cn2en' ? wzh_rand.word : wzh_rand.meaning_short;
          if (wzh_options.indexOf(wzh_text) === -1) wzh_options.push(wzh_text);
        }
        for (var wzh_m = wzh_options.length - 1; wzh_m > 0; wzh_m--) {
          var wzh_n = Math.floor(Math.random() * (wzh_m + 1));
          var wzh_swap = wzh_options[wzh_m];
          wzh_options[wzh_m] = wzh_options[wzh_n];
          wzh_options[wzh_n] = wzh_swap;
        }
      }
      return { wzh_word: wzh_word, wzh_type: wzh_type, wzh_options: wzh_options };
    });
  }

  /**
   * 功能名称：测验页初始化
   * 功能简介：加载单词与学习记录，生成题目并渲染第一题。
   */
  function wzh_st_init_test() {
    var wzh_root = wzh_st_by_id('wzh_st_root');
    if (wzh_root) wzh_root.innerHTML = '<div class="wzh_inline_loading" style="padding-top:50px"><span class="wzh_spinner"></span>正在出题…</div>';

    wzh_st_load_words().then(function (wzh_words) {
      var wzh_questions = wzh_st_build_questions(wzh_words || [], wzh_st_records_get());
      if (wzh_questions.length < 4) {
        wzh_root.innerHTML = wzh_wb_state_html('empty', '题目不足', '词库单词太少，请先在后台补充单词。') +
          '<a class="wzh_btn wzh_btn_primary wzh_btn_block" href="study.html">去学习</a>';
        return;
      }
      wzh_st_quiz_state = { wzh_questions: wzh_questions, wzh_index: 0, wzh_right: 0, wzh_answered: false };
      wzh_st_render_question();
    }).catch(function (wzh_err) {
      console.error('[wzh_study] 测验题目加载失败', wzh_err);
      if (wzh_root) wzh_root.innerHTML = wzh_wb_state_html('error', '出题失败', wzh_err.message || '请检查后端服务。', true);
    });
  }

  /**
   * 功能名称：渲染当前题目
   * 功能简介：按题型输出题干、四个选项或拼写输入框，并更新题号进度。
   */
  function wzh_st_render_question() {
    var wzh_root = wzh_st_by_id('wzh_st_root');
    var wzh_state = wzh_st_quiz_state;
    var wzh_item = wzh_state.wzh_questions[wzh_state.wzh_index];

    if (!wzh_item) {
      wzh_st_render_quiz_finish();
      return;
    }

    var wzh_word = wzh_item.wzh_word;
    var wzh_type_label = wzh_item.wzh_type === 'en2cn' ? '英译中' :
      (wzh_item.wzh_type === 'cn2en' ? '中译英' :
        (wzh_item.wzh_type === 'listen' ? '听写' :
          (wzh_item.wzh_type === 'listen2cn' ? '听音辨意' : '拼写')));
    var wzh_body = '';

    if (wzh_item.wzh_type === 'en2cn') {
      wzh_body = '<div class="wzh_st_question_word">' + wzh_wb_escape(wzh_word.word) + '</div>' +
        '<div class="wzh_st_question_sub">选择正确的中文释义</div>';
    } else if (wzh_item.wzh_type === 'cn2en') {
      wzh_body = '<div class="wzh_st_question_meaning">' + wzh_wb_escape(wzh_word.meaning_short) + '</div>' +
        '<div class="wzh_st_question_sub">选择对应的英文单词</div>';
    } else if (wzh_item.wzh_type === 'listen2cn') {
      wzh_body = '<button class="wzh_st_listen_btn" id="wzh_st_listen_btn" type="button" aria-label="播放发音">' +
        '<img src="images/icons/wzh-sound.svg" alt=""></button>' +
        '<div class="wzh_st_question_sub">听发音，选择正确的中文释义</div>';
    } else if (wzh_item.wzh_type === 'listen') {
      wzh_body = '<button class="wzh_st_listen_btn" id="wzh_st_listen_btn" type="button" aria-label="播放发音">' +
        '<img src="images/icons/wzh-sound.svg" alt=""></button>' +
        '<div class="wzh_st_question_sub">听发音，拼写你听到的单词</div>';
    } else {
      wzh_body = '<div class="wzh_st_question_meaning">' + wzh_wb_escape(wzh_word.meaning_short) + '</div>' +
        '<div class="wzh_st_question_sub">根据释义拼写单词，首字母 ' + wzh_wb_escape((wzh_word.word || '').charAt(0)) + '</div>';
    }

    wzh_root.innerHTML =
      '<div class="wzh_st_topbar">' +
      '<a class="wzh_st_close" href="index.html" aria-label="退出测验">×</a>' +
      '<div class="wzh_st_topbar_title">单词测验</div>' +
      '<span class="wzh_st_counter">' + (wzh_state.wzh_index + 1) + ' / ' + wzh_state.wzh_questions.length + '</span>' +
      '</div>' +
      '<div class="wzh_st_progress"><i class="wzh_st_progress_fill" style="width:' +
      Math.round((wzh_state.wzh_index / wzh_state.wzh_questions.length) * 100) + '%"></i></div>' +
      '<div class="wzh_st_quiz_head">' +
      '<span class="wzh_st_quiz_type">' + wzh_type_label + '</span>' +
      '<span class="wzh_st_quiz_progress">已答对 ' + wzh_state.wzh_right + ' 题</span>' +
      '</div>' +
      '<section class="wzh_st_question">' + wzh_body + '</section>' +
      '<div id="wzh_st_quiz_zone"></div>';

    var wzh_zone = wzh_st_by_id('wzh_st_quiz_zone');
    wzh_state.wzh_answered = false;

    if (wzh_item.wzh_type === 'spell' || wzh_item.wzh_type === 'listen') {
      wzh_zone.innerHTML = '<input class="wzh_st_spell" id="wzh_st_spell_input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="输入单词">' +
        '<button class="wzh_btn wzh_btn_primary wzh_btn_block" id="wzh_st_spell_submit" type="button" style="margin-top:14px">提交答案</button>' +
        '<div class="wzh_st_feedback" id="wzh_st_feedback"></div>';
      var wzh_input = wzh_st_by_id('wzh_st_spell_input');
      wzh_st_by_id('wzh_st_spell_submit').addEventListener('click', function () {
        wzh_st_answer_spell(wzh_input ? wzh_input.value : '');
      });
      if (wzh_input) {
        wzh_input.addEventListener('keydown', function (wzh_event) {
          if (wzh_event.key === 'Enter') wzh_st_answer_spell(wzh_input.value);
        });
        wzh_input.focus();
      }
      // 听写题：进入即朗读单词，并提供重播按钮
      if (wzh_item.wzh_type === 'listen') {
        wzh_st_speak(wzh_word.word, null);
      }
      if (wzh_item.wzh_type === 'listen' || wzh_item.wzh_type === 'listen2cn') {
        var wzh_listen_btn = wzh_st_by_id('wzh_st_listen_btn');
        if (wzh_listen_btn) {
          wzh_listen_btn.addEventListener('click', function () {
            wzh_st_speak(wzh_word.word, null);
          });
        }
      }
    } else {
      wzh_zone.innerHTML = '<div class="wzh_st_choices" id="wzh_st_choices">' +
        wzh_item.wzh_options.map(function (wzh_option, wzh_opt_idx) {
          return '<button class="wzh_st_choice" type="button" data-wzh-option="' + wzh_wb_escape(wzh_option) + '">' +
            '<span class="wzh_st_choice_key">' + 'ABCD'.charAt(wzh_opt_idx) + '</span>' +
            '<span>' + wzh_wb_escape(wzh_option) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="wzh_st_feedback" id="wzh_st_feedback"></div>';
      wzh_doc.getElementById('wzh_st_choices').addEventListener('click', function (wzh_event) {
        var wzh_btn = wzh_event.target.closest('[data-wzh-option]');
        if (!wzh_btn || wzh_st_quiz_state.wzh_answered) return;
        wzh_st_answer_choice(wzh_btn);
      });

      // 听音辨意：进入题目即播放发音，可点击按钮重播
      if (wzh_item.wzh_type === 'listen2cn') {
        wzh_st_speak(wzh_word.word, null);
        var wzh_listen2_btn = wzh_st_by_id('wzh_st_listen_btn');
        if (wzh_listen2_btn) {
          wzh_listen2_btn.addEventListener('click', function () {
            wzh_st_speak(wzh_word.word, null);
          });
        }
      }
    }
  }

  /**
   * 功能名称：判断选择题答案
   * 功能简介：对比选项文本与正确答案，标绿/标红，显示反馈并在短暂延时后进入下一题。
   */
  function wzh_st_answer_choice(wzh_btn) {
    var wzh_state = wzh_st_quiz_state;
    if (wzh_state.wzh_answered) return;
    wzh_state.wzh_answered = true;

    var wzh_item = wzh_state.wzh_questions[wzh_state.wzh_index];
    var wzh_correct_text = (wzh_item.wzh_type === 'en2cn' || wzh_item.wzh_type === 'listen2cn')
      ? wzh_item.wzh_word.meaning_short
      : wzh_item.wzh_word.word;
    var wzh_picked = wzh_btn.getAttribute('data-wzh-option');
    var wzh_right = wzh_picked === wzh_correct_text;
    if (wzh_right) wzh_state.wzh_right += 1;

    wzh_btn.classList.add(wzh_right ? 'wzh_st_choice_right' : 'wzh_st_choice_wrong');
    Array.prototype.forEach.call(wzh_doc.querySelectorAll('.wzh_st_choice'), function (wzh_el) {
      wzh_el.disabled = true;
      if (wzh_el.getAttribute('data-wzh-option') === wzh_correct_text) wzh_el.classList.add('wzh_st_choice_right');
    });

    var wzh_feedback = wzh_st_by_id('wzh_st_feedback');
    if (wzh_feedback) {
      wzh_feedback.className = 'wzh_st_feedback ' + (wzh_right ? 'wzh_st_feedback_ok' : 'wzh_st_feedback_err');
      wzh_feedback.textContent = wzh_right ? '答对了' : ('答案是：' + wzh_correct_text);
    }

    wzh_win.setTimeout(function () {
      wzh_st_quiz_state.wzh_index += 1;
      wzh_st_render_question();
    }, 900);
  }

  /**
   * 功能名称：判断拼写答案
   * 功能简介：忽略大小写与首尾空格比较拼写是否正确，显示正确答案后进入下一题。
   */
  function wzh_st_answer_spell(wzh_value) {
    var wzh_state = wzh_st_quiz_state;
    if (wzh_state.wzh_answered) return;
    wzh_state.wzh_answered = true;

    var wzh_item = wzh_state.wzh_questions[wzh_state.wzh_index];
    var wzh_correct_text = String(wzh_item.wzh_word.word || '').trim();
    var wzh_right = String(wzh_value || '').trim().toLowerCase() === wzh_correct_text.toLowerCase();
    if (wzh_right) wzh_state.wzh_right += 1;

    var wzh_feedback = wzh_st_by_id('wzh_st_feedback');
    if (wzh_feedback) {
      wzh_feedback.className = 'wzh_st_feedback ' + (wzh_right ? 'wzh_st_feedback_ok' : 'wzh_st_feedback_err');
      wzh_feedback.textContent = wzh_right ? '拼写正确' : ('正确拼写：' + wzh_correct_text);
    }

    wzh_win.setTimeout(function () {
      wzh_st_quiz_state.wzh_index += 1;
      wzh_st_render_question();
    }, 1100);
  }

  /**
   * 功能名称：渲染测验结果
   * 功能简介：统计答对数与正确率并写入当天记录，提供再来一组和去复习入口。
   */
  function wzh_st_render_quiz_finish() {
    var wzh_state = wzh_st_quiz_state;
    var wzh_total = wzh_state.wzh_questions.length;
    var wzh_right = wzh_state.wzh_right;
    var wzh_rate = Math.round((wzh_right / Math.max(1, wzh_total)) * 100);
    wzh_st_day_add_quiz(wzh_total, wzh_right);

    var wzh_root = wzh_st_by_id('wzh_st_root');
    wzh_root.innerHTML =
      '<div class="wzh_st_topbar">' +
      '<a class="wzh_st_close" href="index.html" aria-label="返回首页">×</a>' +
      '<div class="wzh_st_topbar_title">测验结果</div>' +
      '</div>' +
      '<section class="wzh_st_finish">' +
      '<div class="wzh_st_finish_mark">' + wzh_rate + '%</div>' +
      '<div class="wzh_st_finish_title">答对 ' + wzh_right + ' / ' + wzh_total + ' 题</div>' +
      '<div class="wzh_st_finish_sub">' + (wzh_rate >= 80 ? '状态不错，继续保持。' : '错题会留在记忆里，明天复习时重点看。') + '</div>' +
      '<div class="wzh_st_summary">' +
      '<div><b>' + wzh_right + '</b><span>答对</span></div>' +
      '<div><b>' + (wzh_total - wzh_right) + '</b><span>答错</span></div>' +
      '<div><b>' + wzh_st_streak() + '</b><span>连续打卡（天）</span></div>' +
      '</div>' +
      '<button class="wzh_btn wzh_btn_primary wzh_btn_block" id="wzh_st_quiz_again" type="button" style="margin-top:18px">再来一组</button>' +
      '<a class="wzh_btn wzh_btn_ghost wzh_btn_block" href="review.html" style="margin-top:10px">去复习</a>' +
      '<a class="wzh_btn wzh_btn_ghost wzh_btn_block" href="index.html" style="margin-top:10px">回首页</a>' +
      '</section>';

    var wzh_again = wzh_st_by_id('wzh_st_quiz_again');
    if (wzh_again) {
      wzh_again.addEventListener('click', function () {
        wzh_st_ALL_WORDS = wzh_st_ALL_WORDS;
        wzh_st_init_test();
      });
    }
  }

  /* ---------- 学习报告 ---------- */

  /**
   * 功能名称：渲染学习报告
   * 功能简介：展示累计学习词数、连续打卡、累计复习与测验正确率，
   *           并绘制近 7 日学习柱状图、近 30 日打卡热力格与各词书进度。
   */
  function wzh_st_init_report() {
    var wzh_root = wzh_st_by_id('wzh_st_root');
    if (!wzh_root) return;
    wzh_root.innerHTML = '<div class="wzh_inline_loading" style="padding-top:50px"><span class="wzh_spinner"></span>正在统计学习数据…</div>';

    Promise.all([wzh_st_load_words(), wzh_st_load_books()]).then(function (wzh_res) {
      var wzh_words = wzh_res[0] || [];
      var wzh_books = wzh_res[1] || [];
      var wzh_records = wzh_st_records_get();
      var wzh_days = wzh_st_days_get();

      var wzh_total_learned = Object.keys(wzh_records).length;
      var wzh_total_reviews = 0;
      Object.keys(wzh_records).forEach(function (wzh_id) {
        wzh_total_reviews += Number(wzh_records[wzh_id].reviews) || 0;
      });

      var wzh_quiz_total = 0;
      var wzh_quiz_right = 0;
      Object.keys(wzh_days).forEach(function (wzh_key) {
        wzh_quiz_total += Number(wzh_days[wzh_key].quizTotal) || 0;
        wzh_quiz_right += Number(wzh_days[wzh_key].quizRight) || 0;
      });
      var wzh_quiz_rate = wzh_quiz_total ? Math.round((wzh_quiz_right / wzh_quiz_total) * 100) : 0;

      // 近 7 日柱状图
      var wzh_bars = '';
      var wzh_max = 1;
      var wzh_last7 = [];
      for (var wzh_i = 6; wzh_i >= 0; wzh_i--) {
        var wzh_d = new Date();
        wzh_d.setDate(wzh_d.getDate() - wzh_i);
        var wzh_key = wzh_st_date(wzh_d);
        var wzh_day = wzh_days[wzh_key] || {};
        var wzh_count = (Number(wzh_day.new) || 0) + (Number(wzh_day.review) || 0);
        wzh_max = Math.max(wzh_max, wzh_count);
        wzh_last7.push({ key: wzh_key, label: (wzh_d.getMonth() + 1) + '/' + wzh_d.getDate(), count: wzh_count });
      }
      wzh_last7.forEach(function (wzh_item) {
        var wzh_h = Math.max(4, Math.round((wzh_item.count / wzh_max) * 100));
        wzh_bars += '<div class="wzh_st_bar_item">' +
          '<i class="wzh_st_bar" style="height:' + wzh_h + '%"></i>' +
          '<span>' + wzh_item.label + '</span></div>';
      });

      // 近 30 日热力图（5 行 × 7 列，从早到晚）
      var wzh_heat = '';
      for (var wzh_j = 29; wzh_j >= 0; wzh_j--) {
        var wzh_hd = new Date();
        wzh_hd.setDate(wzh_hd.getDate() - wzh_j);
        var wzh_hkey = wzh_st_date(wzh_hd);
        var wzh_hday = wzh_days[wzh_hkey] || {};
        var wzh_hcount = (Number(wzh_hday.new) || 0) + (Number(wzh_hday.review) || 0);
        var wzh_level = wzh_hcount === 0 ? '' : (wzh_hcount < 5 ? ' wzh_st_heat_l1' : (wzh_hcount < 12 ? ' wzh_st_heat_l2' : (wzh_hcount < 20 ? ' wzh_st_heat_l3' : ' wzh_st_heat_l4')));
        wzh_heat += '<span class="wzh_st_heat_cell' + wzh_level + '" title="' + wzh_hkey + ' 学习 ' + wzh_hcount + ' 词"></span>';
      }

      // 各词书进度
      var wzh_book_rows = '';
      wzh_books.forEach(function (wzh_book) {
        var wzh_book_words = wzh_words.filter(function (wzh_word) {
          return String(wzh_word.book_id) === String(wzh_book.id);
        });
        if (!wzh_book_words.length) return;
        var wzh_learned = wzh_book_words.filter(function (wzh_word) {
          return !!wzh_records[String(wzh_word.id)];
        }).length;
        var wzh_rate = Math.round((wzh_learned / wzh_book_words.length) * 100);
        wzh_book_rows += '<div class="wzh_st_book_row">' +
          '<div class="wzh_st_book_name">' + wzh_wb_escape(wzh_book.name) +
          '<span>' + wzh_learned + ' / ' + wzh_book_words.length + ' 词</span></div>' +
          '<span class="wzh_st_book_ring">' + wzh_rate + '%</span></div>';
      });
      if (!wzh_book_rows) wzh_book_rows = '<div class="wzh_info_text">暂无词书数据。</div>';

      wzh_root.innerHTML =
        '<div class="wzh_st_topbar">' +
        '<a class="wzh_st_close" href="index.html" aria-label="返回首页">×</a>' +
        '<div class="wzh_st_topbar_title">学习报告</div>' +
        '</div>' +
        '<section class="wzh_st_hero">' +
        '<div class="wzh_st_hero_label">连续打卡</div>' +
        '<div class="wzh_st_hero_num">' + wzh_st_streak() + '<small>天</small></div>' +
        '<div class="wzh_st_hero_row">' +
        '<div><b>' + wzh_total_learned + '</b>累计学词</div>' +
        '<div><b>' + wzh_total_reviews + '</b>累计复习</div>' +
        '<div><b>' + wzh_quiz_rate + '%</b>测验正确率</div>' +
        '</div></section>' +
        '<section class="wzh_st_panel">' +
        '<div class="wzh_st_panel_title">近 7 日学习量</div>' +
        '<div class="wzh_st_panel_sub">每天新学与复习的单词总数</div>' +
        '<div class="wzh_st_bars">' + wzh_bars + '</div>' +
        '</section>' +
        '<section class="wzh_st_panel">' +
        '<div class="wzh_st_panel_title">最近 30 天打卡</div>' +
        '<div class="wzh_st_panel_sub">每格代表一天，颜色越深学习量越大</div>' +
        '<div class="wzh_st_heat">' + wzh_heat + '</div>' +
        '<div class="wzh_st_heat_legend">少<i></i><i></i><i></i><i></i><i></i>多</div>' +
        '</section>' +
        '<section class="wzh_st_panel">' +
        '<div class="wzh_st_panel_title">词书进度</div>' +
        '<div class="wzh_st_panel_sub">已学单词 / 词书当前收录单词</div>' +
        wzh_book_rows +
        '</section>';
    }).catch(function (wzh_err) {
      console.error('[wzh_study] 学习报告加载失败', wzh_err);
      if (wzh_root) wzh_root.innerHTML = wzh_wb_state_html('error', '学习报告加载失败', wzh_err.message || '请检查后端服务。', true);
    });
  }

  /* ---------- 首页今日任务 ---------- */

  /**
   * 功能名称：渲染首页今日任务卡
   * 功能简介：读取计划与本地统计，输出今日新学进度、待复习数、连续打卡，
   *           并提供开始学习 / 开始复习按钮；无计划时引导制定计划。
   */
  function wzh_st_render_today(wzh_id) {
    var wzh_el = wzh_doc.getElementById(wzh_id || 'wzh_st_today');
    if (!wzh_el) return;
    var wzh_plan = wzh_st_plan_get();
    var wzh_stats = wzh_st_today_stats();
    var wzh_due = wzh_st_due_count();
    var wzh_streak = wzh_st_streak();

    if (!wzh_plan) {
      wzh_el.innerHTML =
        '<div class="wzh_st_today_head"><div class="wzh_st_today_title">今天还没有计划</div></div>' +
        '<div class="wzh_st_plan_sub">选一本词书，设定每天背几个词，系统会自动安排复习。</div>' +
        '<div class="wzh_st_today_actions"><a class="wzh_btn wzh_btn_primary" href="study.html">制定学习计划</a></div>';
      return;
    }

    var wzh_books = wzh_st_ALL_BOOKS || [];
    var wzh_book_name = '';
    wzh_books.forEach(function (wzh_book) {
      if (String(wzh_book.id) === String(wzh_plan.bookId)) wzh_book_name = wzh_book.name;
    });

    wzh_el.innerHTML =
      '<div class="wzh_st_today_head">' +
      '<div class="wzh_st_today_title">今日任务</div>' +
      '<span class="wzh_st_today_streak">连续 ' + wzh_streak + ' 天</span>' +
      '</div>' +
      '<div class="wzh_st_plan_sub">' + wzh_wb_escape(wzh_book_name || '当前词书') + ' · 每日 ' + wzh_plan.newPerDay + ' 个新词</div>' +
      '<div class="wzh_st_today_grid">' +
      '<div class="wzh_st_today_cell"><b>' + wzh_stats.new + ' / ' + wzh_plan.newPerDay + '</b><span>今日新学</span></div>' +
      '<div class="wzh_st_today_cell"><b>' + wzh_due + '</b><span>待复习</span></div>' +
      '</div>' +
      '<div class="wzh_st_today_progress"><i style="width:' +
      Math.min(100, Math.round((wzh_stats.new / Math.max(1, wzh_plan.newPerDay)) * 100)) + '%"></i></div>' +
      '<div class="wzh_st_today_actions">' +
      '<a class="wzh_btn wzh_btn_primary" href="study.html">开始学习</a>' +
      '<a class="wzh_btn wzh_btn_ghost" href="review.html">复习 ' + (wzh_due ? '(' + wzh_due + ')' : '') + '</a>' +
      '</div>';
  }

  /* ---------- 沉浸式首页 ---------- */

  /**
   * 功能名称：英文星期缩写
   * 功能简介：返回 Sun/Mon/…/Sat，用于首页签到卡的日期行。
   */
  function wzh_st_weekday_en(wzh_date) {
    return ['Sun', 'Mon', 'Tues', 'Wed', 'Thurs', 'Fri', 'Sat'][wzh_date.getDay()];
  }

  /**
   * 功能名称：渲染首页沉浸区
   * 功能简介：计算今日剩余新词与待复习数，填充 Learn / Review 卡片与红点徽标，
   *           并显示签到按钮的日期与今日签到状态。
   */
  function wzh_st_render_home() {
    var wzh_plan = wzh_st_plan_get();
    var wzh_stats = wzh_st_today_stats();
    var wzh_due = wzh_st_due_count();
    var wzh_learn = wzh_plan ? Math.max(0, wzh_plan.newPerDay - wzh_stats.new) : 0;

    var wzh_learn_el = wzh_doc.getElementById('wzh_home_learn');
    var wzh_review_el = wzh_doc.getElementById('wzh_home_review');
    var wzh_badge_el = wzh_doc.getElementById('wzh_home_badge');
    if (wzh_learn_el) wzh_learn_el.textContent = wzh_learn;
    if (wzh_review_el) wzh_review_el.textContent = wzh_due;
    if (wzh_badge_el) {
      wzh_badge_el.textContent = wzh_due;
      wzh_badge_el.classList.toggle('wzh_st_hidden', !wzh_due);
    }

    // 头像首字母取本地登录用户昵称
    var wzh_avatar_el = wzh_doc.getElementById('wzh_greet_avatar');
    if (wzh_avatar_el) {
      var wzh_user = null;
      try { wzh_user = JSON.parse(wzh_win.localStorage.getItem('wzh_wb_user') || 'null'); } catch (wzh_err) { wzh_user = null; }
      var wzh_name = (wzh_user && (wzh_user.nickname || wzh_user.username)) || 'W';
      wzh_avatar_el.textContent = String(wzh_name).trim().charAt(0).toUpperCase() || 'W';
    }

    var wzh_now = new Date();
    var wzh_date_el = wzh_doc.getElementById('wzh_checkin_date');
    if (wzh_date_el) {
      wzh_date_el.textContent = (wzh_now.getMonth() + 1) + '/' + wzh_now.getDate() + ' ' + wzh_st_weekday_en(wzh_now) + '.';
    }
    wzh_st_paint_checkin();
  }

  /**
   * 功能名称：刷新签到按钮
   * 功能简介：读取 wzh_study_checkin，若今天已签到则显示“已签到”并降低透明度。
   */
  function wzh_st_paint_checkin() {
    var wzh_btn = wzh_doc.getElementById('wzh_checkin');
    if (!wzh_btn) return;
    var wzh_done = false;
    try {
      var wzh_raw = JSON.parse(wzh_win.localStorage.getItem('wzh_study_checkin') || 'null');
      wzh_done = !!(wzh_raw && wzh_raw.date === wzh_st_today());
    } catch (wzh_err) { wzh_done = false; }
    wzh_btn.classList.toggle('wzh_checkin_done', wzh_done);
    var wzh_title = wzh_btn.querySelector('b');
    if (wzh_title) wzh_title.textContent = wzh_done ? '已签到' : '签到';
  }

  /**
   * 功能名称：签到
   * 功能简介：记录当天签到日期；当天重复点击只提示，不重复写入。
   */
  function wzh_st_checkin() {
    var wzh_key = 'wzh_study_checkin';
    var wzh_today = wzh_st_today();
    var wzh_old = null;
    try { wzh_old = JSON.parse(wzh_win.localStorage.getItem(wzh_key) || 'null'); } catch (wzh_err) { wzh_old = null; }
    if (wzh_old && wzh_old.date === wzh_today) {
      wzh_wb_toast('今天已经签到过了', 'info');
      return;
    }
    try {
      wzh_win.localStorage.setItem(wzh_key, JSON.stringify({ date: wzh_today }));
    } catch (wzh_err) {
      console.error('[wzh_study] 签到写入失败', wzh_err);
    }
    wzh_st_paint_checkin();
    wzh_wb_toast('签到成功', 'success');
  }

  /* ---------- 导出 ---------- */
  wzh_win.wzh_st_plan_get = wzh_st_plan_get;
  wzh_win.wzh_st_plan_save = wzh_st_plan_save;
  wzh_win.wzh_st_records_get = wzh_st_records_get;
  wzh_win.wzh_st_days_get = wzh_st_days_get;
  wzh_win.wzh_st_streak = wzh_st_streak;
  wzh_win.wzh_st_today_stats = wzh_st_today_stats;
  wzh_win.wzh_st_due_count = wzh_st_due_count;
  wzh_win.wzh_st_speak = wzh_st_speak;
  wzh_win.wzh_st_speak_sequence = wzh_st_speak_sequence;
  wzh_win.wzh_st_settings_get = wzh_st_settings_get;
  wzh_win.wzh_st_settings_save = wzh_st_settings_save;
  wzh_win.wzh_st_apply_theme = wzh_st_apply_theme;
  wzh_win.wzh_st_load_words = wzh_st_load_words;
  wzh_win.wzh_st_load_books = wzh_st_load_books;
  wzh_win.wzh_st_render_today = wzh_st_render_today;
  wzh_win.wzh_st_render_home = wzh_st_render_home;
  wzh_win.wzh_st_checkin = wzh_st_checkin;
  wzh_win.wzh_st_init_study = wzh_st_init_study;
  wzh_win.wzh_st_init_review = wzh_st_init_review;
  wzh_win.wzh_st_init_test = wzh_st_init_test;
  wzh_win.wzh_st_init_report = wzh_st_init_report;

  // 引擎加载时立即应用本地主题，避免刷新时闪一下浅色
  wzh_st_apply_theme();
})(document, window);
