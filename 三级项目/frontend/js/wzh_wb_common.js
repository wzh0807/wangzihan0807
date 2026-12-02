/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：背单词前台公共脚本
 * 功能简介：封装 /api/wb 接口请求（wzh_wb_get / wzh_wb_post）、token 与用户信息读写、
 *           底部导航渲染、toast 提示、登录跳转、搜索历史、滚动监听与通用渲染工具，
 *           供 index/list/detail/search/login/register/profile/about 等页面复用。
 */
(function (wzh_win, wzh_doc) {
  'use strict';

  var wzh_API_BASE = '/api/wb';
  var wzh_KEY_TOKEN = 'wzh_wb_token';
  var wzh_KEY_USER = 'wzh_wb_user';
  var wzh_KEY_HISTORY = 'wzh_wb_history';

  /* 底部导航配置：key 与页面脚本传入的高亮标识对应 */
  var wzh_NAV_ITEMS = [
    { wzh_key: 'index', wzh_href: 'index.html', wzh_label: '首页', wzh_icon: 'images/icons/wb-home.svg' },
    { wzh_key: 'list', wzh_href: 'list.html', wzh_label: '词书', wzh_icon: 'images/icons/wb-book.svg' },
    { wzh_key: 'search', wzh_href: 'search.html', wzh_label: '搜索', wzh_icon: 'images/icons/wb-search.svg' },
    { wzh_key: 'profile', wzh_href: 'profile.html', wzh_label: '我的', wzh_icon: 'images/icons/wb-user.svg' },
    { wzh_key: 'fullstack', wzh_href: 'fullstack.html', wzh_label: '全栈演示', wzh_icon: 'images/icons/wb-stack.svg' }
  ];

  /* ---------- 本地存储：token 与用户信息 ---------- */

  /**
   * 功能名称：安全读取 localStorage
   * 功能简介：捕获隐私模式或存储禁用时的异常，返回 null 而不中断页面。
   */
  function wzh_wb_storage_get(wzh_key) {
    try {
      return wzh_win.localStorage.getItem(wzh_key);
    } catch (wzh_err) {
      console.error('[wzh_wb] 读取 localStorage 失败：' + wzh_key, wzh_err);
      return null;
    }
  }

  /**
   * 功能名称：安全写入 localStorage
   * 功能简介：写入键值；失败时打印错误并返回 false。
   */
  function wzh_wb_storage_set(wzh_key, wzh_value) {
    try {
      wzh_win.localStorage.setItem(wzh_key, wzh_value);
      return true;
    } catch (wzh_err) {
      console.error('[wzh_wb] 写入 localStorage 失败：' + wzh_key, wzh_err);
      return false;
    }
  }

  /**
   * 功能名称：安全删除 localStorage
   * 功能简介：删除指定键；失败时仅打印错误，不抛出异常。
   */
  function wzh_wb_storage_remove(wzh_key) {
    try {
      wzh_win.localStorage.removeItem(wzh_key);
    } catch (wzh_err) {
      console.error('[wzh_wb] 删除 localStorage 失败：' + wzh_key, wzh_err);
    }
  }

  /**
   * 功能名称：读取登录 token
   * 功能简介：返回 localStorage 中的 wzh_wb_token，未登录返回空字符串。
   */
  function wzh_wb_token_get() {
    return wzh_wb_storage_get(wzh_KEY_TOKEN) || '';
  }

  /**
   * 功能名称：保存登录 token
   * 功能简介：把后端返回的 token 写入 wzh_wb_token，供后续请求头使用。
   */
  function wzh_wb_token_set(wzh_token) {
    if (!wzh_token) return false;
    return wzh_wb_storage_set(wzh_KEY_TOKEN, wzh_token);
  }

  /**
   * 功能名称：清除登录 token
   * 功能简介：删除 wzh_wb_token，通常在退出登录或鉴权失败时调用。
   */
  function wzh_wb_token_clear() {
    wzh_wb_storage_remove(wzh_KEY_TOKEN);
  }

  /**
   * 功能名称：读取本地用户信息
   * 功能简介：解析 wzh_wb_user 为对象；无数据或 JSON 损坏时返回 null。
   */
  function wzh_wb_user_get() {
    var wzh_raw = wzh_wb_storage_get(wzh_KEY_USER);
    if (!wzh_raw) return null;
    try {
      return JSON.parse(wzh_raw);
    } catch (wzh_err) {
      console.error('[wzh_wb] 用户信息解析失败', wzh_err);
      return null;
    }
  }

  /**
   * 功能名称：保存用户信息
   * 功能简介：把用户对象序列化写入 wzh_wb_user，用于页面快速展示昵称与头像。
   */
  function wzh_wb_user_set(wzh_user) {
    if (!wzh_user) return false;
    return wzh_wb_storage_set(wzh_KEY_USER, JSON.stringify(wzh_user));
  }

  /**
   * 功能名称：清除本地用户信息
   * 功能简介：删除 wzh_wb_user，与清除 token 一并使用。
   */
  function wzh_wb_user_clear() {
    wzh_wb_storage_remove(wzh_KEY_USER);
  }

  /**
   * 功能名称：判断是否已登录
   * 功能简介：以本地是否存在 token 为准，返回布尔值。
   */
  function wzh_wb_is_login() {
    return !!wzh_wb_token_get();
  }

  /**
   * 功能名称：写入登录结果
   * 功能简介：统一保存接口返回的 token 和 user，返回是否成功。
   */
  function wzh_wb_login_save(wzh_data) {
    if (!wzh_data || !wzh_data.token) return false;
    wzh_wb_token_set(wzh_data.token);
    if (wzh_data.user) wzh_wb_user_set(wzh_data.user);
    console.log('[wzh_wb] 登录状态已保存', wzh_data.user || null);
    return true;
  }

  /**
   * 功能名称：清空登录状态
   * 功能简介：同时移除 token 与 user，供退出登录使用。
   */
  function wzh_wb_login_clear() {
    wzh_wb_token_clear();
    wzh_wb_user_clear();
  }

  /* ---------- 接口请求 ---------- */

  /**
   * 功能名称：拼接查询字符串
   * 功能简介：把对象转换成 URL 查询串，自动跳过 null、undefined 与空字符串。
   */
  function wzh_wb_build_query(wzh_params) {
    if (!wzh_params) return '';
    var wzh_parts = [];
    var wzh_keys = Object.keys(wzh_params);
    for (var wzh_i = 0; wzh_i < wzh_keys.length; wzh_i++) {
      var wzh_key = wzh_keys[wzh_i];
      var wzh_value = wzh_params[wzh_key];
      if (wzh_value === null || typeof wzh_value === 'undefined' || wzh_value === '') continue;
      wzh_parts.push(encodeURIComponent(wzh_key) + '=' + encodeURIComponent(wzh_value));
    }
    return wzh_parts.join('&');
  }

  /**
   * 功能名称：统一接口请求
   * 功能简介：携带 Bearer token 请求 /api/wb/*，控制台打印请求与响应；
   *           自动解包 {code,msg,data} 信封，code!=0 或网络异常时抛出带中文提示的错误。
   */
  function wzh_wb_request(wzh_method, wzh_path, wzh_payload) {
    var wzh_url = wzh_API_BASE + wzh_path;
    var wzh_options = { method: wzh_method, headers: {} };
    var wzh_token = wzh_wb_token_get();
    if (wzh_token) wzh_options.headers.Authorization = 'Bearer ' + wzh_token;

    if (wzh_method === 'GET') {
      var wzh_query = wzh_wb_build_query(wzh_payload);
      if (wzh_query) wzh_url += (wzh_url.indexOf('?') === -1 ? '?' : '&') + wzh_query;
    } else {
      wzh_options.headers['Content-Type'] = 'application/json';
      wzh_options.body = JSON.stringify(wzh_payload || {});
    }

    console.log('[wzh_wb] 请求', wzh_method, wzh_url, wzh_payload || '');

    return wzh_win.fetch(wzh_url, wzh_options).then(function (wzh_res) {
      return wzh_res.text().then(function (wzh_text) {
        var wzh_json = null;
        try {
          wzh_json = JSON.parse(wzh_text);
        } catch (wzh_parse_err) {
          console.error('[wzh_wb] 非 JSON 响应', wzh_url, wzh_text.slice(0, 160));
          var wzh_bad_err = new Error('接口返回异常，请确认后端已在 8807 端口启动');
          wzh_bad_err.wzh_code = -998;
          throw wzh_bad_err;
        }
        console.log('[wzh_wb] 响应', wzh_method, wzh_url, wzh_json);
        if (wzh_json.code !== 0) {
          var wzh_api_err = new Error(wzh_json.msg || '接口请求失败');
          wzh_api_err.wzh_code = wzh_json.code;
          wzh_api_err.wzh_data = wzh_json.data;
          throw wzh_api_err;
        }
        return wzh_json.data;
      });
    }).catch(function (wzh_err) {
      if (wzh_err && typeof wzh_err.wzh_code !== 'undefined') throw wzh_err;
      console.error('[wzh_wb] 网络错误', wzh_url, wzh_err);
      var wzh_net_err = new Error('网络异常，请确认后端服务已启动（端口 8807）');
      wzh_net_err.wzh_code = -999;
      throw wzh_net_err;
    });
  }

  /**
   * 功能名称：GET 请求封装
   * 功能简介：wzh_wb_get(path, params) 返回 Promise，成功时 resolve 接口 data。
   */
  function wzh_wb_get(wzh_path, wzh_params) {
    return wzh_wb_request('GET', wzh_path, wzh_params || null);
  }

  /**
   * 功能名称：POST 请求封装
   * 功能简介：wzh_wb_post(path, body) 返回 Promise，成功时 resolve 接口 data。
   */
  function wzh_wb_post(wzh_path, wzh_body) {
    return wzh_wb_request('POST', wzh_path, wzh_body || {});
  }

  /* ---------- 登录跳转 ---------- */

  /**
   * 功能名称：读取地址栏参数
   * 功能简介：返回 location.search 中指定参数的值，不存在时返回空字符串。
   */
  function wzh_wb_query(wzh_name) {
    try {
      var wzh_params = new wzh_win.URLSearchParams(wzh_win.location.search);
      return wzh_params.get(wzh_name) || '';
    } catch (wzh_err) {
      console.error('[wzh_wb] 解析地址参数失败', wzh_err);
      return '';
    }
  }

  /**
   * 功能名称：获取当前页面标识
   * 功能简介：返回“文件名+查询串”，用于登录后的 redirect 回跳。
   */
  function wzh_wb_current_page() {
    var wzh_file = wzh_win.location.pathname.split('/').pop() || 'index.html';
    return wzh_file + wzh_win.location.search;
  }

  /**
   * 功能名称：跳转登录页
   * 功能简介：把当前页面写入 redirect 参数后跳转 login.html，便于登录后回跳。
   */
  function wzh_wb_go_login() {
    var wzh_here = wzh_wb_current_page();
    if (wzh_here.indexOf('login.html') === 0) return;
    console.log('[wzh_wb] 未登录，跳转登录页，回跳目标：' + wzh_here);
    wzh_win.location.href = 'login.html?redirect=' + encodeURIComponent(wzh_here);
  }

  /**
   * 功能名称：页面登录守卫
   * 功能简介：已登录返回 true；未登录则跳转登录页并返回 false，调用方据此停止渲染。
   */
  function wzh_wb_require_login() {
    if (wzh_wb_is_login()) return true;
    wzh_wb_go_login();
    return false;
  }

  /**
   * 功能名称：安全解析回跳地址
   * 功能简介：只允许同目录下的 .html 相对地址，防止 redirect 被用于站外跳转；
   *           不合法时返回 fallback（默认 profile.html）。
   */
  function wzh_wb_safe_redirect(wzh_fallback) {
    var wzh_target = wzh_wb_query('redirect');
    if (wzh_target &&
      /^[A-Za-z0-9_.\-]+\.html(\?[^#]*)?$/.test(wzh_target) &&
      wzh_target.indexOf('//') === -1 &&
      wzh_target.indexOf(':') === -1) {
      return wzh_target;
    }
    return wzh_fallback || 'profile.html';
  }

  /* ---------- toast---------- */

  /**
   * 功能名称：中文 toast 提示
   * 功能简介：在页面顶部弹出自动消失的提示条，类型支持 success/error/info，
   *           用于接口错误、表单校验与操作结果反馈。
   */
  function wzh_wb_toast(wzh_msg, wzh_type, wzh_duration) {
    var wzh_root = wzh_doc.getElementById('wzh_toast_root');
    if (!wzh_root) {
      wzh_root = wzh_doc.createElement('div');
      wzh_root.id = 'wzh_toast_root';
      wzh_root.className = 'wzh_toast_root';
      wzh_doc.body.appendChild(wzh_root);
    }
    var wzh_item = wzh_doc.createElement('div');
    wzh_item.className = 'wzh_toast wzh_toast_' + (wzh_type || 'info');
    wzh_item.textContent = wzh_msg;
    wzh_root.appendChild(wzh_item);
    wzh_win.setTimeout(function () {
      wzh_item.classList.add('wzh_toast_out');
      wzh_win.setTimeout(function () {
        if (wzh_item.parentNode) wzh_item.parentNode.removeChild(wzh_item);
      }, 320);
    }, wzh_duration || 2200);
  }

  /* ---------- 底部导航 ---------- */

  /**
   * 功能名称：渲染底部 tab 导航
   * 功能简介：按配置注入 5 个入口（含“全栈演示”），并给 activeKey 对应项加高亮；
   *           重复调用会先移除旧导航，避免重复节点。
   */
  function wzh_wb_render_nav(wzh_active_key) {
    var wzh_old = wzh_doc.getElementById('wzh_bottom_nav');
    if (wzh_old && wzh_old.parentNode) wzh_old.parentNode.removeChild(wzh_old);

    var wzh_html = '<nav id="wzh_bottom_nav" class="wzh_bottom_nav" aria-label="底部导航">';
    for (var wzh_i = 0; wzh_i < wzh_NAV_ITEMS.length; wzh_i++) {
      var wzh_item = wzh_NAV_ITEMS[wzh_i];
      var wzh_cls = 'wzh_tab' + (wzh_item.wzh_key === wzh_active_key ? ' wzh_tab_active' : '');
      wzh_html += '<a class="' + wzh_cls + '" href="' + wzh_item.wzh_href + '">' +
        '<img class="wzh_tab_icon" src="' + wzh_item.wzh_icon + '" alt="">' +
        '<span class="wzh_tab_label">' + wzh_item.wzh_label + '</span>' +
        '</a>';
    }
    wzh_html += '</nav>';
    wzh_doc.body.insertAdjacentHTML('beforeend', wzh_html);
  }

  /* ---------- 通用工具 ---------- */

  /**
   * 功能名称：HTML 转义
   * 功能简介：把 & < > " ' 转成实体，所有接口文本插入 innerHTML 前必须先经过它。
   */
  function wzh_wb_escape(wzh_text) {
    if (wzh_text === null || typeof wzh_text === 'undefined') return '';
    return String(wzh_text).replace(/[&<>"']/g, function (wzh_ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[wzh_ch];
    });
  }

  /**
   * 功能名称：关键词高亮
   * 功能简介：先转义文本，再把关键词替换为 <mark class="wzh_highlight">，用于搜索结果。
   */
  function wzh_wb_highlight(wzh_text, wzh_keyword) {
    var wzh_safe = wzh_wb_escape(wzh_text);
    if (!wzh_keyword) return wzh_safe;
    var wzh_pattern = String(wzh_keyword).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      return wzh_safe.replace(new RegExp(wzh_pattern, 'gi'), function (wzh_match) {
        return '<mark class="wzh_highlight">' + wzh_match + '</mark>';
      });
    } catch (wzh_err) {
      return wzh_safe;
    }
  }

  /**
   * 功能名称：难度映射
   * 功能简介：把接口 1–5 的 difficulty 映射为 1–3 档，返回 {level,label}（易/中/难）。
   */
  function wzh_wb_difficulty(wzh_value) {
    var wzh_num = parseInt(wzh_value, 10);
    if (isNaN(wzh_num) || wzh_num < 1) wzh_num = 1;
    if (wzh_num <= 2) return { wzh_level: 1, wzh_label: '易' };
    if (wzh_num === 3) return { wzh_level: 2, wzh_label: '中' };
    return { wzh_level: 3, wzh_label: '难' };
  }

  /**
   * 功能名称：词书封面色
   * 功能简介：按 id 字符和取模 6，返回 wzh_cover_0 ~ wzh_cover_5 之一作封面渐变类。
   */
  function wzh_wb_cover_class(wzh_id) {
    var wzh_text = String(wzh_id || 'wzh');
    var wzh_sum = 0;
    for (var wzh_i = 0; wzh_i < wzh_text.length; wzh_i++) {
      wzh_sum += wzh_text.charCodeAt(wzh_i);
    }
    return 'wzh_cover_' + (wzh_sum % 6);
  }

  /**
   * 功能名称：数字滚动动画
   * 功能简介：用 requestAnimationFrame 在指定时长内把元素文本从当前值递增到目标值。
   */
  function wzh_wb_count_up(wzh_el, wzh_target, wzh_duration) {
    if (!wzh_el) return;
    var wzh_end = parseInt(wzh_target, 10);
    if (isNaN(wzh_end)) {
      wzh_el.textContent = String(wzh_target || 0);
      return;
    }
    var wzh_start = 0;
    var wzh_total = wzh_duration || 700;
    var wzh_begin = 0;
    /**
     * 功能名称：单帧数字递增
     * 功能简介：按三次缓出曲线计算当前值并写入元素，未结束时继续申请下一帧。
     */
    function wzh_step(wzh_time) {
      if (!wzh_begin) wzh_begin = wzh_time;
      var wzh_progress = Math.min((wzh_time - wzh_begin) / wzh_total, 1);
      var wzh_eased = 1 - Math.pow(1 - wzh_progress, 3);
      wzh_el.textContent = Math.round(wzh_start + (wzh_end - wzh_start) * wzh_eased);
      if (wzh_progress < 1) wzh_win.requestAnimationFrame(wzh_step);
    }
    wzh_win.requestAnimationFrame(wzh_step);
    /* 页面在后台或动画帧被暂停时，用定时器兜底写入最终值 */
    wzh_win.setTimeout(function () {
      wzh_el.textContent = String(wzh_end);
    }, wzh_total + 80);
  }

  /**
   * 功能名称：问候语
   * 功能简介：按当前小时返回早上好/上午好/中午好/下午好/晚上好。
   */
  function wzh_wb_greeting() {
    var wzh_hour = new Date().getHours();
    if (wzh_hour < 6) return '夜深了';
    if (wzh_hour < 9) return '早上好';
    if (wzh_hour < 12) return '上午好';
    if (wzh_hour < 14) return '中午好';
    if (wzh_hour < 18) return '下午好';
    return '晚上好';
  }

  /**
   * 功能名称：今日日期文本
   * 功能简介：返回“2026年12月2日 · 星期三”格式的中文日期，用于首页问候区。
   */
  function wzh_wb_today_text() {
    var wzh_date = new Date();
    var wzh_week = ['日', '一', '二', '三', '四', '五', '六'];
    return wzh_date.getFullYear() + '年' + (wzh_date.getMonth() + 1) + '月' +
      wzh_date.getDate() + '日 · 星期' + wzh_week[wzh_date.getDay()];
  }

  /**
   * 功能名称：骨架屏占位
   * 功能简介：返回 n 行卡片骨架的 HTML 字符串，用于列表加载态。
   */
  function wzh_wb_skeleton_html(wzh_count) {
    var wzh_rows = wzh_count || 3;
    var wzh_html = '<div class="wzh_skeleton_list">';
    for (var wzh_i = 0; wzh_i < wzh_rows; wzh_i++) {
      wzh_html += '<div class="wzh_skeleton"><div class="wzh_skeleton_row">' +
        '<span class="wzh_skeleton_circle"></span>' +
        '<span class="wzh_skeleton_lines">' +
        '<span class="wzh_skeleton_line wzh_w70"></span>' +
        '<span class="wzh_skeleton_line"></span>' +
        '</span></div></div>';
    }
    wzh_html += '</div>';
    return wzh_html;
  }

  /**
   * 功能名称：空态 / 错误态卡片
   * 功能简介：生成带本地 SVG 图标的空数据或错误提示卡片；retry 为真时附带重试按钮。
   */
  function wzh_wb_state_html(wzh_kind, wzh_title, wzh_desc, wzh_retry) {
    var wzh_is_error = wzh_kind === 'error';
    var wzh_icon = wzh_is_error ? 'wb-word.svg' : 'wb-book.svg';
    var wzh_html = '<div class="' + (wzh_is_error ? 'wzh_error' : 'wzh_empty') + '">' +
      '<div class="wzh_state_icon"><img class="wzh_icon" src="images/icons/' + wzh_icon + '" alt=""></div>' +
      '<div class="wzh_state_title">' + wzh_wb_escape(wzh_title) + '</div>' +
      '<div class="wzh_state_desc">' + wzh_wb_escape(wzh_desc || '') + '</div>';
    if (wzh_retry) {
      wzh_html += '<button class="wzh_btn wzh_btn_soft wzh_btn_sm wzh_state_btn" type="button" data-wzh-retry="1">重新加载</button>';
    }
    wzh_html += '</div>';
    return wzh_html;
  }

  /**
   * 功能名称：按钮加载态
   * 功能简介：提交期间禁用按钮并显示旋转小图标，结束后恢复原文字。
   */
  function wzh_wb_btn_loading(wzh_btn, wzh_loading, wzh_text) {
    if (!wzh_btn) return;
    if (wzh_loading) {
      wzh_btn.wzh_text_backup = wzh_btn.textContent;
      wzh_btn.disabled = true;
      wzh_btn.innerHTML = '<span class="wzh_spinner"></span>' + wzh_wb_escape(wzh_text || '处理中');
    } else {
      wzh_btn.disabled = false;
      wzh_btn.textContent = wzh_btn.wzh_text_backup || wzh_text || '提交';
    }
  }

  /* ---------- 搜索历史 ---------- */

  /**
   * 功能名称：读取搜索历史
   * 功能简介：从 localStorage.wzh_wb_history 读取数组，过滤非字符串并截断到 8 条。
   */
  function wzh_wb_history_get() {
    var wzh_raw = wzh_wb_storage_get(wzh_KEY_HISTORY);
    if (!wzh_raw) return [];
    try {
      var wzh_list = JSON.parse(wzh_raw);
      if (!Array.isArray(wzh_list)) return [];
      return wzh_list.filter(function (wzh_item) {
        return typeof wzh_item === 'string' && wzh_item;
      }).slice(0, 8);
    } catch (wzh_err) {
      console.error('[wzh_wb] 搜索历史解析失败', wzh_err);
      return [];
    }
  }

  /**
   * 功能名称：追加搜索历史
   * 功能简介：去重后插入到最前面，最多保留 8 条并写回 wzh_wb_history，返回最新数组。
   */
  function wzh_wb_history_add(wzh_keyword) {
    var wzh_word = String(wzh_keyword || '').trim();
    if (!wzh_word) return wzh_wb_history_get();
    var wzh_list = wzh_wb_history_get().filter(function (wzh_item) {
      return wzh_item !== wzh_word;
    });
    wzh_list.unshift(wzh_word);
    wzh_list = wzh_list.slice(0, 8);
    wzh_wb_storage_set(wzh_KEY_HISTORY, JSON.stringify(wzh_list));
    return wzh_list;
  }

  /**
   * 功能名称：清空搜索历史
   * 功能简介：删除 localStorage 中的 wzh_wb_history。
   */
  function wzh_wb_history_clear() {
    wzh_wb_storage_remove(wzh_KEY_HISTORY);
  }

  /* ---------- 滚动监听与初始化 ---------- */

  /**
   * 功能名称：页头滚动监听
   * 功能简介：页面滚动超过 6px 时给 #wzh_page_head 加阴影类，形成吸顶层次反馈。
   */
  function wzh_wb_init_scroll() {
    var wzh_head = wzh_doc.getElementById('wzh_page_head');
    if (!wzh_head) return;
    /**
     * 功能名称：更新页头阴影
     * 功能简介：读取 scrollY，滚动超过 6px 时添加阴影类，否则移除。
     */
    function wzh_update() {
      if (wzh_win.scrollY > 6) {
        wzh_head.classList.add('wzh_head_scrolled');
      } else {
        wzh_head.classList.remove('wzh_head_scrolled');
      }
    }
    wzh_win.addEventListener('scroll', wzh_update, { passive: true });
    wzh_update();
  }

  /**
   * 功能名称：公共初始化
   * 功能简介：DOM 就绪后启动页头滚动监听；页面脚本自行调用导航与数据渲染。
   */
  function wzh_wb_init() {
    wzh_wb_init_scroll();
  }

  if (wzh_doc.readyState === 'loading') {
    wzh_doc.addEventListener('DOMContentLoaded', wzh_wb_init);
  } else {
    wzh_wb_init();
  }

  /* 暴露全局：函数保持 wzh_ 前缀，同时挂在 WZH_WB 命名空间下便于查阅 */
  wzh_win.wzh_wb_get = wzh_wb_get;
  wzh_win.wzh_wb_post = wzh_wb_post;
  wzh_win.wzh_wb_token_get = wzh_wb_token_get;
  wzh_win.wzh_wb_token_set = wzh_wb_token_set;
  wzh_win.wzh_wb_token_clear = wzh_wb_token_clear;
  wzh_win.wzh_wb_user_get = wzh_wb_user_get;
  wzh_win.wzh_wb_user_set = wzh_wb_user_set;
  wzh_win.wzh_wb_user_clear = wzh_wb_user_clear;
  wzh_win.wzh_wb_is_login = wzh_wb_is_login;
  wzh_win.wzh_wb_login_save = wzh_wb_login_save;
  wzh_win.wzh_wb_login_clear = wzh_wb_login_clear;
  wzh_win.wzh_wb_toast = wzh_wb_toast;
  wzh_win.wzh_wb_render_nav = wzh_wb_render_nav;
  wzh_win.wzh_wb_go_login = wzh_wb_go_login;
  wzh_win.wzh_wb_require_login = wzh_wb_require_login;
  wzh_win.wzh_wb_safe_redirect = wzh_wb_safe_redirect;
  wzh_win.wzh_wb_query = wzh_wb_query;
  wzh_win.wzh_wb_current_page = wzh_wb_current_page;
  wzh_win.wzh_wb_escape = wzh_wb_escape;
  wzh_win.wzh_wb_highlight = wzh_wb_highlight;
  wzh_win.wzh_wb_difficulty = wzh_wb_difficulty;
  wzh_win.wzh_wb_cover_class = wzh_wb_cover_class;
  wzh_win.wzh_wb_count_up = wzh_wb_count_up;
  wzh_win.wzh_wb_greeting = wzh_wb_greeting;
  wzh_win.wzh_wb_today_text = wzh_wb_today_text;
  wzh_win.wzh_wb_skeleton_html = wzh_wb_skeleton_html;
  wzh_win.wzh_wb_state_html = wzh_wb_state_html;
  wzh_win.wzh_wb_btn_loading = wzh_wb_btn_loading;
  wzh_win.wzh_wb_history_get = wzh_wb_history_get;
  wzh_win.wzh_wb_history_add = wzh_wb_history_add;
  wzh_win.wzh_wb_history_clear = wzh_wb_history_clear;

  wzh_win.WZH_WB = {
    wzh_get: wzh_wb_get,
    wzh_post: wzh_wb_post,
    wzh_token_get: wzh_wb_token_get,
    wzh_token_set: wzh_wb_token_set,
    wzh_token_clear: wzh_wb_token_clear,
    wzh_user_get: wzh_wb_user_get,
    wzh_user_set: wzh_wb_user_set,
    wzh_is_login: wzh_wb_is_login,
    wzh_toast: wzh_wb_toast,
    wzh_render_nav: wzh_wb_render_nav,
    wzh_go_login: wzh_wb_go_login,
    wzh_safe_redirect: wzh_wb_safe_redirect,
    wzh_query: wzh_wb_query,
    wzh_escape: wzh_wb_escape,
    wzh_difficulty: wzh_wb_difficulty,
    wzh_cover_class: wzh_wb_cover_class
  };
})(window, document);
