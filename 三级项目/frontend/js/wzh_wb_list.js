/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：单词列表页脚本
 * 功能简介：解析 book_id / category 参数，调用 /api/wb/words/list 或 /api/wb/books，
 *           渲染单词卡片、关键词搜索、排序与分页；分类模式展示该分类下的词书卡片。
 */
(function (wzh_doc, wzh_win) {
  'use strict';

  var wzh_book_id = wzh_wb_query('book_id');
  var wzh_book_name = wzh_wb_query('name');
  var wzh_category_id = wzh_wb_query('category');
  var wzh_category_name = wzh_wb_query('cname');
  var wzh_mode = wzh_book_id ? 'words' : (wzh_category_id ? 'category' : 'words');

  var wzh_state = {
    wzh_page: 1,
    wzh_size: 10,
    wzh_kw: '',
    wzh_sort: 'default',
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

  /**
   * 功能名称：更新页头副标题
   * 功能简介：根据当前词书、分类或全部单词，同步页头下方的小标题文字。
   */
  function wzh_update_sub(wzh_text) {
    var wzh_sub = wzh_by_id('wzh_list_sub');
    if (wzh_sub) wzh_sub.textContent = wzh_text;
  }

  /* ---------- 单词模式 ---------- */

  /**
   * 功能名称：加载单词列表
   * 功能简介：按 book_id、kw、page、size 请求 /api/wb/words/list，成功后渲染，
   *           失败时输出带重试按钮的中文错误卡片。
   */
  function wzh_load_words() {
    var wzh_body = wzh_by_id('wzh_list_body');
    if (!wzh_body) return;
    wzh_body.className = 'wzh_word_list';
    wzh_body.innerHTML = wzh_wb_skeleton_html(4);

    var wzh_params = {
      page: wzh_state.wzh_page,
      size: wzh_state.wzh_size
    };
    if (wzh_book_id) wzh_params.book_id = wzh_book_id;
    if (wzh_state.wzh_kw) wzh_params.kw = wzh_state.wzh_kw;

    wzh_wb_get('/words/list', wzh_params).then(function (wzh_data) {
      var wzh_safe = wzh_data || {};
      wzh_state.wzh_list = wzh_safe.list || [];
      wzh_state.wzh_total = Number(wzh_safe.total) || 0;
      if (wzh_safe.page) wzh_state.wzh_page = Number(wzh_safe.page);
      if (wzh_safe.size) wzh_state.wzh_size = Number(wzh_safe.size);
      wzh_render_words();
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_list] 单词列表加载失败', wzh_err);
      var wzh_summary = wzh_by_id('wzh_list_summary');
      if (wzh_summary) wzh_summary.textContent = '加载失败';
      wzh_body.innerHTML = wzh_wb_state_html('error', '单词列表加载失败', wzh_err.message || '请稍后重试。', true);
      var wzh_pager = wzh_by_id('wzh_list_pager');
      if (wzh_pager) wzh_pager.classList.add('wzh_hidden');
    });
  }

  /**
   * 功能名称：渲染单词列表
   * 功能简介：应用本地排序后输出单词卡片，更新统计摘要与分页控件；
   *           无数据时显示空态，搜索时对关键词做高亮。
   */
  function wzh_render_words() {
    var wzh_body = wzh_by_id('wzh_list_body');
    var wzh_summary = wzh_by_id('wzh_list_summary');
    var wzh_hint = wzh_by_id('wzh_list_hint');
    var wzh_pager = wzh_by_id('wzh_list_pager');
    if (!wzh_body) return;

    var wzh_pages = Math.max(1, Math.ceil(wzh_state.wzh_total / wzh_state.wzh_size));

    if (wzh_summary) {
      wzh_summary.innerHTML = '共 <b>' + wzh_state.wzh_total + '</b> 个单词' +
        (wzh_state.wzh_kw ? ' · 搜索 “' + wzh_wb_escape(wzh_state.wzh_kw) + '”' : '');
    }
    if (wzh_hint) {
      wzh_hint.textContent = '第 ' + wzh_state.wzh_page + ' / ' + wzh_pages + ' 页';
    }

    if (!wzh_state.wzh_list.length) {
      wzh_body.innerHTML = wzh_wb_state_html(
        'empty',
        wzh_state.wzh_kw ? '没有找到匹配的单词' : '这个词书还没有单词',
        wzh_state.wzh_kw ? '换一个关键词，或清空搜索后重试。' : '换一本词书看看，或稍后再来。'
      );
      if (wzh_pager) wzh_pager.classList.add('wzh_hidden');
      return;
    }

    var wzh_list = wzh_state.wzh_list.slice();
    wzh_list = wzh_sort_list(wzh_list);

    var wzh_html = '';
    for (var wzh_i = 0; wzh_i < wzh_list.length; wzh_i++) {
      var wzh_item = wzh_list[wzh_i];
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
    wzh_body.innerHTML = wzh_html;

    if (wzh_pager) {
      wzh_pager.classList.remove('wzh_hidden');
      var wzh_prev = wzh_by_id('wzh_list_prev');
      var wzh_next = wzh_by_id('wzh_list_next');
      var wzh_info = wzh_by_id('wzh_list_pager_info');
      if (wzh_prev) wzh_prev.disabled = wzh_state.wzh_page <= 1;
      if (wzh_next) wzh_next.disabled = wzh_state.wzh_page >= wzh_pages;
      if (wzh_info) wzh_info.innerHTML = '第 <b>' + wzh_state.wzh_page + '</b> / ' + wzh_pages + ' 页';
    }
  }

  /**
   * 功能名称：当前页排序
   * 功能简介：根据排序下拉框对当前页单词做字母或难度排序，返回新数组。
   */
  function wzh_sort_list(wzh_list) {
    var wzh_sort = wzh_state.wzh_sort;
    if (wzh_sort === 'az') {
      return wzh_list.sort(function (wzh_a, wzh_b) {
        return String(wzh_a.word || '').localeCompare(String(wzh_b.word || ''));
      });
    }
    if (wzh_sort === 'za') {
      return wzh_list.sort(function (wzh_a, wzh_b) {
        return String(wzh_b.word || '').localeCompare(String(wzh_a.word || ''));
      });
    }
    if (wzh_sort === 'diff_asc') {
      return wzh_list.sort(function (wzh_a, wzh_b) {
        return (Number(wzh_a.difficulty) || 0) - (Number(wzh_b.difficulty) || 0);
      });
    }
    if (wzh_sort === 'diff_desc') {
      return wzh_list.sort(function (wzh_a, wzh_b) {
        return (Number(wzh_b.difficulty) || 0) - (Number(wzh_a.difficulty) || 0);
      });
    }
    return wzh_list;
  }

  /**
   * 功能名称：翻页
   * 功能简介：把页码限制在合法范围后重新请求数据，并平滑滚动回列表顶部。
   */
  function wzh_change_page(wzh_delta) {
    var wzh_pages = Math.max(1, Math.ceil(wzh_state.wzh_total / wzh_state.wzh_size));
    var wzh_next = wzh_state.wzh_page + wzh_delta;
    if (wzh_next < 1 || wzh_next > wzh_pages) return;
    wzh_state.wzh_page = wzh_next;
    wzh_load_words();
    wzh_win.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * 功能名称：解析词书名称
   * 功能简介：地址栏只有 book_id 时请求词书列表，匹配名称后更新页头副标题。
   */
  function wzh_resolve_book_name() {
    if (!wzh_book_id || wzh_book_name) {
      if (wzh_book_name) wzh_update_sub(wzh_book_name);
      return;
    }
    wzh_wb_get('/books').then(function (wzh_books) {
      var wzh_found = (wzh_books || []).filter(function (wzh_item) {
        return wzh_item.id === wzh_book_id;
      })[0];
      if (wzh_found) {
        wzh_book_name = wzh_found.name || '';
        wzh_update_sub(wzh_book_name || '单词列表');
      }
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_list] 词书名称解析失败', wzh_err);
    });
  }

  /* ---------- 分类模式 ---------- */

  /**
   * 功能名称：加载分类词书
   * 功能简介：请求 /api/wb/books?category=xxx，用两列卡片展示该分类下所有词书。
   */
  function wzh_load_category_books() {
    var wzh_body = wzh_by_id('wzh_list_body');
    if (!wzh_body) return;
    wzh_body.className = 'wzh_book_grid wzh_category_books';
    wzh_body.innerHTML = '<div class="wzh_inline_loading" style="grid-column:1/-1"><span class="wzh_spinner"></span>正在加载分类词书…</div>';

    var wzh_summary = wzh_by_id('wzh_list_summary');
    var wzh_hint = wzh_by_id('wzh_list_hint');
    if (wzh_summary) wzh_summary.textContent = '正在加载分类词书…';
    if (wzh_hint) wzh_hint.textContent = '按分类筛选';

    wzh_wb_get('/books', { category: wzh_category_id }).then(function (wzh_books) {
      var wzh_list = wzh_books || [];
      if (wzh_summary) wzh_summary.innerHTML = '分类下共 <b>' + wzh_list.length + '</b> 本词书';
      if (wzh_hint) wzh_hint.textContent = '点击词书查看单词';

      if (!wzh_list.length) {
        wzh_body.className = 'wzh_word_list';
        wzh_body.innerHTML = wzh_wb_state_html('empty', '这个分类还没有词书', '换一个分类看看，或稍后再来。');
        return;
      }

      var wzh_html = '';
      wzh_list.forEach(function (wzh_book) {
        var wzh_name = wzh_book.name || '未命名词书';
        var wzh_initial = String(wzh_name).trim().charAt(0) || 'W';
        var wzh_progress = Math.max(0, Math.min(100, Number(wzh_book.progress) || 0));
        wzh_html += '<a class="wzh_book_card" href="list.html?book_id=' + encodeURIComponent(wzh_book.id || '') +
          '&name=' + encodeURIComponent(wzh_name) + '">' +
          '<div class="wzh_book_cover ' + wzh_wb_cover_class(wzh_book.id) + '">' +
          '<span class="wzh_book_level">' + wzh_wb_escape(wzh_book.level || '通用') + '</span>' +
          '<img class="wzh_icon" src="images/icons/wb-book.svg" alt="">' +
          '<span class="wzh_book_initial">' + wzh_wb_escape(wzh_initial) + '</span>' +
          '</div>' +
          '<div class="wzh_book_body">' +
          '<div class="wzh_book_name">' + wzh_wb_escape(wzh_name) + '</div>' +
          '<div class="wzh_book_desc">' + wzh_wb_escape(wzh_book.description || wzh_book.tags || '暂无简介') + '</div>' +
          '<div class="wzh_book_foot">' +
          '<span><b>' + (Number(wzh_book.total_words) || 0) + '</b> 词</span>' +
          '<span class="wzh_book_rate"><img class="wzh_icon" src="images/icons/wb-star.svg" alt="">' +
          (Number(wzh_book.rating) || 0).toFixed(1) + '</span>' +
          '</div>' +
          '<div class="wzh_book_progress"><i style="width:' + wzh_progress + '%"></i></div>' +
          '</div></a>';
      });
      wzh_body.innerHTML = wzh_html;
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_list] 分类词书加载失败', wzh_err);
      wzh_body.className = 'wzh_word_list';
      wzh_body.innerHTML = wzh_wb_state_html('error', '分类词书加载失败', wzh_err.message || '请稍后重试。', true);
    });
  }

  /* ---------- 事件绑定与初始化 ---------- */

  /**
   * 功能名称：绑定列表页事件
   * 功能简介：绑定搜索框（回车/清空）、排序下拉、上一页/下一页和重试按钮。
   */
  function wzh_bind_events() {
    var wzh_kw_input = wzh_by_id('wzh_list_kw');
    var wzh_kw_clear = wzh_by_id('wzh_list_kw_clear');

    if (wzh_kw_input) {
      wzh_kw_input.addEventListener('input', function () {
        if (wzh_kw_clear) wzh_kw_clear.classList.toggle('wzh_hidden', !wzh_kw_input.value);
      });
      wzh_kw_input.addEventListener('keydown', function (wzh_event) {
        if (wzh_event.key !== 'Enter') return;
        wzh_event.preventDefault();
        wzh_state.wzh_kw = wzh_kw_input.value.trim();
        wzh_state.wzh_page = 1;
        wzh_load_words();
      });
    }

    if (wzh_kw_clear) {
      wzh_kw_clear.addEventListener('click', function () {
        if (wzh_kw_input) wzh_kw_input.value = '';
        wzh_kw_clear.classList.add('wzh_hidden');
        wzh_state.wzh_kw = '';
        wzh_state.wzh_page = 1;
        wzh_load_words();
      });
    }

    var wzh_sort = wzh_by_id('wzh_list_sort');
    if (wzh_sort) {
      wzh_sort.addEventListener('change', function () {
        wzh_state.wzh_sort = wzh_sort.value;
        wzh_render_words();
      });
    }

    var wzh_prev = wzh_by_id('wzh_list_prev');
    var wzh_next = wzh_by_id('wzh_list_next');
    if (wzh_prev) wzh_prev.addEventListener('click', function () { wzh_change_page(-1); });
    if (wzh_next) wzh_next.addEventListener('click', function () { wzh_change_page(1); });

    var wzh_body = wzh_by_id('wzh_list_body');
    if (wzh_body) {
      wzh_body.addEventListener('click', function (wzh_event) {
        var wzh_target = wzh_event.target;
        if (wzh_target && wzh_target.getAttribute && wzh_target.getAttribute('data-wzh-retry')) {
          if (wzh_mode === 'category') {
            wzh_load_category_books();
          } else {
            wzh_load_words();
          }
        }
      });
    }
  }

  /**
   * 功能名称：列表页初始化
   * 功能简介：渲染底部导航并绑定事件，再根据模式加载单词或分类词书。
   */
  function wzh_init() {
    wzh_wb_render_nav('list');
    wzh_bind_events();

    if (wzh_mode === 'category') {
      wzh_update_sub(wzh_category_name ? '分类 · ' + wzh_category_name : '分类词书');
      var wzh_search_row = wzh_doc.querySelector('.wzh_search_row');
      if (wzh_search_row) wzh_search_row.classList.add('wzh_hidden');
      var wzh_sort_wrap = wzh_by_id('wzh_list_sort_wrap');
      if (wzh_sort_wrap) wzh_sort_wrap.classList.add('wzh_hidden');
      var wzh_pager = wzh_by_id('wzh_list_pager');
      if (wzh_pager) wzh_pager.classList.add('wzh_hidden');
      wzh_load_category_books();
      return;
    }

    wzh_update_sub(wzh_book_name || '全部单词');
    wzh_resolve_book_name();
    wzh_load_words();
  }

  if (wzh_doc.readyState === 'loading') {
    wzh_doc.addEventListener('DOMContentLoaded', wzh_init);
  } else {
    wzh_init();
  }
})(document, window);
