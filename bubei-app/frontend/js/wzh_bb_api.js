/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_bb_api 前端接口封装
 * 功能简介：统一封装 fetch 请求（自动携带 Bearer token、解析 {code,msg,data} 信封）、
 *           登录态读写、401 跳转登录、Toast 提示与若干格式化工具，
 *           挂载到 window.WZH_BB 供各页面共用。
 */
(function (wzh_global) {
  'use strict';

  // 接口前缀与本地存储键名
  var wzh_API_BASE = '/api/bb';
  var wzh_TOKEN_KEY = 'wzh_bb_token';
  var wzh_USER_KEY = 'wzh_bb_user';
  var wzh_toastTimer = null;

  /**
   * 功能名称：wzh_getToken
   * 功能简介：从 localStorage 读取登录令牌；隐私模式等异常时返回空字符串。
   */
  function wzh_getToken() {
    try {
      return localStorage.getItem(wzh_TOKEN_KEY) || '';
    } catch (wzh_err) {
      return '';
    }
  }

  /**
   * 功能名称：wzh_getUser
   * 功能简介：读取本地缓存的用户信息（id/username/nickname/avatarColor），
   *           解析失败或不存在时返回 null。
   */
  function wzh_getUser() {
    try {
      var wzh_raw = localStorage.getItem(wzh_USER_KEY);
      return wzh_raw ? JSON.parse(wzh_raw) : null;
    } catch (wzh_err) {
      return null;
    }
  }

  /**
   * 功能名称：wzh_setAuth
   * 功能简介：登录/注册成功后写入 token 与用户信息到本地存储，供后续请求鉴权。
   */
  function wzh_setAuth(wzh_token, wzh_user) {
    try {
      localStorage.setItem(wzh_TOKEN_KEY, wzh_token || '');
      if (wzh_user) {
        localStorage.setItem(wzh_USER_KEY, JSON.stringify(wzh_user));
      }
    } catch (wzh_err) {
      console.warn('[wzh_bb] 本地存储不可用', wzh_err);
    }
  }

  /**
   * 功能名称：wzh_clearAuth
   * 功能简介：清除本地登录态（退出登录或 token 失效时调用）。
   */
  function wzh_clearAuth() {
    try {
      localStorage.removeItem(wzh_TOKEN_KEY);
      localStorage.removeItem(wzh_USER_KEY);
    } catch (wzh_err) {
      console.warn('[wzh_bb] 清除登录态失败', wzh_err);
    }
  }

  /**
   * 功能名称：wzh_isLogin
   * 功能简介：判断当前是否存有登录令牌，仅检查本地，不请求后端。
   */
  function wzh_isLogin() {
    return !!wzh_getToken();
  }

  /**
   * 功能名称：wzh_currentFile
   * 功能简介：返回当前页面文件名（含查询串），用于登录后回跳；根路径视为 index.html。
   */
  function wzh_currentFile() {
    var wzh_file = wzh_global.location.pathname.split('/').pop() || 'index.html';
    return wzh_file + wzh_global.location.search;
  }

  /**
   * 功能名称：wzh_goLogin
   * 功能简介：跳转到 login.html 并把当前页面写入 redirect 参数；
   *           已在登录/注册页时不重复跳转，避免死循环。
   */
  function wzh_goLogin() {
    var wzh_file = wzh_global.location.pathname.split('/').pop() || '';
    if (wzh_file === 'login.html' || wzh_file === 'register.html') {
      return;
    }
    wzh_global.location.href = 'login.html?redirect=' + encodeURIComponent(wzh_currentFile());
  }

  /**
   * 功能名称：wzh_request
   * 功能简介：核心请求函数：拼接 /api/bb 前缀、自动加 Bearer token、JSON 序列化请求体；
   *           打印「方法 路径 -> 状态码」与响应到控制台；遇到 401 清登录态并跳登录（可用
   *           options.skip401 跳过，供登录页读取错误提示），业务 code 非 0 时抛出 Error。
   */
  async function wzh_request(wzh_path, wzh_options) {
    var wzh_opts = wzh_options || {};
    var wzh_method = wzh_opts.method || 'GET';
    var wzh_headers = { 'Content-Type': 'application/json' };
    var wzh_token = wzh_getToken();
    if (wzh_token) {
      wzh_headers.Authorization = 'Bearer ' + wzh_token;
    }

    var wzh_response;
    var wzh_body;
    try {
      wzh_response = await fetch(wzh_API_BASE + wzh_path, {
        method: wzh_method,
        headers: wzh_headers,
        body: wzh_opts.body === undefined ? undefined : JSON.stringify(wzh_opts.body)
      });
      wzh_body = await wzh_response.json();
    } catch (wzh_err) {
      console.error('[wzh_bb] 请求异常 ' + wzh_method + ' ' + wzh_path, wzh_err);
      wzh_toast('网络异常，请确认后端 8808 已启动', 'error');
      throw wzh_err;
    }

    console.log('[wzh_bb] ' + wzh_method + ' ' + wzh_path + ' -> HTTP ' + wzh_response.status, wzh_body);

    if (wzh_response.status === 401 || (wzh_body && wzh_body.code === 401)) {
      if (wzh_opts.skip401) {
        throw new Error((wzh_body && wzh_body.msg) || '用户名或密码错误');
      }
      wzh_clearAuth();
      wzh_toast('登录已过期，请重新登录');
      wzh_goLogin();
      throw new Error('未登录');
    }

    if (!wzh_body || wzh_body.code !== 0) {
      throw new Error((wzh_body && wzh_body.msg) || '请求失败');
    }
    return wzh_body;
  }

  /**
   * 功能名称：wzh_get
   * 功能简介：GET 请求快捷方法，成功返回 {code,msg,data} 信封。
   */
  function wzh_get(wzh_path) {
    return wzh_request(wzh_path, { method: 'GET' });
  }

  /**
   * 功能名称：wzh_post
   * 功能简介：POST 请求快捷方法，body 自动 JSON 序列化；options 透传给 wzh_request。
   */
  function wzh_post(wzh_path, wzh_body, wzh_options) {
    var wzh_opts = wzh_options || {};
    wzh_opts.method = 'POST';
    wzh_opts.body = wzh_body === undefined ? {} : wzh_body;
    return wzh_request(wzh_path, wzh_opts);
  }

  /**
   * 功能名称：wzh_del
   * 功能简介：DELETE 请求快捷方法，用于删除错题等场景。
   */
  function wzh_del(wzh_path) {
    return wzh_request(wzh_path, { method: 'DELETE' });
  }

  /**
   * 功能名称：wzh_toast
   * 功能简介：在页面底部显示轻提示，type 为 error 时边框变红；1.9 秒后自动淡出，
   *           重复调用会复用同一个 DOM 节点并重置计时器。
   */
  function wzh_toast(wzh_message, wzh_type) {
    var wzh_el = document.querySelector('.wzh_toast');
    if (!wzh_el) {
      wzh_el = document.createElement('div');
      wzh_el.className = 'wzh_toast';
      document.body.appendChild(wzh_el);
    }
    wzh_el.textContent = wzh_message || '';
    wzh_el.classList.toggle('wzh_is_error', wzh_type === 'error');
    // 强制回流，保证连续调用时过渡动画能重新触发
    void wzh_el.offsetWidth;
    wzh_el.classList.add('wzh_is_show');

    if (wzh_toastTimer) {
      clearTimeout(wzh_toastTimer);
    }
    wzh_toastTimer = setTimeout(function () {
      wzh_el.classList.remove('wzh_is_show');
    }, 1900);
  }

  /**
   * 功能名称：wzh_escape
   * 功能简介：把字符串中的 & < > " ' 转成 HTML 实体，拼接 innerHTML 时防止注入。
   */
  function wzh_escape(wzh_value) {
    return String(wzh_value === undefined || wzh_value === null ? '' : wzh_value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * 功能名称：wzh_qs
   * 功能简介：读取地址栏查询参数，不存在时返回空字符串。
   */
  function wzh_qs(wzh_name) {
    try {
      return new URLSearchParams(wzh_global.location.search).get(wzh_name) || '';
    } catch (wzh_err) {
      return '';
    }
  }

  /**
   * 功能名称：wzh_todayStr
   * 功能简介：返回本地时区的今天日期字符串 YYYY-MM-DD，用于热力日历定位。
   */
  function wzh_todayStr() {
    var wzh_date = new Date();
    return wzh_formatDate(wzh_date);
  }

  /**
   * 功能名称：wzh_formatDate
   * 功能简介：把 Date 或日期字符串格式化为 YYYY-MM-DD（本地时区），用于日历比较。
   */
  function wzh_formatDate(wzh_value) {
    var wzh_date = wzh_value instanceof Date ? wzh_value : new Date(wzh_value);
    if (isNaN(wzh_date.getTime())) {
      return '';
    }
    var wzh_month = wzh_date.getMonth() + 1;
    var wzh_day = wzh_date.getDate();
    return wzh_date.getFullYear() + '-' + (wzh_month < 10 ? '0' + wzh_month : wzh_month) +
      '-' + (wzh_day < 10 ? '0' + wzh_day : wzh_day);
  }

  /**
   * 功能名称：wzh_monthStr
   * 功能简介：返回 YYYY-MM 格式的月份字符串；传入 Date 时按其年月，缺省为当前月。
   */
  function wzh_monthStr(wzh_date) {
    var wzh_target = wzh_date instanceof Date ? wzh_date : new Date();
    var wzh_month = wzh_target.getMonth() + 1;
    return wzh_target.getFullYear() + '-' + (wzh_month < 10 ? '0' + wzh_month : wzh_month);
  }

  /**
   * 功能名称：wzh_shiftMonth
   * 功能简介：在 YYYY-MM 基础上加减月份，返回新的 YYYY-MM 字符串。
   */
  function wzh_shiftMonth(wzh_month, wzh_delta) {
    var wzh_parts = String(wzh_month).split('-');
    var wzh_date = new Date(Number(wzh_parts[0]), Number(wzh_parts[1]) - 1 + wzh_delta, 1);
    return wzh_monthStr(wzh_date);
  }

  /**
   * 功能名称：wzh_initial
   * 功能简介：取昵称首字符作为头像文字；为空时返回「词」。
   */
  function wzh_initial(wzh_name) {
    var wzh_text = String(wzh_name || '').trim();
    return wzh_text ? wzh_text.charAt(0).toUpperCase() : '词';
  }

  wzh_global.WZH_BB = {
    api: wzh_request,
    get: wzh_get,
    post: wzh_post,
    del: wzh_del,
    getToken: wzh_getToken,
    getUser: wzh_getUser,
    setAuth: wzh_setAuth,
    clearAuth: wzh_clearAuth,
    isLogin: wzh_isLogin,
    currentFile: wzh_currentFile,
    goLogin: wzh_goLogin,
    toast: wzh_toast,
    escape: wzh_escape,
    qs: wzh_qs,
    todayStr: wzh_todayStr,
    formatDate: wzh_formatDate,
    monthStr: wzh_monthStr,
    shiftMonth: wzh_shiftMonth,
    initial: wzh_initial
  };
})(window);
