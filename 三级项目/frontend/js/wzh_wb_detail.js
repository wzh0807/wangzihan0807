/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：单词详情页脚本
 * 功能简介：从 location.search 读取 id 调 /api/wb/words/detail，渲染音标、词性、释义、
 *           词根、派生、例句与相关推荐；处理收藏（未登录跳登录）与 AI 讲解请求。
 */
(function (wzh_doc, wzh_win) {
  'use strict';

  var wzh_word_id = wzh_wb_query('id');
  var wzh_word_name = wzh_wb_query('word') || '';
  var wzh_state = {
    wzh_word: null,
    wzh_favorited: false,
    wzh_fav_loading: false,
    wzh_ai_loading: false
  };

  /**
   * 功能名称：按 id 获取元素
   * 功能简介：统一封装 document.getElementById。
   */
  function wzh_by_id(wzh_id) {
    return wzh_doc.getElementById(wzh_id);
  }

  /**
   * 功能名称：音标格式化
   * 功能简介：空值返回“—”，缺少斜杠时自动补上 /…/，用于英式与美式音标展示。
   */
  function wzh_phonetic_text(wzh_value) {
    var wzh_text = String(wzh_value || '').trim();
    if (!wzh_text) return '—';
    if (/^[\/\[]/.test(wzh_text)) return wzh_text;
    return '/' + wzh_text + '/';
  }

  /**
   * 功能名称：数组兼容转换
   * 功能简介：把接口字段安全转成数组：已是数组直接返回，JSON 字符串尝试解析，
   *           普通字符串按常见分隔符拆分。
   */
  function wzh_to_array(wzh_value) {
    if (Array.isArray(wzh_value)) return wzh_value;
    if (!wzh_value) return [];
    if (typeof wzh_value === 'string') {
      try {
        var wzh_parsed = JSON.parse(wzh_value);
        if (Array.isArray(wzh_parsed)) return wzh_parsed;
      } catch (wzh_err) {
        /* 非 JSON 字符串按分隔符拆分 */
      }
      return wzh_value.split(/[,，;；]/).filter(function (wzh_item) {
        return String(wzh_item).trim();
      });
    }
    return [];
  }

  /* ---------- 详情渲染 ---------- */

  /**
   * 功能名称：加载单词详情
   * 功能简介：无 id 或请求失败时显示中文错误与重试；成功后渲染详情并检查收藏状态。
   */
  function wzh_load_detail() {
    var wzh_body = wzh_by_id('wzh_detail_body');
    if (!wzh_body) return;

    if (!wzh_word_id) {
      wzh_body.innerHTML = wzh_wb_state_html('error', '缺少单词 id', '请从单词列表进入详情页。');
      return;
    }

    wzh_body.innerHTML = '<div class="wzh_inline_loading" style="padding-top:60px">' +
      '<span class="wzh_spinner"></span>正在读取单词详情…</div>';

    wzh_wb_get('/words/detail', { id: wzh_word_id }).then(function (wzh_data) {
      if (!wzh_data) throw new Error('单词不存在或已被删除');
      wzh_state.wzh_word = wzh_data;
      wzh_render_detail(wzh_data);
      wzh_check_favorite();
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_detail] 详情加载失败，尝试本地词表', wzh_err);
      wzh_local_detail(wzh_err && wzh_err.message ? wzh_err.message : '接口不可用');
    });
  }

  /**
   * 功能名称：本地单词兜底
   * 功能简介：接口不可用时从学习引擎的本地词表（含内置演示词）按 id 或 word 查找，
   *           合成与接口一致的详情对象后渲染，并在顶部提示当前为本地数据；
   *           仍然找不到时才显示错误重试页，避免详情页空白。
   */
  function wzh_local_detail(wzh_reason) {
    var wzh_body = wzh_by_id('wzh_detail_body');
    if (!wzh_body) return;

    var wzh_loader = wzh_win.wzh_st_load_words;
    if (typeof wzh_loader !== 'function') {
      wzh_show_detail_error(wzh_reason);
      return;
    }

    Promise.resolve(wzh_loader()).then(function (wzh_list) {
      var wzh_words = Array.isArray(wzh_list) ? wzh_list : [];
      var wzh_found = null;
      var wzh_want_name = String(wzh_word_name || '').toLowerCase();
      wzh_words.forEach(function (wzh_item) {
        if (wzh_found) return;
        if (String(wzh_item.id) === String(wzh_word_id)) wzh_found = wzh_item;
        else if (wzh_want_name && String(wzh_item.word || '').toLowerCase() === wzh_want_name) wzh_found = wzh_item;
      });
      if (!wzh_found) throw new Error('接口与本地词表都没有找到该单词');

      var wzh_related = wzh_words.filter(function (wzh_item) {
        return String(wzh_item.id) !== String(wzh_found.id);
      }).slice(0, 4).map(function (wzh_item) {
        return {
          id: wzh_item.id,
          word: wzh_item.word,
          meaning_short: wzh_item.meaning_short || wzh_item.meaning || ''
        };
      });

      var wzh_detail = {
        id: wzh_found.id,
        word: wzh_found.word,
        phonetic_uk: wzh_found.phonetic_uk,
        phonetic_us: wzh_found.phonetic_us,
        pos: wzh_found.pos,
        meaning: wzh_found.meaning,
        meaning_short: wzh_found.meaning_short,
        root: wzh_found.root,
        derivatives: wzh_found.derivatives || [],
        examples: wzh_found.examples || [],
        frequency: wzh_found.frequency,
        difficulty: wzh_found.difficulty,
        book_name: '本地演示词库',
        related: wzh_related
      };

      wzh_state.wzh_word = wzh_detail;
      wzh_render_detail(wzh_detail);
      wzh_show_local_notice();
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_detail] 本地兜底也失败', wzh_err);
      wzh_show_detail_error((wzh_err && wzh_err.message) || wzh_reason);
    });
  }

  /**
   * 功能名称：详情错误页
   * 功能简介：输出带重试按钮的错误提示，附带当前 id，方便排查。
   */
  function wzh_show_detail_error(wzh_message) {
    var wzh_body = wzh_by_id('wzh_detail_body');
    if (!wzh_body) return;
    wzh_body.innerHTML = wzh_wb_state_html(
      'error',
      '单词详情加载失败',
      (wzh_message || '请稍后重试。') + '（id：' + (wzh_word_id || '无') + '）',
      true
    );
  }

  /**
   * 功能名称：本地数据提示
   * 功能简介：在详情内容顶部插入一条黄色提示，说明后端未连接、正在展示本地词库，
   *           不影响收藏、笔记等本机功能。
   */
  function wzh_show_local_notice() {
    var wzh_body = wzh_by_id('wzh_detail_body');
    if (!wzh_body) return;
    var wzh_notice = wzh_doc.createElement('div');
    wzh_notice.style.cssText = 'margin:12px 16px 0;padding:8px 12px;border-radius:10px;' +
      'background:#fff5e2;color:#a06a1f;font-size:12px;line-height:1.5';
    wzh_notice.textContent = '后端暂未连接，当前展示本地演示词条；启动 backend 后会自动读取数据库详情。';
    wzh_body.insertBefore(wzh_notice, wzh_body.firstChild);
  }

  /**
   * 功能名称：渲染单词详情
   * 功能简介：输出主卡片、词根、派生词、例句与相关推荐区块，并更新页面标题与页头副标题。
   */
  function wzh_render_detail(wzh_word) {
    var wzh_body = wzh_by_id('wzh_detail_body');
    if (!wzh_body) return;

    var wzh_pos_list = wzh_to_array(wzh_word.pos);
    var wzh_derivatives = wzh_to_array(wzh_word.derivatives);
    var wzh_examples = wzh_to_array(wzh_word.examples);
    var wzh_related = wzh_to_array(wzh_word.related);
    var wzh_diff = wzh_wb_difficulty(wzh_word.difficulty);

    var wzh_pos_html = '';
    wzh_pos_list.forEach(function (wzh_item) {
      var wzh_text = typeof wzh_item === 'string' ? wzh_item : (wzh_item.pos || wzh_item.name || '');
      if (!wzh_text) return;
      wzh_pos_html += '<span class="wzh_pos_tag">' + wzh_wb_escape(wzh_text) + '</span>';
    });

    var wzh_example_html = '';
    wzh_examples.forEach(function (wzh_item) {
      var wzh_en = '';
      var wzh_cn = '';
      if (typeof wzh_item === 'string') {
        wzh_en = wzh_item;
      } else {
        wzh_en = wzh_item.en || wzh_item.example || wzh_item.sentence || '';
        wzh_cn = wzh_item.cn || wzh_item.zh || wzh_item.translate || '';
      }
      if (!wzh_en && !wzh_cn) return;
      wzh_example_html += '<div class="wzh_example">' +
        '<div class="wzh_example_en">' + wzh_wb_escape(wzh_en) + '</div>' +
        (wzh_cn ? '<div class="wzh_example_cn">' + wzh_wb_escape(wzh_cn) + '</div>' : '') +
        '</div>';
    });
    if (!wzh_example_html) {
      wzh_example_html = '<div class="wzh_info_text">暂无例句，后续可在后台补充。</div>';
    }

    var wzh_deriv_html = '';
    wzh_derivatives.forEach(function (wzh_item) {
      var wzh_text = typeof wzh_item === 'string' ? wzh_item : (wzh_item.word || wzh_item.name || '');
      if (!wzh_text) return;
      wzh_deriv_html += '<span class="wzh_deriv_item">' + wzh_wb_escape(wzh_text) + '</span>';
    });
    if (!wzh_deriv_html) {
      wzh_deriv_html = '<div class="wzh_info_text">暂无派生词记录。</div>';
    }

    var wzh_related_html = '';
    wzh_related.forEach(function (wzh_item) {
      wzh_related_html += '<a class="wzh_related_item" href="detail.html?id=' +
        encodeURIComponent(wzh_item.id || '') + '&word=' + encodeURIComponent(wzh_item.word || '') + '">' +
        '<div class="wzh_related_word">' + wzh_wb_escape(wzh_item.word || '—') + '</div>' +
        '<div class="wzh_related_meaning">' + wzh_wb_escape(wzh_item.meaning_short || '') + '</div>' +
        '</a>';
    });
    if (!wzh_related_html) {
      wzh_related_html = '<div class="wzh_info_text">暂无相关推荐。</div>';
    }

    var wzh_freq = Number(wzh_word.frequency) || 0;
    var wzh_meta_parts = [];
    if (wzh_word.book_name) wzh_meta_parts.push(wzh_wb_escape(wzh_word.book_name));
    if (wzh_freq > 0) wzh_meta_parts.push('词频 ' + wzh_freq);
    wzh_meta_parts.push('难度 ' + wzh_diff.wzh_label);

    wzh_body.innerHTML =
      '<section class="wzh_detail_hero wzh_reveal">' +
      '<div class="wzh_detail_top">' +
      '<div>' +
      '<h1 class="wzh_detail_word">' + wzh_wb_escape(wzh_word.word || '—') + '</h1>' +
      '<div class="wzh_detail_pos">' + (wzh_pos_html || '<span class="wzh_pos_tag">未标注词性</span>') + '</div>' +
      '</div>' +
      '<span class="wzh_tag wzh_tag_accent">难度 · ' + wzh_diff.wzh_label + '</span>' +
      '</div>' +
      '<div class="wzh_detail_phonetics">' +
      '<span class="wzh_phonetic_item"><b>UK</b><span>' + wzh_wb_escape(wzh_phonetic_text(wzh_word.phonetic_uk)) + '</span>' +
      '<button class="wzh_detail_speak" type="button" data-wzh-speak="uk" aria-label="朗读英式发音">' +
      '<img class="wzh_icon wzh_icon_sm" src="images/icons/wzh-sound.svg" alt=""></button></span>' +
      '<span class="wzh_phonetic_item"><b>US</b><span>' + wzh_wb_escape(wzh_phonetic_text(wzh_word.phonetic_us)) + '</span>' +
      '<button class="wzh_detail_speak" type="button" data-wzh-speak="us" aria-label="朗读美式发音">' +
      '<img class="wzh_icon wzh_icon_sm" src="images/icons/wzh-sound.svg" alt=""></button></span>' +
      '</div>' +
      '<div class="wzh_detail_meaning">' + wzh_wb_escape(wzh_word.meaning || '暂无释义') + '</div>' +
      '<div class="wzh_detail_short">' + wzh_meta_parts.join(' · ') + '</div>' +
      '<div class="wzh_detail_actions">' +
      '<button id="wzh_detail_fav" class="wzh_btn wzh_btn_soft" type="button">' +
      '<img class="wzh_icon" src="images/icons/wb-star.svg" alt="">收藏</button>' +
      '<button id="wzh_detail_wordbook" class="wzh_btn wzh_btn_ghost" type="button">加入生词本</button>' +
      '<button id="wzh_detail_mastered" class="wzh_btn wzh_btn_ghost" type="button">标记已掌握</button>' +
      '<button id="wzh_detail_ai" class="wzh_btn wzh_btn_primary" type="button">' +
      '<img class="wzh_icon" src="images/icons/wb-word.svg" alt="">AI 讲解</button>' +
      '</div>' +
      '</section>' +

      '<section id="wzh_ai_box" class="wzh_ai_card wzh_hidden">' +
      '<div class="wzh_ai_head">' +
      '<span class="wzh_ai_title"><img class="wzh_icon" src="images/icons/wb-word.svg" alt="">AI 讲解</span>' +
      '<span id="wzh_ai_source" class="wzh_tag">等待生成</span>' +
      '</div>' +
      '<div id="wzh_ai_reply" class="wzh_ai_reply">点击上方“AI 讲解”查看词根、记忆法与例句。</div>' +
      '</section>' +

      '<section class="wzh_info_card wzh_reveal wzh_reveal_d1">' +
      '<div class="wzh_info_head"><img class="wzh_icon" src="images/icons/wb-word.svg" alt="">词根词缀</div>' +
      '<div class="wzh_root_box">' + wzh_wb_escape(wzh_word.root || '暂无词根信息') + '</div>' +
      '</section>' +

      '<section class="wzh_info_card wzh_reveal wzh_reveal_d2">' +
      '<div class="wzh_info_head"><img class="wzh_icon" src="images/icons/wb-book.svg" alt="">派生词</div>' +
      '<div class="wzh_deriv_list">' + wzh_deriv_html + '</div>' +
      '</section>' +

      '<section class="wzh_info_card wzh_reveal wzh_reveal_d3">' +
      '<div class="wzh_info_head"><img class="wzh_icon" src="images/icons/wb-search.svg" alt="">例句</div>' +
      wzh_example_html +
      '</section>' +

      '<section class="wzh_info_card wzh_reveal">' +
      '<div class="wzh_info_head"><img class="wzh_icon" src="images/icons/wb-word.svg" alt="">我的笔记</div>' +
      '<textarea id="wzh_detail_note" class="wzh_input" rows="3" placeholder="记录记忆法、易错点、搭配用法…" style="width:100%;resize:vertical"></textarea>' +
      '<div class="wzh_note_foot">' +
      '<span id="wzh_detail_note_tip" class="wzh_info_text">笔记只保存在本机</span>' +
      '<button id="wzh_detail_note_save" class="wzh_btn wzh_btn_soft wzh_btn_sm" type="button">保存笔记</button>' +
      '</div>' +
      '</section>' +

      '<section class="wzh_info_card wzh_reveal">' +
      '<div class="wzh_info_head"><img class="wzh_icon" src="images/icons/wb-book.svg" alt="">相关推荐</div>' +
      '<div class="wzh_related">' + wzh_related_html + '</div>' +
      '</section>';

    wzh_doc.title = (wzh_word.word || '单词详情') + ' · 词蓝单词';
    var wzh_sub = wzh_doc.querySelector('.wzh_head_sub');
    if (wzh_sub) wzh_sub.textContent = wzh_word.book_name || '音标 · 释义 · 例句 · AI 讲解';

    wzh_bind_detail_events();
    wzh_set_fav_btn();
  }

  /* ---------- 收藏 ---------- */

  /**
   * 功能名称：查询收藏状态
   * 功能简介：已登录时读取第一页收藏（最多 200 条），判断当前单词是否已收藏并更新按钮。
   */
  function wzh_check_favorite() {
    wzh_state.wzh_favorited = false;
    wzh_set_fav_btn();
    if (!wzh_wb_is_login() || !wzh_word_id) return;

    wzh_wb_get('/favorites', { page: 1, size: 200 }).then(function (wzh_data) {
      var wzh_list = (wzh_data && wzh_data.list) || [];
      wzh_state.wzh_favorited = wzh_list.some(function (wzh_item) {
        return String(wzh_item.id || wzh_item.word_id) === String(wzh_word_id);
      });
      wzh_set_fav_btn();
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_detail] 收藏状态查询失败', wzh_err);
    });
  }

  /**
   * 功能名称：更新收藏按钮
   * 功能简介：按登录与收藏状态切换按钮文案、图标高亮与禁用态，避免重复点击。
   */
  function wzh_set_fav_btn() {
    var wzh_btn = wzh_by_id('wzh_detail_fav');
    if (!wzh_btn) return;
    wzh_btn.disabled = wzh_state.wzh_fav_loading;
    if (wzh_state.wzh_fav_loading) {
      wzh_btn.className = 'wzh_btn wzh_btn_soft';
      wzh_btn.innerHTML = '<span class="wzh_spinner"></span>处理中';
      return;
    }
    wzh_btn.className = 'wzh_btn wzh_btn_soft' + (wzh_state.wzh_favorited ? ' wzh_fav_btn_active' : '');
    wzh_btn.innerHTML = '<img class="wzh_icon" src="images/icons/wb-star.svg" alt="">' +
      (wzh_state.wzh_favorited ? '已收藏' : '收藏');
  }

  /**
   * 功能名称：切换收藏
   * 功能简介：未登录时提示并跳转登录页；已登录时调用 /api/wb/favorites/toggle，
   *           按返回的 favorited 更新按钮并给出中文 toast。
   */
  function wzh_toggle_favorite() {
    if (wzh_state.wzh_fav_loading) return;
    if (!wzh_wb_is_login()) {
      wzh_wb_toast('请先登录后再收藏单词', 'info');
      wzh_wb_go_login();
      return;
    }
    if (!wzh_word_id) return;

    wzh_state.wzh_fav_loading = true;
    wzh_set_fav_btn();

    wzh_wb_post('/favorites/toggle', { word_id: wzh_word_id }).then(function (wzh_data) {
      wzh_state.wzh_fav_loading = false;
      wzh_state.wzh_favorited = !!(wzh_data && wzh_data.favorited);
      wzh_set_fav_btn();
      wzh_wb_toast(wzh_state.wzh_favorited ? '已加入收藏' : '已取消收藏', 'success');
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_detail] 收藏切换失败', wzh_err);
      wzh_state.wzh_fav_loading = false;
      wzh_set_fav_btn();
      if (wzh_err.wzh_code === 401) {
        wzh_wb_login_clear();
        wzh_wb_toast('登录已失效，请重新登录', 'error');
        wzh_wb_go_login();
        return;
      }
      wzh_wb_toast(wzh_err.message || '收藏失败，请稍后重试', 'error');
    });
  }

  /* ---------- AI 讲解 ---------- */

  /**
   * 功能名称：请求 AI 讲解
   * 功能简介：调用 /api/wb/ai/explain，展示大模型或本地讲解结果；加载与失败均有中文提示。
   */
  function wzh_ai_explain() {
    if (wzh_state.wzh_ai_loading || !wzh_state.wzh_word) return;
    var wzh_btn = wzh_by_id('wzh_detail_ai');
    var wzh_box = wzh_by_id('wzh_ai_box');
    var wzh_reply = wzh_by_id('wzh_ai_reply');
    var wzh_source = wzh_by_id('wzh_ai_source');

    wzh_state.wzh_ai_loading = true;
    if (wzh_btn) {
      wzh_btn.disabled = true;
      wzh_btn.innerHTML = '<span class="wzh_spinner"></span>生成中';
    }
    if (wzh_box) wzh_box.classList.remove('wzh_hidden');
    if (wzh_reply) wzh_reply.innerHTML = '<span class="wzh_spinner"></span> AI 正在组织讲解，请稍候…';
    if (wzh_source) wzh_source.textContent = '生成中';

    wzh_wb_post('/ai/explain', {
      word: wzh_state.wzh_word.word || '',
      meaning: wzh_state.wzh_word.meaning || ''
    }).then(function (wzh_data) {
      wzh_state.wzh_ai_loading = false;
      if (wzh_btn) {
        wzh_btn.disabled = false;
        wzh_btn.innerHTML = '<img class="wzh_icon" src="images/icons/wb-word.svg" alt="">AI 讲解';
      }
      var wzh_safe = wzh_data || {};
      if (wzh_reply) wzh_reply.textContent = wzh_safe.reply || '接口没有返回讲解内容。';
      if (wzh_source) {
        wzh_source.textContent = (wzh_safe.source === 'llm' ? '大模型生成' : '本地词库讲解') +
          (wzh_safe.model ? ' · ' + wzh_safe.model : '');
      }
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_detail] AI 讲解失败', wzh_err);
      wzh_state.wzh_ai_loading = false;
      if (wzh_btn) {
        wzh_btn.disabled = false;
        wzh_btn.innerHTML = '<img class="wzh_icon" src="images/icons/wb-word.svg" alt="">AI 讲解';
      }
      if (wzh_reply) wzh_reply.textContent = '讲解生成失败：' + (wzh_err.message || '请稍后重试。');
      if (wzh_source) wzh_source.textContent = '失败';
      wzh_wb_toast(wzh_err.message || 'AI 讲解失败，请稍后重试', 'error');
    });
  }

  /* ---------- 事件 ---------- */

  /**
   * 功能名称：绑定详情页事件
   * 功能简介：为动态渲染出的收藏按钮与 AI 讲解按钮绑定点击事件。
   */
  function wzh_bind_detail_events() {
    var wzh_fav = wzh_by_id('wzh_detail_fav');
    var wzh_ai = wzh_by_id('wzh_detail_ai');
    if (wzh_fav) wzh_fav.addEventListener('click', wzh_toggle_favorite);
    if (wzh_ai) wzh_ai.addEventListener('click', wzh_ai_explain);

    // 生词本 / 已掌握 / 本地笔记
    var wzh_wordbook_btn = wzh_by_id('wzh_detail_wordbook');
    var wzh_mastered_btn = wzh_by_id('wzh_detail_mastered');
    var wzh_note_btn = wzh_by_id('wzh_detail_note_save');
    if (wzh_wordbook_btn) wzh_wordbook_btn.addEventListener('click', wzh_toggle_wordbook);
    if (wzh_mastered_btn) wzh_mastered_btn.addEventListener('click', wzh_toggle_mastered);
    if (wzh_note_btn) wzh_note_btn.addEventListener('click', wzh_save_note);
    wzh_paint_memory();

    // 音标旁的发音按钮：按 data-wzh-speak 选择英音或美音
    Array.prototype.forEach.call(wzh_doc.querySelectorAll('[data-wzh-speak]'), function (wzh_btn) {
      wzh_btn.addEventListener('click', function () {
        if (!wzh_state.wzh_word) return;
        wzh_wb_speak(wzh_state.wzh_word.word, wzh_btn.getAttribute('data-wzh-speak'));
      });
    });
  }

  /**
   * 功能名称：切换生词本
   * 功能简介：当前单词未在生词本时加入，已在则移出，并刷新按钮文字与提示。
   */
  function wzh_toggle_wordbook() {
    if (!wzh_state.wzh_word) return;
    var wzh_id = wzh_state.wzh_word.id;
    if (wzh_mem_wordbook_has(wzh_id)) {
      wzh_mem_wordbook_remove(wzh_id);
      wzh_wb_toast('已移出生词本', 'info');
    } else {
      wzh_mem_wordbook_add(wzh_state.wzh_word);
      wzh_wb_toast('已加入生词本，可在「我的 → 生词本」查看', 'success');
    }
    wzh_paint_memory();
  }

  /**
   * 功能名称：切换已掌握
   * 功能简介：标记后该单词不再出现在学习与复习队列；再次点击取消标记。
   */
  function wzh_toggle_mastered() {
    if (!wzh_state.wzh_word) return;
    var wzh_on = wzh_mem_mastered_toggle(wzh_state.wzh_word.id);
    wzh_wb_toast(wzh_on ? '已标记为掌握，不再安排复习' : '已取消掌握标记', wzh_on ? 'success' : 'info');
    wzh_paint_memory();
  }

  /**
   * 功能名称：保存单词笔记
   * 功能简介：把文本框内容写入本地笔记；内容为空时删除该词笔记，并提示结果。
   */
  function wzh_save_note() {
    if (!wzh_state.wzh_word) return;
    var wzh_area = wzh_by_id('wzh_detail_note');
    wzh_mem_notes_save(wzh_state.wzh_word.id, wzh_state.wzh_word.word, wzh_area ? wzh_area.value : '');
    var wzh_tip = wzh_by_id('wzh_detail_note_tip');
    if (wzh_tip) wzh_tip.textContent = '笔记已保存 · ' + new Date().toISOString().slice(0, 10);
    wzh_wb_toast('笔记已保存', 'success');
  }

  /**
   * 功能名称：刷新记忆状态
   * 功能简介：根据生词本、已掌握与笔记数据更新按钮文字、配色和笔记输入框内容。
   */
  function wzh_paint_memory() {
    var wzh_word = wzh_state.wzh_word;
    if (!wzh_word) return;
    var wzh_wordbook_btn = wzh_by_id('wzh_detail_wordbook');
    var wzh_mastered_btn = wzh_by_id('wzh_detail_mastered');
    var wzh_note = wzh_by_id('wzh_detail_note');
    var wzh_in_book = wzh_mem_wordbook_has(wzh_word.id);
    var wzh_mastered = wzh_mem_mastered_is(wzh_word.id);

    if (wzh_wordbook_btn) {
      wzh_wordbook_btn.textContent = wzh_in_book ? '已在生词本' : '加入生词本';
      wzh_wordbook_btn.classList.toggle('wzh_btn_soft', wzh_in_book);
      wzh_wordbook_btn.classList.toggle('wzh_btn_ghost', !wzh_in_book);
    }
    if (wzh_mastered_btn) {
      wzh_mastered_btn.textContent = wzh_mastered ? '已掌握' : '标记已掌握';
      wzh_mastered_btn.classList.toggle('wzh_btn_soft', wzh_mastered);
      wzh_mastered_btn.classList.toggle('wzh_btn_ghost', !wzh_mastered);
    }
    if (wzh_note) {
      wzh_note.value = wzh_mem_note_get(wzh_word.id);
    }
  }

  /**
   * 功能名称：详情页初始化
   * 功能简介：渲染底部导航、绑定错误重试事件并开始加载详情数据。
   */
  function wzh_init() {
    wzh_wb_render_nav('list');

    var wzh_body = wzh_by_id('wzh_detail_body');
    if (wzh_body) {
      wzh_body.addEventListener('click', function (wzh_event) {
        var wzh_target = wzh_event.target;
        if (wzh_target && wzh_target.getAttribute && wzh_target.getAttribute('data-wzh-retry')) {
          wzh_load_detail();
        }
      });
    }

    wzh_load_detail();
    // MySQL 状态快照到达后刷新生词本/已掌握/笔记按钮状态
    if (wzh_win.wzh_state_ready && typeof wzh_win.wzh_state_ready.then === 'function') {
      wzh_win.wzh_state_ready.then(wzh_paint_memory);
    }
  }

  if (wzh_doc.readyState === 'loading') {
    wzh_doc.addEventListener('DOMContentLoaded', wzh_init);
  } else {
    wzh_init();
  }
})(document, window);
