/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_admin 背单词后台管理逻辑
 * 功能简介：封装后台接口请求与管理员鉴权，实现顶部栏/侧边导航的视图切换，
 *           仪表盘统计卡片与两张原生 canvas 图表（分类词书数柱状图、近 7 天收藏数折线图），
 *           以及单词、词书、用户三个实体的搜索、分页、新增、编辑和删除二次确认。
 */
(function () {
  'use strict';

  if (document.body.getAttribute('data-wzh-page') !== 'admin') {
    return;
  }

  var wzh_TOKEN_KEY = 'wzh_admin_token';
  var wzh_USER_KEY = 'wzh_admin_user';
  var wzh_PAGE_SIZE = 10;

  var wzh_VIEW_TITLES = {
    dashboard: '仪表盘',
    words: '单词管理',
    books: '词书管理',
    users: '用户管理'
  };

  var wzh_state = {
    user: null,
    view: 'dashboard',
    stats: null,
    categories: [],
    bookOptions: [],
    bookMap: {},
    words: { page: 1, size: wzh_PAGE_SIZE, kw: '', total: 0, list: [] },
    books: { page: 1, size: wzh_PAGE_SIZE, kw: '', total: 0, list: [] },
    users: { page: 1, size: wzh_PAGE_SIZE, kw: '', total: 0, list: [] },
    modal: null,
    confirm: null
  };

  var wzh_redirecting = false;
  var wzh_resizeTimer = null;

  /**
   * 功能名称：wzh_$
   * 功能简介：按 id 取元素，缩短后续代码；找不到时返回 null。
   */
  function wzh_$(wzh_id) {
    return document.getElementById(wzh_id);
  }

  var wzh_el = {
    nav: wzh_$('wzh_nav'),
    sidebar: wzh_$('wzh_sidebar'),
    sidebarMask: wzh_$('wzh_sidebar_mask'),
    menuBtn: wzh_$('wzh_menu_btn'),
    topbarTitle: wzh_$('wzh_topbar_title'),
    adminUser: wzh_$('wzh_admin_user'),
    logoutBtn: wzh_$('wzh_logout_btn'),

    statsRefresh: wzh_$('wzh_stats_refresh'),
    statWords: wzh_$('wzh_stat_words'),
    statBooks: wzh_$('wzh_stat_books'),
    statUsers: wzh_$('wzh_stat_users'),
    statFavorites: wzh_$('wzh_stat_favorites'),
    chartCategory: wzh_$('wzh_chart_category'),
    chartFavorites: wzh_$('wzh_chart_favorites'),

    wordsTotal: wzh_$('wzh_words_total'),
    wordsAdd: wzh_$('wzh_words_add'),
    wordsKw: wzh_$('wzh_words_kw'),
    wordsSearch: wzh_$('wzh_words_search'),
    wordsReset: wzh_$('wzh_words_reset'),
    wordsTbody: wzh_$('wzh_words_tbody'),
    wordsPager: wzh_$('wzh_words_pager'),

    booksTotal: wzh_$('wzh_books_total'),
    booksAdd: wzh_$('wzh_books_add'),
    booksKw: wzh_$('wzh_books_kw'),
    booksSearch: wzh_$('wzh_books_search'),
    booksReset: wzh_$('wzh_books_reset'),
    booksTbody: wzh_$('wzh_books_tbody'),
    booksPager: wzh_$('wzh_books_pager'),

    usersTotal: wzh_$('wzh_users_total'),
    usersAdd: wzh_$('wzh_users_add'),
    usersKw: wzh_$('wzh_users_kw'),
    usersSearch: wzh_$('wzh_users_search'),
    usersReset: wzh_$('wzh_users_reset'),
    usersTbody: wzh_$('wzh_users_tbody'),
    usersPager: wzh_$('wzh_users_pager'),

    formModal: wzh_$('wzh_form_modal'),
    modalTitle: wzh_$('wzh_modal_title'),
    form: wzh_$('wzh_form'),
    formFields: wzh_$('wzh_form_fields'),
    formError: wzh_$('wzh_form_error'),
    formSubmit: wzh_$('wzh_form_submit'),

    confirmModal: wzh_$('wzh_confirm_modal'),
    confirmText: wzh_$('wzh_confirm_text'),
    confirmCancel: wzh_$('wzh_confirm_cancel'),
    confirmOk: wzh_$('wzh_confirm_ok'),

    toastBox: wzh_$('wzh_toast_box')
  };

  /* ==================== 通用工具 ==================== */

  /**
   * 功能名称：wzh_escape
   * 功能简介：把动态文本中的 & < > " ' 转义，避免拼接到 innerHTML 时破坏结构或注入脚本。
   */
  function wzh_escape(wzh_value) {
    return String(wzh_value == null ? '' : wzh_value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * 功能名称：wzh_trim
   * 功能简介：把任意值转成字符串并去掉首尾空白，null/undefined 返回空串。
   */
  function wzh_trim(wzh_value) {
    return String(wzh_value == null ? '' : wzh_value).trim();
  }

  /**
   * 功能名称：wzh_asArray
   * 功能简介：把数组、JSON 字符串或逗号分隔字符串统一成数组；
   *           用于兼容后台返回原始 JSON 文本与已解析数组两种形态。
   */
  function wzh_asArray(wzh_value) {
    if (Array.isArray(wzh_value)) return wzh_value;
    if (wzh_value == null || wzh_value === '') return [];

    if (typeof wzh_value === 'string') {
      var wzh_text = wzh_value.trim();
      if (wzh_text.charAt(0) === '[' || wzh_text.charAt(0) === '{') {
        try {
          var wzh_parsed = JSON.parse(wzh_text);
          if (Array.isArray(wzh_parsed)) return wzh_parsed;
          if (wzh_parsed && typeof wzh_parsed === 'object') {
            return Object.keys(wzh_parsed).map(function (wzh_k) { return wzh_parsed[wzh_k]; });
          }
        } catch (wzh_err) {
          // 不是合法 JSON 时按普通分隔文本处理
        }
      }
      return wzh_text.split(/[,，;；]/).map(wzh_trim).filter(Boolean);
    }

    return [];
  }

  /**
   * 功能名称：wzh_examplesToText
   * 功能简介：把例句数组/JSON 文本转换成“英文 | 中文”的多行文本，供编辑弹窗回填。
   */
  function wzh_examplesToText(wzh_value) {
    return wzh_asArray(wzh_value).map(function (wzh_item) {
      if (wzh_item && typeof wzh_item === 'object') {
        var wzh_en = wzh_item.en || wzh_item.en_sentence || wzh_item.english || '';
        var wzh_cn = wzh_item.cn || wzh_item.zh || wzh_item.chinese || '';
        return wzh_en + (wzh_cn ? ' | ' + wzh_cn : '');
      }
      return String(wzh_item);
    }).join('\n');
  }

  /**
   * 功能名称：wzh_splitComma
   * 功能简介：把用户输入的英文/中文逗号或分号分隔文本切成数组，去掉空项。
   */
  function wzh_splitComma(wzh_value) {
    return wzh_trim(wzh_value).split(/[,，;；]/).map(wzh_trim).filter(Boolean);
  }

  /**
   * 功能名称：wzh_splitLines
   * 功能简介：把多行文本切成非空行数组，供派生词等字段提交。
   */
  function wzh_splitLines(wzh_value) {
    return String(wzh_value == null ? '' : wzh_value).split(/\r?\n/).map(wzh_trim).filter(Boolean);
  }

  /**
   * 功能名称：wzh_parseExamples
   * 功能简介：把“英文 | 中文”的每行文本解析成 {en,cn} 对象数组；
   *           没有竖线时整行作为英文例句。
   */
  function wzh_parseExamples(wzh_value) {
    return wzh_splitLines(wzh_value).map(function (wzh_line) {
      var wzh_parts = wzh_line.split('|');
      return {
        en: wzh_trim(wzh_parts[0]),
        cn: wzh_trim(wzh_parts.slice(1).join('|'))
      };
    });
  }

  /**
   * 功能名称：wzh_formatDate
   * 功能简介：把接口返回的日期字符串整理成“YYYY-MM-DD HH:mm”，异常值原样返回。
   */
  function wzh_formatDate(wzh_value) {
    if (!wzh_value) return '—';
    return String(wzh_value).replace('T', ' ').replace(/\.\d+Z?$/, '').slice(0, 16);
  }

  /**
   * 功能名称：wzh_num
   * 功能简介：把数字格式化为带千分位的字符串，空值显示 0。
   */
  function wzh_num(wzh_value) {
    var wzh_n = Number(wzh_value);
    if (!isFinite(wzh_n)) return '0';
    return wzh_n.toLocaleString('zh-CN');
  }

  /* ==================== 接口请求与鉴权 ==================== */

  /**
   * 功能名称：wzh_request
   * 功能简介：统一请求封装——自动附加 Authorization: Bearer token，解析 {code,msg,data}，
   *           控制台打印每次响应；HTTP 401 或 code=401 时清理登录态并跳转登录页；
   *           业务失败抛出带 msg 的 Error，成功返回 data。
   */
  async function wzh_request(wzh_path, wzh_options) {
    var wzh_optionsSafe = wzh_options || {};
    var wzh_method = wzh_optionsSafe.method || 'GET';
    var wzh_headers = { 'Content-Type': 'application/json' };
    var wzh_token = localStorage.getItem(wzh_TOKEN_KEY);

    if (wzh_token) {
      wzh_headers.Authorization = 'Bearer ' + wzh_token;
    }

    var wzh_init = { method: wzh_method, headers: wzh_headers };
    if (wzh_optionsSafe.body !== undefined) {
      wzh_init.body = JSON.stringify(wzh_optionsSafe.body);
    }

    var wzh_resp;
    try {
      wzh_resp = await fetch(wzh_path, wzh_init);
    } catch (wzh_err) {
      console.error('[admin] 网络请求失败：', wzh_method, wzh_path, wzh_err);
      throw new Error('无法连接后端服务，请确认已在 8807 端口启动 Node 服务');
    }

    var wzh_json = null;
    try {
      wzh_json = await wzh_resp.json();
    } catch (wzh_err) {
      wzh_json = null;
    }

    // 前端约定：每个请求的返回结果都输出到控制台
    console.log('[admin] ' + wzh_method + ' ' + wzh_path + ' 响应：', wzh_json);

    if (wzh_resp.status === 401 || (wzh_json && wzh_json.code === 401)) {
      wzh_handleUnauthorized();
      throw new Error('登录状态已失效，请重新登录');
    }

    if (!wzh_resp.ok) {
      throw new Error((wzh_json && wzh_json.msg) || ('请求失败（HTTP ' + wzh_resp.status + '）'));
    }

    if (!wzh_json || typeof wzh_json.code === 'undefined') {
      throw new Error('接口返回格式异常，缺少 code 字段');
    }

    if (wzh_json.code !== 0) {
      throw new Error(wzh_json.msg || '操作失败');
    }

    return wzh_json.data;
  }

  /**
   * 功能名称：wzh_clearAuth
   * 功能简介：清除后台登录 token 与本地缓存的用户信息。
   */
  function wzh_clearAuth() {
    localStorage.removeItem(wzh_TOKEN_KEY);
    localStorage.removeItem(wzh_USER_KEY);
  }

  /**
   * 功能名称：wzh_redirectLogin
   * 功能简介：跳转到管理员登录页，带 expired 参数让登录页显示过期提示；
   *           用重定向标记防止多个并发请求重复跳转。
   */
  function wzh_redirectLogin() {
    if (wzh_redirecting) return;
    wzh_redirecting = true;
    location.href = 'login.html?expired=1';
  }

  /**
   * 功能名称：wzh_handleUnauthorized
   * 功能简介：收到 401 时清空登录态并跳登录页，统一处理所有后台接口的鉴权失效。
   */
  function wzh_handleUnauthorized() {
    wzh_clearAuth();
    wzh_redirectLogin();
  }

  /**
   * 功能名称：wzh_checkAuth
   * 功能简介：进入后台先本地判断是否有 token，再请求 /api/wb/auth/me 校验身份；
   *           只有 role=admin 才返回 true，否则清理并跳登录页。
   */
  async function wzh_checkAuth() {
    var wzh_token = localStorage.getItem(wzh_TOKEN_KEY);
    if (!wzh_token) {
      wzh_redirectLogin();
      return false;
    }

    try {
      var wzh_data = await wzh_request('/api/wb/auth/me');
      var wzh_user = wzh_data && wzh_data.user ? wzh_data.user : wzh_data;

      if (!wzh_user || wzh_user.role !== 'admin') {
        console.warn('[admin] 身份校验未通过，当前用户：', wzh_user);
        wzh_clearAuth();
        wzh_redirectLogin();
        return false;
      }

      wzh_state.user = wzh_user;
      try {
        localStorage.setItem(wzh_USER_KEY, JSON.stringify(wzh_user));
      } catch (wzh_err) {
        // 本地存储不可用时忽略，不影响后台使用
      }
      return true;
    } catch (wzh_err) {
      console.error('[admin] 身份校验失败：', wzh_err);
      wzh_clearAuth();
      if (!wzh_redirecting) wzh_redirectLogin();
      return false;
    }
  }

  /* ==================== 事件绑定与视图切换 ==================== */

  /**
   * 功能名称：wzh_bindEvents
   * 功能简介：集中绑定导航、菜单折叠、退出登录、搜索、新增、弹窗关闭与窗口缩放等事件；
   *           只在后台初始化成功后调用一次，避免重复监听。
   */
  function wzh_bindEvents() {
    wzh_el.nav.addEventListener('click', function (wzh_event) {
      var wzh_btn = wzh_event.target.closest('[data-wzh-view]');
      if (wzh_btn) {
        wzh_switchView(wzh_btn.getAttribute('data-wzh-view'));
      }
    });

    wzh_el.menuBtn.addEventListener('click', wzh_openSidebar);
    wzh_el.sidebarMask.addEventListener('click', wzh_closeSidebar);
    wzh_el.logoutBtn.addEventListener('click', wzh_logout);

    wzh_el.statsRefresh.addEventListener('click', wzh_loadStats);

    wzh_el.wordsAdd.addEventListener('click', function () { wzh_openWordModal('create', null); });
    wzh_el.wordsSearch.addEventListener('click', function () {
      wzh_state.words.kw = wzh_trim(wzh_el.wordsKw.value);
      wzh_state.words.page = 1;
      wzh_loadWords();
    });
    wzh_el.wordsReset.addEventListener('click', function () {
      wzh_el.wordsKw.value = '';
      wzh_state.words.kw = '';
      wzh_state.words.page = 1;
      wzh_loadWords();
    });
    wzh_el.wordsKw.addEventListener('keydown', function (wzh_event) {
      if (wzh_event.key === 'Enter') {
        wzh_event.preventDefault();
        wzh_el.wordsSearch.click();
      }
    });

    wzh_el.booksAdd.addEventListener('click', function () { wzh_openBookModal('create', null); });
    wzh_el.booksSearch.addEventListener('click', function () {
      wzh_state.books.kw = wzh_trim(wzh_el.booksKw.value);
      wzh_state.books.page = 1;
      wzh_loadBooks();
    });
    wzh_el.booksReset.addEventListener('click', function () {
      wzh_el.booksKw.value = '';
      wzh_state.books.kw = '';
      wzh_state.books.page = 1;
      wzh_loadBooks();
    });
    wzh_el.booksKw.addEventListener('keydown', function (wzh_event) {
      if (wzh_event.key === 'Enter') {
        wzh_event.preventDefault();
        wzh_el.booksSearch.click();
      }
    });

    wzh_el.usersAdd.addEventListener('click', function () { wzh_openUserModal('create', null); });
    wzh_el.usersSearch.addEventListener('click', function () {
      wzh_state.users.kw = wzh_trim(wzh_el.usersKw.value);
      wzh_state.users.page = 1;
      wzh_loadUsers();
    });
    wzh_el.usersReset.addEventListener('click', function () {
      wzh_el.usersKw.value = '';
      wzh_state.users.kw = '';
      wzh_state.users.page = 1;
      wzh_loadUsers();
    });
    wzh_el.usersKw.addEventListener('keydown', function (wzh_event) {
      if (wzh_event.key === 'Enter') {
        wzh_event.preventDefault();
        wzh_el.usersSearch.click();
      }
    });

    // 表格操作按钮走事件委托，避免每次渲染都重新绑定
    wzh_el.wordsTbody.addEventListener('click', function (wzh_event) {
      wzh_handleTableAction(wzh_event, 'words');
    });
    wzh_el.booksTbody.addEventListener('click', function (wzh_event) {
      wzh_handleTableAction(wzh_event, 'books');
    });
    wzh_el.usersTbody.addEventListener('click', function (wzh_event) {
      wzh_handleTableAction(wzh_event, 'users');
    });

    document.addEventListener('click', function (wzh_event) {
      if (wzh_event.target.closest('[data-wzh-close-modal]')) {
        wzh_closeForm();
        wzh_closeConfirm();
      }
    });

    document.addEventListener('keydown', function (wzh_event) {
      if (wzh_event.key === 'Escape') {
        wzh_closeForm();
        wzh_closeConfirm();
      }
    });

    wzh_el.form.addEventListener('submit', wzh_submitForm);
    wzh_el.confirmOk.addEventListener('click', wzh_runConfirm);

    window.addEventListener('resize', function () {
      clearTimeout(wzh_resizeTimer);
      wzh_resizeTimer = setTimeout(function () {
        if (wzh_state.view === 'dashboard' && wzh_state.stats) {
          wzh_drawCategoryChart(wzh_state.stats.categoryCounts || []);
          wzh_drawFavoriteChart(wzh_state.stats.last7Days || []);
        }
      }, 180);
    });
  }

  /**
   * 功能名称：wzh_openSidebar
   * 功能简介：窄屏下展开侧边导航并显示遮罩。
   */
  function wzh_openSidebar() {
    wzh_el.sidebar.classList.add('wzh_sidebar_open');
    wzh_el.sidebarMask.classList.add('wzh_sidebar_mask_show');
  }

  /**
   * 功能名称：wzh_closeSidebar
   * 功能简介：收起窄屏侧边导航并隐藏遮罩。
   */
  function wzh_closeSidebar() {
    wzh_el.sidebar.classList.remove('wzh_sidebar_open');
    wzh_el.sidebarMask.classList.remove('wzh_sidebar_mask_show');
  }

  /**
   * 功能名称：wzh_renderUser
   * 功能简介：把当前管理员昵称与角色写入顶部栏；没有昵称时回退到用户名。
   */
  function wzh_renderUser() {
    var wzh_user = wzh_state.user || {};
    var wzh_name = wzh_user.nickname || wzh_user.username || '管理员';
    wzh_el.adminUser.textContent = wzh_name + ' · 管理员';
  }

  /**
   * 功能名称：wzh_logout
   * 功能简介：先尝试调用退出接口删除服务端 token，无论成功与否都清理本地登录态并跳回登录页。
   */
  async function wzh_logout() {
    try {
      if (localStorage.getItem(wzh_TOKEN_KEY)) {
        await wzh_request('/api/wb/auth/logout', { method: 'POST' });
      }
    } catch (wzh_err) {
      console.warn('[admin] 退出接口调用失败，仍清理本地登录态：', wzh_err);
    }
    wzh_clearAuth();
    location.href = 'login.html';
  }

  /**
   * 功能名称：wzh_switchView
   * 功能简介：切换仪表盘/单词/词书/用户视图——更新导航高亮、标题、地址栏 hash，
   *           并触发对应数据的加载；force=true 时即使视图相同也重新加载。
   */
  function wzh_switchView(wzh_view, wzh_force) {
    var wzh_target = wzh_VIEW_TITLES[wzh_view] ? wzh_view : 'dashboard';

    if (!wzh_force && wzh_state.view === wzh_target) {
      wzh_closeSidebar();
      return;
    }

    wzh_state.view = wzh_target;

    Array.prototype.forEach.call(document.querySelectorAll('[data-wzh-view]'), function (wzh_btn) {
      wzh_btn.classList.toggle('wzh_nav_item_active', wzh_btn.getAttribute('data-wzh-view') === wzh_target);
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-wzh-view-panel]'), function (wzh_panel) {
      wzh_panel.classList.toggle('wzh_view_active', wzh_panel.getAttribute('data-wzh-view-panel') === wzh_target);
    });

    wzh_el.topbarTitle.textContent = wzh_VIEW_TITLES[wzh_target];
    wzh_closeSidebar();

    if (history.replaceState) {
      history.replaceState(null, '', '#' + wzh_target);
    }

    if (wzh_target === 'dashboard') {
      wzh_loadStats();
    } else if (wzh_target === 'words') {
      wzh_loadWords();
    } else if (wzh_target === 'books') {
      wzh_loadBooks();
    } else {
      wzh_loadUsers();
    }
  }

  /* ==================== 分类与词书下拉数据 ==================== */

  /**
   * 功能名称：wzh_loadMeta
   * 功能简介：并行加载分类列表与词书列表，缓存分类名称与 id→词书映射，
   *           供单词/词书弹窗的下拉框和表格显示使用；单个失败不影响页面其他部分。
   */
  async function wzh_loadMeta() {
    var wzh_results = await Promise.all([
      wzh_request('/api/admin/wb/categories').catch(function (wzh_err) {
        console.warn('[admin] 分类列表加载失败：', wzh_err);
        return [];
      }),
      wzh_request('/api/admin/wb/books?page=1&size=1000').catch(function (wzh_err) {
        console.warn('[admin] 词书下拉数据加载失败：', wzh_err);
        return [];
      })
    ]);

    var wzh_categoryData = wzh_results[0];
    var wzh_bookData = wzh_results[1];

    wzh_state.categories = Array.isArray(wzh_categoryData)
      ? wzh_categoryData
      : ((wzh_categoryData && wzh_categoryData.list) || []);

    wzh_state.bookOptions = Array.isArray(wzh_bookData)
      ? wzh_bookData
      : ((wzh_bookData && wzh_bookData.list) || []);

    wzh_state.bookMap = {};
    wzh_state.bookOptions.forEach(function (wzh_book) {
      wzh_state.bookMap[wzh_book.id] = wzh_book;
    });
  }

  /* ==================== 仪表盘统计与 canvas 图表 ==================== */

  /**
   * 功能名称：wzh_loadStats
   * 功能简介：请求 /api/admin/wb/stats/overview，渲染四项总数并重绘两张图表；
   *           失败时提示并在控制台输出原因。
   */
  async function wzh_loadStats() {
    wzh_el.statWords.textContent = '—';
    wzh_el.statBooks.textContent = '—';
    wzh_el.statUsers.textContent = '—';
    wzh_el.statFavorites.textContent = '—';

    try {
      var wzh_data = await wzh_request('/api/admin/wb/stats/overview');
      wzh_state.stats = wzh_data || {};
      var wzh_totals = wzh_state.stats.totals || {};

      wzh_el.statWords.textContent = wzh_num(wzh_totals.words);
      wzh_el.statBooks.textContent = wzh_num(wzh_totals.books);
      wzh_el.statUsers.textContent = wzh_num(wzh_totals.users);
      wzh_el.statFavorites.textContent = wzh_num(wzh_totals.favorites);

      wzh_drawCategoryChart(wzh_state.stats.categoryCounts || []);
      wzh_drawFavoriteChart(wzh_state.stats.last7Days || []);
    } catch (wzh_err) {
      console.error('[admin] 统计数据加载失败：', wzh_err);
      wzh_toast('统计数据加载失败：' + wzh_err.message, 'err');
      wzh_drawCategoryChart([]);
      wzh_drawFavoriteChart([]);
    }
  }

  /**
   * 功能名称：wzh_canvasBox
   * 功能简介：按 CSS 尺寸与设备像素比重设 canvas 画布，返回逻辑宽高与已缩放的 2D 上下文；
   *           避免高分屏模糊，并清空上一帧内容。
   */
  function wzh_canvasBox(wzh_canvas) {
    var wzh_dpr = Math.min(window.devicePixelRatio || 1, 2);
    var wzh_width = Math.max(280, Math.floor(wzh_canvas.clientWidth || (wzh_canvas.parentNode && wzh_canvas.parentNode.clientWidth) || 600));
    var wzh_height = Math.max(200, Math.floor(wzh_canvas.clientHeight || 300));

    wzh_canvas.width = Math.floor(wzh_width * wzh_dpr);
    wzh_canvas.height = Math.floor(wzh_height * wzh_dpr);

    var wzh_ctx = wzh_canvas.getContext('2d');
    wzh_ctx.setTransform(wzh_dpr, 0, 0, wzh_dpr, 0, 0);
    wzh_ctx.clearRect(0, 0, wzh_width, wzh_height);

    return { ctx: wzh_ctx, w: wzh_width, h: wzh_height };
  }

  /**
   * 功能名称：wzh_niceMax
   * 功能简介：把数据最大值向上取整到 1/2/5/10 倍的“好看”刻度，保证网格线数值整齐。
   */
  function wzh_niceMax(wzh_value) {
    var wzh_max = Number(wzh_value) || 0;
    if (wzh_max <= 0) return 1;
    var wzh_pow = Math.pow(10, Math.floor(Math.log(wzh_max) / Math.LN10));
    var wzh_unit = wzh_max / wzh_pow;
    var wzh_step;
    if (wzh_unit <= 1) wzh_step = 1;
    else if (wzh_unit <= 2) wzh_step = 2;
    else if (wzh_unit <= 5) wzh_step = 5;
    else wzh_step = 10;
    return wzh_step * wzh_pow;
  }

  /**
   * 功能名称：wzh_ellipsis
   * 功能简介：把过长文本截断并追加省略号，保证坐标轴分类名不互相重叠。
   */
  function wzh_ellipsis(wzh_text, wzh_limit) {
    var wzh_str = String(wzh_text == null ? '' : wzh_text);
    return wzh_str.length > wzh_limit ? wzh_str.slice(0, wzh_limit) + '…' : wzh_str;
  }

  /**
   * 功能名称：wzh_drawCategoryChart
   * 功能简介：用原生 canvas 绘制“各分类词书数”柱状图，包含坐标轴、5 条水平网格线、
   *           柱体渐变、柱顶数值标注与分类名（数量多时倾斜），数据全部来自接口。
   */
  function wzh_drawCategoryChart(wzh_items) {
    var wzh_list = Array.isArray(wzh_items) ? wzh_items : [];
    var wzh_box = wzh_canvasBox(wzh_el.chartCategory);
    var wzh_ctx = wzh_box.ctx;
    var wzh_W = wzh_box.w;
    var wzh_H = wzh_box.h;

    var wzh_padL = 56;
    var wzh_padR = 18;
    var wzh_padT = 30;
    var wzh_padB = 70;
    var wzh_plotW = Math.max(40, wzh_W - wzh_padL - wzh_padR);
    var wzh_plotH = Math.max(40, wzh_H - wzh_padT - wzh_padB);

    var wzh_maxValue = 0;
    wzh_list.forEach(function (wzh_item) {
      wzh_maxValue = Math.max(wzh_maxValue, Number(wzh_item.count) || 0);
    });
    var wzh_max = wzh_niceMax(wzh_maxValue);

    // 网格线与 y 轴刻度
    wzh_ctx.font = '12px "Microsoft YaHei", sans-serif';
    wzh_ctx.textBaseline = 'middle';
    for (var wzh_i = 0; wzh_i <= 5; wzh_i++) {
      var wzh_y = wzh_padT + wzh_plotH - (wzh_plotH * wzh_i / 5);
      wzh_ctx.beginPath();
      wzh_ctx.moveTo(wzh_padL, wzh_y);
      wzh_ctx.lineTo(wzh_padL + wzh_plotW, wzh_y);
      wzh_ctx.strokeStyle = wzh_i === 0 ? '#cbd5e1' : '#eef2f7';
      wzh_ctx.lineWidth = 1;
      wzh_ctx.stroke();

      wzh_ctx.fillStyle = '#94a3b8';
      wzh_ctx.textAlign = 'right';
      wzh_ctx.fillText(String(Math.round(wzh_max * wzh_i / 5)), wzh_padL - 10, wzh_y);
    }

    // y 轴与 x 轴
    wzh_ctx.beginPath();
    wzh_ctx.moveTo(wzh_padL, wzh_padT);
    wzh_ctx.lineTo(wzh_padL, wzh_padT + wzh_plotH);
    wzh_ctx.lineTo(wzh_padL + wzh_plotW, wzh_padT + wzh_plotH);
    wzh_ctx.strokeStyle = '#cbd5e1';
    wzh_ctx.lineWidth = 1.2;
    wzh_ctx.stroke();

    // 轴名
    wzh_ctx.save();
    wzh_ctx.translate(15, wzh_padT + wzh_plotH / 2);
    wzh_ctx.rotate(-Math.PI / 2);
    wzh_ctx.textAlign = 'center';
    wzh_ctx.fillStyle = '#94a3b8';
    wzh_ctx.fillText('词书数', 0, 0);
    wzh_ctx.restore();

    wzh_ctx.textAlign = 'right';
    wzh_ctx.fillStyle = '#94a3b8';
    wzh_ctx.fillText('分类', wzh_padL + wzh_plotW, wzh_padT + wzh_plotH + 44);

    if (!wzh_list.length) {
      wzh_ctx.textAlign = 'center';
      wzh_ctx.fillStyle = '#94a3b8';
      wzh_ctx.fillText('暂无分类数据', wzh_padL + wzh_plotW / 2, wzh_padT + wzh_plotH / 2);
      return;
    }

    var wzh_slot = wzh_plotW / wzh_list.length;
    var wzh_barW = Math.min(54, wzh_slot * 0.56);
    var wzh_rotate = wzh_list.length > 5;

    wzh_list.forEach(function (wzh_item, wzh_index) {
      var wzh_count = Number(wzh_item.count) || 0;
      var wzh_barH = wzh_max > 0 ? (wzh_count / wzh_max) * wzh_plotH : 0;
      var wzh_x = wzh_padL + wzh_slot * wzh_index + (wzh_slot - wzh_barW) / 2;
      var wzh_y = wzh_padT + wzh_plotH - wzh_barH;

      if (wzh_barH > 0) {
        var wzh_gradient = wzh_ctx.createLinearGradient(0, wzh_y, 0, wzh_padT + wzh_plotH);
        wzh_gradient.addColorStop(0, '#3b82f6');
        wzh_gradient.addColorStop(1, '#bfdbfe');
        wzh_ctx.fillStyle = wzh_gradient;
        wzh_ctx.beginPath();
        wzh_ctx.moveTo(wzh_x, wzh_padT + wzh_plotH);
        wzh_ctx.lineTo(wzh_x, wzh_y + 4);
        wzh_ctx.quadraticCurveTo(wzh_x, wzh_y, wzh_x + 4, wzh_y);
        wzh_ctx.lineTo(wzh_x + wzh_barW - 4, wzh_y);
        wzh_ctx.quadraticCurveTo(wzh_x + wzh_barW, wzh_y, wzh_x + wzh_barW, wzh_y + 4);
        wzh_ctx.lineTo(wzh_x + wzh_barW, wzh_padT + wzh_plotH);
        wzh_ctx.closePath();
        wzh_ctx.fill();
      }

      // 柱顶数值
      wzh_ctx.fillStyle = '#1e293b';
      wzh_ctx.font = '700 12px "Microsoft YaHei", sans-serif';
      wzh_ctx.textAlign = 'center';
      wzh_ctx.textBaseline = 'bottom';
      wzh_ctx.fillText(String(wzh_count), wzh_x + wzh_barW / 2, wzh_y - 4);

      // 分类名
      var wzh_label = wzh_ellipsis(wzh_item.name || '', wzh_rotate ? 8 : 6);
      wzh_ctx.fillStyle = '#64748b';
      wzh_ctx.font = '12px "Microsoft YaHei", sans-serif';
      wzh_ctx.textBaseline = 'top';
      if (wzh_rotate) {
        wzh_ctx.save();
        wzh_ctx.translate(wzh_x + wzh_barW / 2, wzh_padT + wzh_plotH + 10);
        wzh_ctx.rotate(-Math.PI / 5);
        wzh_ctx.textAlign = 'right';
        wzh_ctx.fillText(wzh_label, 0, 0);
        wzh_ctx.restore();
      } else {
        wzh_ctx.textAlign = 'center';
        wzh_ctx.fillText(wzh_label, wzh_x + wzh_barW / 2, wzh_padT + wzh_plotH + 10);
      }
    });
  }

  /**
   * 功能名称：wzh_drawFavoriteChart
   * 功能简介：用原生 canvas 绘制“近 7 天收藏数”折线图，包含坐标轴、网格线、
   *           半透明面积、折线、数据点与数值/日期标注；无数据时显示占位提示。
   */
  function wzh_drawFavoriteChart(wzh_items) {
    var wzh_list = Array.isArray(wzh_items) ? wzh_items : [];
    var wzh_box = wzh_canvasBox(wzh_el.chartFavorites);
    var wzh_ctx = wzh_box.ctx;
    var wzh_W = wzh_box.w;
    var wzh_H = wzh_box.h;

    var wzh_padL = 50;
    var wzh_padR = 22;
    var wzh_padT = 30;
    var wzh_padB = 50;
    var wzh_plotW = Math.max(40, wzh_W - wzh_padL - wzh_padR);
    var wzh_plotH = Math.max(40, wzh_H - wzh_padT - wzh_padB);

    var wzh_maxValue = 0;
    wzh_list.forEach(function (wzh_item) {
      wzh_maxValue = Math.max(wzh_maxValue, Number(wzh_item.count) || 0);
    });
    var wzh_max = wzh_niceMax(wzh_maxValue / 0.9);

    // 网格线与 y 轴刻度
    wzh_ctx.font = '12px "Microsoft YaHei", sans-serif';
    wzh_ctx.textBaseline = 'middle';
    for (var wzh_i = 0; wzh_i <= 5; wzh_i++) {
      var wzh_y = wzh_padT + wzh_plotH - (wzh_plotH * wzh_i / 5);
      wzh_ctx.beginPath();
      wzh_ctx.moveTo(wzh_padL, wzh_y);
      wzh_ctx.lineTo(wzh_padL + wzh_plotW, wzh_y);
      wzh_ctx.strokeStyle = wzh_i === 0 ? '#cbd5e1' : '#eef2f7';
      wzh_ctx.lineWidth = 1;
      wzh_ctx.stroke();

      wzh_ctx.fillStyle = '#94a3b8';
      wzh_ctx.textAlign = 'right';
      wzh_ctx.fillText(String(Math.round(wzh_max * wzh_i / 5)), wzh_padL - 10, wzh_y);
    }

    // y 轴与 x 轴
    wzh_ctx.beginPath();
    wzh_ctx.moveTo(wzh_padL, wzh_padT);
    wzh_ctx.lineTo(wzh_padL, wzh_padT + wzh_plotH);
    wzh_ctx.lineTo(wzh_padL + wzh_plotW, wzh_padT + wzh_plotH);
    wzh_ctx.strokeStyle = '#cbd5e1';
    wzh_ctx.lineWidth = 1.2;
    wzh_ctx.stroke();

    // 轴名
    wzh_ctx.save();
    wzh_ctx.translate(14, wzh_padT + wzh_plotH / 2);
    wzh_ctx.rotate(-Math.PI / 2);
    wzh_ctx.textAlign = 'center';
    wzh_ctx.fillStyle = '#94a3b8';
    wzh_ctx.fillText('收藏数', 0, 0);
    wzh_ctx.restore();

    wzh_ctx.textAlign = 'right';
    wzh_ctx.fillStyle = '#94a3b8';
    wzh_ctx.fillText('日期', wzh_padL + wzh_plotW, wzh_padT + wzh_plotH + 40);

    if (!wzh_list.length) {
      wzh_ctx.textAlign = 'center';
      wzh_ctx.fillStyle = '#94a3b8';
      wzh_ctx.fillText('暂无收藏数据', wzh_padL + wzh_plotW / 2, wzh_padT + wzh_plotH / 2);
      return;
    }

    var wzh_points = wzh_list.map(function (wzh_item, wzh_index) {
      var wzh_x = wzh_list.length === 1
        ? wzh_padL + wzh_plotW / 2
        : wzh_padL + (wzh_plotW / (wzh_list.length - 1)) * wzh_index;
      var wzh_count = Number(wzh_item.count) || 0;
      var wzh_y = wzh_padT + wzh_plotH - (wzh_count / wzh_max) * wzh_plotH;
      return { x: wzh_x, y: wzh_y, count: wzh_count, date: wzh_item.date || '' };
    });

    // 面积填充
    var wzh_area = wzh_ctx.createLinearGradient(0, wzh_padT, 0, wzh_padT + wzh_plotH);
    wzh_area.addColorStop(0, 'rgba(37, 99, 235, 0.20)');
    wzh_area.addColorStop(1, 'rgba(37, 99, 235, 0.01)');
    wzh_ctx.beginPath();
    wzh_ctx.moveTo(wzh_points[0].x, wzh_padT + wzh_plotH);
    wzh_points.forEach(function (wzh_point) {
      wzh_ctx.lineTo(wzh_point.x, wzh_point.y);
    });
    wzh_ctx.lineTo(wzh_points[wzh_points.length - 1].x, wzh_padT + wzh_plotH);
    wzh_ctx.closePath();
    wzh_ctx.fillStyle = wzh_area;
    wzh_ctx.fill();

    // 折线
    wzh_ctx.beginPath();
    wzh_points.forEach(function (wzh_point, wzh_index) {
      if (wzh_index === 0) wzh_ctx.moveTo(wzh_point.x, wzh_point.y);
      else wzh_ctx.lineTo(wzh_point.x, wzh_point.y);
    });
    wzh_ctx.strokeStyle = '#2563eb';
    wzh_ctx.lineWidth = 2.5;
    wzh_ctx.lineJoin = 'round';
    wzh_ctx.lineCap = 'round';
    wzh_ctx.stroke();

    // 数据点、数值与日期
    wzh_points.forEach(function (wzh_point) {
      wzh_ctx.beginPath();
      wzh_ctx.arc(wzh_point.x, wzh_point.y, 4.5, 0, Math.PI * 2);
      wzh_ctx.fillStyle = '#ffffff';
      wzh_ctx.fill();
      wzh_ctx.strokeStyle = '#2563eb';
      wzh_ctx.lineWidth = 2;
      wzh_ctx.stroke();

      wzh_ctx.fillStyle = '#1e293b';
      wzh_ctx.font = '700 12px "Microsoft YaHei", sans-serif';
      wzh_ctx.textAlign = 'center';
      wzh_ctx.textBaseline = 'bottom';
      wzh_ctx.fillText(String(wzh_point.count), wzh_point.x, wzh_point.y - 9);

      wzh_ctx.fillStyle = '#64748b';
      wzh_ctx.font = '11.5px "Microsoft YaHei", sans-serif';
      wzh_ctx.textBaseline = 'top';
      wzh_ctx.textAlign = 'center';
      wzh_ctx.fillText(wzh_point.date, wzh_point.x, wzh_padT + wzh_plotH + 10);
    });
  }

  /* ==================== 表格通用渲染 ==================== */

  /**
   * 功能名称：wzh_renderLoading
   * 功能简介：在表格 tbody 中显示跨列加载提示，避免请求过程中出现空白。
   */
  function wzh_renderLoading(wzh_tbody, wzh_colspan, wzh_text) {
    wzh_tbody.innerHTML = '<tr><td class="wzh_table_loading" colspan="' + wzh_colspan + '">' +
      wzh_escape(wzh_text) + '</td></tr>';
  }

  /**
   * 功能名称：wzh_renderError
   * 功能简介：在表格 tbody 中显示跨列错误提示，并保留具体失败原因。
   */
  function wzh_renderError(wzh_tbody, wzh_colspan, wzh_message) {
    wzh_tbody.innerHTML = '<tr><td class="wzh_empty_cell" colspan="' + wzh_colspan + '">加载失败：' +
      wzh_escape(wzh_message) + '</td></tr>';
  }

  /**
   * 功能名称：wzh_renderEmpty
   * 功能简介：按是否有搜索词显示“没有匹配结果”或“暂无数据”的空状态行。
   */
  function wzh_renderEmpty(wzh_tbody, wzh_colspan, wzh_hasKeyword) {
    wzh_tbody.innerHTML = '<tr><td class="wzh_empty_cell" colspan="' + wzh_colspan + '">' +
      (wzh_hasKeyword ? '没有匹配的结果，试试其他关键词' : '暂无数据') + '</td></tr>';
  }

  /**
   * 功能名称：wzh_difficultyBadge
   * 功能简介：把 1-5 的难度值转成中文等级徽章，超范围自动收敛到最近等级。
   */
  function wzh_difficultyBadge(wzh_value) {
    var wzh_labels = { 1: '入门', 2: '简单', 3: '中等', 4: '较难', 5: '困难' };
    var wzh_level = Math.min(5, Math.max(1, parseInt(wzh_value, 10) || 1));
    return '<span class="wzh_badge wzh_badge_d' + wzh_level + '">' +
      wzh_labels[wzh_level] + '</span>';
  }

  /**
   * 功能名称：wzh_roleBadge
   * 功能简介：把用户角色转成管理员/普通用户徽章，未知角色统一显示为“其他”。
   */
  function wzh_roleBadge(wzh_role) {
    if (wzh_role === 'admin') return '<span class="wzh_badge wzh_role_admin">管理员</span>';
    if (wzh_role === 'user') return '<span class="wzh_badge wzh_role_user">普通用户</span>';
    return '<span class="wzh_badge wzh_role_other">' + wzh_escape(wzh_role || '其他') + '</span>';
  }

  /**
   * 功能名称：wzh_categoryName
   * 功能简介：按分类 id 在已缓存的分类列表中查找中文名称，找不到时回退显示 id。
   */
  function wzh_categoryName(wzh_id) {
    if (!wzh_id) return '未分类';
    var wzh_found = null;
    wzh_state.categories.forEach(function (wzh_category) {
      if (String(wzh_category.id) === String(wzh_id)) wzh_found = wzh_category;
    });
    return wzh_found ? wzh_found.name : wzh_id;
  }

  /**
   * 功能名称：wzh_findById
   * 功能简介：在当前列表数据中按 id 查找实体对象，用于打开编辑或删除确认。
   */
  function wzh_findById(wzh_list, wzh_id) {
    var wzh_found = null;
    (wzh_list || []).forEach(function (wzh_item) {
      if (String(wzh_item.id) === String(wzh_id)) wzh_found = wzh_item;
    });
    return wzh_found;
  }

  /**
   * 功能名称：wzh_handleTableAction
   * 功能简介：用事件委托处理三个表格里的“编辑”“删除”按钮，
   *           按实体类型打开对应弹窗或删除确认。
   */
  function wzh_handleTableAction(wzh_event, wzh_type) {
    var wzh_editBtn = wzh_event.target.closest('[data-wzh-edit]');
    var wzh_deleteBtn = wzh_event.target.closest('[data-wzh-delete]');
    var wzh_list = wzh_state[wzh_type].list;

    if (wzh_editBtn) {
      var wzh_editId = wzh_editBtn.getAttribute('data-wzh-edit');
      var wzh_editItem = wzh_findById(wzh_list, wzh_editId);
      if (!wzh_editItem) return;

      if (wzh_type === 'words') wzh_openWordModal('edit', wzh_editItem);
      else if (wzh_type === 'books') wzh_openBookModal('edit', wzh_editItem);
      else wzh_openUserModal('edit', wzh_editItem);
      return;
    }

    if (wzh_deleteBtn) {
      var wzh_deleteId = wzh_deleteBtn.getAttribute('data-wzh-delete');
      var wzh_deleteItem = wzh_findById(wzh_list, wzh_deleteId);
      if (wzh_deleteItem) wzh_askDelete(wzh_type, wzh_deleteItem);
    }
  }

  /* ==================== 单词管理 ==================== */

  /**
   * 功能名称：wzh_loadWords
   * 功能简介：按当前页码与关键词请求后台单词分页接口，渲染表格与分页器；
   *           页码越界时自动回到第 1 页重新请求。
   */
  async function wzh_loadWords() {
    var wzh_st = wzh_state.words;
    wzh_renderLoading(wzh_el.wordsTbody, 8, '正在加载单词…');

    var wzh_query = '?page=' + wzh_st.page + '&size=' + wzh_st.size;
    if (wzh_st.kw) wzh_query += '&kw=' + encodeURIComponent(wzh_st.kw);

    try {
      var wzh_data = await wzh_request('/api/admin/wb/words' + wzh_query);
      wzh_data = wzh_data || {};

      wzh_st.total = Number(wzh_data.total) || 0;
      wzh_st.page = Number(wzh_data.page) || wzh_st.page;
      wzh_st.size = Number(wzh_data.size) || wzh_st.size;
      wzh_st.list = Array.isArray(wzh_data.list) ? wzh_data.list : [];

      wzh_el.wordsTotal.textContent = wzh_num(wzh_st.total);
      wzh_renderWords();
      wzh_renderPager(wzh_el.wordsPager, wzh_st.total, wzh_st.page, wzh_st.size, function (wzh_page) {
        wzh_st.page = wzh_page;
        wzh_loadWords();
      });

      if (!wzh_st.list.length && wzh_st.total > 0 && wzh_st.page > 1) {
        wzh_st.page = 1;
        wzh_loadWords();
      }
    } catch (wzh_err) {
      console.error('[admin] 单词列表加载失败：', wzh_err);
      wzh_renderError(wzh_el.wordsTbody, 8, wzh_err.message);
      wzh_el.wordsPager.innerHTML = '';
    }
  }

  /**
   * 功能名称：wzh_renderWords
   * 功能简介：把当前单词列表渲染为表格行，包含单词、音标、词性、释义、所属词书、
   *           难度徽章、词频与操作按钮；所有动态文本都经过转义。
   */
  function wzh_renderWords() {
    var wzh_st = wzh_state.words;

    if (!wzh_st.list.length) {
      wzh_renderEmpty(wzh_el.wordsTbody, 8, Boolean(wzh_st.kw));
      return;
    }

    wzh_el.wordsTbody.innerHTML = wzh_st.list.map(function (wzh_word) {
      var wzh_book = wzh_state.bookMap[wzh_word.book_id];
      var wzh_bookName = wzh_word.book_name || (wzh_book && wzh_book.name) || wzh_word.book_id || '—';
      var wzh_phonetic = [wzh_word.phonetic_uk, wzh_word.phonetic_us].filter(Boolean).join(' / ') || '—';
      var wzh_pos = wzh_asArray(wzh_word.pos).join(' / ') || '—';

      return '<tr>' +
        '<td>' +
          '<div class="wzh_word_main">' + wzh_escape(wzh_word.word || '—') + '</div>' +
          '<div class="wzh_word_sub">' + wzh_escape(wzh_word.id || '') + '</div>' +
        '</td>' +
        '<td class="wzh_phonetic">' + wzh_escape(wzh_phonetic) + '</td>' +
        '<td>' + wzh_escape(wzh_pos) + '</td>' +
        '<td><span class="wzh_cell_ellipsis">' + wzh_escape(wzh_word.meaning_short || wzh_word.meaning || '—') + '</span></td>' +
        '<td>' + wzh_escape(wzh_bookName) + '</td>' +
        '<td>' + wzh_difficultyBadge(wzh_word.difficulty) + '</td>' +
        '<td class="wzh_cell_muted">' + wzh_escape(wzh_word.frequency == null ? 0 : wzh_word.frequency) + '</td>' +
        '<td><div class="wzh_actions">' +
          '<button class="wzh_btn wzh_btn_ghost wzh_btn_xs" type="button" data-wzh-edit="' + wzh_escape(wzh_word.id) + '">编辑</button>' +
          '<button class="wzh_btn wzh_btn_danger_ghost wzh_btn_xs" type="button" data-wzh-delete="' + wzh_escape(wzh_word.id) + '">删除</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
  }

  /* ==================== 词书管理 ==================== */

  /**
   * 功能名称：wzh_loadBooks
   * 功能简介：按当前页码与关键词请求后台词书分页接口，渲染词书表格与分页器。
   */
  async function wzh_loadBooks() {
    var wzh_st = wzh_state.books;
    wzh_renderLoading(wzh_el.booksTbody, 9, '正在加载词书…');

    var wzh_query = '?page=' + wzh_st.page + '&size=' + wzh_st.size;
    if (wzh_st.kw) wzh_query += '&kw=' + encodeURIComponent(wzh_st.kw);

    try {
      var wzh_data = await wzh_request('/api/admin/wb/books' + wzh_query);
      wzh_data = wzh_data || {};

      wzh_st.total = Number(wzh_data.total) || 0;
      wzh_st.page = Number(wzh_data.page) || wzh_st.page;
      wzh_st.size = Number(wzh_data.size) || wzh_st.size;
      wzh_st.list = Array.isArray(wzh_data.list) ? wzh_data.list : [];

      wzh_el.booksTotal.textContent = wzh_num(wzh_st.total);
      wzh_renderBooks();
      wzh_renderPager(wzh_el.booksPager, wzh_st.total, wzh_st.page, wzh_st.size, function (wzh_page) {
        wzh_st.page = wzh_page;
        wzh_loadBooks();
      });

      if (!wzh_st.list.length && wzh_st.total > 0 && wzh_st.page > 1) {
        wzh_st.page = 1;
        wzh_loadBooks();
      }
    } catch (wzh_err) {
      console.error('[admin] 词书列表加载失败：', wzh_err);
      wzh_renderError(wzh_el.booksTbody, 9, wzh_err.message);
      wzh_el.booksPager.innerHTML = '';
    }
  }

  /**
   * 功能名称：wzh_renderBooks
   * 功能简介：渲染词书表格行，展示封面（缺失或加载失败时保留渐变占位）、名称与描述、
   *           分类、级别、词数、学习人数、进度条、评分与操作按钮。
   */
  function wzh_renderBooks() {
    var wzh_st = wzh_state.books;

    if (!wzh_st.list.length) {
      wzh_renderEmpty(wzh_el.booksTbody, 9, Boolean(wzh_st.kw));
      return;
    }

    wzh_el.booksTbody.innerHTML = wzh_st.list.map(function (wzh_book) {
      var wzh_progress = Math.min(100, Math.max(0, Number(wzh_book.progress) || 0));
      var wzh_initial = wzh_escape((wzh_book.name || '词').slice(0, 1));
      var wzh_coverImg = wzh_book.cover
        ? '<img src="' + wzh_escape(wzh_book.cover) + '" alt="" loading="lazy" onerror="this.classList.add(\'wzh_img_fail\')">'
        : '';
      var wzh_rating = Number(wzh_book.rating) || 0;

      return '<tr>' +
        '<td><span class="wzh_cover"><b>' + wzh_initial + '</b>' + wzh_coverImg + '</span></td>' +
        '<td>' +
          '<div class="wzh_book_name">' + wzh_escape(wzh_book.name || '—') + '</div>' +
          '<span class="wzh_book_desc">' + wzh_escape(wzh_book.description || wzh_book.tags || '') + '</span>' +
        '</td>' +
        '<td>' + wzh_escape(wzh_book.category_name || wzh_categoryName(wzh_book.category_id)) + '</td>' +
        '<td>' + wzh_escape(wzh_book.level || '—') + '</td>' +
        '<td class="wzh_cell_muted">' + wzh_num(wzh_book.total_words) + '</td>' +
        '<td class="wzh_cell_muted">' + wzh_num(wzh_book.users) + '</td>' +
        '<td><div class="wzh_progress">' +
          '<span class="wzh_progress_bar"><span class="wzh_progress_fill" style="width:' + wzh_progress + '%"></span></span>' +
          '<span class="wzh_progress_text">' + wzh_progress + '%</span>' +
        '</div></td>' +
        '<td>' + wzh_escape(wzh_rating.toFixed(1)) + '</td>' +
        '<td><div class="wzh_actions">' +
          '<button class="wzh_btn wzh_btn_ghost wzh_btn_xs" type="button" data-wzh-edit="' + wzh_escape(wzh_book.id) + '">编辑</button>' +
          '<button class="wzh_btn wzh_btn_danger_ghost wzh_btn_xs" type="button" data-wzh-delete="' + wzh_escape(wzh_book.id) + '">删除</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
  }

  /* ==================== 用户管理 ==================== */

  /**
   * 功能名称：wzh_loadUsers
   * 功能简介：按当前页码与关键词请求后台用户分页接口，渲染用户表格与分页器。
   */
  async function wzh_loadUsers() {
    var wzh_st = wzh_state.users;
    wzh_renderLoading(wzh_el.usersTbody, 6, '正在加载用户…');

    var wzh_query = '?page=' + wzh_st.page + '&size=' + wzh_st.size;
    if (wzh_st.kw) wzh_query += '&kw=' + encodeURIComponent(wzh_st.kw);

    try {
      var wzh_data = await wzh_request('/api/admin/wb/users' + wzh_query);
      wzh_data = wzh_data || {};

      wzh_st.total = Number(wzh_data.total) || 0;
      wzh_st.page = Number(wzh_data.page) || wzh_st.page;
      wzh_st.size = Number(wzh_data.size) || wzh_st.size;
      wzh_st.list = Array.isArray(wzh_data.list) ? wzh_data.list : [];

      wzh_el.usersTotal.textContent = wzh_num(wzh_st.total);
      wzh_renderUsers();
      wzh_renderPager(wzh_el.usersPager, wzh_st.total, wzh_st.page, wzh_st.size, function (wzh_page) {
        wzh_st.page = wzh_page;
        wzh_loadUsers();
      });

      if (!wzh_st.list.length && wzh_st.total > 0 && wzh_st.page > 1) {
        wzh_st.page = 1;
        wzh_loadUsers();
      }
    } catch (wzh_err) {
      console.error('[admin] 用户列表加载失败：', wzh_err);
      wzh_renderError(wzh_el.usersTbody, 6, wzh_err.message);
      wzh_el.usersPager.innerHTML = '';
    }
  }

  /**
   * 功能名称：wzh_renderUsers
   * 功能简介：渲染用户表格行，展示 ID、头像/用户名、昵称、角色徽章、注册时间与操作；
   *           当前登录账号的删除按钮会被禁用，防止误删自己。
   */
  function wzh_renderUsers() {
    var wzh_st = wzh_state.users;
    var wzh_selfId = wzh_state.user ? wzh_state.user.id : null;

    if (!wzh_st.list.length) {
      wzh_renderEmpty(wzh_el.usersTbody, 6, Boolean(wzh_st.kw));
      return;
    }

    wzh_el.usersTbody.innerHTML = wzh_st.list.map(function (wzh_user) {
      var wzh_initial = wzh_escape((wzh_user.nickname || wzh_user.username || '?').slice(0, 1));
      var wzh_avatar = wzh_user.avatar
        ? '<img src="' + wzh_escape(wzh_user.avatar) + '" alt="" onerror="this.style.display=\'none\'">'
        : wzh_initial;
      var wzh_disabled = String(wzh_user.id) === String(wzh_selfId);
      var wzh_deleteBtn = wzh_disabled
        ? '<button class="wzh_btn wzh_btn_ghost wzh_btn_xs" type="button" disabled title="不能删除当前登录账号">不可删除</button>'
        : '<button class="wzh_btn wzh_btn_danger_ghost wzh_btn_xs" type="button" data-wzh-delete="' + wzh_escape(wzh_user.id) + '">删除</button>';

      return '<tr>' +
        '<td class="wzh_cell_muted">' + wzh_escape(wzh_user.id) + '</td>' +
        '<td><div class="wzh_user_cell">' +
          '<span class="wzh_avatar">' + wzh_avatar + '</span>' +
          '<span>' + wzh_escape(wzh_user.username || '—') + '</span>' +
        '</div></td>' +
        '<td>' + wzh_escape(wzh_user.nickname || '—') + '</td>' +
        '<td>' + wzh_roleBadge(wzh_user.role) + '</td>' +
        '<td class="wzh_cell_muted">' + wzh_escape(wzh_formatDate(wzh_user.created_at)) + '</td>' +
        '<td><div class="wzh_actions">' +
          '<button class="wzh_btn wzh_btn_ghost wzh_btn_xs" type="button" data-wzh-edit="' + wzh_escape(wzh_user.id) + '">编辑</button>' +
          wzh_deleteBtn +
        '</div></td>' +
      '</tr>';
    }).join('');
  }

  /* ==================== 分页 ==================== */

  /**
   * 功能名称：wzh_pageNumberList
   * 功能简介：生成分页按钮的数字序列，页数较多时用省略号收拢中间页码。
   */
  function wzh_pageNumberList(wzh_current, wzh_pages) {
    var wzh_numbers = [];
    var wzh_i;
    if (wzh_pages <= 7) {
      for (wzh_i = 1; wzh_i <= wzh_pages; wzh_i++) wzh_numbers.push(wzh_i);
      return wzh_numbers;
    }
    if (wzh_current <= 4) {
      return [1, 2, 3, 4, 5, '...', wzh_pages];
    }
    if (wzh_current >= wzh_pages - 3) {
      return [1, '...', wzh_pages - 4, wzh_pages - 3, wzh_pages - 2, wzh_pages - 1, wzh_pages];
    }
    return [1, '...', wzh_current - 1, wzh_current, wzh_current + 1, '...', wzh_pages];
  }

  /**
   * 功能名称：wzh_renderPager
   * 功能简介：渲染“第 x / y 页 · 共 n 条”信息与上一页、页码、下一页按钮，
   *           点击页码时回调 onGo(目标页)，由调用方重新请求数据。
   */
  function wzh_renderPager(wzh_container, wzh_total, wzh_page, wzh_size, wzh_onGo) {
    var wzh_pages = Math.max(1, Math.ceil(wzh_total / wzh_size));
    var wzh_current = Math.min(Math.max(1, Number(wzh_page) || 1), wzh_pages);

    var wzh_info = document.createElement('span');
    wzh_info.className = 'wzh_page_info';
    wzh_info.textContent = '第 ' + wzh_current + ' / ' + wzh_pages + ' 页 · 共 ' + wzh_total + ' 条';

    var wzh_btns = document.createElement('div');
    wzh_btns.className = 'wzh_page_btns';

    /**
     * 功能名称：wzh_appendPageBtn
     * 功能简介：向分页容器追加一个页码按钮，设置目标页、禁用状态与高亮样式。
     */
    function wzh_appendPageBtn(wzh_text, wzh_target, wzh_disabled, wzh_active) {
      var wzh_btn = document.createElement('button');
      wzh_btn.type = 'button';
      wzh_btn.className = 'wzh_page_btn' + (wzh_active ? ' wzh_page_btn_active' : '');
      wzh_btn.textContent = wzh_text;
      wzh_btn.disabled = Boolean(wzh_disabled);
      if (!wzh_disabled) wzh_btn.setAttribute('data-wzh-page', String(wzh_target));
      wzh_btns.appendChild(wzh_btn);
    }

    wzh_appendPageBtn('上一页', wzh_current - 1, wzh_current <= 1, false);

    wzh_pageNumberList(wzh_current, wzh_pages).forEach(function (wzh_item) {
      if (wzh_item === '...') {
        var wzh_gap = document.createElement('span');
        wzh_gap.className = 'wzh_page_gap';
        wzh_gap.textContent = '…';
        wzh_btns.appendChild(wzh_gap);
      } else {
        wzh_appendPageBtn(String(wzh_item), wzh_item, false, wzh_item === wzh_current);
      }
    });

    wzh_appendPageBtn('下一页', wzh_current + 1, wzh_current >= wzh_pages, false);

    wzh_btns.addEventListener('click', function (wzh_event) {
      var wzh_btn = wzh_event.target.closest('[data-wzh-page]');
      if (!wzh_btn || wzh_btn.disabled) return;
      var wzh_targetPage = Number(wzh_btn.getAttribute('data-wzh-page'));
      if (wzh_targetPage !== wzh_current) wzh_onGo(wzh_targetPage);
    });

    wzh_container.innerHTML = '';
    wzh_container.appendChild(wzh_info);
    wzh_container.appendChild(wzh_btns);
  }

  /* ==================== 弹窗与表单 ==================== */

  /**
   * 功能名称：wzh_syncModalLock
   * 功能简介：根据是否有弹窗打开，切换 body 的滚动锁定样式，防止背景页面跟着滚动。
   */
  function wzh_syncModalLock() {
    var wzh_open = wzh_el.formModal.classList.contains('wzh_modal_open') ||
      wzh_el.confirmModal.classList.contains('wzh_modal_open');
    document.body.classList.toggle('wzh_modal_lock', wzh_open);
  }

  /**
   * 功能名称：wzh_buildField
   * 功能简介：按字段描述生成表单项 HTML（文本框/数字框/密码框/下拉框/多行文本），
   *           并回填当前值；标签、必填星号与字段说明一并输出。
   */
  function wzh_buildField(wzh_field, wzh_value) {
    var wzh_id = 'wzh_f_' + wzh_field.key;
    var wzh_type = wzh_field.type || 'text';
    var wzh_class = wzh_type === 'textarea'
      ? 'wzh_textarea'
      : (wzh_type === 'select' ? 'wzh_select' : 'wzh_input');

    var wzh_attrs = 'class="' + wzh_class + '" id="' + wzh_id + '" name="' + wzh_field.key + '"';

    if (wzh_type === 'number') {
      wzh_attrs += ' type="number"';
      if (wzh_field.min != null) wzh_attrs += ' min="' + wzh_field.min + '"';
      if (wzh_field.max != null) wzh_attrs += ' max="' + wzh_field.max + '"';
      if (wzh_field.step != null) wzh_attrs += ' step="' + wzh_field.step + '"';
    } else if (wzh_type === 'password') {
      wzh_attrs += ' type="password" autocomplete="new-password"';
    } else if (wzh_type !== 'select' && wzh_type !== 'textarea') {
      wzh_attrs += ' type="text"';
    }

    if (wzh_field.required) wzh_attrs += ' required';
    if (wzh_field.readonly) wzh_attrs += ' readonly';
    if (wzh_field.placeholder) wzh_attrs += ' placeholder="' + wzh_escape(wzh_field.placeholder) + '"';

    var wzh_control;
    if (wzh_type === 'image') {
      // 图片字段：既可手动填相对路径，也可直接从电脑选择图片上传
      var wzh_has_cover = !!String(wzh_value || '').trim();
      wzh_control =
        '<span class="wzh_cover_pick">' +
          '<input class="wzh_input" id="' + wzh_id + '" name="' + wzh_field.key + '" type="text" value="' +
            wzh_escape(wzh_value) + '"' +
            (wzh_field.placeholder ? ' placeholder="' + wzh_escape(wzh_field.placeholder) + '"' : '') + '>' +
          '<button class="wzh_cover_btn" type="button" data-wzh-pick="' + wzh_field.key + '">选择图片</button>' +
          '<input class="wzh_cover_file" type="file" accept="image/*" data-wzh-file="' + wzh_field.key + '" hidden>' +
        '</span>' +
        '<span class="wzh_cover_box" data-wzh-preview="' + wzh_field.key + '">' +
          (wzh_has_cover
            ? '<img src="' + wzh_escape(wzh_value) + '" alt="图片预览">'
            : '<em>未选择图片</em>') +
        '</span>';
    } else if (wzh_type === 'select') {
      var wzh_options = (wzh_field.options || []).map(function (wzh_option) {
        var wzh_selected = String(wzh_option.value) === String(wzh_value == null ? '' : wzh_value)
          ? ' selected'
          : '';
        return '<option value="' + wzh_escape(wzh_option.value) + '"' + wzh_selected + '>' +
          wzh_escape(wzh_option.label) + '</option>';
      }).join('');
      wzh_control = '<select ' + wzh_attrs + '>' + wzh_options + '</select>';
    } else if (wzh_type === 'textarea') {
      wzh_control = '<textarea ' + wzh_attrs + '>' + wzh_escape(wzh_value) + '</textarea>';
    } else {
      wzh_control = '<input ' + wzh_attrs + ' value="' + wzh_escape(wzh_value) + '">';
    }

    return '<label class="wzh_field' + (wzh_field.full ? ' wzh_field_full' : '') + '" for="' + wzh_id + '">' +
      '<span class="wzh_field_label">' + wzh_escape(wzh_field.label) +
        (wzh_field.required ? '<b class="wzh_required">*</b>' : '') +
      '</span>' +
      wzh_control +
      (wzh_field.note ? '<span class="wzh_field_note">' + wzh_escape(wzh_field.note) + '</span>' : '') +
    '</label>';
  }

  /**
   * 功能名称：wzh_readImageFile
   * 功能简介：把本地图片文件读成 data:image/... 的 Base64 字符串，供上传接口使用。
   */
  function wzh_readImageFile(wzh_file) {
    return new Promise(function (wzh_resolve, wzh_reject) {
      var wzh_reader = new FileReader();
      wzh_reader.onload = function () { wzh_resolve(String(wzh_reader.result || '')); };
      wzh_reader.onerror = function () { wzh_reject(new Error('读取本地图片失败')); };
      wzh_reader.readAsDataURL(wzh_file);
    });
  }

  /**
   * 功能名称：wzh_shrinkImage
   * 功能简介：把大于 500KB 的位图按最长边 900px 等比缩小并转成 JPEG，
   *           避免上传体积过大；SVG 与已很小的图片原样返回。
   */
  function wzh_shrinkImage(wzh_file, wzh_dataUrl) {
    if (wzh_file.size <= 500 * 1024 || wzh_file.type === 'image/svg+xml') {
      return Promise.resolve(wzh_dataUrl);
    }
    return new Promise(function (wzh_resolve) {
      var wzh_img = new Image();
      wzh_img.onload = function () {
        var wzh_scale = Math.min(1, 900 / Math.max(wzh_img.width, wzh_img.height));
        var wzh_canvas = document.createElement('canvas');
        wzh_canvas.width = Math.round(wzh_img.width * wzh_scale);
        wzh_canvas.height = Math.round(wzh_img.height * wzh_scale);
        wzh_canvas.getContext('2d').drawImage(wzh_img, 0, 0, wzh_canvas.width, wzh_canvas.height);
        try {
          wzh_resolve(wzh_canvas.toDataURL('image/jpeg', 0.85));
        } catch (wzh_err) {
          wzh_resolve(wzh_dataUrl);
        }
      };
      wzh_img.onerror = function () { wzh_resolve(wzh_dataUrl); };
      wzh_img.src = wzh_dataUrl;
    });
  }

  /**
   * 功能名称：wzh_pickImage
   * 功能简介：把用户从电脑选中的图片上传到后台，成功后将返回的相对路径
   *           写进对应输入框并刷新预览，失败时在弹窗内提示原因。
   */
  async function wzh_pickImage(wzh_key, wzh_file) {
    var wzh_input = wzh_$('wzh_f_' + wzh_key);
    var wzh_box = document.querySelector('[data-wzh-preview="' + wzh_key + '"]');
    try {
      if (wzh_box) wzh_box.innerHTML = '<em>上传中…</em>';
      var wzh_dataUrl = await wzh_readImageFile(wzh_file);
      wzh_dataUrl = await wzh_shrinkImage(wzh_file, wzh_dataUrl);
      var wzh_data = await wzh_request('/api/admin/wb/upload', {
        method: 'POST',
        body: { name: wzh_file.name, data: wzh_dataUrl }
      });
      if (wzh_input) wzh_input.value = wzh_data.url;
      if (wzh_box) wzh_box.innerHTML = '<img src="' + wzh_escape(wzh_data.url) + '" alt="图片预览">';
      wzh_toast('图片已上传：' + wzh_data.url, 'success');
    } catch (wzh_err) {
      console.error('[admin] 图片上传失败：', wzh_err);
      if (wzh_box) wzh_box.innerHTML = '<em>上传失败</em>';
      wzh_toast(wzh_err.message || '图片上传失败', 'error');
    }
  }

  /**
   * 功能名称：wzh_openForm
   * 功能简介：打开新增/编辑弹窗，按字段配置渲染表单并回填值，清空上一次错误提示，
   *           同时锁定背景滚动、自动聚焦第一个可编辑控件。
   */
  function wzh_openForm(wzh_options) {
    wzh_state.modal = wzh_options;
    wzh_el.modalTitle.textContent = wzh_options.title;
    wzh_el.formFields.innerHTML = wzh_options.fields.map(function (wzh_field) {
      var wzh_value = wzh_options.values ? wzh_options.values[wzh_field.key] : '';
      return wzh_buildField(wzh_field, wzh_value);
    }).join('');

    // 图片字段：点「选择图片」打开系统文件选择框，选完立即上传并回填路径
    wzh_el.formFields.onclick = function (wzh_event) {
      var wzh_btn = wzh_event.target.closest('[data-wzh-pick]');
      if (!wzh_btn) return;
      wzh_event.preventDefault();
      var wzh_file = wzh_el.formFields.querySelector('[data-wzh-file="' + wzh_btn.getAttribute('data-wzh-pick') + '"]');
      if (wzh_file) wzh_file.click();
    };
    wzh_el.formFields.onchange = function (wzh_event) {
      var wzh_file_input = wzh_event.target.closest('[data-wzh-file]');
      if (!wzh_file_input || !wzh_file_input.files || !wzh_file_input.files[0]) return;
      wzh_pickImage(wzh_file_input.getAttribute('data-wzh-file'), wzh_file_input.files[0]);
    };

    wzh_el.formError.textContent = '';
    wzh_el.formError.classList.remove('wzh_form_error_show');
    wzh_el.formSubmit.disabled = false;
    wzh_el.formSubmit.textContent = '保存';

    wzh_el.formModal.classList.add('wzh_modal_open');
    wzh_el.formModal.setAttribute('aria-hidden', 'false');
    wzh_syncModalLock();

    var wzh_first = wzh_el.formFields.querySelector('input:not([readonly]), select, textarea');
    if (wzh_first) {
      setTimeout(function () { wzh_first.focus(); }, 40);
    }
  }

  /**
   * 功能名称：wzh_closeForm
   * 功能简介：关闭新增/编辑弹窗，清空当前弹窗配置并解除页面滚动锁定。
   */
  function wzh_closeForm() {
    wzh_el.formModal.classList.remove('wzh_modal_open');
    wzh_el.formModal.setAttribute('aria-hidden', 'true');
    wzh_state.modal = null;
    wzh_syncModalLock();
  }

  /**
   * 功能名称：wzh_submitForm
   * 功能简介：收集弹窗表单所有字段值，调用当前弹窗配置的 onSubmit；
   *           提交期间禁用按钮，失败信息显示在弹窗内，成功后由 onSubmit 自行关闭。
   */
  async function wzh_submitForm(wzh_event) {
    wzh_event.preventDefault();
    var wzh_options = wzh_state.modal;
    if (!wzh_options) return;

    var wzh_values = {};
    wzh_options.fields.forEach(function (wzh_field) {
      var wzh_control = wzh_$('wzh_f_' + wzh_field.key);
      wzh_values[wzh_field.key] = wzh_control ? wzh_control.value : '';
    });

    wzh_el.formError.classList.remove('wzh_form_error_show');
    wzh_el.formSubmit.disabled = true;
    wzh_el.formSubmit.textContent = '保存中…';

    try {
      await wzh_options.onSubmit(wzh_values);
      wzh_closeForm();
    } catch (wzh_err) {
      console.error('[admin] 表单保存失败：', wzh_err);
      wzh_el.formError.textContent = wzh_err.message || '保存失败，请重试';
      wzh_el.formError.classList.add('wzh_form_error_show');
    } finally {
      wzh_el.formSubmit.disabled = false;
      wzh_el.formSubmit.textContent = '保存';
    }
  }

  /**
   * 功能名称：wzh_openConfirm
   * 功能简介：打开删除二次确认弹窗，显示实体名称并把确认后的异步动作保存到状态中。
   */
  function wzh_openConfirm(wzh_text, wzh_onOk) {
    wzh_state.confirm = wzh_onOk;
    wzh_el.confirmText.textContent = wzh_text;
    wzh_el.confirmOk.disabled = false;
    wzh_el.confirmOk.textContent = '确认删除';
    wzh_el.confirmModal.classList.add('wzh_modal_open');
    wzh_el.confirmModal.setAttribute('aria-hidden', 'false');
    wzh_syncModalLock();
    setTimeout(function () { wzh_el.confirmCancel.focus(); }, 30);
  }

  /**
   * 功能名称：wzh_closeConfirm
   * 功能简介：关闭删除确认弹窗，清空待执行动作并解除滚动锁定。
   */
  function wzh_closeConfirm() {
    wzh_el.confirmModal.classList.remove('wzh_modal_open');
    wzh_el.confirmModal.setAttribute('aria-hidden', 'true');
    wzh_state.confirm = null;
    wzh_syncModalLock();
  }

  /**
   * 功能名称：wzh_runConfirm
   * 功能简介：执行删除确认弹窗中的异步删除动作；成功关闭弹窗，失败在提示条显示原因并保留弹窗。
   */
  async function wzh_runConfirm() {
    var wzh_action = wzh_state.confirm;
    if (!wzh_action) return;

    wzh_el.confirmOk.disabled = true;
    wzh_el.confirmOk.textContent = '删除中…';

    try {
      await wzh_action();
      wzh_closeConfirm();
    } catch (wzh_err) {
      console.error('[admin] 删除失败：', wzh_err);
      wzh_toast(wzh_err.message || '删除失败，请重试', 'err');
    } finally {
      wzh_el.confirmOk.disabled = false;
      wzh_el.confirmOk.textContent = '确认删除';
    }
  }

  /**
   * 功能名称：wzh_toast
   * 功能简介：在右上角显示 3 秒自动消失的提示条，ok/err/info 三种左侧色条区分结果。
   */
  function wzh_toast(wzh_text, wzh_type) {
    var wzh_toastEl = document.createElement('div');
    wzh_toastEl.className = 'wzh_toast wzh_toast_' + (wzh_type || 'info');
    wzh_toastEl.textContent = wzh_text;
    wzh_el.toastBox.appendChild(wzh_toastEl);

    setTimeout(function () {
      wzh_toastEl.classList.add('wzh_toast_out');
      setTimeout(function () {
        if (wzh_toastEl.parentNode) wzh_toastEl.parentNode.removeChild(wzh_toastEl);
      }, 260);
    }, 3000);
  }

  /* ==================== 单词新增 / 编辑 ==================== */

  /**
   * 功能名称：wzh_openWordModal
   * 功能简介：以“新增/编辑”模式组装单词表单（覆盖前台详情页全部字段），
   *           提交时把词性、派生词、例句转换为数组后调用后台接口，成功后刷新列表。
   */
  function wzh_openWordModal(wzh_mode, wzh_item) {
    var wzh_isEdit = wzh_mode === 'edit';
    var wzh_data = wzh_item || {};

    var wzh_bookOptions = [{ value: '', label: '（不指定词书）' }].concat(
      wzh_state.bookOptions.map(function (wzh_book) {
        return { value: wzh_book.id, label: wzh_book.name };
      })
    );

    // 编辑时若当前词书不在缓存列表里，临时补一个选项，避免下拉框丢失原值
    if (wzh_data.book_id) {
      var wzh_exists = wzh_state.bookOptions.some(function (wzh_book) {
        return String(wzh_book.id) === String(wzh_data.book_id);
      });
      if (!wzh_exists) {
        wzh_bookOptions.push({ value: wzh_data.book_id, label: wzh_data.book_id });
      }
    }

    var wzh_fields = [
      { key: 'id', label: '单词 ID', type: 'text', readonly: wzh_isEdit, note: wzh_isEdit ? '主键不可修改' : '留空则由后端生成' },
      { key: 'book_id', label: '所属词书', type: 'select', options: wzh_bookOptions },
      { key: 'word', label: '单词', type: 'text', required: true, placeholder: '如 abandon' },
      { key: 'phonetic_uk', label: '英式音标', type: 'text', placeholder: '如 /əˈbændən/' },
      { key: 'phonetic_us', label: '美式音标', type: 'text', placeholder: '如 /əˈbændən/' },
      { key: 'pos', label: '词性', type: 'text', note: '多个词性用逗号分隔，如 n., v.' },
      { key: 'meaning', label: '完整释义', type: 'textarea', full: true },
      { key: 'meaning_short', label: '简短释义', type: 'text', full: true },
      { key: 'root', label: '词根', type: 'text' },
      { key: 'derivatives', label: '派生词', type: 'textarea', note: '每行一个' },
      { key: 'examples', label: '例句', type: 'textarea', full: true, note: '每行一条，格式：英文 | 中文' },
      { key: 'frequency', label: '词频', type: 'number', min: 0, step: 1 },
      { key: 'difficulty', label: '难度（1-5）', type: 'number', min: 1, max: 5, step: 1 }
    ];

    var wzh_values = {
      id: wzh_data.id || '',
      book_id: wzh_data.book_id || '',
      word: wzh_data.word || '',
      phonetic_uk: wzh_data.phonetic_uk || '',
      phonetic_us: wzh_data.phonetic_us || '',
      pos: wzh_asArray(wzh_data.pos).join(', '),
      meaning: wzh_data.meaning || '',
      meaning_short: wzh_data.meaning_short || '',
      root: wzh_data.root || '',
      derivatives: wzh_asArray(wzh_data.derivatives).join('\n'),
      examples: wzh_examplesToText(wzh_data.examples),
      frequency: wzh_data.frequency == null ? 0 : wzh_data.frequency,
      difficulty: wzh_data.difficulty == null ? 1 : wzh_data.difficulty
    };

    wzh_openForm({
      title: wzh_isEdit ? '编辑单词' : '新增单词',
      fields: wzh_fields,
      values: wzh_values,
      onSubmit: async function (wzh_raw) {
        var wzh_body = {
          book_id: wzh_raw.book_id || null,
          word: wzh_trim(wzh_raw.word),
          phonetic_uk: wzh_trim(wzh_raw.phonetic_uk),
          phonetic_us: wzh_trim(wzh_raw.phonetic_us),
          pos: wzh_splitComma(wzh_raw.pos),
          meaning: wzh_trim(wzh_raw.meaning),
          meaning_short: wzh_trim(wzh_raw.meaning_short),
          root: wzh_trim(wzh_raw.root),
          derivatives: wzh_splitLines(wzh_raw.derivatives),
          examples: wzh_parseExamples(wzh_raw.examples),
          frequency: Number(wzh_raw.frequency) || 0,
          difficulty: Number(wzh_raw.difficulty) || 1
        };

        if (!wzh_body.word) throw new Error('单词不能为空');
        if (!wzh_isEdit && wzh_trim(wzh_raw.id)) wzh_body.id = wzh_trim(wzh_raw.id);

        await wzh_request(
          '/api/admin/wb/words' + (wzh_isEdit ? '/' + encodeURIComponent(wzh_data.id) : ''),
          { method: wzh_isEdit ? 'PUT' : 'POST', body: wzh_body }
        );

        wzh_toast(wzh_isEdit ? '单词已更新' : '单词已新增', 'ok');
        if (!wzh_isEdit) wzh_state.words.page = 1;
        await wzh_loadWords();
      }
    });
  }

  /* ==================== 词书新增 / 编辑 ==================== */

  /**
   * 功能名称：wzh_openBookModal
   * 功能简介：组装词书表单（名称、分类、级别、封面、标签、词数、进度、评分等），
   *           提交后调用后台新增/修改接口并刷新词书表格。
   */
  function wzh_openBookModal(wzh_mode, wzh_item) {
    var wzh_isEdit = wzh_mode === 'edit';
    var wzh_data = wzh_item || {};

    var wzh_categoryOptions = [{ value: '', label: '未分类' }].concat(
      wzh_state.categories.map(function (wzh_category) {
        return { value: wzh_category.id, label: wzh_category.name };
      })
    );

    var wzh_fields = [
      { key: 'id', label: '词书 ID', type: 'text', readonly: wzh_isEdit, note: wzh_isEdit ? '主键不可修改' : '留空则由后端生成' },
      { key: 'name', label: '词书名称', type: 'text', required: true, placeholder: '如 四级核心词汇' },
      { key: 'category_id', label: '所属分类', type: 'select', options: wzh_categoryOptions },
      { key: 'level', label: '级别', type: 'text', placeholder: '如 CET-4 / 高中' },
      { key: 'cover', label: '封面图片', type: 'image', full: true, placeholder: '可从电脑选择，或填 images/word/cover-1.svg' },
      { key: 'tags', label: '标签', type: 'text', note: '多个标签用逗号分隔' },
      { key: 'total_words', label: '总词数', type: 'number', min: 0, step: 1 },
      { key: 'learned', label: '已学词数', type: 'number', min: 0, step: 1 },
      { key: 'progress', label: '学习进度（%）', type: 'number', min: 0, max: 100, step: 1 },
      { key: 'rating', label: '评分（0-5）', type: 'number', min: 0, max: 5, step: 0.1 },
      { key: 'users', label: '学习人数', type: 'number', min: 0, step: 1 },
      { key: 'description', label: '词书简介', type: 'textarea', full: true }
    ];

    var wzh_values = {
      id: wzh_data.id || '',
      name: wzh_data.name || '',
      category_id: wzh_data.category_id || '',
      level: wzh_data.level || '',
      cover: wzh_data.cover || '',
      tags: wzh_data.tags || '',
      total_words: wzh_data.total_words == null ? 0 : wzh_data.total_words,
      learned: wzh_data.learned == null ? 0 : wzh_data.learned,
      progress: wzh_data.progress == null ? 0 : wzh_data.progress,
      rating: wzh_data.rating == null ? 0 : wzh_data.rating,
      users: wzh_data.users == null ? 0 : wzh_data.users,
      description: wzh_data.description || ''
    };

    wzh_openForm({
      title: wzh_isEdit ? '编辑词书' : '新增词书',
      fields: wzh_fields,
      values: wzh_values,
      onSubmit: async function (wzh_raw) {
        var wzh_body = {
          name: wzh_trim(wzh_raw.name),
          category_id: wzh_raw.category_id || null,
          level: wzh_trim(wzh_raw.level),
          cover: wzh_trim(wzh_raw.cover),
          tags: wzh_trim(wzh_raw.tags),
          total_words: Number(wzh_raw.total_words) || 0,
          learned: Number(wzh_raw.learned) || 0,
          progress: Math.min(100, Math.max(0, Number(wzh_raw.progress) || 0)),
          rating: Math.min(5, Math.max(0, Number(wzh_raw.rating) || 0)),
          users: Number(wzh_raw.users) || 0,
          description: wzh_trim(wzh_raw.description)
        };

        if (!wzh_body.name) throw new Error('词书名称不能为空');
        if (!wzh_isEdit && wzh_trim(wzh_raw.id)) wzh_body.id = wzh_trim(wzh_raw.id);
        if (!wzh_body.cover && wzh_body.id) {
          wzh_body.cover = 'images/word/cover-' + wzh_body.id + '.svg';
        }

        await wzh_request(
          '/api/admin/wb/books' + (wzh_isEdit ? '/' + encodeURIComponent(wzh_data.id) : ''),
          { method: wzh_isEdit ? 'PUT' : 'POST', body: wzh_body }
        );

        wzh_toast(wzh_isEdit ? '词书已更新' : '词书已新增', 'ok');
        if (!wzh_isEdit) wzh_state.books.page = 1;
        await wzh_loadBooks();
      }
    });
  }

  /* ==================== 用户新增 / 编辑 ==================== */

  /**
   * 功能名称：wzh_openUserModal
   * 功能简介：组装用户表单（用户名、密码、昵称、头像、角色）；新增时密码必填，
   *           编辑时留空表示不修改密码，提交后调用后台接口并刷新用户表格。
   */
  function wzh_openUserModal(wzh_mode, wzh_item) {
    var wzh_isEdit = wzh_mode === 'edit';
    var wzh_data = wzh_item || {};

    var wzh_fields = [
      { key: 'username', label: '用户名', type: 'text', required: true, placeholder: '3-20 位字母数字下划线' },
      {
        key: 'password',
        label: '密码',
        type: 'password',
        required: !wzh_isEdit,
        note: wzh_isEdit ? '留空则不修改密码' : '至少 6 位'
      },
      { key: 'nickname', label: '昵称', type: 'text' },
      { key: 'avatar', label: '头像地址', type: 'text', full: true, placeholder: '可留空，默认使用首字头像' },
      {
        key: 'role',
        label: '角色',
        type: 'select',
        options: [
          { value: 'user', label: '普通用户' },
          { value: 'admin', label: '管理员' }
        ]
      }
    ];

    var wzh_values = {
      username: wzh_data.username || '',
      password: '',
      nickname: wzh_data.nickname || '',
      avatar: wzh_data.avatar || '',
      role: wzh_data.role || 'user'
    };

    wzh_openForm({
      title: wzh_isEdit ? '编辑用户' : '新增用户',
      fields: wzh_fields,
      values: wzh_values,
      onSubmit: async function (wzh_raw) {
        var wzh_body = {
          username: wzh_trim(wzh_raw.username),
          nickname: wzh_trim(wzh_raw.nickname),
          avatar: wzh_trim(wzh_raw.avatar),
          role: wzh_raw.role === 'admin' ? 'admin' : 'user'
        };

        if (!wzh_body.username) throw new Error('用户名不能为空');
        if (!wzh_isEdit && !wzh_raw.password) throw new Error('新增用户必须设置密码');
        if (wzh_raw.password) wzh_body.password = wzh_raw.password;

        await wzh_request(
          '/api/admin/wb/users' + (wzh_isEdit ? '/' + encodeURIComponent(wzh_data.id) : ''),
          { method: wzh_isEdit ? 'PUT' : 'POST', body: wzh_body }
        );

        wzh_toast(wzh_isEdit ? '用户已更新' : '用户已新增', 'ok');
        if (!wzh_isEdit) wzh_state.users.page = 1;
        await wzh_loadUsers();
      }
    });
  }

  /* ==================== 删除 ==================== */

  /**
   * 功能名称：wzh_askDelete
   * 功能简介：按实体类型拼出待删除项名称，打开二次确认弹窗；确认后调用 DELETE 接口，
   *           删除当前页最后一条时自动回退一页，并刷新对应表格。
   */
  function wzh_askDelete(wzh_type, wzh_item) {
    var wzh_label = wzh_type === 'words' ? '单词' : (wzh_type === 'books' ? '词书' : '用户');
    var wzh_name = wzh_type === 'words'
      ? wzh_item.word
      : (wzh_type === 'books' ? wzh_item.name : wzh_item.username);

    wzh_openConfirm(
      '确定删除' + wzh_label + '“' + (wzh_name || '') + '”吗？此操作不可恢复。',
      async function () {
        await wzh_request(
          '/api/admin/wb/' + wzh_type + '/' + encodeURIComponent(wzh_item.id),
          { method: 'DELETE' }
        );
        wzh_toast(wzh_label + '删除成功', 'ok');

        var wzh_st = wzh_state[wzh_type];
        if (wzh_st.list.length === 1 && wzh_st.page > 1) {
          wzh_st.page -= 1;
        }

        if (wzh_type === 'words') await wzh_loadWords();
        else if (wzh_type === 'books') await wzh_loadBooks();
        else await wzh_loadUsers();
      }
    );
  }

  /* ==================== 静态预览拦截 ==================== */

  /**
   * 功能名称：wzh_isStaticHost
   * 功能简介：location.hostname 为 localhost / 127.0.0.1 时返回 false（本地真实后端），
   *           其余（含 file:// 与 GitHub Pages）返回 true，后台在静态托管下不可用。
   */
  function wzh_isStaticHost() {
    var wzh_host = location.hostname;
    return !(wzh_host === 'localhost' || wzh_host === '127.0.0.1');
  }

  /**
   * 功能名称：wzh_showStaticNotice
   * 功能简介：在后台页面顶部插入可关闭的提示条，说明静态预览不支持后台管理；
   *           重复调用不会生成多个节点。
   */
  function wzh_showStaticNotice() {
    if (document.getElementById('wzh_admin_static_banner')) return;

    var wzh_bar = document.createElement('div');
    wzh_bar.id = 'wzh_admin_static_banner';
    wzh_bar.className = 'wzh_admin_static_banner';
    wzh_bar.setAttribute('style', [
      'display:flex', 'align-items:center', 'justify-content:center', 'gap:10px',
      'padding:8px 40px 8px 14px', 'background:#eef4ff', 'color:#1d4ed8',
      'font-size:13px', 'line-height:1.5', 'text-align:center',
      'border-bottom:1px solid #c7ddff', 'position:relative', 'z-index:60'
    ].join(';'));

    var wzh_text = document.createElement('span');
    wzh_text.textContent = 'GitHub Pages 静态预览：数据为演示，完整功能请在本地运行 backend（localhost:8807）';
    wzh_bar.appendChild(wzh_text);

    var wzh_close = document.createElement('button');
    wzh_close.type = 'button';
    wzh_close.setAttribute('aria-label', '关闭提示');
    wzh_close.textContent = '×';
    wzh_close.setAttribute('style', [
      'position:absolute', 'right:10px', 'top:50%', 'transform:translateY(-50%)',
      'border:0', 'background:transparent', 'color:inherit', 'font-size:18px',
      'line-height:1', 'cursor:pointer', 'padding:2px 4px'
    ].join(';'));
    wzh_close.addEventListener('click', function () {
      if (wzh_bar.parentNode) wzh_bar.parentNode.removeChild(wzh_bar);
    });
    wzh_bar.appendChild(wzh_close);

    if (document.body && document.body.firstChild) {
      document.body.insertBefore(wzh_bar, document.body.firstChild);
    } else if (document.body) {
      document.body.appendChild(wzh_bar);
    }
  }

  /* ==================== 启动 ==================== */

  /**
   * 功能名称：wzh_init
   * 功能简介：后台启动入口——静态托管时只显示提示并停止初始化，不再请求接口或跳登录页；
   *           本地后端下先校验 token 与管理员角色，再绑定事件、加载分类/词书下拉数据，
   *           最后按地址栏 hash 打开对应视图（默认仪表盘）。
   */
  async function wzh_init() {
    if (wzh_isStaticHost()) {
      wzh_showStaticNotice();
      console.log('[admin] 当前为静态预览模式，后台管理已禁用');
      return;
    }

    var wzh_ok = await wzh_checkAuth();
    if (!wzh_ok) return;

    wzh_bindEvents();
    wzh_renderUser();

    try {
      await wzh_loadMeta();
    } catch (wzh_err) {
      console.warn('[admin] 下拉数据初始化失败：', wzh_err);
    }

    var wzh_initial = (location.hash || '').replace('#', '');
    if (!wzh_VIEW_TITLES[wzh_initial]) wzh_initial = 'dashboard';
    wzh_switchView(wzh_initial, true);
  }

  wzh_init();
})();



