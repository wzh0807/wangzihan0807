/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：搜索页脚本
 * 功能简介：调用 /api/wb/words/search 分页搜索单词，搜索历史通过
 *           /api/wb/history 读写 MySQL，支持历史回填、难度过滤、关键词高亮、
 *           加载/空/错误三态与分页。
 */
(function (wzh_doc, wzh_win) {
  'use strict';

  var wzh_state = {
    wzh_kw: '',
    wzh_page: 1,
    wzh_size: 10,
    wzh_level: 0,
    wzh_total: 0,
    wzh_list: []
  };

  /**
   * 功能名称：按 id 获取元素
   * 功能简介：统一封装 document.getElementById。
   */
  function wzh_by_id(wzh_id) {
    return wzh_doc.getElementById(wzh_id);
  }

  /* ---------- 搜索历史 ---------- */

  /**
   * 功能名称：渲染搜索历史
   * 功能简介：读取 MySQL 状态快照中的搜索历史生成可点击标签；无记录时显示提示文案。
   */
  function wzh_render_history() {
    var wzh_chips = wzh_by_id('wzh_search_history_chips');
    var wzh_clear = wzh_by_id('wzh_search_history_clear');
    if (!wzh_chips) return;
    var wzh_list = wzh_wb_history_get();

    if (!wzh_list.length) {
      wzh_chips.innerHTML = '<span class="wzh_history_empty">还没有搜索记录，试着搜一个单词吧。</span>';
      if (wzh_clear) wzh_clear.classList.add('wzh_hidden');
      return;
    }

    var wzh_html = '';
    wzh_list.forEach(function (wzh_item) {
      wzh_html += '<button class="wzh_history_chip" type="button" data-wzh-word="' +
        wzh_wb_escape(wzh_item) + '">' +
        '<img class="wzh_icon" src="images/icons/wb-search.svg" alt="">' +
        wzh_wb_escape(wzh_item) + '</button>';
    });
    wzh_chips.innerHTML = wzh_html;
    if (wzh_clear) wzh_clear.classList.remove('wzh_hidden');
  }

  /* ---------- 搜索结果 ---------- */

  /**
   * 功能名称：执行搜索
   * 功能简介：校验关键词、写入本地历史、重置页码并请求搜索结果；
   *           空关键词时提示用户并聚焦输入框。
   */
  function wzh_do_search(wzh_keyword) {
    var wzh_input = wzh_by_id('wzh_search_input');
    var wzh_word = String(wzh_keyword || '').trim();
    if (!wzh_word) {
      wzh_wb_toast('请输入搜索关键词', 'info');
      if (wzh_input) wzh_input.focus();
      return;
    }

    wzh_state.wzh_kw = wzh_word;
    wzh_state.wzh_page = 1;
    wzh_state.wzh_level = 0;
    if (wzh_input) wzh_input.value = wzh_word;
    var wzh_clear = wzh_by_id('wzh_search_clear');
    if (wzh_clear) wzh_clear.classList.remove('wzh_hidden');

    wzh_wb_history_add(wzh_word);
    wzh_render_history();
    wzh_set_filter_active(0);
    wzh_load_results();
  }

  /**
   * 功能名称：请求搜索结果
   * 功能简介：按 kw、page、size 调用 /api/wb/words/search，成功后渲染结果，
   *           失败时显示中文错误卡片与重试按钮。
   */
  function wzh_load_results() {
    var wzh_results = wzh_by_id('wzh_search_results');
    var wzh_pager = wzh_by_id('wzh_search_pager');
    var wzh_summary = wzh_by_id('wzh_search_summary');
    var wzh_hint = wzh_by_id('wzh_search_page_hint');
    if (!wzh_results) return;

    wzh_results.innerHTML = wzh_wb_skeleton_html(3);
    if (wzh_summary) wzh_summary.textContent = '正在搜索 “' + wzh_state.wzh_kw + '”…';
    if (wzh_hint) wzh_hint.textContent = '';
    if (wzh_pager) wzh_pager.classList.add('wzh_hidden');

    wzh_wb_get('/words/search', {
      kw: wzh_state.wzh_kw,
      page: wzh_state.wzh_page,
      size: wzh_state.wzh_size
    }).then(function (wzh_data) {
      var wzh_safe = wzh_data || {};
      wzh_state.wzh_total = Number(wzh_safe.total) || 0;
      wzh_state.wzh_list = wzh_safe.list || [];
      if (wzh_safe.page) wzh_state.wzh_page = Number(wzh_safe.page);
      if (wzh_safe.size) wzh_state.wzh_size = Number(wzh_safe.size);
      wzh_render_results();
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_search] 搜索失败', wzh_err);
      wzh_results.innerHTML = wzh_wb_state_html('error', '搜索失败', wzh_err.message || '请稍后重试。', true);
      if (wzh_summary) wzh_summary.textContent = '搜索失败';
      var wzh_filters = wzh_by_id('wzh_search_filters');
      if (wzh_filters) wzh_filters.classList.add('wzh_hidden');
      if (wzh_pager) wzh_pager.classList.add('wzh_hidden');
    });
  }

  /**
   * 功能名称：渲染搜索结果
   * 功能简介：按难度过滤当前页数据，输出高亮卡片；同步摘要、页码与分页按钮状态。
   */
  function wzh_render_results() {
    var wzh_results = wzh_by_id('wzh_search_results');
    var wzh_summary = wzh_by_id('wzh_search_summary');
    var wzh_hint = wzh_by_id('wzh_search_page_hint');
    var wzh_pager = wzh_by_id('wzh_search_pager');
    var wzh_filters = wzh_by_id('wzh_search_filters');
    if (!wzh_results) return;

    if (wzh_filters) wzh_filters.classList.remove('wzh_hidden');

    var wzh_pages = Math.max(1, Math.ceil(wzh_state.wzh_total / wzh_state.wzh_size));
    var wzh_filtered = wzh_state.wzh_list.filter(function (wzh_item) {
      if (!wzh_state.wzh_level) return true;
      return wzh_wb_difficulty(wzh_item.difficulty).wzh_level === wzh_state.wzh_level;
    });

    if (wzh_summary) {
      wzh_summary.innerHTML = '“' + wzh_wb_escape(wzh_state.wzh_kw) + '” 共 <b>' +
        wzh_state.wzh_total + '</b> 个结果';
    }
    if (wzh_hint) {
      wzh_hint.textContent = '第 ' + wzh_state.wzh_page + ' / ' + wzh_pages + ' 页 · 本页 ' + wzh_filtered.length + ' 条';
    }

    if (!wzh_state.wzh_total) {
      wzh_results.innerHTML = wzh_wb_state_html(
        'empty',
        '没有找到匹配的单词',
        '换一个关键词试试，例如 abandon、ability、坚持。'
      );
      if (wzh_pager) wzh_pager.classList.add('wzh_hidden');
      return;
    }

    if (!wzh_filtered.length) {
      wzh_results.innerHTML = wzh_wb_state_html(
        'empty',
        '本页没有该难度的单词',
        '切换到“全部”或翻到其他页看看。'
      );
    } else {
      var wzh_html = '';
      for (var wzh_i = 0; wzh_i < wzh_filtered.length; wzh_i++) {
        var wzh_item = wzh_filtered[wzh_i];
        var wzh_num = (wzh_state.wzh_page - 1) * wzh_state.wzh_size + wzh_i + 1;
        var wzh_diff = wzh_wb_difficulty(wzh_item.difficulty);
        var wzh_phonetic = wzh_item.phonetic_us || wzh_item.phonetic_uk || '暂无音标';
        wzh_html += '<a class="wzh_word_card" href="detail.html?id=' + encodeURIComponent(wzh_item.id || '') + '">' +
          '<span class="wzh_word_index">' + (wzh_num < 100 ? ('0' + wzh_num).slice(-2) : wzh_num) + '</span>' +
          '<span class="wzh_word_main">' +
          '<span class="wzh_word_title">' +
          '<span>' + wzh_wb_highlight(wzh_item.word || '—', wzh_state.wzh_kw) + '</span>' +
          '<span class="wzh_word_phonetic">' + wzh_wb_escape(wzh_phonetic) + '</span>' +
          '</span>' +
          '<span class="wzh_word_meaning">' + wzh_wb_highlight(wzh_item.meaning_short || wzh_item.meaning || '暂无释义', wzh_state.wzh_kw) + '</span>' +
          '</span>' +
          '<span class="wzh_word_side">' +
          '<span class="wzh_diff wzh_diff_' + wzh_diff.wzh_level + '" title="难度：' + wzh_diff.wzh_label + '">' +
          '<i></i><i></i><i></i></span>' +
          '<span class="wzh_word_no">' + wzh_diff.wzh_label + '</span>' +
          '</span></a>';
      }
      wzh_results.innerHTML = wzh_html;
    }

    if (wzh_pager) {
      wzh_pager.classList.remove('wzh_hidden');
      var wzh_prev = wzh_by_id('wzh_search_prev');
      var wzh_next = wzh_by_id('wzh_search_next');
      var wzh_info = wzh_by_id('wzh_search_pager_info');
      if (wzh_prev) wzh_prev.disabled = wzh_state.wzh_page <= 1;
      if (wzh_next) wzh_next.disabled = wzh_state.wzh_page >= wzh_pages;
      if (wzh_info) wzh_info.innerHTML = '第 <b>' + wzh_state.wzh_page + '</b> / ' + wzh_pages + ' 页';
    }
  }

  /**
   * 功能名称：切换难度过滤高亮
   * 功能简介：把指定 level 的过滤按钮设为 active，其余移除 active 类。
   */
  function wzh_set_filter_active(wzh_level) {
    var wzh_filters = wzh_by_id('wzh_search_filters');
    if (!wzh_filters) return;
    var wzh_buttons = wzh_filters.querySelectorAll('.wzh_filter_tab');
    for (var wzh_i = 0; wzh_i < wzh_buttons.length; wzh_i++) {
      var wzh_value = parseInt(wzh_buttons[wzh_i].getAttribute('data-wzh-level'), 10) || 0;
      wzh_buttons[wzh_i].classList.toggle('wzh_filter_tab_active', wzh_value === wzh_level);
    }
  }

  /**
   * 功能名称：搜索翻页
   * 功能简介：页码越界时忽略，合法时请求下一页并平滑回到顶部。
   */
  function wzh_change_page(wzh_delta) {
    var wzh_pages = Math.max(1, Math.ceil(wzh_state.wzh_total / wzh_state.wzh_size));
    var wzh_next = wzh_state.wzh_page + wzh_delta;
    if (wzh_next < 1 || wzh_next > wzh_pages) return;
    wzh_state.wzh_page = wzh_next;
    wzh_load_results();
    wzh_win.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- 事件 ---------- */

  /**
   * 功能名称：绑定搜索页事件
   * 功能简介：绑定回车/按钮搜索、清空、历史标签、清空历史、难度过滤、分页与重试。
   */
  function wzh_bind_events() {
    var wzh_input = wzh_by_id('wzh_search_input');
    var wzh_clear = wzh_by_id('wzh_search_clear');
    var wzh_btn = wzh_by_id('wzh_search_btn');

    if (wzh_input) {
      wzh_input.addEventListener('input', function () {
        if (wzh_clear) wzh_clear.classList.toggle('wzh_hidden', !wzh_input.value);
      });
      wzh_input.addEventListener('keydown', function (wzh_event) {
        if (wzh_event.key !== 'Enter') return;
        wzh_event.preventDefault();
        wzh_do_search(wzh_input.value);
      });
    }

    if (wzh_clear) {
      wzh_clear.addEventListener('click', function () {
        if (wzh_input) {
          wzh_input.value = '';
          wzh_input.focus();
        }
        wzh_clear.classList.add('wzh_hidden');
      });
    }

    if (wzh_btn) {
      wzh_btn.addEventListener('click', function () {
        wzh_do_search(wzh_input ? wzh_input.value : '');
      });
    }

    var wzh_history_chips = wzh_by_id('wzh_search_history_chips');
    if (wzh_history_chips) {
      wzh_history_chips.addEventListener('click', function (wzh_event) {
        var wzh_target = wzh_event.target;
        while (wzh_target && wzh_target !== wzh_history_chips) {
          if (wzh_target.getAttribute && wzh_target.getAttribute('data-wzh-word')) {
            wzh_do_search(wzh_target.getAttribute('data-wzh-word'));
            return;
          }
          wzh_target = wzh_target.parentNode;
        }
      });
    }

    var wzh_history_clear = wzh_by_id('wzh_search_history_clear');
    if (wzh_history_clear) {
      wzh_history_clear.addEventListener('click', function () {
        wzh_wb_history_clear();
        wzh_render_history();
        wzh_wb_toast('已清空搜索历史', 'success');
      });
    }

    var wzh_filters = wzh_by_id('wzh_search_filters');
    if (wzh_filters) {
      wzh_filters.addEventListener('click', function (wzh_event) {
        var wzh_target = wzh_event.target;
        if (!wzh_target || !wzh_target.getAttribute) return;
        var wzh_level = wzh_target.getAttribute('data-wzh-level');
        if (wzh_level === null) return;
        wzh_state.wzh_level = parseInt(wzh_level, 10) || 0;
        wzh_set_filter_active(wzh_state.wzh_level);
        wzh_render_results();
      });
    }

    var wzh_prev = wzh_by_id('wzh_search_prev');
    var wzh_next = wzh_by_id('wzh_search_next');
    if (wzh_prev) wzh_prev.addEventListener('click', function () { wzh_change_page(-1); });
    if (wzh_next) wzh_next.addEventListener('click', function () { wzh_change_page(1); });

    var wzh_results = wzh_by_id('wzh_search_results');
    if (wzh_results) {
      wzh_results.addEventListener('click', function (wzh_event) {
        var wzh_target = wzh_event.target;
        if (wzh_target && wzh_target.getAttribute && wzh_target.getAttribute('data-wzh-retry')) {
          wzh_load_results();
        }
      });
    }
  }

  /**
   * 功能名称：搜索页初始化
   * 功能简介：渲染底部导航与历史记录、绑定事件；若地址栏带 kw 参数则自动搜索。
   */
  function wzh_init() {
    wzh_wb_render_nav('search');
    wzh_render_history();
    wzh_bind_events();

    // MySQL 状态快照到达后重新渲染搜索历史
    if (wzh_win.wzh_state_ready && typeof wzh_win.wzh_state_ready.then === 'function') {
      wzh_win.wzh_state_ready.then(wzh_render_history);
    }

    var wzh_kw = wzh_wb_query('kw');
    if (wzh_kw) wzh_do_search(wzh_kw);
  }

  if (wzh_doc.readyState === 'loading') {
    wzh_doc.addEventListener('DOMContentLoaded', wzh_init);
  } else {
    wzh_init();
  }
})(document, window);
