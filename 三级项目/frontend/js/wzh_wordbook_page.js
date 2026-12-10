/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：生词本与自定义词书页
 * 功能简介：展示本地生词本、已掌握单词、自定义词书与单词笔记；
 *           支持把生词标记为已掌握或移出、新建/删除自定义词书、
 *           向自定义词书添加或删除单词，所有数据保存在 localStorage。
 */
(function (wzh_doc, wzh_win) {
  'use strict';

  /**
   * 功能名称：安全转义
   * 功能简介：优先使用公共脚本的转义函数，缺失时做最简单的尖括号替换。
   */
  function wzh_wb_page_escape(wzh_text) {
    if (typeof wzh_win.wzh_wb_escape === 'function') return wzh_win.wzh_wb_escape(wzh_text);
    return String(wzh_text == null ? '' : wzh_text).replace(/[&<>"]/g, function (wzh_ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[wzh_ch];
    });
  }

  /**
   * 功能名称：提示
   * 功能简介：调用公共 toast，缺失时降级为浏览器提示。
   */
  function wzh_wb_page_toast(wzh_text, wzh_type) {
    if (typeof wzh_win.wzh_wb_toast === 'function') wzh_win.wzh_wb_toast(wzh_text, wzh_type || 'success');
  }

  /**
   * 功能名称：渲染生词本
   * 功能简介：列出本地生词，提供“已掌握”和“移出”操作，并显示为空时的引导。
   */
  function wzh_render_wordbook() {
    var wzh_map = wzh_win.wzh_mem_wordbook_get();
    var wzh_ids = Object.keys(wzh_map);
    var wzh_mastered = wzh_win.wzh_mem_mastered_get();
    var wzh_html = '';

    if (!wzh_ids.length) {
      wzh_html = '<div class="wzh_info_text">还没有生词。学习时选择“不认识”，或在单词详情点击“加入生词本”。</div>';
    } else {
      wzh_html = wzh_ids.map(function (wzh_id) {
        var wzh_item = wzh_map[wzh_id];
        var wzh_is_mastered = !!wzh_mastered[wzh_id];
        return '<div class="wzh_st_book_row">' +
          '<div class="wzh_st_book_name">' +
          '<a href="detail.html?id=' + encodeURIComponent(wzh_id) + '">' + wzh_wb_page_escape(wzh_item.word || wzh_id) + '</a>' +
          '<span>' + wzh_wb_page_escape(wzh_item.meaning || '暂无释义') + ' · 加入于 ' + wzh_wb_page_escape(wzh_item.at) + '</span>' +
          '</div>' +
          '<button class="wzh_btn ' + (wzh_is_mastered ? 'wzh_btn_soft' : 'wzh_btn_ghost') +
          ' wzh_btn_sm" type="button" data-wzh-mastered="' + wzh_wb_page_escape(wzh_id) + '">' +
          (wzh_is_mastered ? '已掌握' : '掌握') + '</button>' +
          '<button class="wzh_btn wzh_btn_ghost wzh_btn_sm" type="button" data-wzh-book-remove="' +
          wzh_wb_page_escape(wzh_id) + '">移出</button>' +
          '</div>';
      }).join('');
    }

    var wzh_box = wzh_doc.getElementById('wzh_wb_wordbook_list');
    if (wzh_box) wzh_box.innerHTML = wzh_html;
    var wzh_count = wzh_doc.getElementById('wzh_wb_wordbook_count');
    if (wzh_count) wzh_count.textContent = wzh_ids.length + ' 个';
  }

  /**
   * 功能名称：渲染自定义词书
   * 功能简介：为每本词书输出名称、单词数、删除按钮、添加单词表单与单词列表。
   */
  function wzh_render_books() {
    var wzh_books = wzh_win.wzh_mem_books_get();
    var wzh_box = wzh_doc.getElementById('wzh_wb_books');
    if (!wzh_box) return;

    if (!wzh_books.length) {
      wzh_box.innerHTML = '<div class="wzh_info_text">还没有自定义词书。输入名字创建一本，然后逐个添加单词。</div>';
      return;
    }

    wzh_box.innerHTML = wzh_books.map(function (wzh_book) {
      var wzh_words = (wzh_book.words || []).map(function (wzh_item) {
        return '<span class="wzh_st_derivs" style="margin:2px 4px 2px 0;display:inline-flex">' +
          '<span style="display:inline-flex;align-items:center;gap:6px">' +
          wzh_wb_page_escape(wzh_item.word) +
          '<button type="button" style="border:0;background:none;color:var(--wzh_muted);font-size:12px" ' +
          'data-wzh-book="' + wzh_wb_page_escape(wzh_book.id) + '" data-wzh-word="' + wzh_wb_page_escape(wzh_item.id) + '">×</button>' +
          '</span></span>';
      }).join('');

      return '<div class="wzh_st_settings_group" style="margin-top:12px">' +
        '<div class="wzh_st_setting_row">' +
        '<div class="wzh_st_setting_name">' + wzh_wb_page_escape(wzh_book.name) +
        '<span>创建于 ' + wzh_wb_page_escape(wzh_book.createdAt) + ' · ' + (wzh_book.words || []).length + ' 词</span></div>' +
        '<button class="wzh_btn wzh_btn_ghost wzh_btn_sm" type="button" data-wzh-book-del="' +
        wzh_wb_page_escape(wzh_book.id) + '">删除词书</button>' +
        '</div>' +
        '<div class="wzh_st_setting_row" style="flex-wrap:wrap">' +
        '<input class="wzh_input" type="text" placeholder="单词" data-wzh-input-word="' + wzh_wb_page_escape(wzh_book.id) + '" style="flex:1;min-width:110px;min-height:38px">' +
        '<input class="wzh_input" type="text" placeholder="中文释义" data-wzh-input-meaning="' + wzh_wb_page_escape(wzh_book.id) + '" style="flex:1.4;min-width:130px;min-height:38px">' +
        '<button class="wzh_btn wzh_btn_soft wzh_btn_sm" type="button" data-wzh-book-add="' +
        wzh_wb_page_escape(wzh_book.id) + '">添加</button>' +
        '</div>' +
        '<div class="wzh_st_setting_row" style="flex-wrap:wrap">' +
        (wzh_words || '<span class="wzh_info_text">这本词书还没有单词。</span>') +
        '</div>' +
        '</div>';
    }).join('');
  }

  /**
   * 功能名称：渲染笔记
   * 功能简介：列出全部本地单词笔记，点击单词可回到详情页继续编辑。
   */
  function wzh_render_notes() {
    var wzh_notes = wzh_win.wzh_mem_notes_get();
    var wzh_ids = Object.keys(wzh_notes);
    var wzh_box = wzh_doc.getElementById('wzh_wb_notes');
    if (!wzh_box) return;

    if (!wzh_ids.length) {
      wzh_box.innerHTML = '<div class="wzh_info_text">还没有笔记。进入任意单词详情，在“我的笔记”里记录记忆法或易错点。</div>';
      return;
    }

    wzh_box.innerHTML = wzh_ids.map(function (wzh_id) {
      var wzh_item = wzh_notes[wzh_id];
      return '<div class="wzh_st_book_row">' +
        '<div class="wzh_st_book_name">' +
        '<a href="detail.html?id=' + encodeURIComponent(wzh_id) + '">' + wzh_wb_page_escape(wzh_item.word || wzh_id) + '</a>' +
        '<span>' + wzh_wb_page_escape(wzh_item.text) + '</span>' +
        '</div>' +
        '<span class="wzh_st_book_ring">' + wzh_wb_page_escape(wzh_item.at) + '</span>' +
        '</div>';
    }).join('');
  }

  /**
   * 功能名称：刷新整页
   * 功能简介：重新渲染生词本、自定义词书与笔记三块内容。
   */
  function wzh_refresh_all() {
    wzh_render_wordbook();
    wzh_render_books();
    wzh_render_notes();
  }

  /**
   * 功能名称：绑定页面事件
   * 功能简介：用事件委托处理生词本操作、词书创建/删除/加词、以及笔记区域点击。
   */
  function wzh_bind_page_events() {
    var wzh_root = wzh_doc.getElementById('wzh_wb_root');
    if (!wzh_root) return;

    wzh_root.addEventListener('click', function (wzh_event) {
      var wzh_mastered_btn = wzh_event.target.closest('[data-wzh-mastered]');
      if (wzh_mastered_btn) {
        wzh_win.wzh_mem_mastered_toggle(wzh_mastered_btn.getAttribute('data-wzh-mastered'));
        wzh_refresh_all();
        return;
      }

      var wzh_remove_btn = wzh_event.target.closest('[data-wzh-book-remove]');
      if (wzh_remove_btn) {
        wzh_win.wzh_mem_wordbook_remove(wzh_remove_btn.getAttribute('data-wzh-book-remove'));
        wzh_refresh_all();
        return;
      }

      var wzh_create_btn = wzh_doc.getElementById('wzh_wb_book_create');
      if (wzh_create_btn && wzh_event.target === wzh_create_btn) {
        var wzh_name_input = wzh_doc.getElementById('wzh_wb_book_name');
        var wzh_name = wzh_name_input ? wzh_name_input.value.trim() : '';
        if (!wzh_name) {
          wzh_wb_page_toast('请先输入词书名称', 'error');
          return;
        }
        wzh_win.wzh_mem_book_create(wzh_name);
        if (wzh_name_input) wzh_name_input.value = '';
        wzh_wb_page_toast('词书已创建');
        wzh_refresh_all();
        return;
      }

      var wzh_del_btn = wzh_event.target.closest('[data-wzh-book-del]');
      if (wzh_del_btn) {
        wzh_win.wzh_mem_book_remove(wzh_del_btn.getAttribute('data-wzh-book-del'));
        wzh_wb_page_toast('词书已删除', 'info');
        wzh_refresh_all();
        return;
      }

      var wzh_add_btn = wzh_event.target.closest('[data-wzh-book-add]');
      if (wzh_add_btn) {
        var wzh_book_id = wzh_add_btn.getAttribute('data-wzh-book-add');
        var wzh_word_input = wzh_doc.querySelector('[data-wzh-input-word="' + wzh_book_id + '"]');
        var wzh_meaning_input = wzh_doc.querySelector('[data-wzh-input-meaning="' + wzh_book_id + '"]');
        var wzh_added = wzh_win.wzh_mem_book_add_word(
          wzh_book_id,
          wzh_word_input ? wzh_word_input.value : '',
          wzh_meaning_input ? wzh_meaning_input.value : ''
        );
        if (!wzh_added) {
          wzh_wb_page_toast('请先输入单词', 'error');
          return;
        }
        wzh_wb_page_toast('单词已添加');
        wzh_refresh_all();
        return;
      }

      var wzh_word_del = wzh_event.target.closest('[data-wzh-word]');
      if (wzh_word_del) {
        wzh_win.wzh_mem_book_remove_word(
          wzh_word_del.getAttribute('data-wzh-book'),
          wzh_word_del.getAttribute('data-wzh-word')
        );
        wzh_refresh_all();
      }
    });
  }

  /**
   * 功能名称：页面初始化
   * 功能简介：首次渲染三块内容并绑定事件。
   */
  function wzh_wb_page_init() {
    wzh_refresh_all();
    wzh_bind_page_events();
  }

  wzh_win.wzh_wb_page_init = wzh_wb_page_init;
})(document, window);
