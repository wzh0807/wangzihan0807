/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：背单词学习引擎
 * 功能简介：实现不背单词式学习闭环——学习计划、卡片学习（发音/例句/词根）、
 *           认识/模糊/不认识三档反馈、间隔重复复习队列、学习打卡统计、
 *           四选一与拼写测验、学习报告渲染。学习计划、记忆记录、每日统计、
 *           设置与偏好全部通过 /api/wb/state 与 /api/wb/study/* 读写 MySQL；
 *           单词内容来自 /api/wb/words/study（静态托管时使用内置演示词表）。
 */
(function (wzh_doc, wzh_win) {
  'use strict';

  // 简化的间隔重复阶梯：0/1/2/4/7/15/30 天
  var wzh_st_INTERVALS = [0, 1, 2, 4, 7, 15, 30];
  var wzh_st_ALL_WORDS = null;
  var wzh_st_ALL_BOOKS = null;
  var wzh_st_state_loaded = false;

  // MySQL 状态快照到达后置位，并顺手应用一次主题
  if (wzh_win.wzh_state_ready && typeof wzh_win.wzh_state_ready.then === 'function') {
    wzh_win.wzh_state_ready.then(function () {
      wzh_st_state_loaded = true;
      wzh_st_apply_theme();
    });
  } else {
    wzh_st_state_loaded = true;
  }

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
   * 功能名称：读取状态快照
   * 功能简介：返回 wzh_wb_common.js 维护的 MySQL 状态缓存（GET /api/wb/state），
   *           学习计划、记忆记录、每日统计、设置与偏好都直接读写这份快照。
   */
  function wzh_st_state() {
    return typeof wzh_win.wzh_state_get === 'function' ? wzh_win.wzh_state_get() : {};
  }

  /**
   * 功能名称：等待状态就绪
   * 功能简介：返回公共脚本的 wzh_state_ready Promise；页面初始化先等它完成，
   *           避免在 MySQL 快照到达前按空数据渲染。
   */
  function wzh_st_ready() {
    var wzh_promise = wzh_win.wzh_state_ready;
    return wzh_promise && typeof wzh_promise.then === 'function' ? wzh_promise : Promise.resolve(wzh_st_state());
  }

  /**
   * 功能名称：是否未登录
   * 功能简介：本地没有 token 或状态加载识别为未登录时返回 true，
   *           学习页据此展示登录引导，而不是把空记录当成真实进度。
   */
  function wzh_st_is_guest() {
    if (typeof wzh_win.wzh_wb_is_login !== 'function' || !wzh_win.wzh_wb_is_login()) return true;
    return typeof wzh_win.wzh_state_is_guest === 'function' ? wzh_win.wzh_state_is_guest() : false;
  }

  /**
   * 功能名称：提交学习数据
   * 功能简介：把学习计划、记录、统计、设置等变更写入 MySQL；
   *           未登录时直接跳过，失败只打印日志并提示，不阻断页面交互。
   */
  function wzh_st_sync(wzh_method, wzh_path, wzh_body) {
    if (wzh_st_is_guest()) return Promise.resolve(null);
    var wzh_request = null;
    if (wzh_method === 'PUT' && typeof wzh_win.wzh_wb_put === 'function') {
      wzh_request = wzh_win.wzh_wb_put(wzh_path, wzh_body || {});
    } else if (typeof wzh_win.wzh_wb_post === 'function') {
      wzh_request = wzh_win.wzh_wb_post(wzh_path, wzh_body || {});
    }
    if (!wzh_request) return Promise.resolve(null);
    return wzh_request.catch(function (wzh_err) {
      console.error('[wzh_study] 写入 MySQL 失败：' + wzh_path, wzh_err);
      wzh_wb_toast('学习数据保存失败：' + (wzh_err.message || '请稍后重试'), 'error');
      return null;
    });
  }

  /**
   * 功能名称：读取学习计划
   * 功能简介：从 MySQL 快照返回 { bookId, newPerDay, reviewLimit }，未设置时返回 null。
   */
  function wzh_st_plan_get() {
    var wzh_plan = wzh_st_state().plan;
    if (!wzh_plan || !wzh_plan.bookId) return null;
    return {
      bookId: String(wzh_plan.bookId),
      newPerDay: Number(wzh_plan.newPerDay) || 20,
      reviewLimit: Number(wzh_plan.reviewLimit) || 60
    };
  }

  /**
   * 功能名称：保存学习计划
   * 功能简介：规范化后写入内存快照并 PUT /study/plan 保存到 MySQL，返回保存后的计划对象。
   */
  function wzh_st_plan_save(wzh_plan) {
    var wzh_safe = {
      bookId: String(wzh_plan.bookId || ''),
      newPerDay: Number(wzh_plan.newPerDay) || 20,
      reviewLimit: Number(wzh_plan.reviewLimit) || 60
    };
    wzh_st_state().plan = wzh_safe;
    wzh_st_sync('PUT', '/study/plan', wzh_safe);
    return wzh_safe;
  }

  /**
   * 功能名称：读取全部学习记录
   * 功能简介：从 MySQL 快照返回 { 单词id: { stage, due, firstAt, lastAt, reviews, lapses } }。
   */
  function wzh_st_records_get() {
    var wzh_records = wzh_st_state().records;
    return wzh_records || {};
  }

  /**
   * 功能名称：记录一次记忆反馈
   * 功能简介：按认识/模糊/不认识更新单词的记忆阶段与下次复习日期，
   *           累加当天的学习统计；先更新快照让界面立即响应，
   *           再分别 POST /study/record 与 /study/day 持久化到 MySQL。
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

    wzh_st_sync('POST', '/study/record', { wordId: wzh_key, record: wzh_records[wzh_key] });
    wzh_st_day_add(wzh_is_new ? 'new' : 'review', wzh_grade === 'known');
    return wzh_records[wzh_key];
  }

  /**
   * 功能名称：读取学习设置
   * 功能简介：从 MySQL 快照返回 { accent, rate, theme, remind, remindTime, newPerDay }，
   *           缺省为美音、0.9 语速、纸质主题、每日提醒开启、每日 20 词。
   */
  function wzh_st_settings_get() {
    var wzh_saved = wzh_st_state().settings || {};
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
   * 功能简介：规范化设置后写入内存快照并 PUT /study/settings 保存到 MySQL，
   *           同时立即应用夜间主题；返回保存后的设置对象。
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
    wzh_st_state().settings = wzh_safe;
    wzh_st_sync('PUT', '/study/settings', wzh_safe);
    wzh_st_apply_theme(wzh_safe);
    return wzh_safe;
  }

  /**
   * 功能名称：应用主题
   * 功能简介：按设置给 body 加/去 wzh_theme_night 类，实现夜间阅读模式；
   *           不传参数时读取 MySQL 快照中的设置。
   */
  function wzh_st_apply_theme(wzh_settings) {
    var wzh_set = wzh_settings || wzh_st_settings_get();
    if (!wzh_doc.body) return;
    wzh_doc.body.classList.toggle('wzh_theme_night', wzh_set.theme === 'night');
  }

  /**
   * 功能名称：读取学习偏好
   * 功能简介：从 MySQL 快照返回自动发音、拼写提示、听音选义题型、拆分助记、
   *           混淆项辨析与复习节奏；缺省为开启自动发音与助记、关闭听音选义。
   */
  function wzh_st_prefs_get() {
    var wzh_saved = wzh_st_state().prefs || {};
    return {
      autoSpeak: wzh_saved.autoSpeak !== false,
      spellHint: wzh_saved.spellHint !== false,
      listenType: wzh_saved.listenType === true,
      splitMnemonic: wzh_saved.splitMnemonic !== false,
      confuse: wzh_saved.confuse !== false,
      reviewLimit: Number(wzh_saved.reviewLimit) || 20
    };
  }

  /**
   * 功能名称：保存学习偏好
   * 功能简介：规范化后写入内存快照并 PUT /study/prefs 保存到 MySQL，返回保存后的偏好对象。
   */
  function wzh_st_prefs_save(wzh_prefs) {
    var wzh_safe = {
      autoSpeak: wzh_prefs.autoSpeak !== false,
      spellHint: wzh_prefs.spellHint !== false,
      listenType: wzh_prefs.listenType === true,
      splitMnemonic: wzh_prefs.splitMnemonic !== false,
      confuse: wzh_prefs.confuse !== false,
      reviewLimit: Number(wzh_prefs.reviewLimit) || 20
    };
    wzh_st_state().prefs = wzh_safe;
    wzh_st_sync('PUT', '/study/prefs', wzh_safe);
    return wzh_safe;
  }

  /**
   * 功能名称：读取每日统计
   * 功能简介：从 MySQL 快照返回 { 'YYYY-MM-DD': { new, review, known, quizTotal, quizRight } }。
   */
  function wzh_st_days_get() {
    var wzh_days = wzh_st_state().days;
    return wzh_days || {};
  }

  /**
   * 功能名称：保存当天统计到 MySQL
   * 功能简介：把今天这一行的绝对计数整体提交到 POST /study/day，
   *           重复提交幂等，不会重复累加。
   */
  function wzh_st_day_flush(wzh_day) {
    var wzh_body = {
      date: wzh_st_today(),
      new: Number(wzh_day.new) || 0,
      review: Number(wzh_day.review) || 0,
      known: Number(wzh_day.known) || 0,
      quizTotal: Number(wzh_day.quizTotal) || 0,
      quizRight: Number(wzh_day.quizRight) || 0
    };
    wzh_st_sync('POST', '/study/day', { day: wzh_body });
  }

  /**
   * 功能名称：累加当天统计
   * 功能简介：new/review 计数加一，认识时 known 加一；没有当天记录时自动初始化，
   *           更新快照后立即同步到 MySQL。
   */
  function wzh_st_day_add(wzh_kind, wzh_known) {
    var wzh_days = wzh_st_days_get();
    var wzh_key = wzh_st_today();
    var wzh_day = wzh_days[wzh_key] || { new: 0, review: 0, known: 0, quizTotal: 0, quizRight: 0 };
    wzh_day[wzh_kind] = (Number(wzh_day[wzh_kind]) || 0) + 1;
    if (wzh_kind !== 'quiz' && wzh_known) wzh_day.known = (Number(wzh_day.known) || 0) + 1;
    wzh_days[wzh_key] = wzh_day;
    wzh_st_day_flush(wzh_day);
  }

  /**
   * 功能名称：写入测验结果
   * 功能简介：把一次测验的题数与答对数累加到当天统计，并同步到 MySQL。
   */
  function wzh_st_day_add_quiz(wzh_total, wzh_right) {
    var wzh_days = wzh_st_days_get();
    var wzh_key = wzh_st_today();
    var wzh_day = wzh_days[wzh_key] || { new: 0, review: 0, known: 0, quizTotal: 0, quizRight: 0 };
    wzh_day.quizTotal = (Number(wzh_day.quizTotal) || 0) + wzh_total;
    wzh_day.quizRight = (Number(wzh_day.quizRight) || 0) + wzh_right;
    wzh_days[wzh_key] = wzh_day;
    wzh_st_day_flush(wzh_day);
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

  /* 接口不可用时使用的内置词表：保证随身听、听写、随手拼仍有内容 */
  var wzh_st_BACKUP_RAW = [
    ['unify', '/ˈjuːnɪfaɪ/', 'v', '统一；使成一体', '统一', 'uni（一）+ -fy（使…）', 'The new leader promised to unify the party.', '新领袖承诺统一全党。'],
    ['bargain', '/ˈbɑːɡən/', 'n', '便宜货；协议；讨价还价', '便宜货', '源自古法语 bargaignier（讨价还价）', 'This coat is a real bargain.', '这件外套真是便宜货。'],
    ['universal', '/ˌjuːnɪˈvɜːsl/', 'adj', '普遍的；通用的；宇宙的', '普遍的', 'uni（一）+ vers（转）+ -al', 'Music is a universal language.', '音乐是通用语言。'],
    ['universe', '/ˈjuːnɪvɜːs/', 'n', '宇宙；万物', '宇宙', 'uni（一）+ vers（转）→ 转为一体的万物', 'The universe is still expanding.', '宇宙仍在膨胀。'],
    ['barrier', '/ˈbæriə(r)/', 'n', '障碍；屏障', '障碍', 'bar（横木）+ -ier', 'Language can be a barrier to communication.', '语言可能成为沟通障碍。'],
    ['domestic', '/dəˈmestɪk/', 'adj', '国内的；家庭的', '国内的', 'dom（家）+ -estic', 'The airline offers domestic flights.', '这家航空公司提供国内航班。'],
    ['event', '/ɪˈvent/', 'n', '事件；活动', '事件', 'e-（出）+ vent（来）', 'The opening event starts at nine.', '开幕活动九点开始。'],
    ['margin', '/ˈmɑːdʒɪn/', 'n', '边缘；利润；页边空白', '边缘', '源自拉丁语 margo（边缘）', 'He won by a narrow margin.', '他以微弱优势获胜。'],
    ['frontier', '/ˈfrʌntɪə(r)/', 'n', '边境；前沿', '边境', 'front（前面）+ -ier', 'They crossed the frontier at dawn.', '他们在黎明越过边境。'],
    ['embassy', '/ˈembəsi/', 'n', '大使馆', '大使馆', '源自拉丁语 ambactus（使者）', 'She works at the British embassy.', '她在英国大使馆工作。'],
    ['bare', '/beə(r)/', 'adj', '赤裸的；光秃的；仅有的', '赤裸的', '源自古英语 bær', 'He walked on the sand with bare feet.', '他赤脚走在沙滩上。'],
    ['embarrassment', '/ɪmˈbærəsmənt/', 'n', '尴尬；难堪', '尴尬', 'embarrass（使窘迫）+ -ment', 'She blushed with embarrassment.', '她尴尬得脸红了。'],
    ['abandon', '/əˈbændən/', 'v', '放弃；抛弃', '放弃', 'a- + bandon（控制）', 'They had to abandon the plan.', '他们不得不放弃计划。'],
    ['absolute', '/ˈæbsəluːt/', 'adj', '绝对的；完全的', '绝对的', 'ab-（离开）+ solu（松开）', 'I have absolute confidence in her.', '我对她有绝对信心。'],
    ['academic', '/ˌækəˈdemɪk/', 'adj', '学术的；学院的', '学术的', 'academy（学院）+ -ic', 'His academic record is excellent.', '他的学术成绩很优秀。'],
    ['access', '/ˈækses/', 'n', '进入；使用权', '使用权', 'ac-（向）+ cess（走）', 'Students have free access to the library.', '学生可以免费使用图书馆。'],
    ['account', '/əˈkaʊnt/', 'n', '账户；描述；解释', '账户', 'ac- + count（计算）', 'I opened a bank account yesterday.', '我昨天开了银行账户。'],
    ['accurate', '/ˈækjərət/', 'adj', '准确的；精确的', '准确的', 'ac- + cur（关心）+ -ate', 'Please give me an accurate answer.', '请给我一个准确的答案。'],
    ['achieve', '/əˈtʃiːv/', 'v', '实现；达到', '实现', 'a- + chief（首领）→ 达到顶点', 'She worked hard to achieve her goal.', '她努力实现目标。'],
    ['adapt', '/əˈdæpt/', 'v', '适应；改编', '适应', 'ad-（向）+ apt（合适）', 'It takes time to adapt to a new city.', '适应新城市需要时间。']
  ];

  /**
   * 功能名称：内置演示单词
   * 功能简介：把紧凑的原始词表展开成接口同款字段，book_id 跟随当前学习计划，
   *           保证学习队列能按词书筛选出内容。
   */
  function wzh_st_backup_words() {
    var wzh_plan = wzh_st_plan_get();
    var wzh_book_id = (wzh_plan && wzh_plan.bookId) ? String(wzh_plan.bookId) : 'cet4';
    return wzh_st_BACKUP_RAW.map(function (wzh_row, wzh_idx) {
      return {
        id: 'backup-' + (wzh_idx + 1),
        word: wzh_row[0],
        phonetic_uk: wzh_row[1],
        phonetic_us: wzh_row[1],
        pos: [wzh_row[2]],
        meaning: wzh_row[3],
        meaning_short: wzh_row[4],
        root: wzh_row[5],
        derivatives: [],
        examples: [{ en: wzh_row[6], cn: wzh_row[7] }],
        frequency: 0,
        difficulty: 2,
        book_id: wzh_book_id,
        book_name: '刘晓艳 英语四级你还在背单词吗'
      };
    });
  }

  /**
   * 功能名称：内置演示词书
   * 功能简介：按学习计划生成一本同名词书，让计划面板与学习页标题有内容可用。
   */
  function wzh_st_backup_books() {
    var wzh_plan = wzh_st_plan_get();
    var wzh_book_id = (wzh_plan && wzh_plan.bookId) ? String(wzh_plan.bookId) : 'cet4';
    return [{
      id: wzh_book_id,
      name: '刘晓艳 英语四级你还在背单词吗',
      description: '四级核心词汇，附音标、例句与词根。',
      total_words: 2637
    }];
  }

  /**
   * 功能名称：加载全部单词
   * 功能简介：请求 /api/wb/words/study 获取完整单词（含音标、例句、词根），
   *           首次加载后缓存在内存；接口失败或返回为空时改用内置演示词表。
   */
  function wzh_st_load_words() {
    if (wzh_st_ALL_WORDS) return Promise.resolve(wzh_st_ALL_WORDS);
    // 先等 MySQL 状态快照到达，保证自定义词书与后续队列使用同一份数据
    return wzh_st_ready().then(function () {
      return wzh_wb_get('/words/study', {});
    }).then(function (wzh_data) {
      var wzh_api_words = Array.isArray(wzh_data) ? wzh_data : ((wzh_data && wzh_data.list) || []);
      // 合并用户自建词书里的单词，让自定义词书也能进入学习队列
      var wzh_custom = typeof wzh_win.wzh_mem_custom_words === 'function' ? wzh_win.wzh_mem_custom_words() : [];
      wzh_st_ALL_WORDS = wzh_api_words.concat(wzh_custom);
      if (!wzh_st_ALL_WORDS.length) wzh_st_ALL_WORDS = wzh_st_backup_words();
      return wzh_st_ALL_WORDS;
    }, function (wzh_err) {
      console.error('[wzh_study] 单词接口不可用，使用内置演示词表', wzh_err);
      wzh_st_ALL_WORDS = wzh_st_backup_words();
      return wzh_st_ALL_WORDS;
    });
  }

  /**
   * 功能名称：加载词书列表
   * 功能简介：请求 /api/wb/books 获取词书，首次加载后缓存；
   *           接口失败或返回为空时改用内置演示词书。
   */
  function wzh_st_load_books() {
    if (wzh_st_ALL_BOOKS) return Promise.resolve(wzh_st_ALL_BOOKS);
    // 先等 MySQL 状态快照到达，保证自定义词书来自数据库而不是空缓存
    return wzh_st_ready().then(function () {
      return wzh_wb_get('/books', {});
    }).then(function (wzh_data) {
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
      wzh_st_ALL_BOOKS = wzh_api_books.length ? wzh_api_books : wzh_st_backup_books();
      return wzh_st_ALL_BOOKS;
    }, function (wzh_err) {
      console.error('[wzh_study] 词书接口不可用，使用内置演示词书', wzh_err);
      wzh_st_ALL_BOOKS = wzh_st_backup_books();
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
   * 功能名称：生成选项文本
   * 功能简介：把单词转成「词性. 简短释义」的选项文本，与答案接口保持同一格式。
   */
  function wzh_st_quiz_text(wzh_word) {
    var wzh_pos = wzh_st_array(wzh_word.pos).map(function (wzh_item) {
      return typeof wzh_item === 'string' ? wzh_item : (wzh_item.pos || wzh_item.name || '');
    }).filter(Boolean);
    var wzh_text = String(wzh_word.meaning_short || wzh_word.meaning || '暂无释义')
      .split(/[；;]/)[0].trim();
    if (!wzh_text) wzh_text = '暂无释义';
    return (wzh_pos.length ? wzh_pos[0] + '. ' : '') + wzh_text;
  }

  /**
   * 功能名称：本地生成四个选项
   * 功能简介：接口不可用时，从本地词表随机取三个其他单词的释义作为干扰项，
   *           与正确释义一起打乱，保证仍有四选一可用。
   */
  function wzh_st_local_quiz(wzh_word) {
    var wzh_correct = wzh_st_quiz_text(wzh_word);
    var wzh_list = wzh_st_ALL_WORDS || [];
    var wzh_pool = wzh_list.filter(function (wzh_item) {
      return String(wzh_item.id) !== String(wzh_word.id);
    });
    var wzh_options = [{ meaning: wzh_correct, correct: true }];
    var wzh_used = {};
    wzh_used[wzh_correct] = true;

    while (wzh_options.length < 4 && wzh_pool.length) {
      var wzh_pick = Math.floor(Math.random() * wzh_pool.length);
      var wzh_candidate = wzh_pool.splice(wzh_pick, 1)[0];
      var wzh_text = wzh_st_quiz_text(wzh_candidate);
      if (!wzh_text || wzh_used[wzh_text]) continue;
      wzh_used[wzh_text] = true;
      wzh_options.push({ meaning: wzh_text, correct: false });
    }

    for (var wzh_i = wzh_options.length - 1; wzh_i > 0; wzh_i -= 1) {
      var wzh_j = Math.floor(Math.random() * (wzh_i + 1));
      var wzh_tmp = wzh_options[wzh_i];
      wzh_options[wzh_i] = wzh_options[wzh_j];
      wzh_options[wzh_j] = wzh_tmp;
    }

    var wzh_keys = ['A', 'B', 'C', 'D'];
    return wzh_options.map(function (wzh_opt, wzh_index) {
      return { key: wzh_keys[wzh_index], meaning: wzh_opt.meaning, correct: wzh_opt.correct };
    });
  }

  /**
   * 功能名称：拉取答案选项
   * 功能简介：调用 /api/wb/words/quiz 取四选一选项；同一单词只请求一次，
   *           失败时使用本地词表兜底，渲染完成后自动重绘当前卡片。
   */
  function wzh_st_load_quiz(wzh_word) {
    var wzh_state = wzh_st_study_state;
    if (!wzh_word || !wzh_word.id) return;
    if (String(wzh_state.wzh_quiz_word_id) === String(wzh_word.id) && wzh_state.wzh_quiz_options.length) return;

    wzh_state.wzh_quiz_word_id = String(wzh_word.id);
    wzh_state.wzh_quiz_options = [];
    wzh_state.wzh_quiz_picked = '';
    wzh_state.wzh_quiz_loading = true;

    /** 功能名称：刷新选项渲染；功能简介：确认仍是当前单词且未揭示时重绘卡片。 */
    function wzh_st_apply_quiz() {
      wzh_state.wzh_quiz_loading = false;
      var wzh_now = wzh_state.wzh_queue[wzh_state.wzh_index];
      if (!wzh_now || String(wzh_now.wzh_word.id) !== String(wzh_word.id) || wzh_state.wzh_revealed) return;
      wzh_st_render_current();
    }

    wzh_wb_get('/words/quiz', { id: wzh_word.id }).then(function (wzh_data) {
      var wzh_options = (wzh_data && wzh_data.options) || [];
      if (wzh_options.length !== 4) throw new Error('选项数量异常');
      wzh_state.wzh_quiz_options = wzh_options;
      wzh_st_apply_quiz();
    }).catch(function (wzh_err) {
      console.error('[wzh_study] 答案选项接口不可用，使用本地词表生成', wzh_err);
      wzh_state.wzh_quiz_options = wzh_st_local_quiz(wzh_word);
      wzh_st_apply_quiz();
    });
  }

  /**
   * 功能名称：渲染四选一选项
   * 功能简介：未揭示时可点击选择；揭示后显示正确项与选错项的对错配色，
   *           并禁用点击，避免重复作答。
   */
  function wzh_st_quiz_html() {
    var wzh_state = wzh_st_study_state;
    if (wzh_state.wzh_quiz_loading) {
      return '<div class="wzh_st_quiz"><div class="wzh_st_quiz_loading">' +
        '<span class="wzh_spinner"></span>正在生成选项…</div></div>';
    }
    var wzh_options = wzh_state.wzh_quiz_options || [];
    if (!wzh_options.length) {
      return '<div class="wzh_st_quiz"><div class="wzh_st_quiz_loading">暂无选项，可直接「看答案」</div></div>';
    }
    var wzh_revealed = wzh_state.wzh_revealed;
    var wzh_picked = wzh_state.wzh_quiz_picked;

    return '<div class="wzh_st_quiz">' + wzh_options.map(function (wzh_opt) {
      var wzh_class = 'wzh_st_option';
      if (wzh_revealed && wzh_opt.correct) wzh_class += ' wzh_st_option_correct';
      if (wzh_revealed && wzh_picked === wzh_opt.key && !wzh_opt.correct) wzh_class += ' wzh_st_option_wrong';
      return '<button class="' + wzh_class + '" type="button" data-wzh-option="' +
        wzh_wb_escape(wzh_opt.key) + '"' + (wzh_revealed ? ' disabled' : '') + '>' +
        '<b>' + wzh_wb_escape(wzh_opt.key) + '</b>' +
        '<span>' + wzh_wb_escape(wzh_opt.meaning) + '</span></button>';
    }).join('') + '</div>';
  }

  /**
   * 功能名称：选择答案
   * 功能简介：记录所选选项并揭示答案，给出对错提示；错误时保留正确项高亮。
   */
  function wzh_st_choose_option(wzh_key) {
    var wzh_state = wzh_st_study_state;
    if (wzh_state.wzh_revealed) return;
    var wzh_option = null;
    wzh_state.wzh_quiz_options.forEach(function (wzh_item) {
      if (wzh_item.key === wzh_key) wzh_option = wzh_item;
    });
    if (!wzh_option) return;

    wzh_state.wzh_quiz_picked = wzh_key;
    wzh_state.wzh_revealed = true;
    wzh_st_render_current();
    wzh_wb_toast(wzh_option.correct ? '回答正确：' + wzh_option.meaning : '回答错误，正确释义已高亮',
      wzh_option.correct ? 'success' : 'error');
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
   * 功能名称：登录引导
   * 功能简介：未登录时在学习页输出提示卡与「去登录」按钮，
   *           redirect 使用当前页面地址，登录后可回到原页面继续学习。
   */
  function wzh_st_render_login(wzh_root) {
    if (!wzh_root) return;
    var wzh_here = typeof wzh_win.wzh_wb_current_page === 'function'
      ? wzh_win.wzh_wb_current_page()
      : 'index.html';
    wzh_root.innerHTML =
      '<section class="wzh_st_finish">' +
      '<div class="wzh_st_finish_mark">锁</div>' +
      '<div class="wzh_st_finish_title">请先登录</div>' +
      '<div class="wzh_st_finish_sub">学习计划与记忆记录保存在 MySQL，登录后可跨设备同步。</div>' +
      '<a class="wzh_btn wzh_btn_primary wzh_btn_block" href="login.html?redirect=' +
      encodeURIComponent(wzh_here) + '" style="margin-top:18px">去登录</a>' +
      '<a class="wzh_btn wzh_btn_ghost wzh_btn_block" href="index.html" style="margin-top:10px">回首页</a>' +
      '</section>';
  }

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
    wzh_mode: 'study',
    wzh_spell_open: false,
    wzh_undo: null,
    wzh_quiz_word_id: '',
    wzh_quiz_options: [],
    wzh_quiz_picked: '',
    wzh_quiz_loading: false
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
      '<div class="wzh_st_nav">' +
      '<a class="wzh_st_close wzh_st_back" href="index.html" aria-label="返回上一页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7"/></svg></a>' +
      '<a class="wzh_st_close wzh_st_home" href="index.html" aria-label="返回首页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.5V20h11V9.5"/></svg></a>' +
      '</div>' +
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
    // 首次进入时等待 MySQL 快照到达，避免把「未设置计划」误判成空计划
    if (!wzh_st_state_loaded) {
      wzh_st_ready().then(function () {
        wzh_st_state_loaded = true;
        wzh_st_start_study();
      });
      return;
    }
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
        wzh_spell_open: false,
        wzh_undo: null,
        wzh_plan: wzh_plan,
        wzh_book: wzh_book,
        wzh_started_at: Date.now(),
        wzh_quiz_word_id: '',
        wzh_quiz_options: [],
        wzh_quiz_picked: '',
        wzh_quiz_loading: false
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
      '<div class="wzh_st_nav">' +
      '<a class="wzh_st_close wzh_st_back" href="index.html" aria-label="返回上一页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7"/></svg></a>' +
      '<a class="wzh_st_close wzh_st_home" href="index.html" aria-label="返回首页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.5V20h11V9.5"/></svg></a>' +
      '</div>' +
      '<span class="wzh_st_counter" id="wzh_st_counter">0/' + wzh_state.wzh_queue.length + '</span>' +
      '<div class="wzh_st_toolbar">' +
      '<button class="wzh_st_tool" id="wzh_st_undo" type="button" aria-label="撤销">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M5 9.6h8.7a5.2 5.2 0 0 1 0 10.4H9.4"/><path d="M8.8 5.4 4.6 9.6l4.2 4.2"/></svg></button>' +
      '<button class="wzh_st_tool" id="wzh_st_fav" type="button" aria-label="收藏">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="m12 4.4 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 10l5.4-.8L12 4.4Z"/></svg></button>' +
      '<button class="wzh_st_tool wzh_st_tool_text" id="wzh_st_abc" type="button" aria-label="拼写练习">abc</button>' +
      '<button class="wzh_st_tool wzh_st_tool_text" id="wzh_st_spell" type="button" aria-label="拼写提示">拼</button>' +
      '<button class="wzh_st_tool wzh_st_tool_text" id="wzh_st_plan_edit" type="button" aria-label="更多">⋯</button>' +
      '</div>' +
      '</div>' +
      '<section class="wzh_st_card" id="wzh_st_card"></section>' +
      '<div id="wzh_st_actions"></div>';

    wzh_doc.getElementById('wzh_st_plan_edit').addEventListener('click', function () {
      wzh_st_load_books().then(function (wzh_books) {
        wzh_st_render_plan(wzh_books, wzh_st_plan_get());
      });
    });
    wzh_doc.getElementById('wzh_st_undo').addEventListener('click', wzh_st_undo);
    wzh_doc.getElementById('wzh_st_fav').addEventListener('click', wzh_st_toggle_favorite);
    wzh_doc.getElementById('wzh_st_abc').addEventListener('click', wzh_st_toggle_spell);
    wzh_doc.getElementById('wzh_st_spell').addEventListener('click', wzh_st_show_spell_hint);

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
    if (wzh_counter) wzh_counter.textContent = wzh_state.wzh_index + '/' + wzh_state.wzh_queue.length;

    wzh_card.innerHTML =
      wzh_st_card_html(wzh_word) +
      '<div class="wzh_st_recall_hint">' +
      (wzh_state.wzh_revealed ? '对照正确释义，选择记忆档位' : '从四个释义中选出正确的一项，或点「看答案」') +
      '</div>' +
      wzh_st_quiz_html() +
      '<div class="wzh_st_reveal_area' + (wzh_state.wzh_revealed ? ' wzh_st_reveal_anim' : '') +
      '" id="wzh_st_reveal">' +
      (wzh_state.wzh_revealed ? wzh_st_meanings_html(wzh_word) + wzh_st_detail_html(wzh_word) : '') + '</div>';

    if (!wzh_state.wzh_revealed) {
      wzh_actions.innerHTML =
        (wzh_state.wzh_spell_open ? wzh_st_spell_box_html() : '') +
        '<button class="wzh_st_answer_btn" id="wzh_st_reveal_btn" type="button">看答案' +
        '<span class="wzh_st_answer_line"></span></button>';
      var wzh_reveal_btn = wzh_st_by_id('wzh_st_reveal_btn');
      if (wzh_reveal_btn) {
        wzh_reveal_btn.addEventListener('click', function () {
          wzh_st_study_state.wzh_revealed = true;
          wzh_st_render_current();
        });
      }
      wzh_st_bind_spell_box();
    } else {
      wzh_actions.innerHTML =
        '<div class="wzh_st_grades">' +
        '<button class="wzh_st_grade wzh_st_grade_forgot" type="button" data-wzh-grade="forgot">不认识<small>上滑/下滑</small></button>' +
        '<button class="wzh_st_grade wzh_st_grade_fuzzy" type="button" data-wzh-grade="fuzzy">模糊<small>明天再练</small></button>' +
        '<button class="wzh_st_grade wzh_st_grade_known" type="button" data-wzh-grade="known">认识<small>按间隔复习</small></button>' +
        '</div>' +
        '<div class="wzh_st_hint">上滑或右滑 = 认识 · 下滑或左滑 = 不认识</div>';
    }

    // 未揭示时拉取该词的四选一选项（接口失败时用本地词表兜底）
    if (!wzh_state.wzh_revealed) {
      wzh_st_load_quiz(wzh_word);
    }

    // 自动朗读一次单词，帮助建立听觉记忆；可在学习偏好中关闭
    if (!wzh_state.wzh_spoken && wzh_st_prefs_get().autoSpeak) {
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

    // 四选一选项：只在未揭示时可点，选中后立即判对错并揭示答案
    var wzh_option_btn = wzh_event.target.closest('[data-wzh-option]');
    if (wzh_option_btn) {
      wzh_st_choose_option(wzh_option_btn.getAttribute('data-wzh-option'));
      return;
    }

    var wzh_grade_btn = wzh_event.target.closest('[data-wzh-grade]');
    if (wzh_grade_btn) {
      wzh_st_grade_current(wzh_grade_btn.getAttribute('data-wzh-grade'));
      return;
    }
  }

  /**
   * 功能名称：拼写练习框
   * 功能简介：返回输入框与“检查”按钮的 HTML，供顶栏 abc 按钮展开使用。
   */
  function wzh_st_spell_box_html() {
    return '<div class="wzh_st_spell_box">' +
      '<input class="wzh_st_spell_input" id="wzh_st_spell_input" type="text" autocomplete="off" ' +
      'autocapitalize="off" spellcheck="false" placeholder="拼写这个单词">' +
      '<button class="wzh_st_spell_check" id="wzh_st_spell_check" type="button">检查</button>' +
      '</div>';
  }

  /**
   * 功能名称：绑定拼写练习
   * 功能简介：为输入框绑定回车与按钮检查事件，并自动聚焦。
   */
  function wzh_st_bind_spell_box() {
    var wzh_input = wzh_st_by_id('wzh_st_spell_input');
    var wzh_btn = wzh_st_by_id('wzh_st_spell_check');
    if (!wzh_input || !wzh_btn) return;
    wzh_btn.addEventListener('click', wzh_st_check_spelling);
    wzh_input.addEventListener('keydown', function (wzh_event) {
      if (wzh_event.key === 'Enter') {
        wzh_event.preventDefault();
        wzh_st_check_spelling();
      }
    });
    wzh_input.focus();
  }

  /**
   * 功能名称：检查拼写
   * 功能简介：忽略大小写比较输入与当前单词，正确时清空输入，错误时提示正确拼写。
   */
  function wzh_st_check_spelling() {
    var wzh_state = wzh_st_study_state;
    var wzh_item = wzh_state.wzh_queue[wzh_state.wzh_index];
    var wzh_input = wzh_st_by_id('wzh_st_spell_input');
    if (!wzh_item || !wzh_input) return;
    var wzh_value = String(wzh_input.value || '').trim();
    if (!wzh_value) {
      wzh_wb_toast('先输入拼写再检查', 'info');
      return;
    }
    var wzh_answer = String(wzh_item.wzh_word.word || '');
    if (wzh_value.toLowerCase() === wzh_answer.toLowerCase()) {
      wzh_wb_toast('拼写正确', 'success');
      wzh_input.value = '';
    } else {
      wzh_wb_toast('拼写有误，正确拼写是 ' + wzh_answer, 'error');
    }
  }

  /**
   * 功能名称：切换拼写练习
   * 功能简介：展开或收起拼写输入框，并重新渲染卡片使输入框出现位置一致。
   */
  function wzh_st_toggle_spell() {
    var wzh_state = wzh_st_study_state;
    if (wzh_state.wzh_revealed) {
      wzh_wb_toast('先回到未揭示状态再拼写', 'info');
      return;
    }
    wzh_state.wzh_spell_open = !wzh_state.wzh_spell_open;
    wzh_st_render_current();
  }

  /**
   * 功能名称：拼写提示
   * 功能简介：用首字母加下划线展示单词长度，帮助回忆拼写。
   */
  function wzh_st_show_spell_hint() {
    var wzh_state = wzh_st_study_state;
    var wzh_item = wzh_state.wzh_queue[wzh_state.wzh_index];
    if (!wzh_item) return;
    var wzh_word = String(wzh_item.wzh_word.word || '');
    var wzh_mask = wzh_word.split('').map(function (wzh_char, wzh_index) {
      return wzh_index === 0 ? wzh_char : '_';
    }).join(' ');
    wzh_wb_toast(wzh_word.length + ' 个字母：' + wzh_mask, 'info');
  }

  /**
   * 功能名称：收藏当前单词
   * 功能简介：调用 /favorites/toggle 切换收藏状态，点亮顶栏星标并给出提示。
   */
  function wzh_st_toggle_favorite() {
    var wzh_state = wzh_st_study_state;
    var wzh_item = wzh_state.wzh_queue[wzh_state.wzh_index];
    if (!wzh_item) return;
    if (typeof wzh_win.wzh_wb_is_login === 'function' && !wzh_win.wzh_wb_is_login()) {
      wzh_wb_toast('请先登录后再收藏单词', 'info');
      return;
    }
    wzh_win.wzh_wb_post('/favorites/toggle', { word_id: wzh_item.wzh_word.id }).then(function (wzh_data) {
      var wzh_on = !!(wzh_data && wzh_data.favorited);
      var wzh_btn = wzh_st_by_id('wzh_st_fav');
      if (wzh_btn) wzh_btn.classList.toggle('wzh_st_tool_on', wzh_on);
      wzh_wb_toast(wzh_on ? '已加入收藏' : '已取消收藏', 'success');
    }).catch(function (wzh_err) {
      console.error('[wzh_study] 收藏失败', wzh_err);
      wzh_wb_toast('收藏失败，请稍后重试', 'error');
    });
  }

  /**
   * 功能名称：撤销上一次反馈
   * 功能简介：恢复上一词的记忆记录与当天统计快照，回到该词重新作答；
   *           没有可撤销的操作时给出提示。
   */
  function wzh_st_undo() {
    var wzh_state = wzh_st_study_state;
    var wzh_snap = wzh_state.wzh_undo;
    if (!wzh_snap) {
      wzh_wb_toast('没有可以撤销的操作', 'info');
      return;
    }
    var wzh_records = wzh_st_records_get();
    if (wzh_snap.wzh_prev) wzh_records[wzh_snap.wzh_key] = wzh_snap.wzh_prev;
    else delete wzh_records[wzh_snap.wzh_key];

    // 撤销同样要写回 MySQL：有旧记录则整行覆盖，没有则删除该行
    if (wzh_snap.wzh_prev) {
      wzh_st_sync('POST', '/study/record', { wordId: wzh_snap.wzh_key, record: wzh_snap.wzh_prev });
    } else if (typeof wzh_win.wzh_wb_del === 'function' && !wzh_st_is_guest()) {
      wzh_win.wzh_wb_del('/study/record/' + encodeURIComponent(wzh_snap.wzh_key)).catch(function (wzh_err) {
        console.error('[wzh_study] 撤销记录失败', wzh_err);
      });
    }
    var wzh_days = wzh_st_days_get();
    wzh_days[wzh_st_today()] = wzh_snap.wzh_days[wzh_st_today()] || { new: 0, review: 0, known: 0, quizTotal: 0, quizRight: 0 };
    wzh_st_day_flush(wzh_days[wzh_st_today()]);

    wzh_state.wzh_index = wzh_snap.wzh_index;
    wzh_state.wzh_done_new = wzh_snap.wzh_done_new;
    wzh_state.wzh_done_review = wzh_snap.wzh_done_review;
    wzh_state.wzh_queue = wzh_state.wzh_queue.slice(0, wzh_snap.wzh_queue_len);
    wzh_state.wzh_revealed = false;
    wzh_state.wzh_spoken = false;
    wzh_state.wzh_undo = null;

    wzh_st_render_study_shell();
    wzh_st_render_current();
    wzh_wb_toast('已撤销上一次操作', 'success');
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

    // 记录反馈前的快照，供顶栏撤销按钮恢复
    var wzh_key = String(wzh_item.wzh_word.id);
    var wzh_before = wzh_st_records_get();
    wzh_state.wzh_undo = {
      wzh_index: wzh_state.wzh_index,
      wzh_key: wzh_key,
      wzh_prev: wzh_before[wzh_key] || null,
      wzh_days: wzh_st_days_get(),
      wzh_done_new: wzh_state.wzh_done_new,
      wzh_done_review: wzh_state.wzh_done_review,
      wzh_queue_len: wzh_state.wzh_queue.length
    };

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
    wzh_state.wzh_spell_open = false;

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
      '<div class="wzh_st_nav">' +
      '<a class="wzh_st_close wzh_st_back" href="index.html" aria-label="返回上一页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7"/></svg></a>' +
      '<a class="wzh_st_close wzh_st_home" href="index.html" aria-label="返回首页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.5V20h11V9.5"/></svg></a>' +
      '</div>' +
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
    if (wzh_st_is_guest()) {
      wzh_st_render_login(wzh_st_by_id('wzh_st_root'));
      return;
    }
    wzh_st_start_study();
  }

  /* ---------- 复习页 ---------- */

  /**
   * 功能名称：复习页初始化
   * 功能简介：读取计划与全部单词，只把到期单词加入队列；没有到期词时显示空状态。
   */
  function wzh_st_init_review() {
    var wzh_root = wzh_st_by_id('wzh_st_root');
    if (wzh_st_is_guest()) {
      wzh_st_render_login(wzh_root);
      return;
    }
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
          '<div class="wzh_st_nav">' +
      '<a class="wzh_st_close wzh_st_back" href="index.html" aria-label="返回上一页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7"/></svg></a>' +
      '<a class="wzh_st_close wzh_st_home" href="index.html" aria-label="返回首页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.5V20h11V9.5"/></svg></a>' +
      '</div>' +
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
        wzh_book: null,
        wzh_quiz_word_id: '',
        wzh_quiz_options: [],
        wzh_quiz_picked: '',
        wzh_quiz_loading: false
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
    // 听音选义题型由学习偏好控制，关闭时只出四种基础题型
    var wzh_types = ['en2cn', 'cn2en', 'spell', 'listen'];
    if (wzh_st_prefs_get().listenType) wzh_types.push('listen2cn');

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
    if (wzh_st_is_guest()) {
      wzh_st_render_login(wzh_root);
      return;
    }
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
      '<div class="wzh_st_nav">' +
      '<a class="wzh_st_close wzh_st_back" href="index.html" aria-label="返回上一页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7"/></svg></a>' +
      '<a class="wzh_st_close wzh_st_home" href="index.html" aria-label="返回首页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.5V20h11V9.5"/></svg></a>' +
      '</div>' +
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
      '<div class="wzh_st_nav">' +
      '<a class="wzh_st_close wzh_st_back" href="index.html" aria-label="返回上一页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7"/></svg></a>' +
      '<a class="wzh_st_close wzh_st_home" href="index.html" aria-label="返回首页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.5V20h11V9.5"/></svg></a>' +
      '</div>' +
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
    if (wzh_st_is_guest()) {
      wzh_st_render_login(wzh_root);
      return;
    }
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
        '<div class="wzh_st_nav">' +
      '<a class="wzh_st_close wzh_st_back" href="index.html" aria-label="返回上一页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7"/></svg></a>' +
      '<a class="wzh_st_close wzh_st_home" href="index.html" aria-label="返回首页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.5V20h11V9.5"/></svg></a>' +
      '</div>' +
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
  function wzh_st_paint_today(wzh_id) {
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

  /**
   * 功能名称：渲染首页今日任务卡
   * 功能简介：先按当前快照渲染一次，待 MySQL 状态到达后再刷新一次，
   *           保证首页进度、待复习数与连续打卡与数据库一致。
   */
  function wzh_st_render_today(wzh_id) {
    wzh_st_paint_today(wzh_id);
    if (wzh_win.wzh_state_ready && typeof wzh_win.wzh_state_ready.then === 'function') {
      wzh_win.wzh_state_ready.then(function () {
        wzh_st_paint_today(wzh_id);
      });
    }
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
  function wzh_st_paint_home() {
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

    // 头像首字母取登录用户昵称（用户信息由登录接口返回并缓存在本地）
    var wzh_avatar_el = wzh_doc.getElementById('wzh_greet_avatar');
    if (wzh_avatar_el) {
      var wzh_user = typeof wzh_win.wzh_wb_user_get === 'function' ? wzh_win.wzh_wb_user_get() : null;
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
   * 功能名称：渲染首页沉浸区
   * 功能简介：先按当前快照渲染一次，待 MySQL 状态到达后再刷新一次，
   *           让 Learn / Review 数量与真实学习记录一致。
   */
  function wzh_st_render_home() {
    wzh_st_paint_home();
    if (wzh_win.wzh_state_ready && typeof wzh_win.wzh_state_ready.then === 'function') {
      wzh_win.wzh_state_ready.then(function () {
        wzh_st_paint_home();
      });
    }
  }

  /**
   * 功能名称：刷新签到按钮
   * 功能简介：读取 MySQL 快照中的打卡日期数组，若今天已签到则显示“已签到”并降低透明度。
   */
  function wzh_st_paint_checkin() {
    var wzh_btn = wzh_doc.getElementById('wzh_checkin');
    if (!wzh_btn) return;
    var wzh_checkins = wzh_st_state().checkins || [];
    var wzh_done = wzh_checkins.indexOf(wzh_st_today()) !== -1;
    wzh_btn.classList.toggle('wzh_checkin_done', wzh_done);
    var wzh_title = wzh_btn.querySelector('b');
    if (wzh_title) wzh_title.textContent = wzh_done ? '已签到' : '签到';
  }

  /**
   * 功能名称：签到
   * 功能简介：把今天加入 MySQL 快照的打卡数组并 POST /checkin 写入数据库；
   *           当天重复点击只提示，不重复写入。
   */
  function wzh_st_checkin() {
    var wzh_today = wzh_st_today();
    var wzh_checkins = wzh_st_state().checkins || [];

    if (wzh_checkins.indexOf(wzh_today) !== -1) {
      wzh_wb_toast('今天已经签到过了', 'info');
      return;
    }
    if (wzh_st_is_guest()) {
      wzh_wb_toast('请先登录后再签到', 'info');
      if (typeof wzh_win.wzh_wb_go_login === 'function') wzh_win.wzh_wb_go_login();
      return;
    }

    wzh_checkins.push(wzh_today);
    wzh_st_state().checkins = wzh_checkins;
    wzh_st_sync('POST', '/checkin', { day: wzh_today }).then(function (wzh_data) {
      if (wzh_data && Array.isArray(wzh_data.checkins)) wzh_st_state().checkins = wzh_data.checkins;
      wzh_st_paint_checkin();
    });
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
  wzh_win.wzh_st_prefs_get = wzh_st_prefs_get;
  wzh_win.wzh_st_prefs_save = wzh_st_prefs_save;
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
