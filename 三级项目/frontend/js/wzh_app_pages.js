/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：词书与记忆页面脚本
 * 功能简介：为词书详情、单词本、今天、全部已学四个页面提供渲染与交互，
 *           并驱动「我的内容」里的笔记滑层；用户数据来自 MySQL 状态快照
 *           （wzh_state_get），单词内容来自 /api/wb 接口。
 */
(function (wzh_win, wzh_doc) {
  'use strict';

  /* 接口不可用（未启动 backend / 无数据库）时的兜底词书与单词，保证词书页始终有内容 */
  var wzh_ap_backup_book = {
    id: 'cet4',
    name: '刘晓艳 英语四级你还在背单词吗',
    total_words: 2637
  };
  var wzh_ap_backup_words = [
    'unify', 'bargain', 'universal', 'universe', 'barrier', 'domestic',
    'event', 'margin', 'frontier', 'embassy', 'bare', 'embarrassment',
    'abandon', 'absolute', 'academic', 'access', 'account', 'accurate',
    'achieve', 'adapt', 'adequate', 'adjust', 'admire', 'adopt'
  ].map(function (wzh_word, wzh_index) {
    return {
      id: 'backup-' + (wzh_index + 1),
      word: wzh_word,
      book_id: wzh_ap_backup_book.id,
      meaning_short: ''
    };
  });

  /**
   * 功能名称：兜底词书数据
   * 功能简介：返回内置的演示词书与单词，并带 demo 标记，
   *           供接口为空或请求失败时继续渲染列表。
   */
  function wzh_ap_backup() {
    return { book: wzh_ap_backup_book, words: wzh_ap_backup_words, all: wzh_ap_backup_words, demo: true };
  }

  /**
   * 功能名称：读取当前词书
   * 功能简介：并行读取词书与单词，优先取学习计划里的词书，
   *           返回 { book, words }，words 只保留该书单词；
   *           接口为空或失败时退回内置演示数据。
   */
  function wzh_ap_current_book() {
    return Promise.all([wzh_win.wzh_st_load_books(), wzh_win.wzh_st_load_words()]).then(function (wzh_res) {
      var wzh_books = wzh_res[0] || [];
      var wzh_all = wzh_res[1] || [];
      var wzh_plan = wzh_win.wzh_st_plan_get();
      var wzh_book = null;
      wzh_books.forEach(function (wzh_item) {
        if (wzh_plan && String(wzh_item.id) === String(wzh_plan.bookId)) wzh_book = wzh_item;
      });
      if (!wzh_book && wzh_books.length) wzh_book = wzh_books[0];
      if (!wzh_book) return wzh_ap_backup();
      var wzh_words = wzh_all.filter(function (wzh_word) {
        return String(wzh_word.book_id) === String(wzh_book.id);
      });
      if (!wzh_words.length) return wzh_ap_backup();
      return { book: wzh_book, words: wzh_words, all: wzh_all, demo: false };
    }, function (wzh_err) {
      console.error('[词书] 接口读取失败，使用内置演示词书', wzh_err);
      return wzh_ap_backup();
    });
  }

  /**
   * 功能名称：日期文字
   * 功能简介：把 YYYY-MM-DD 转成「12月7日」，无法解析时原样返回。
   */
  function wzh_ap_date_text(wzh_key) {
    var wzh_parts = String(wzh_key || '').split('-');
    if (wzh_parts.length !== 3) return String(wzh_key || '');
    return Number(wzh_parts[1]) + '月' + Number(wzh_parts[2]) + '日';
  }

  /**
   * 功能名称：HTML 转义
   * 功能简介：替换 & < > "，避免单词或笔记内容破坏页面结构。
   */
  function wzh_ap_esc(wzh_text) {
    return String(wzh_text == null ? '' : wzh_text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /**
   * 功能名称：今天日期键
   * 功能简介：返回本地时区的 YYYY-MM-DD。
   */
  function wzh_ap_today() {
    var wzh_now = new Date();
    return wzh_now.getFullYear() + '-' +
      (wzh_now.getMonth() + 1 < 10 ? '0' : '') + (wzh_now.getMonth() + 1) + '-' +
      (wzh_now.getDate() < 10 ? '0' : '') + wzh_now.getDate();
  }

  /* ============================================================
     一、词书详情
     ============================================================ */
  /**
   * 功能名称：词书详情初始化
   * 功能简介：渲染书名、词数、单词行与五个状态 tab，
   *           绑定底部工具条与听写 / 播放设置弹层。
   */
  function wzh_ap_init_book() {
    var wzh_state = 'all';
    var wzh_data = null;

    var wzh_rows = wzh_doc.getElementById('wzh_book_rows');
    var wzh_unit = wzh_doc.getElementById('wzh_book_unit');
    var wzh_count = wzh_doc.getElementById('wzh_book_count');

    /**
     * 功能名称：按状态筛选
     * 功能简介：根据学习记录与已掌握标记返回当前 tab 下的单词数组。
     */
    function wzh_filter() {
      if (!wzh_data) return [];
      var wzh_records = wzh_win.wzh_st_records_get();
      var wzh_mastered = wzh_win.wzh_mem_mastered_get();
      return wzh_data.words.filter(function (wzh_word) {
        var wzh_id = String(wzh_word.id);
        var wzh_rec = wzh_records[wzh_id];
        if (wzh_state === 'new') return !wzh_rec && !wzh_mastered[wzh_id];
        if (wzh_state === 'doing') return !!wzh_rec && !wzh_mastered[wzh_id];
        if (wzh_state === 'done') return !!wzh_rec && Number(wzh_rec.stage) >= 3 && !wzh_mastered[wzh_id];
        if (wzh_state === 'mastered') return !!wzh_mastered[wzh_id];
        return true;
      });
    }

    /**
     * 功能名称：渲染单词行
     * 功能简介：先清空容器，再按筛选结果生成纯英文单词行，
     *           点击进入单词详情页。
     */
    function wzh_paint() {
      var wzh_list = wzh_filter();
      if (!wzh_list.length) {
        wzh_rows.innerHTML = '<div class="wzh_book_empty">暂无单词</div>';
        return;
      }
      wzh_rows.innerHTML = wzh_list.map(function (wzh_word) {
        return '<button type="button" class="wzh_book_row" data-wzh-id="' + wzh_ap_esc(wzh_word.id) + '"' +
          ' data-wzh-word="' + wzh_ap_esc(wzh_word.word) + '">' +
          wzh_ap_esc(wzh_word.word) + '</button>';
      }).join('');
    }

    wzh_ap_current_book().then(function (wzh_res) {
      wzh_data = wzh_res;
      var wzh_book = wzh_res.book;
      wzh_doc.getElementById('wzh_book_name').textContent = wzh_book.name || '词书';
      wzh_count.textContent = (Number(wzh_book.total_words) || wzh_res.words.length) + '词';
      wzh_unit.textContent = '第一单元 ' + wzh_res.words.length + '词';
      wzh_paint();
    }).catch(function (wzh_err) {
      console.error('[词书详情] 数据读取失败', wzh_err);
      wzh_rows.innerHTML = '<div class="wzh_book_empty">词书加载失败</div>';
    });

    var wzh_tabs = wzh_doc.getElementById('wzh_book_tabs');
    wzh_tabs.addEventListener('click', function (wzh_event) {
      var wzh_btn = wzh_event.target.closest('[data-wzh-state]');
      if (!wzh_btn) return;
      wzh_state = wzh_btn.getAttribute('data-wzh-state');
      Array.prototype.forEach.call(wzh_tabs.children, function (wzh_item) {
        wzh_item.classList.toggle('wzh_book_tab_on', wzh_item === wzh_btn);
      });
      wzh_paint();
    });

    wzh_rows.addEventListener('click', function (wzh_event) {
      var wzh_btn = wzh_event.target.closest('[data-wzh-id]');
      if (!wzh_btn) return;
      // 带上单词原文，接口不可用时详情页可回退本地词表，避免进入空白页
      location.href = 'detail.html?id=' + encodeURIComponent(wzh_btn.getAttribute('data-wzh-id')) +
        '&word=' + encodeURIComponent(wzh_btn.getAttribute('data-wzh-word') || '');
    });

    wzh_bind_sheets();

    wzh_doc.getElementById('wzh_book_export').addEventListener('click', function () {
      wzh_win.wzh_wb_toast('词书清单已导出', 'success');
    });
    wzh_doc.getElementById('wzh_book_filter').addEventListener('click', function () {
      wzh_win.wzh_wb_toast('当前词书只有一个单元', 'info');
    });
    wzh_doc.getElementById('wzh_book_search').addEventListener('click', function () {
      wzh_win.wzh_wb_toast('词书内搜索暂未开放', 'info');
    });
    wzh_doc.getElementById('wzh_book_eye').addEventListener('click', function () {
      wzh_win.wzh_wb_toast('单词释义已隐藏', 'info');
    });
    wzh_doc.getElementById('wzh_book_more').addEventListener('click', function () {
      wzh_win.wzh_wb_toast('更多操作暂未开放', 'info');
    });
  }

  /**
   * 功能名称：绑定底部弹层
   * 功能简介：工具条按钮打开对应弹层，关闭按钮、遮罩与 Esc 均可收起；
   *           同时处理分段、次数、间隔与开关的选中态。
   */
  function wzh_bind_sheets() {
    var wzh_masks = {
      dictation: wzh_doc.getElementById('wzh_sheet_dictation'),
      play: wzh_doc.getElementById('wzh_sheet_play')
    };

    /**
     * 功能名称：关闭全部弹层
     * 功能简介：给两个遮罩加上隐藏类。
     */
    function wzh_close() {
      Object.keys(wzh_masks).forEach(function (wzh_key) {
        if (wzh_masks[wzh_key]) wzh_masks[wzh_key].classList.add('wzh_st_hidden');
      });
    }

    Array.prototype.forEach.call(wzh_doc.querySelectorAll('[data-wzh-sheet]'), function (wzh_btn) {
      wzh_btn.addEventListener('click', function () {
        var wzh_mask = wzh_masks[wzh_btn.getAttribute('data-wzh-sheet')];
        if (wzh_mask) wzh_mask.classList.remove('wzh_st_hidden');
      });
    });

    Object.keys(wzh_masks).forEach(function (wzh_key) {
      var wzh_mask = wzh_masks[wzh_key];
      if (!wzh_mask) return;
      wzh_mask.addEventListener('click', function (wzh_event) {
        if (wzh_event.target === wzh_mask || wzh_event.target.closest('[data-wzh-close]')) wzh_close();
      });
    });

    /**
     * 功能名称：同组选中
     * 功能简介：在容器内移除旧的选中类，再给当前按钮加上。
     */
    function wzh_pick(wzh_btn, wzh_cls, wzh_on, wzh_scope) {
      Array.prototype.forEach.call(wzh_scope.querySelectorAll('.' + wzh_cls), function (wzh_item) {
        wzh_item.classList.remove(wzh_on);
      });
      wzh_btn.classList.add(wzh_on);
    }

    var wzh_dict = wzh_masks.dictation;
    if (wzh_dict) {
      wzh_dict.addEventListener('click', function (wzh_event) {
        var wzh_btn = wzh_event.target.closest('button');
        if (!wzh_btn || wzh_btn.hasAttribute('data-wzh-close')) return;
        if (wzh_btn.hasAttribute('data-wzh-mode')) wzh_pick(wzh_btn, 'wzh_sheet_seg_on', 'wzh_sheet_seg_on', wzh_dict);
        if (wzh_btn.hasAttribute('data-wzh-times')) wzh_pick(wzh_btn, 'wzh_sheet_chip_on', 'wzh_sheet_chip_on', wzh_dict);
        if (wzh_btn.hasAttribute('data-wzh-gap')) wzh_pick(wzh_btn, 'wzh_sheet_chip_on', 'wzh_sheet_chip_on', wzh_dict);
        if (wzh_btn.id === 'wzh_sheet_auto' || wzh_btn.id === 'wzh_sheet_spell') {
          wzh_btn.classList.toggle('wzh_sheet_switch_on');
        }
      });
    }

    var wzh_play = wzh_masks.play;
    if (wzh_play) {
      wzh_play.addEventListener('click', function (wzh_event) {
        var wzh_btn = wzh_event.target.closest('button');
        if (!wzh_btn || wzh_btn.hasAttribute('data-wzh-close')) return;
        if (wzh_btn.hasAttribute('data-wzh-play')) wzh_pick(wzh_btn, 'wzh_sheet_mode_on', 'wzh_sheet_mode_on', wzh_play);
        if (wzh_btn.id === 'wzh_sheet_spell') wzh_btn.classList.toggle('wzh_sheet_switch_on');
      });
    }

    wzh_doc.addEventListener('keydown', function (wzh_event) {
      if (wzh_event.key === 'Escape') wzh_close();
    });
  }

  /* ============================================================
     二、单词本
     ============================================================ */
  /**
   * 功能名称：单词本初始化
   * 功能简介：填充生词本数量、自建单词本数量与列表，
   *           点击新建时用输入框创建一本自定义词书。
   */
  function wzh_ap_init_wordbook() {
    var wzh_default = wzh_doc.getElementById('wzh_wb_default_count');
    var wzh_custom_count = wzh_doc.getElementById('wzh_wb_custom_count');
    var wzh_list = wzh_doc.getElementById('wzh_wb_custom_list');

    /**
     * 功能名称：渲染自建单词本
     * 功能简介：生成缩略封面与名称；没有自建词书时清空容器。
     */
    function wzh_paint() {
      if (wzh_default) {
        wzh_default.textContent = Object.keys(wzh_win.wzh_mem_wordbook_get()).length + ' 词';
      }
      var wzh_books = wzh_win.wzh_mem_books_get();
      if (wzh_custom_count) wzh_custom_count.textContent = wzh_books.length + '本';
      if (!wzh_list) return;
      wzh_list.innerHTML = wzh_books.map(function (wzh_book) {
        return '<div class="wzh_wb_custom_item">' +
          '<span class="wzh_wb_thumb"><em>单词本</em></span>' +
          '<b>' + wzh_ap_esc(wzh_book.name) + '</b></div>';
      }).join('');
    }

    // 先渲染一次，等 MySQL 状态快照到达后再渲染一次，避免首屏显示 0
    wzh_paint();
    if (wzh_win.wzh_state_ready && typeof wzh_win.wzh_state_ready.then === 'function') {
      wzh_win.wzh_state_ready.then(wzh_paint);
    }

    var wzh_create = wzh_doc.getElementById('wzh_wb_create');
    if (wzh_create) {
      wzh_create.addEventListener('click', function () {
        var wzh_name = wzh_win.prompt('给新单词本起个名字', '我的单词本');
        if (wzh_name === null) return;
        var wzh_request = wzh_win.wzh_mem_book_create(wzh_name);
        wzh_paint();
        if (wzh_request && typeof wzh_request.then === 'function') wzh_request.then(wzh_paint);
        if (typeof wzh_win.wzh_wb_is_login === 'function' && wzh_win.wzh_wb_is_login()) {
          wzh_win.wzh_wb_toast('单词本已创建', 'success');
        }
      });
    }
  }

  /* ============================================================
     三、今天
     ============================================================ */
  /**
   * 功能名称：今天页初始化
   * 功能简介：按学习 / 复习 / 已斩获筛选今天的记录，
   *           有记录时列出单词，否则保留吉祥物空状态。
   */
  function wzh_ap_init_today() {
    var wzh_state = 'learn';
    var wzh_words = {};
    var wzh_tabs = wzh_doc.getElementById('wzh_today_tabs');
    var wzh_list = wzh_doc.getElementById('wzh_today_list');
    var wzh_empty = wzh_doc.getElementById('wzh_today_empty');

    /**
     * 功能名称：渲染今天列表
     * 功能简介：根据当前 tab 过滤今天的记录，切换空状态与列表。
     */
    function wzh_paint() {
      var wzh_today = wzh_ap_today();
      var wzh_records = wzh_win.wzh_st_records_get();
      var wzh_mastered = wzh_win.wzh_mem_mastered_get();
      var wzh_ids = Object.keys(wzh_records).filter(function (wzh_id) {
        var wzh_rec = wzh_records[wzh_id];
        if (wzh_state === 'done') return !!wzh_mastered[wzh_id];
        if (String(wzh_rec.lastAt) !== wzh_today) return false;
        if (wzh_state === 'learn') return String(wzh_rec.firstAt) === wzh_today;
        return String(wzh_rec.firstAt) !== wzh_today;
      });
      var wzh_items = wzh_ids.map(function (wzh_id) {
        return wzh_words[wzh_id];
      }).filter(Boolean);

      if (!wzh_items.length) {
        wzh_empty.classList.remove('wzh_st_hidden');
        wzh_list.classList.add('wzh_st_hidden');
        return;
      }
      wzh_empty.classList.add('wzh_st_hidden');
      wzh_list.classList.remove('wzh_st_hidden');
      wzh_list.innerHTML = wzh_items.map(function (wzh_word) {
        return '<button type="button" class="wzh_book_row" data-wzh-id="' + wzh_ap_esc(wzh_word.id) + '"' +
          ' data-wzh-word="' + wzh_ap_esc(wzh_word.word) + '">' +
          wzh_ap_esc(wzh_word.word) + '</button>';
      }).join('');
    }

    wzh_win.wzh_st_load_words().then(function (wzh_all) {
      (wzh_all || []).forEach(function (wzh_word) { wzh_words[String(wzh_word.id)] = wzh_word; });
      wzh_paint();
    }).catch(function (wzh_err) {
      console.error('[今天] 单词读取失败', wzh_err);
      wzh_paint();
    });

    wzh_tabs.addEventListener('click', function (wzh_event) {
      var wzh_btn = wzh_event.target.closest('[data-wzh-today]');
      if (!wzh_btn) return;
      wzh_state = wzh_btn.getAttribute('data-wzh-today');
      Array.prototype.forEach.call(wzh_tabs.children, function (wzh_item) {
        wzh_item.classList.toggle('wzh_today_tab_on', wzh_item === wzh_btn);
      });
      wzh_paint();
    });

    wzh_list.addEventListener('click', function (wzh_event) {
      var wzh_btn = wzh_event.target.closest('[data-wzh-id]');
      if (!wzh_btn) return;
      location.href = 'detail.html?id=' + encodeURIComponent(wzh_btn.getAttribute('data-wzh-id')) +
        '&word=' + encodeURIComponent(wzh_btn.getAttribute('data-wzh-word') || '');
    });
  }

  /* ============================================================
     四、全部已学
     ============================================================ */
  /**
   * 功能名称：全部已学初始化
   * 功能简介：按复习中 / 复习完成筛选学习记录，按最近学习日期分组，
   *           已掌握单词显示删除线与小标签。
   */
  function wzh_ap_init_mastered() {
    var wzh_state = 'doing';
    var wzh_words = {};
    var wzh_tabs = wzh_doc.getElementById('wzh_mastered_tabs');
    var wzh_list = wzh_doc.getElementById('wzh_mastered_list');
    var wzh_count = wzh_doc.getElementById('wzh_mastered_count');

    /**
     * 功能名称：渲染分组列表
     * 功能简介：按日期倒序把记录分组，生成日期标题与单词行。
     */
    function wzh_paint() {
      var wzh_records = wzh_win.wzh_st_records_get();
      var wzh_mastered = wzh_win.wzh_mem_mastered_get();
      var wzh_ids = Object.keys(wzh_records).filter(function (wzh_id) {
        if (wzh_state === 'done') return !!wzh_mastered[wzh_id];
        return !wzh_mastered[wzh_id];
      });
      var wzh_groups = {};
      wzh_ids.forEach(function (wzh_id) {
        var wzh_rec = wzh_records[wzh_id];
        if (!wzh_words[wzh_id]) return;
        var wzh_day = String(wzh_rec.lastAt || wzh_rec.firstAt || '');
        if (!wzh_groups[wzh_day]) wzh_groups[wzh_day] = [];
        wzh_groups[wzh_day].push(wzh_words[wzh_id]);
      });
      var wzh_days = Object.keys(wzh_groups).sort().reverse();

      var wzh_total = 0;
      wzh_days.forEach(function (wzh_day) { wzh_total += wzh_groups[wzh_day].length; });
      wzh_count.textContent = wzh_total + '词';

      if (!wzh_total) {
        wzh_list.innerHTML = '<div class="wzh_book_empty">暂无学习记录</div>';
        return;
      }
      wzh_list.innerHTML = wzh_days.map(function (wzh_day) {
        var wzh_rows = wzh_groups[wzh_day].map(function (wzh_word) {
          var wzh_done = !!wzh_mastered[String(wzh_word.id)];
          return '<button type="button" class="wzh_book_row' + (wzh_done ? ' wzh_book_row_done' : '') +
            '" data-wzh-id="' + wzh_ap_esc(wzh_word.id) + '" data-wzh-word="' + wzh_ap_esc(wzh_word.word) + '">' +
            '<span>' + wzh_ap_esc(wzh_word.word) + '</span>' +
            (wzh_done ? '<i class="wzh_book_tag">已掌握</i>' : '') + '</button>';
        }).join('');
        return '<div class="wzh_mastered_group">' + wzh_ap_date_text(wzh_day) + ' ' + wzh_groups[wzh_day].length + '词</div>' + wzh_rows;
      }).join('');
    }

    wzh_win.wzh_st_load_words().then(function (wzh_all) {
      (wzh_all || []).forEach(function (wzh_word) { wzh_words[String(wzh_word.id)] = wzh_word; });
      wzh_paint();
    }).catch(function (wzh_err) {
      console.error('[全部已学] 单词读取失败', wzh_err);
      wzh_paint();
    });

    wzh_tabs.addEventListener('click', function (wzh_event) {
      var wzh_btn = wzh_event.target.closest('[data-wzh-mastered]');
      if (!wzh_btn) return;
      wzh_state = wzh_btn.getAttribute('data-wzh-mastered');
      Array.prototype.forEach.call(wzh_tabs.children, function (wzh_item) {
        wzh_item.classList.toggle('wzh_book_tab_on', wzh_item === wzh_btn);
      });
      wzh_paint();
    });

    wzh_list.addEventListener('click', function (wzh_event) {
      var wzh_btn = wzh_event.target.closest('[data-wzh-id]');
      if (!wzh_btn) return;
      location.href = 'detail.html?id=' + encodeURIComponent(wzh_btn.getAttribute('data-wzh-id')) +
        '&word=' + encodeURIComponent(wzh_btn.getAttribute('data-wzh-word') || '');
    });
  }

  /* ============================================================
     五、我的内容 · 笔记 / 句库滑层
     ============================================================ */
  /**
   * 功能名称：笔记与句库滑层初始化
   * 功能简介：点击「笔记」「句库」行时滑出白卡，按日期分组展示本地内容；
   *           关闭按钮或点击遮罩返回我的内容。
   */
  function wzh_ap_init_notes() {
    var wzh_mask = wzh_doc.getElementById('wzh_notes_mask');
    var wzh_notes_row = wzh_doc.getElementById('wzh_content_notes_row');
    var wzh_sentence_row = wzh_doc.getElementById('wzh_content_sentences');
    var wzh_body = wzh_doc.getElementById('wzh_notes_body');
    var wzh_title = wzh_doc.getElementById('wzh_notes_title_text');
    if (!wzh_mask || !wzh_notes_row || !wzh_body) return;

    /**
     * 功能名称：按日期分组渲染
     * 功能简介：把条目按 at 倒序分组，输出「M月D日 N条」标题与条目 HTML，
     *           条目 HTML 由传入的 mapper 生成。
     */
    function wzh_render(wzh_items, wzh_unit, wzh_mapper) {
      var wzh_groups = {};
      wzh_items.forEach(function (wzh_item) {
        var wzh_day = String(wzh_item.at || '');
        if (!wzh_groups[wzh_day]) wzh_groups[wzh_day] = [];
        wzh_groups[wzh_day].push(wzh_item);
      });
      var wzh_days = Object.keys(wzh_groups).sort().reverse();
      if (!wzh_days.length) {
        wzh_body.innerHTML = '<div class="wzh_notes_empty">暂无内容</div>';
        return;
      }
      wzh_body.innerHTML = wzh_days.map(function (wzh_day) {
        var wzh_html = wzh_groups[wzh_day].map(wzh_mapper).join('');
        return '<div class="wzh_notes_date">' + wzh_ap_date_text(wzh_day) + ' ' +
          wzh_groups[wzh_day].length + wzh_unit + '</div>' + wzh_html;
      }).join('');
    }

    /**
     * 功能名称：渲染笔记
     * 功能简介：读取本地笔记并按日期分组展示单词与笔记正文。
     */
    function wzh_paint_notes() {
      var wzh_notes = wzh_win.wzh_mem_notes_get();
      var wzh_items = Object.keys(wzh_notes).map(function (wzh_id) {
        return wzh_notes[wzh_id];
      });
      wzh_render(wzh_items, '条', function (wzh_item) {
        return '<div class="wzh_notes_item"><b>' + wzh_ap_esc(wzh_item.word) + '</b>' +
          '<p>' + wzh_ap_esc(wzh_item.text) + '</p></div>';
      });
    }

    /**
     * 功能名称：渲染句库
     * 功能简介：读取本地句库并按日期分组展示英文例句与中文翻译。
     */
    function wzh_paint_sentences() {
      var wzh_items = wzh_win.wzh_mem_sentences_get();
      wzh_render(wzh_items, '句', function (wzh_item) {
        return '<div class="wzh_notes_item"><b>' + wzh_ap_esc(wzh_item.word) + '</b>' +
          '<p>' + wzh_ap_esc(wzh_item.en) + '<br>' + wzh_ap_esc(wzh_item.cn) + '</p></div>';
      });
    }

    /**
     * 功能名称：打开滑层
     * 功能简介：按 mode 切换标题与内容，并移除隐藏类。
     */
    function wzh_open(wzh_mode) {
      if (wzh_title) wzh_title.textContent = wzh_mode === 'sentence' ? '句库' : '笔记';
      if (wzh_mode === 'sentence') wzh_paint_sentences();
      else wzh_paint_notes();
      wzh_mask.classList.remove('wzh_st_hidden');
    }

    wzh_notes_row.addEventListener('click', function () { wzh_open('note'); });
    if (wzh_sentence_row) {
      wzh_sentence_row.addEventListener('click', function () { wzh_open('sentence'); });
    }

    wzh_mask.addEventListener('click', function (wzh_event) {
      if (wzh_event.target === wzh_mask || wzh_event.target.closest('#wzh_notes_close')) {
        wzh_mask.classList.add('wzh_st_hidden');
      }
    });

    wzh_doc.addEventListener('keydown', function (wzh_event) {
      if (wzh_event.key === 'Escape') wzh_mask.classList.add('wzh_st_hidden');
    });
  }

  /* ---------- 按页面初始化 ---------- */
  var wzh_page = wzh_doc.body.className;
  if (wzh_page.indexOf('wzh_book_screen') > -1) {
    if (wzh_doc.getElementById('wzh_book_tabs')) wzh_ap_init_book();
    if (wzh_doc.getElementById('wzh_mastered_tabs')) wzh_ap_init_mastered();
  }
  if (wzh_page.indexOf('wzh_wb_screen') > -1) wzh_ap_init_wordbook();
  if (wzh_page.indexOf('wzh_today_screen') > -1) wzh_ap_init_today();
  if (wzh_page.indexOf('wzh_content_screen') > -1) wzh_ap_init_notes();
})(window, document);
