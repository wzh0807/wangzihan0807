/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：首页交互脚本
 * 功能简介：渲染问候语与登录状态、每日单词、学习统计、词书自动轮播、分类 tab
 *           与推荐词书卡片，并绘制 canvas 粒子连线背景；接口失败时给出中文提示与重试。
 */
(function (wzh_doc, wzh_win) {
  'use strict';

  var wzh_state = {
    wzh_books: [],
    wzh_categories: [],
    wzh_words: [],
    wzh_active_cat: 'all',
    wzh_slide: 0,
    wzh_timer: null,
    wzh_daily_index: 0
  };

  /**
   * 功能名称：按 id 获取元素
   * 功能简介：封装 document.getElementById，便于页面统一调用。
   */
  function wzh_by_id(wzh_id) {
    return wzh_doc.getElementById(wzh_id);
  }

  /* ---------- 问候区 ---------- */

  /**
   * 功能名称：渲染问候与用户信息
   * 功能简介：按当前时间显示问候语和日期；已登录时展示昵称与首字母头像，
   *           未登录时显示“登录 / 我的”并链接到个人中心。
   */
  function wzh_render_greeting() {
    var wzh_user = wzh_wb_user_get();
    var wzh_hi = wzh_wb_greeting();
    var wzh_name = '登录 / 我的';
    var wzh_initial = 'W';

    if (wzh_user) {
      wzh_name = wzh_user.nickname || wzh_user.username || '同学';
      wzh_initial = String(wzh_name).trim().charAt(0).toUpperCase() || 'W';
    } else {
      wzh_hi += '，同学';
    }

    var wzh_hi_el = wzh_by_id('wzh_greet_hi');
    var wzh_date_el = wzh_by_id('wzh_greet_date');
    var wzh_name_el = wzh_by_id('wzh_greet_name');
    var wzh_avatar_el = wzh_by_id('wzh_greet_avatar');

    if (wzh_hi_el) wzh_hi_el.textContent = wzh_hi;
    if (wzh_date_el) wzh_date_el.textContent = wzh_wb_today_text();
    if (wzh_name_el) wzh_name_el.textContent = wzh_name;
    if (wzh_avatar_el) wzh_avatar_el.textContent = wzh_initial;
  }

  /* ---------- 每日单词 ---------- */

  /**
   * 功能名称：加载每日单词数据
   * 功能简介：请求 /api/wb/words/list 取 8 个单词缓存到 state，成功后按日期选一个展示。
   */
  function wzh_load_daily() {
    wzh_wb_get('/words/list', { page: 1, size: 8 }).then(function (wzh_data) {
      var wzh_list = (wzh_data && wzh_data.list) || [];
      wzh_state.wzh_words = wzh_list;
      wzh_state.wzh_daily_index = wzh_list.length ? new Date().getDate() % wzh_list.length : 0;
      wzh_render_daily();
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_index] 每日单词加载失败', wzh_err);
      var wzh_word_el = wzh_by_id('wzh_daily_word');
      var wzh_phonetic_el = wzh_by_id('wzh_daily_phonetic');
      var wzh_meaning_el = wzh_by_id('wzh_daily_meaning');
      if (wzh_word_el) wzh_word_el.textContent = '每日单词';
      if (wzh_phonetic_el) wzh_phonetic_el.textContent = '接口未连接';
      if (wzh_meaning_el) wzh_meaning_el.textContent = '暂时无法读取单词，请确认后端已在 8807 端口启动。';
    });
  }

  /**
   * 功能名称：渲染每日单词卡片
   * 功能简介：把当前索引的单词写入卡片，并更新详情页跳转链接与弹出动画。
   */
  function wzh_render_daily() {
    var wzh_list = wzh_state.wzh_words;
    if (!wzh_list.length) {
      var wzh_empty_word = wzh_by_id('wzh_daily_word');
      var wzh_empty_meaning = wzh_by_id('wzh_daily_meaning');
      if (wzh_empty_word) wzh_empty_word.textContent = '暂无单词';
      if (wzh_empty_meaning) wzh_empty_meaning.textContent = '词库还没有数据，登录后台导入单词后再来看看。';
      return;
    }

    var wzh_word = wzh_list[wzh_state.wzh_daily_index % wzh_list.length];
    var wzh_word_el = wzh_by_id('wzh_daily_word');
    var wzh_phonetic_el = wzh_by_id('wzh_daily_phonetic');
    var wzh_meaning_el = wzh_by_id('wzh_daily_meaning');
    var wzh_link_el = wzh_by_id('wzh_daily_link');

    if (wzh_word_el) {
      wzh_word_el.textContent = wzh_word.word || '—';
      wzh_word_el.style.animation = 'none';
      void wzh_word_el.offsetWidth;
      wzh_word_el.style.animation = 'wzh_pop .42s var(--wzh_ease)';
    }
    if (wzh_phonetic_el) {
      var wzh_phonetic = wzh_word.phonetic_us || wzh_word.phonetic_uk || '';
      wzh_phonetic_el.textContent = wzh_phonetic || '暂无音标';
    }
    if (wzh_meaning_el) {
      wzh_meaning_el.textContent = wzh_word.meaning_short || '暂无释义';
    }
    if (wzh_link_el) {
      wzh_link_el.href = 'detail.html?id=' + encodeURIComponent(wzh_word.id || '');
    }
  }

  /* ---------- 学习统计 ---------- */

  /**
   * 功能名称：加载并渲染统计数字
   * 功能简介：请求 /api/wb/stats，用数字滚动动画展示单词、词书、用户与收藏总数。
   */
  function wzh_load_stats() {
    wzh_wb_get('/stats').then(function (wzh_data) {
      var wzh_data_safe = wzh_data || {};
      wzh_wb_count_up(wzh_by_id('wzh_stat_words'), wzh_data_safe.wordCount || 0);
      wzh_wb_count_up(wzh_by_id('wzh_stat_books'), wzh_data_safe.bookCount || 0);
      wzh_wb_count_up(wzh_by_id('wzh_stat_users'), wzh_data_safe.userCount || 0);
      wzh_wb_count_up(wzh_by_id('wzh_stat_favorites'), wzh_data_safe.favoriteCount || 0);
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_index] 统计数据加载失败', wzh_err);
      ['wzh_stat_words', 'wzh_stat_books', 'wzh_stat_users', 'wzh_stat_favorites'].forEach(function (wzh_id) {
        var wzh_el = wzh_by_id(wzh_id);
        if (wzh_el) wzh_el.textContent = '0';
      });
    });
  }

  /* ---------- 词书轮播 ---------- */

  /**
   * 功能名称：加载分类与词书
   * 功能简介：并行请求 /api/wb/categories 与 /api/wb/books，成功后渲染轮播、
   *           分类 tab 和推荐词书；失败时在对应区域显示中文错误与重试按钮。
   */
  function wzh_load_books() {
    var wzh_carousel = wzh_by_id('wzh_carousel');
    if (wzh_carousel) {
      wzh_carousel.querySelector('.wzh_carousel_track').innerHTML =
        '<div class="wzh_slide"><div class="wzh_slide_info"><div class="wzh_slide_name">正在加载词书…</div>' +
        '<div class="wzh_slide_desc">请稍候，正在读取 /api/wb/books</div></div></div>';
    }
    var wzh_grid = wzh_by_id('wzh_book_grid');
    if (wzh_grid) {
      wzh_grid.innerHTML = '<div class="wzh_inline_loading" style="grid-column:1/-1"><span class="wzh_spinner"></span>正在加载推荐词书…</div>';
    }

    Promise.all([
      wzh_wb_get('/categories').catch(function (wzh_err) {
        console.error('[wzh_wb_index] 分类加载失败', wzh_err);
        return [];
      }),
      wzh_wb_get('/books').catch(function (wzh_err) {
        console.error('[wzh_wb_index] 词书加载失败', wzh_err);
        return null;
      })
    ]).then(function (wzh_result) {
      wzh_state.wzh_categories = wzh_result[0] || [];
      var wzh_books = wzh_result[1];

      if (!wzh_books) {
        wzh_show_books_error();
        wzh_show_carousel_error();
        return;
      }

      wzh_state.wzh_books = wzh_books.slice().sort(function (wzh_a, wzh_b) {
        return (Number(wzh_b.users) || 0) - (Number(wzh_a.users) || 0);
      });
      wzh_render_categories();
      wzh_render_carousel();
      wzh_render_books();
    });
  }

  /**
   * 功能名称：渲染错误占位
   * 功能简介：词书请求失败时，在推荐词书区域输出中文错误卡片和重试按钮。
   */
  function wzh_show_books_error() {
    var wzh_grid = wzh_by_id('wzh_book_grid');
    if (!wzh_grid) return;
    wzh_grid.innerHTML = '<div style="grid-column:1/-1">' +
      wzh_wb_state_html('error', '词书加载失败', '请确认后端服务已启动（端口 8807）后重试。', true) +
      '</div>';
  }

  /**
   * 功能名称：渲染轮播错误占位
   * 功能简介：轮播区域加载失败时显示简短中文提示，可点击下方推荐区重试。
   */
  function wzh_show_carousel_error() {
    var wzh_track = wzh_by_id('wzh_carousel_track');
    if (!wzh_track) return;
    wzh_track.innerHTML = '<div class="wzh_slide"><div class="wzh_slide_info">' +
      '<div class="wzh_slide_name">词书暂时加载失败</div>' +
      '<div class="wzh_slide_desc">请确认后端 8807 端口已启动，再刷新页面。</div></div></div>';
  }

  /**
   * 功能名称：渲染轮播
   * 功能简介：取前 5 本词书生成幻灯片与指示点，启动自动播放并绑定指示点切换。
   */
  function wzh_render_carousel() {
    var wzh_track = wzh_by_id('wzh_carousel_track');
    var wzh_dots = wzh_by_id('wzh_dots');
    if (!wzh_track || !wzh_dots) return;

    var wzh_books = wzh_state.wzh_books.slice(0, 5);
    if (!wzh_books.length) {
      wzh_track.innerHTML = '<div class="wzh_slide"><div class="wzh_slide_info">' +
        '<div class="wzh_slide_name">暂无词书</div>' +
        '<div class="wzh_slide_desc">后台还没有词书数据，导入后即可在这里轮播展示。</div></div></div>';
      wzh_dots.innerHTML = '';
      return;
    }

    var wzh_html = '';
    var wzh_dot_html = '';
    wzh_books.forEach(function (wzh_book, wzh_index) {
      var wzh_progress = Math.max(0, Math.min(100, Number(wzh_book.progress) || 0));
      wzh_html += '<a class="wzh_slide" href="list.html?book_id=' + encodeURIComponent(wzh_book.id || '') +
        '&name=' + encodeURIComponent(wzh_book.name || '') + '">' +
        '<div class="wzh_slide_cover ' + wzh_wb_cover_class(wzh_book.id) + '">' +
        '<img class="wzh_icon" src="images/icons/wb-book.svg" alt="">' +
        '<span class="wzh_slide_cover_text">' + wzh_wb_escape(wzh_book.name || '词书') + '</span>' +
        '</div>' +
        '<div class="wzh_slide_info">' +
        '<div class="wzh_slide_name">' + wzh_wb_escape(wzh_book.name || '未命名词书') + '</div>' +
        '<div class="wzh_slide_desc">' + wzh_wb_escape(wzh_book.description || '暂无简介') + '</div>' +
        '<div class="wzh_slide_meta">' +
        '<span class="wzh_tag">' + wzh_wb_escape(wzh_book.level || '通用') + '</span>' +
        '<span class="wzh_tag wzh_tag_accent">' + (Number(wzh_book.total_words) || 0) + ' 词</span>' +
        '</div>' +
        '<div class="wzh_slide_foot">' +
        '<span>已学 <b>' + wzh_progress + '%</b></span>' +
        '<span class="wzh_slide_bar"><i style="width:' + wzh_progress + '%"></i></span>' +
        '</div>' +
        '</div></a>';

      wzh_dot_html += '<button class="wzh_dot' + (wzh_index === 0 ? ' wzh_dot_active' : '') +
        '" type="button" data-wzh-slide="' + wzh_index + '" aria-label="第 ' + (wzh_index + 1) + ' 张"></button>';
    });

    wzh_track.innerHTML = wzh_html;
    wzh_dots.innerHTML = wzh_dot_html;
    wzh_state.wzh_slide = 0;
    wzh_track.style.transform = 'translateX(0)';

    wzh_dots.onclick = function (wzh_event) {
      var wzh_target = wzh_event.target;
      if (!wzh_target || !wzh_target.getAttribute) return;
      var wzh_value = wzh_target.getAttribute('data-wzh-slide');
      if (wzh_value === null) return;
      wzh_go_slide(parseInt(wzh_value, 10));
      wzh_start_auto();
    };

    wzh_start_auto();
  }

  /**
   * 功能名称：切换轮播帧
   * 功能简介：按索引平移轨道并同步高亮指示点。
   */
  function wzh_go_slide(wzh_index) {
    var wzh_track = wzh_by_id('wzh_carousel_track');
    var wzh_dots = wzh_by_id('wzh_dots');
    if (!wzh_track || !wzh_dots) return;
    var wzh_total = wzh_dots.children.length;
    if (!wzh_total) return;
    if (wzh_index < 0) wzh_index = wzh_total - 1;
    if (wzh_index >= wzh_total) wzh_index = 0;
    wzh_state.wzh_slide = wzh_index;
    wzh_track.style.transform = 'translateX(-' + (wzh_index * 100) + '%)';
    for (var wzh_i = 0; wzh_i < wzh_total; wzh_i++) {
      wzh_dots.children[wzh_i].classList.toggle('wzh_dot_active', wzh_i === wzh_index);
    }
  }

  /**
   * 功能名称：启动自动轮播
   * 功能简介：每 4.2 秒切换到下一张；少于 2 张时不动画，重复调用会先清除旧定时器。
   */
  function wzh_start_auto() {
    wzh_stop_auto();
    var wzh_dots = wzh_by_id('wzh_dots');
    var wzh_total = wzh_dots ? wzh_dots.children.length : 0;
    if (wzh_total < 2) return;
    wzh_state.wzh_timer = wzh_win.setInterval(function () {
      wzh_go_slide(wzh_state.wzh_slide + 1);
    }, 4200);
  }

  /**
   * 功能名称：停止自动轮播
   * 功能简介：清除当前定时器，用于鼠标悬停或页面离开时暂停。
   */
  function wzh_stop_auto() {
    if (wzh_state.wzh_timer) {
      wzh_win.clearInterval(wzh_state.wzh_timer);
      wzh_state.wzh_timer = null;
    }
  }

  /* ---------- 分类与词书卡片 ---------- */

  /**
   * 功能名称：渲染分类 tab
   * 功能简介：输出“全部”+ 接口分类按钮；点击后按 category_id 本地过滤词书。
   */
  function wzh_render_categories() {
    var wzh_tabs = wzh_by_id('wzh_category_tabs');
    if (!wzh_tabs) return;
    var wzh_html = '<button class="wzh_chip' + (wzh_state.wzh_active_cat === 'all' ? ' wzh_chip_active' : '') +
      '" type="button" data-wzh-cat="all">全部</button>';
    wzh_state.wzh_categories.forEach(function (wzh_item) {
      var wzh_active = wzh_state.wzh_active_cat === wzh_item.id ? ' wzh_chip_active' : '';
      wzh_html += '<button class="wzh_chip' + wzh_active + '" type="button" data-wzh-cat="' +
        wzh_wb_escape(wzh_item.id) + '">' + wzh_wb_escape(wzh_item.name || '未命名') + '</button>';
    });
    wzh_tabs.innerHTML = wzh_html;

    wzh_tabs.onclick = function (wzh_event) {
      var wzh_target = wzh_event.target;
      if (!wzh_target || !wzh_target.getAttribute) return;
      var wzh_cat = wzh_target.getAttribute('data-wzh-cat');
      if (!wzh_cat) return;
      wzh_state.wzh_active_cat = wzh_cat;
      wzh_render_categories();
      wzh_render_books();
    };
  }

  /**
   * 功能名称：渲染推荐词书
   * 功能简介：按当前分类过滤后生成两列词书卡片，展示等级、词数、评分与进度；
   *           无数据时显示空态，计数同步到标题右侧。
   */
  function wzh_render_books() {
    var wzh_grid = wzh_by_id('wzh_book_grid');
    var wzh_count = wzh_by_id('wzh_book_count');
    if (!wzh_grid) return;

    var wzh_books = wzh_state.wzh_books.filter(function (wzh_book) {
      return wzh_state.wzh_active_cat === 'all' || wzh_book.category_id === wzh_state.wzh_active_cat;
    });

    if (wzh_count) wzh_count.textContent = '共 ' + wzh_books.length + ' 本';

    if (!wzh_books.length) {
      wzh_grid.innerHTML = '<div style="grid-column:1/-1">' +
        wzh_wb_state_html('empty', '这个分类还没有词书', '换一个分类看看，或稍后再来。') +
        '</div>';
      return;
    }

    var wzh_html = '';
    wzh_books.forEach(function (wzh_book) {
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
    wzh_grid.innerHTML = wzh_html;
  }

  /* ---------- canvas 粒子背景 ---------- */

  /**
   * 功能名称：canvas 粒子背景
   * 功能简介：按容器宽度和窗口高度生成 24–54 个缓慢漂浮的圆点，近距离圆点连线；
   *           使用 requestAnimationFrame 持续绘制，窗口尺寸变化时重建。
   */
  function wzh_init_canvas() {
    var wzh_canvas = wzh_by_id('wzh_canvas');
    if (!wzh_canvas) return;
    var wzh_ctx = wzh_canvas.getContext('2d');
    if (!wzh_ctx) return;

    var wzh_points = [];
    var wzh_width = 0;
    var wzh_height = 0;
    var wzh_dpr = Math.min(wzh_win.devicePixelRatio || 1, 2);
    var wzh_reduced = wzh_win.matchMedia && wzh_win.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /**
     * 功能名称：初始化粒子
     * 功能简介：按画布面积计算粒子数量，随机生成位置、速度、半径与透明度。
     */
    function wzh_build_points() {
      wzh_points = [];
      var wzh_count = Math.round((wzh_width * wzh_height) / 15000);
      wzh_count = Math.max(24, Math.min(54, wzh_count));
      for (var wzh_i = 0; wzh_i < wzh_count; wzh_i++) {
        wzh_points.push({
          wzh_x: Math.random() * wzh_width,
          wzh_y: Math.random() * wzh_height,
          wzh_r: 1 + Math.random() * 2.2,
          wzh_vx: (Math.random() - 0.5) * 0.28,
          wzh_vy: (Math.random() - 0.5) * 0.28,
          wzh_a: 0.25 + Math.random() * 0.4
        });
      }
    }

    /**
     * 功能名称：适配画布尺寸
     * 功能简介：读取 CSS 宽度并按 devicePixelRatio 缩放，重置画布并重建粒子。
     */
    function wzh_resize_canvas() {
      var wzh_rect = wzh_canvas.getBoundingClientRect();
      wzh_width = wzh_rect.width || wzh_win.innerWidth;
      wzh_height = wzh_win.innerHeight;
      wzh_canvas.width = Math.round(wzh_width * wzh_dpr);
      wzh_canvas.height = Math.round(wzh_height * wzh_dpr);
      wzh_canvas.style.height = wzh_height + 'px';
      wzh_ctx.setTransform(wzh_dpr, 0, 0, wzh_dpr, 0, 0);
      wzh_build_points();
    }

    /**
     * 功能名称：绘制一帧
     * 功能简介：清空画布、更新粒子位置（边界反弹），绘制圆点与距离小于 108px 的连线。
     */
    function wzh_draw() {
      wzh_ctx.clearRect(0, 0, wzh_width, wzh_height);
      var wzh_i;
      var wzh_j;
      for (wzh_i = 0; wzh_i < wzh_points.length; wzh_i++) {
        var wzh_point = wzh_points[wzh_i];
        wzh_point.wzh_x += wzh_point.wzh_vx;
        wzh_point.wzh_y += wzh_point.wzh_vy;
        if (wzh_point.wzh_x < 0 || wzh_point.wzh_x > wzh_width) wzh_point.wzh_vx *= -1;
        if (wzh_point.wzh_y < 0 || wzh_point.wzh_y > wzh_height) wzh_point.wzh_vy *= -1;
        wzh_ctx.beginPath();
        wzh_ctx.arc(wzh_point.wzh_x, wzh_point.wzh_y, wzh_point.wzh_r, 0, Math.PI * 2);
        wzh_ctx.fillStyle = 'rgba(36, 114, 242, ' + wzh_point.wzh_a + ')';
        wzh_ctx.fill();
      }
      for (wzh_i = 0; wzh_i < wzh_points.length; wzh_i++) {
        for (wzh_j = wzh_i + 1; wzh_j < wzh_points.length; wzh_j++) {
          var wzh_a = wzh_points[wzh_i];
          var wzh_b = wzh_points[wzh_j];
          var wzh_dx = wzh_a.wzh_x - wzh_b.wzh_x;
          var wzh_dy = wzh_a.wzh_y - wzh_b.wzh_y;
          var wzh_dist = Math.sqrt(wzh_dx * wzh_dx + wzh_dy * wzh_dy);
          if (wzh_dist < 108) {
            wzh_ctx.beginPath();
            wzh_ctx.moveTo(wzh_a.wzh_x, wzh_a.wzh_y);
            wzh_ctx.lineTo(wzh_b.wzh_x, wzh_b.wzh_y);
            wzh_ctx.strokeStyle = 'rgba(59, 130, 246, ' + (0.16 * (1 - wzh_dist / 108)) + ')';
            wzh_ctx.lineWidth = 1;
            wzh_ctx.stroke();
          }
        }
      }
      if (!wzh_reduced) wzh_win.requestAnimationFrame(wzh_draw);
    }

    wzh_resize_canvas();
    wzh_draw();
    wzh_win.addEventListener('resize', wzh_resize_canvas);
  }

  /* ---------- 初始化 ---------- */

  /**
   * 功能名称：首页初始化
   * 功能简介：渲染底部导航与问候，启动粒子背景，并并行加载统计、每日单词和词书数据。
   */
  function wzh_init() {
    wzh_wb_render_nav('index');
    wzh_render_greeting();
    wzh_init_canvas();
    wzh_load_stats();
    wzh_load_daily();
    wzh_load_books();

    var wzh_carousel = wzh_by_id('wzh_carousel');
    if (wzh_carousel) {
      wzh_carousel.addEventListener('mouseenter', wzh_stop_auto);
      wzh_carousel.addEventListener('mouseleave', wzh_start_auto);
      wzh_carousel.addEventListener('touchstart', wzh_stop_auto, { passive: true });
      wzh_carousel.addEventListener('touchend', wzh_start_auto, { passive: true });
    }

    var wzh_refresh = wzh_by_id('wzh_daily_refresh');
    if (wzh_refresh) {
      wzh_refresh.addEventListener('click', function () {
        if (!wzh_state.wzh_words.length) {
          wzh_load_daily();
          return;
        }
        wzh_state.wzh_daily_index += 1;
        wzh_render_daily();
      });
    }

    var wzh_grid = wzh_by_id('wzh_book_grid');
    if (wzh_grid) {
      wzh_grid.addEventListener('click', function (wzh_event) {
        var wzh_target = wzh_event.target;
        if (wzh_target && wzh_target.getAttribute && wzh_target.getAttribute('data-wzh-retry')) {
          wzh_load_books();
        }
      });
    }
  }

  if (wzh_doc.readyState === 'loading') {
    wzh_doc.addEventListener('DOMContentLoaded', wzh_init);
  } else {
    wzh_init();
  }
})(document, window);
