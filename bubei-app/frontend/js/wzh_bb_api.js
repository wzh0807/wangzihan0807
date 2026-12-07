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
    // 纯静态托管（GitHub Pages 等）没有后端，改用内置演示数据层
    if (wzh_isStaticHost()) {
      return wzh_staticRequest(wzh_path, wzh_options);
    }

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
   * 功能名称：wzh_modal
   * 功能简介：打开通用弹层：首次调用时创建遮罩与弹层 DOM，写入标题与 HTML 内容；
   *           点击遮罩、关闭按钮或按 Esc 关闭，页面无需各自实现弹层。
   */
  function wzh_modal(wzh_title, wzh_html) {
    var wzh_root = document.getElementById('wzh_modal_root');
    if (!wzh_root) {
      wzh_root = document.createElement('div');
      wzh_root.id = 'wzh_modal_root';
      wzh_root.className = 'wzh_modal';
      wzh_root.innerHTML =
        '<div class="wzh_modal_box" role="dialog" aria-modal="true">' +
          '<div class="wzh_modal_head">' +
            '<strong class="wzh_modal_title"></strong>' +
            '<button class="wzh_modal_close" type="button" aria-label="关闭">×</button>' +
          '</div>' +
          '<div class="wzh_modal_body"></div>' +
        '</div>';
      document.body.appendChild(wzh_root);
      wzh_root.addEventListener('click', function (wzh_event) {
        if (wzh_event.target === wzh_root) wzh_closeModal();
      });
      wzh_root.querySelector('.wzh_modal_close').addEventListener('click', wzh_closeModal);
      document.addEventListener('keydown', function (wzh_event) {
        if (wzh_event.key === 'Escape') wzh_closeModal();
      });
    }
    wzh_root.querySelector('.wzh_modal_title').textContent = wzh_title || '';
    wzh_root.querySelector('.wzh_modal_body').innerHTML = wzh_html || '';
    void wzh_root.offsetWidth;
    wzh_root.classList.add('wzh_is_open');
  }

  /**
   * 功能名称：wzh_closeModal
   * 功能简介：关闭通用弹层（移除 wzh_is_open），弹层不存在时静默忽略。
   */
  function wzh_closeModal() {
    var wzh_root = document.getElementById('wzh_modal_root');
    if (wzh_root) wzh_root.classList.remove('wzh_is_open');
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

  /* ---------- 静态托管演示模式（GitHub Pages / Netlify 等纯静态环境） ---------- */

  // 静态演示开关与演示状态（学习进度/错题/打卡）的本地存储键
  var wzh_STATIC_FLAG_KEY = 'wzh_bb_static';
  var wzh_STATIC_STATE_KEY = 'wzh_bb_static_state';

  /**
   * 功能名称：wzh_isStaticHost
   * 功能简介：判断当前页面是否运行在没有后端的纯静态环境：
   *           file:// 打开、地址带 ?static=1（同时写入本地标记，便于跨页面保持），
   *           或 hostname 不是本机时返回 true。
   */
  function wzh_isStaticHost() {
    try {
      if (wzh_global.location.protocol === 'file:') return true;
      var wzh_flag = new URLSearchParams(wzh_global.location.search).get('static');
      if (wzh_flag === '1') {
        localStorage.setItem(wzh_STATIC_FLAG_KEY, '1');
        return true;
      }
      if (localStorage.getItem(wzh_STATIC_FLAG_KEY) === '1') return true;
    } catch (wzh_err) {
      // 隐私模式读不到 localStorage 时继续按 hostname 判断
    }
    var wzh_host = wzh_global.location.hostname;
    return !(wzh_host === 'localhost' || wzh_host === '127.0.0.1' ||
      wzh_host === '0.0.0.0' || wzh_host === '[::1]');
  }

  /**
   * 功能名称：wzh_addDays
   * 功能简介：在 YYYY-MM-DD 基础上加减天数，返回新的日期字符串（本地时区）。
   */
  function wzh_addDays(wzh_day, wzh_days) {
    var wzh_parts = String(wzh_day).split('-');
    var wzh_date = new Date(Number(wzh_parts[0]), Number(wzh_parts[1]) - 1, Number(wzh_parts[2]));
    wzh_date.setDate(wzh_date.getDate() + Number(wzh_days || 0));
    return wzh_formatDate(wzh_date);
  }

  /**
   * 功能名称：wzh_staticShuffle
   * 功能简介：Fisher-Yates 洗牌，原地打乱数组并返回，用于随机抽题与打乱选项。
   */
  function wzh_staticShuffle(wzh_list) {
    for (var wzh_i = wzh_list.length - 1; wzh_i > 0; wzh_i--) {
      var wzh_j = Math.floor(Math.random() * (wzh_i + 1));
      var wzh_tmp = wzh_list[wzh_i];
      wzh_list[wzh_i] = wzh_list[wzh_j];
      wzh_list[wzh_j] = wzh_tmp;
    }
    return wzh_list;
  }

  /**
   * 功能名称：wzh_staticWordData
   * 功能简介：内置 34 个演示单词，覆盖 11 本词书，字段与后端 wzh_mapWord 返回一致。
   */
  function wzh_staticWordData() {
    return [
      { id: 'w001', bookId: 'cet4', word: 'candidate', phoneticUk: '/ˈkændɪdət/', phoneticUs: '/ˈkændɪdət/', pos: ['n'], meaning: '候选人；应试者', meaningShort: '候选人', root: 'cand（白、光亮）→ 古罗马候选人穿白袍', derivatives: ['candidacy n. 候选资格', 'candid adj. 坦率的'], examples: [{ en: 'There are three candidates for the position.', cn: '这个职位有三名候选人。' }], difficulty: 2 },
      { id: 'w002', bookId: 'cet4', word: 'benefit', phoneticUk: '/ˈbenɪfɪt/', phoneticUs: '/ˈbenɪfɪt/', pos: ['n', 'v'], meaning: '利益，好处；有益于', meaningShort: '好处', root: 'bene（好）+ fit（做）', derivatives: ['beneficial adj. 有益的', 'beneficiary n. 受益人'], examples: [{ en: 'Regular exercise benefits both body and mind.', cn: '经常锻炼有益于身心。' }], difficulty: 1 },
      { id: 'w003', bookId: 'cet4', word: 'abandon', phoneticUk: '/əˈbændən/', phoneticUs: '/əˈbændən/', pos: ['v'], meaning: '放弃；抛弃；遗弃', meaningShort: '放弃', root: 'a-（加强）+ band（约束）→ 解除束缚', derivatives: ['abandonment n. 抛弃', 'abandoned adj. 被遗弃的'], examples: [{ en: 'They had to abandon the plan because of the storm.', cn: '因为暴风雨，他们不得不放弃这个计划。' }], difficulty: 2 },
      { id: 'w004', bookId: 'cet4', word: 'ability', phoneticUk: '/əˈbɪləti/', phoneticUs: '/əˈbɪləti/', pos: ['n'], meaning: '能力，才能', meaningShort: '能力', root: '-abil-（能够）', derivatives: ['able adj. 能够的', 'enable v. 使能够'], examples: [{ en: 'She has the ability to solve complex problems.', cn: '她有解决复杂问题的能力。' }], difficulty: 1 },
      { id: 'w005', bookId: 'cet4', word: 'constant', phoneticUk: '/ˈkɒnstənt/', phoneticUs: '/ˈkɑːnstənt/', pos: ['adj'], meaning: '持续的；不变的；忠实的', meaningShort: '持续的', root: 'st（站立）→ 始终站立不动', derivatives: ['constantly adv. 不断地', 'constancy n. 恒定'], examples: [{ en: 'The constant noise made it hard to concentrate.', cn: '持续的噪音让人难以集中注意力。' }], difficulty: 2 },
      { id: 'w006', bookId: 'cet4', word: 'demonstrate', phoneticUk: '/ˈdemənstreɪt/', phoneticUs: '/ˈdemənstreɪt/', pos: ['v'], meaning: '证明；演示；示威', meaningShort: '证明', root: 'monstr（显示）', derivatives: ['demonstration n. 演示', 'demonstrative adj. 说明的'], examples: [{ en: 'The experiment demonstrates how heat affects pressure.', cn: '这个实验证明了热量如何影响压力。' }], difficulty: 3 },
      { id: 'w007', bookId: 'cet6', word: 'ambiguous', phoneticUk: '/æmˈbɪɡjuəs/', phoneticUs: '/æmˈbɪɡjuəs/', pos: ['adj'], meaning: '模棱两可的；含糊不清的', meaningShort: '模糊的', root: 'ambi-（两个）+ ag（做）→ 可作两种解释', derivatives: ['ambiguity n. 歧义'], examples: [{ en: 'His answer was ambiguous and satisfied no one.', cn: '他的回答模棱两可，谁都不满意。' }], difficulty: 4 },
      { id: 'w008', bookId: 'cet6', word: 'compromise', phoneticUk: '/ˈkɒmprəmaɪz/', phoneticUs: '/ˈkɑːmprəmaɪz/', pos: ['n', 'v'], meaning: '妥协；折中；危及', meaningShort: '妥协', root: 'com（共同）+ promise（承诺）', derivatives: ['compromising adj. 有损声誉的'], examples: [{ en: 'Both sides made a compromise to end the dispute.', cn: '双方作出妥协以结束争端。' }], difficulty: 3 },
      { id: 'w009', bookId: 'cet6', word: 'generate', phoneticUk: '/ˈdʒenəreɪt/', phoneticUs: '/ˈdʒenəreɪt/', pos: ['v'], meaning: '产生，引起；生成', meaningShort: '产生', root: 'gen（产生）', derivatives: ['generation n. 一代，产生', 'generator n. 发电机'], examples: [{ en: 'The wind farm generates enough electricity for 10000 homes.', cn: '这座风力发电场能为 1 万户家庭供电。' }], difficulty: 2 },
      { id: 'w010', bookId: 'cet6', word: 'maintain', phoneticUk: '/meɪnˈteɪn/', phoneticUs: '/meɪnˈteɪn/', pos: ['v'], meaning: '维持；保养；主张', meaningShort: '维持', root: 'tain（拿住）', derivatives: ['maintenance n. 维护'], examples: [{ en: 'It is important to maintain a healthy lifestyle.', cn: '保持健康的生活方式很重要。' }], difficulty: 2 },
      { id: 'w011', bookId: 'cet6', word: 'participate', phoneticUk: '/pɑːˈtɪsɪpeɪt/', phoneticUs: '/pɑːrˈtɪsɪpeɪt/', pos: ['v'], meaning: '参加，参与', meaningShort: '参与', root: 'part（部分）', derivatives: ['participation n. 参与', 'participant n. 参与者'], examples: [{ en: 'All students are encouraged to participate in after-school activities.', cn: '鼓励所有学生参加课外活动。' }], difficulty: 2 },
      { id: 'w012', bookId: 'cet6', word: 'unique', phoneticUk: '/juˈniːk/', phoneticUs: '/juˈniːk/', pos: ['adj'], meaning: '独特的，独一无二的', meaningShort: '独特的', root: 'uni（一）', derivatives: ['uniqueness n. 独特性'], examples: [{ en: 'Every snowflake has a unique shape.', cn: '每一片雪花都有独特的形状。' }], difficulty: 2 },
      { id: 'w013', bookId: 'gaokao', word: 'achieve', phoneticUk: '/əˈtʃiːv/', phoneticUs: '/əˈtʃiːv/', pos: ['v'], meaning: '实现；达到；取得', meaningShort: '实现', root: 'a + chieve（头）→ 达到顶点', derivatives: ['achievement n. 成就'], examples: [{ en: 'She worked hard to achieve her goal.', cn: '她努力实现自己的目标。' }], difficulty: 1 },
      { id: 'w014', bookId: 'gaokao', word: 'ancient', phoneticUk: '/ˈeɪnʃənt/', phoneticUs: '/ˈeɪnʃənt/', pos: ['adj'], meaning: '古代的；古老的', meaningShort: '古代的', root: 'anci（前）+ ent', derivatives: ['anciently adv. 在古代'], examples: [{ en: 'We visited an ancient temple in the mountains.', cn: '我们参观了山中的一座古庙。' }], difficulty: 1 },
      { id: 'w015', bookId: 'gaokao', word: 'courage', phoneticUk: '/ˈkʌrɪdʒ/', phoneticUs: '/ˈkɜːrɪdʒ/', pos: ['n'], meaning: '勇气，胆量', meaningShort: '勇气', root: 'cour（心）→ 发自内心', derivatives: ['courageous adj. 勇敢的', 'encourage v. 鼓励'], examples: [{ en: 'It takes courage to admit your mistakes.', cn: '承认错误需要勇气。' }], difficulty: 1 },
      { id: 'w016', bookId: 'gaokao', word: 'support', phoneticUk: '/səˈpɔːt/', phoneticUs: '/səˈpɔːrt/', pos: ['v', 'n'], meaning: '支持；支撑；抚养', meaningShort: '支持', root: 'sup（下）+ port（搬）→ 从下面托住', derivatives: ['supporter n. 支持者', 'supportive adj. 支持的'], examples: [{ en: 'My parents always support my decisions.', cn: '父母总是支持我的决定。' }], difficulty: 1 },
      { id: 'w017', bookId: 'kaoyan', word: 'cognitive', phoneticUk: '/ˈkɒɡnətɪv/', phoneticUs: '/ˈkɑːɡnətɪv/', pos: ['adj'], meaning: '认知的；认识的', meaningShort: '认知的', root: 'cogn（知道）', derivatives: ['cognition n. 认知', 'cognitively adv. 认知上'], examples: [{ en: 'Sleep plays a key role in cognitive development.', cn: '睡眠在认知发展中起关键作用。' }], difficulty: 3 },
      { id: 'w018', bookId: 'kaoyan', word: 'dilemma', phoneticUk: '/dɪˈlemə/', phoneticUs: '/dɪˈlemə/', pos: ['n'], meaning: '困境；进退两难', meaningShort: '困境', root: 'di（二）+ lemma（假设）', derivatives: ['dilemmatic adj. 两难的'], examples: [{ en: 'She faced the dilemma of choosing career or family.', cn: '她面临选择事业还是家庭的两难。' }], difficulty: 3 },
      { id: 'w019', bookId: 'kaoyan', word: 'empirical', phoneticUk: '/ɪmˈpɪrɪkl/', phoneticUs: '/ɪmˈpɪrɪkl/', pos: ['adj'], meaning: '经验的；实证的', meaningShort: '实证的', root: 'em + pir（尝试）', derivatives: ['empirically adv. 经验上', 'empiricism n. 经验主义'], examples: [{ en: 'The theory is supported by empirical evidence.', cn: '该理论得到实证证据的支持。' }], difficulty: 4 },
      { id: 'w020', bookId: 'zhongkao', word: 'borrow', phoneticUk: '/ˈbɒrəʊ/', phoneticUs: '/ˈbɑːroʊ/', pos: ['v'], meaning: '借；借用', meaningShort: '借', root: '源自古英语 borgian', derivatives: ['borrower n. 借用人'], examples: [{ en: 'May I borrow your dictionary?', cn: '我可以借用你的词典吗？' }], difficulty: 1 },
      { id: 'w021', bookId: 'zhongkao', word: 'careful', phoneticUk: '/ˈkeəfl/', phoneticUs: '/ˈkerfl/', pos: ['adj'], meaning: '小心的；仔细的', meaningShort: '仔细的', root: 'care（关心）+ ful', derivatives: ['carefully adv. 仔细地', 'careless adj. 粗心的'], examples: [{ en: 'Be careful when you cross the road.', cn: '过马路时要小心。' }], difficulty: 1 },
      { id: 'w022', bookId: 'zhongkao', word: 'decide', phoneticUk: '/dɪˈsaɪd/', phoneticUs: '/dɪˈsaɪd/', pos: ['v'], meaning: '决定；决心', meaningShort: '决定', root: 'de（离开）+ cide（切）→ 切断犹豫', derivatives: ['decision n. 决定', 'decisive adj. 果断的'], examples: [{ en: 'We decided to start early tomorrow.', cn: '我们决定明天早点出发。' }], difficulty: 1 },
      { id: 'w023', bookId: 'ielts', word: 'environment', phoneticUk: '/ɪnˈvaɪrənmənt/', phoneticUs: '/ɪnˈvaɪrənmənt/', pos: ['n'], meaning: '环境；周围状况', meaningShort: '环境', root: 'environ（包围）+ ment', derivatives: ['environmental adj. 环境的'], examples: [{ en: 'We should protect the environment.', cn: '我们应该保护环境。' }], difficulty: 2 },
      { id: 'w024', bookId: 'ielts', word: 'sustainable', phoneticUk: '/səˈsteɪnəbl/', phoneticUs: '/səˈsteɪnəbl/', pos: ['adj'], meaning: '可持续的；可维持的', meaningShort: '可持续的', root: 'sus（下）+ tain（拿住）→ 能支撑下去', derivatives: ['sustainability n. 可持续性'], examples: [{ en: 'The city is developing sustainable transport.', cn: '这座城市正在发展可持续交通。' }], difficulty: 3 },
      { id: 'w025', bookId: 'toefl', word: 'hypothesis', phoneticUk: '/haɪˈpɒθəsɪs/', phoneticUs: '/haɪˈpɑːθəsɪs/', pos: ['n'], meaning: '假设；假说', meaningShort: '假设', root: 'hypo（下）+ thesis（放置）', derivatives: ['hypothesize v. 假设'], examples: [{ en: 'The data supports the hypothesis.', cn: '数据支持这一假设。' }], difficulty: 3 },
      { id: 'w026', bookId: 'toefl', word: 'phenomenon', phoneticUk: '/fəˈnɒmɪnən/', phoneticUs: '/fəˈnɑːmɪnən/', pos: ['n'], meaning: '现象；非凡的人或事', meaningShort: '现象', root: 'phen（显现）', derivatives: ['phenomena n. 现象（复数）', 'phenomenal adj. 非凡的'], examples: [{ en: 'Global warming is a complex phenomenon.', cn: '全球变暖是一个复杂的现象。' }], difficulty: 3 },
      { id: 'w027', bookId: 'gre', word: 'ubiquitous', phoneticUk: '/juːˈbɪkwɪtəs/', phoneticUs: '/juːˈbɪkwɪtəs/', pos: ['adj'], meaning: '无处不在的；普遍存在的', meaningShort: '无处不在的', root: 'ubi（哪里）+ que → 到处都有', derivatives: ['ubiquity n. 普遍存在'], examples: [{ en: 'Smartphones have become ubiquitous in daily life.', cn: '智能手机在日常生活中已无处不在。' }], difficulty: 4 },
      { id: 'w028', bookId: 'gre', word: 'anomaly', phoneticUk: '/əˈnɒməli/', phoneticUs: '/əˈnɑːməli/', pos: ['n'], meaning: '异常；反常的事物', meaningShort: '异常', root: 'a（不）+ nomal（规则）', derivatives: ['anomalous adj. 异常的'], examples: [{ en: 'The result is an anomaly that needs explanation.', cn: '这个结果是一个需要解释的异常。' }], difficulty: 4 },
      { id: 'w029', bookId: 'tem4', word: 'coherent', phoneticUk: '/kəʊˈhɪərənt/', phoneticUs: '/koʊˈhɪrənt/', pos: ['adj'], meaning: '连贯的；条理清楚的', meaningShort: '连贯的', root: 'co（共同）+ here（粘）', derivatives: ['coherence n. 连贯性', 'coherently adv. 连贯地'], examples: [{ en: 'She gave a coherent explanation of the plan.', cn: '她对计划作了条理清楚的解释。' }], difficulty: 3 },
      { id: 'w030', bookId: 'tem4', word: 'elaborate', phoneticUk: '/ɪˈlæbərət/', phoneticUs: '/ɪˈlæbərət/', pos: ['adj', 'v'], meaning: '精心制作的；详尽阐述', meaningShort: '详尽的', root: 'e（出）+ labor（劳动）', derivatives: ['elaboration n. 详尽阐述'], examples: [{ en: 'Could you elaborate on your idea?', cn: '你能详细说说你的想法吗？' }], difficulty: 3 },
      { id: 'w031', bookId: 'business', word: 'negotiate', phoneticUk: '/nɪˈɡəʊʃieɪt/', phoneticUs: '/nɪˈɡoʊʃieɪt/', pos: ['v'], meaning: '谈判，协商；达成协议', meaningShort: '谈判', root: 'neg（没有）+ oti（闲暇）→ 忙于事务', derivatives: ['negotiation n. 谈判', 'negotiator n. 谈判代表'], examples: [{ en: 'We need to negotiate a better price with the supplier.', cn: '我们需要和供应商协商更好的价格。' }], difficulty: 2 },
      { id: 'w032', bookId: 'business', word: 'leverage', phoneticUk: '/ˈliːvərɪdʒ/', phoneticUs: '/ˈlevərɪdʒ/', pos: ['n', 'v'], meaning: '杠杆；影响力；利用', meaningShort: '杠杆', root: 'lever（杠杆）', derivatives: ['leveraged adj. 杠杆化的'], examples: [{ en: 'We can leverage our network to expand the business.', cn: '我们可以利用我们的网络来拓展业务。' }], difficulty: 3 },
      { id: 'w033', bookId: 'daily', word: 'breakfast', phoneticUk: '/ˈbrekfəst/', phoneticUs: '/ˈbrekfəst/', pos: ['n'], meaning: '早餐；早饭', meaningShort: '早餐', root: 'break（打破）+ fast（禁食）→ 打破禁食', derivatives: ['breakfasts n. 早餐（复数）'], examples: [{ en: 'I usually have eggs for breakfast.', cn: '我早餐通常吃鸡蛋。' }], difficulty: 1 },
      { id: 'w034', bookId: 'daily', word: 'hungry', phoneticUk: '/ˈhʌŋɡri/', phoneticUs: '/ˈhʌŋɡri/', pos: ['adj'], meaning: '饥饿的；渴望的', meaningShort: '饥饿的', root: '源自古英语 hungrig', derivatives: ['hungrier adj. 更饿', 'hungrily adv. 饥饿地'], examples: [{ en: 'I am so hungry that I could eat a horse.', cn: '我饿得能吃下一匹马。' }], difficulty: 1 }
    ];
  }

  /**
   * 功能名称：wzh_staticBookData
   * 功能简介：内置 11 本词书的基础信息，字段与 /books 接口返回一致。
   */
  function wzh_staticBookData() {
    return [
      { id: 'cet4', name: '四级核心词汇', level: 'CET-4', tag: '考试', description: '覆盖四级考试核心 2200 词，按考频排序，附带 1000+ 真题例句。', totalWords: 15, coverStart: '#3ddc97', coverEnd: '#167a5b', sort: 1 },
      { id: 'cet6', name: '六级高频词汇', level: 'CET-6', tag: '考试', description: '聚焦六级高频 1800 词，搭配词根词缀联想记忆。', totalWords: 15, coverStart: '#5b8dff', coverEnd: '#2a3f9e', sort: 2 },
      { id: 'gaokao', name: '高考英语词汇', level: '高考', tag: '考试', description: '高考大纲 1500 核心词，含真题例句与固定搭配。', totalWords: 15, coverStart: '#f5c451', coverEnd: '#c07a2a', sort: 3 },
      { id: 'kaoyan', name: '考研英语词汇', level: '考研', tag: '考试', description: '考研 5500 词大全，附真题长难句解析。', totalWords: 15, coverStart: '#b47cff', coverEnd: '#5b2e9e', sort: 4 },
      { id: 'zhongkao', name: '中考英语词汇', level: '中考', tag: '考试', description: '覆盖中考大纲核心 800 词，按考频排序，适合打基础。', totalWords: 15, coverStart: '#ff8a65', coverEnd: '#b3402a', sort: 5 },
      { id: 'tem4', name: '专四词汇', level: 'TEM-4', tag: '考试', description: '英语专业四级核心词汇，侧重词根词缀与辨析。', totalWords: 15, coverStart: '#90caf9', coverEnd: '#3a5f8a', sort: 6 },
      { id: 'ielts', name: '雅思核心词汇', level: 'IELTS 6.5+', tag: '留学', description: '雅思听说读写四科高频词，按话题分组。', totalWords: 15, coverStart: '#4fd1c5', coverEnd: '#1f6f78', sort: 7 },
      { id: 'toefl', name: '托福词汇 3500', level: 'TOEFL 90+', tag: '留学', description: '托福 3500 学术核心词。', totalWords: 15, coverStart: '#6ea8fe', coverEnd: '#1e4fa3', sort: 8 },
      { id: 'gre', name: 'GRE 核心词汇', level: 'GRE', tag: '留学', description: 'GRE 高频学术词汇，覆盖填空与阅读常见考点。', totalWords: 15, coverStart: '#e879f9', coverEnd: '#8b2a9e', sort: 9 },
      { id: 'daily', name: '日常口语 1000', level: '入门', tag: '口语', description: '1000 个日常高频词，按生活场景分组。', totalWords: 15, coverStart: '#f9a8d4', coverEnd: '#b04a7a', sort: 10 },
      { id: 'business', name: '商务英语词汇', level: '职场', tag: '职场', description: '商务邮件、会议、谈判高频词。', totalWords: 15, coverStart: '#a3e635', coverEnd: '#4d7c0f', sort: 11 }
    ];
  }

  /**
   * 功能名称：wzh_staticSentenceData
   * 功能简介：内置 7 句每日一句，字段与 /daily/sentence 返回一致。
   */
  function wzh_staticSentenceData() {
    return [
      { en: 'The secret of getting ahead is getting started.', cn: '取得领先的秘诀就是开始行动。', author: 'Mark Twain' },
      { en: 'Learning never exhausts the mind.', cn: '学习永远不会使头脑疲惫。', author: 'Leonardo da Vinci' },
      { en: 'The limits of my language mean the limits of my world.', cn: '我语言的界限意味着我世界的界限。', author: 'Wittgenstein' },
      { en: 'Success is the sum of small efforts repeated day in and day out.', cn: '成功是日复一日小小努力的总和。', author: 'Robert Collier' },
      { en: 'A different language is a different vision of life.', cn: '不同的语言带来不同的人生视野。', author: 'Federico Fellini' },
      { en: 'Patience is bitter, but its fruit is sweet.', cn: '耐心是苦的，但它的果实是甜的。', author: 'Aristotle' },
      { en: 'Little by little, one travels far.', cn: '积少成多，终能远行。', author: 'J. R. R. Tolkien' }
    ];
  }

  /**
   * 功能名称：wzh_staticMapWord
   * 功能简介：把内置单词对象转成与后端一致的字段结构（数组字段保持数组）。
   */
  function wzh_staticMapWord(wzh_word) {
    return {
      id: wzh_word.id,
      bookId: wzh_word.bookId,
      word: wzh_word.word,
      phoneticUk: wzh_word.phoneticUk || '',
      phoneticUs: wzh_word.phoneticUs || '',
      pos: wzh_word.pos || [],
      meaning: wzh_word.meaning || '',
      meaningShort: wzh_word.meaningShort || '',
      root: wzh_word.root || '',
      derivatives: wzh_word.derivatives || [],
      examples: wzh_word.examples || [],
      difficulty: wzh_word.difficulty || 1
    };
  }

  /**
   * 功能名称：wzh_staticSeed
   * 功能简介：首次进入演示模式时生成基线状态：3 天连续打卡、5 个已学词
   *           （其中 1 个已掌握）、2 个错题、今日新学 8 / 复习 5，与本地后端种子对齐。
   */
  function wzh_staticSeed(wzh_today) {
    var wzh_intervals = [1, 2, 4, 7, 15, 30, 60];
    var wzh_progress = {};
    [
      { id: 'w001', stage: 2, status: 'review', days: -1 },
      { id: 'w002', stage: 3, status: 'review', days: 0 },
      { id: 'w003', stage: 1, status: 'review', days: -1 },
      { id: 'w004', stage: 5, status: 'mastered', days: 30 },
      { id: 'w005', stage: 1, status: 'review', days: 2 }
    ].forEach(function (wzh_item) {
      wzh_progress[wzh_item.id] = {
        stage: wzh_item.stage,
        intervalDays: wzh_intervals[wzh_item.stage],
        dueDate: wzh_addDays(wzh_today, wzh_item.days),
        status: wzh_item.status
      };
    });

    var wzh_checkins = {};
    wzh_checkins[wzh_addDays(wzh_today, -9)] = { newCount: 9, reviewCount: 6 };
    wzh_checkins[wzh_addDays(wzh_today, -6)] = { newCount: 7, reviewCount: 2 };
    wzh_checkins[wzh_addDays(wzh_today, -2)] = { newCount: 5, reviewCount: 3 };
    wzh_checkins[wzh_addDays(wzh_today, -1)] = { newCount: 6, reviewCount: 4 };
    wzh_checkins[wzh_today] = { newCount: 8, reviewCount: 5 };

    return {
      seedDate: wzh_today,
      progress: wzh_progress,
      wrong: {
        w007: { wrongCount: 2, lastWrongAt: wzh_addDays(wzh_today, -2) + ' 20:15:00' },
        w008: { wrongCount: 1, lastWrongAt: wzh_addDays(wzh_today, -1) + ' 09:42:00' }
      },
      checkins: wzh_checkins,
      todayNew: 8,
      todayReview: 5,
      correct: 18,
      wrongTotal: 4
    };
  }

  /**
   * 功能名称：wzh_staticState
   * 功能简介：读取演示状态（学习进度/错题/打卡）并缓存到 localStorage；
   *           首次访问生成基线；跨天时把今日新学/复习计数归零，保留历史打卡。
   */
  function wzh_staticState() {
    var wzh_today = wzh_todayStr();
    var wzh_raw = null;
    try {
      wzh_raw = localStorage.getItem(wzh_STATIC_STATE_KEY);
    } catch (wzh_err) {
      wzh_raw = null;
    }

    var wzh_state = null;
    if (wzh_raw) {
      try {
        wzh_state = JSON.parse(wzh_raw);
      } catch (wzh_err) {
        wzh_state = null;
      }
    }

    if (!wzh_state || !wzh_state.progress) {
      wzh_state = wzh_staticSeed(wzh_today);
      wzh_staticSave(wzh_state);
    } else if (wzh_state.seedDate !== wzh_today) {
      wzh_state.seedDate = wzh_today;
      wzh_state.todayNew = 0;
      wzh_state.todayReview = 0;
      wzh_staticSave(wzh_state);
    }
    return wzh_state;
  }

  /**
   * 功能名称：wzh_staticSave
   * 功能简介：把演示状态写回 localStorage；存储不可用时静默失败。
   */
  function wzh_staticSave(wzh_state) {
    try {
      localStorage.setItem(wzh_STATIC_STATE_KEY, JSON.stringify(wzh_state));
    } catch (wzh_err) {
      console.warn('[wzh_bb][静态演示] 状态保存失败', wzh_err);
    }
  }

  /**
   * 功能名称：wzh_staticStreak
   * 功能简介：按打卡日期计算从今天（或昨天）向前的连续天数与日期区间。
   */
  function wzh_staticStreak(wzh_state) {
    var wzh_today = wzh_todayStr();
    var wzh_cursor = wzh_state.checkins[wzh_today] ? wzh_today : wzh_addDays(wzh_today, -1);
    var wzh_days = [];
    while (wzh_state.checkins[wzh_cursor]) {
      wzh_days.push(wzh_cursor);
      wzh_cursor = wzh_addDays(wzh_cursor, -1);
    }
    wzh_days.reverse();
    return { streak: wzh_days.length, days: wzh_days };
  }

  /**
   * 功能名称：wzh_staticReviewDue
   * 功能简介：统计今天到期且尚未掌握的复习词数量。
   */
  function wzh_staticReviewDue(wzh_state) {
    var wzh_today = wzh_todayStr();
    return wzh_staticWordData().filter(function (wzh_word) {
      var wzh_progress = wzh_state.progress[wzh_word.id];
      return wzh_progress && wzh_progress.status !== 'mastered' &&
        String(wzh_progress.dueDate || '') <= wzh_today;
    }).length;
  }

  /**
   * 功能名称：wzh_staticBookStat
   * 功能简介：统计某本词书在当前演示状态下的已学词数与已掌握词数。
   */
  function wzh_staticBookStat(wzh_state, wzh_bookId) {
    var wzh_learned = 0;
    var wzh_mastered = 0;
    wzh_staticWordData().forEach(function (wzh_word) {
      if (wzh_word.bookId !== wzh_bookId) return;
      var wzh_progress = wzh_state.progress[wzh_word.id];
      if (!wzh_progress) return;
      wzh_learned += 1;
      if (wzh_progress.status === 'mastered') wzh_mastered += 1;
    });
    return { learned: wzh_learned, mastered: wzh_mastered };
  }

  /**
   * 功能名称：wzh_staticStats
   * 功能简介：汇总演示状态下的打卡、已学、掌握、正确率与错题数，
   *           字段与 /me/stats 返回一致。
   */
  function wzh_staticStats(wzh_state) {
    var wzh_learned = Object.keys(wzh_state.progress).length;
    var wzh_mastered = 0;
    Object.keys(wzh_state.progress).forEach(function (wzh_id) {
      if (wzh_state.progress[wzh_id].status === 'mastered') wzh_mastered += 1;
    });
    var wzh_streak = wzh_staticStreak(wzh_state);
    var wzh_answers = wzh_state.correct + wzh_state.wrongTotal;
    return {
      streak: wzh_streak.streak,
      totalCheckin: Object.keys(wzh_state.checkins).length,
      totalLearned: wzh_learned,
      mastered: wzh_mastered,
      todayNew: wzh_state.todayNew,
      todayReview: wzh_state.todayReview,
      accuracy: wzh_answers ? Math.round(wzh_state.correct / wzh_answers * 100) : 0,
      wrongCount: Object.keys(wzh_state.wrong).length,
      checkedToday: !!wzh_state.checkins[wzh_todayStr()]
    };
  }

  /**
   * 功能名称：wzh_staticMonthDays
   * 功能简介：生成指定月份（YYYY-MM）每天的新学/复习数，无记录补 0。
   */
  function wzh_staticMonthDays(wzh_state, wzh_month) {
    var wzh_parts = String(wzh_month).split('-');
    var wzh_year = Number(wzh_parts[0]);
    var wzh_monthNum = Number(wzh_parts[1]);
    var wzh_dayCount = new Date(wzh_year, wzh_monthNum, 0).getDate();
    var wzh_days = [];
    for (var wzh_d = 1; wzh_d <= wzh_dayCount; wzh_d++) {
      var wzh_date = wzh_month + '-' + (wzh_d < 10 ? '0' + wzh_d : wzh_d);
      var wzh_row = wzh_state.checkins[wzh_date] || { newCount: 0, reviewCount: 0 };
      wzh_days.push({
        date: wzh_date,
        newCount: Number(wzh_row.newCount || 0),
        reviewCount: Number(wzh_row.reviewCount || 0)
      });
    }
    return wzh_days;
  }

  /**
   * 功能名称：wzh_staticRoute
   * 功能简介：静态演示的「虚拟后端」：按方法与路径返回与真实接口同结构的数据，
   *           学习答题、测试提交、打卡、删除错题都会写回 localStorage 演示状态。
   */
  function wzh_staticRoute(wzh_method, wzh_path, wzh_body) {
    var wzh_state = wzh_staticState();
    var wzh_clean = wzh_path.split('?')[0];
    var wzh_queryStr = wzh_path.indexOf('?') >= 0 ? wzh_path.slice(wzh_path.indexOf('?') + 1) : '';
    var wzh_query = {};
    new URLSearchParams(wzh_queryStr).forEach(function (wzh_value, wzh_key) {
      wzh_query[wzh_key] = wzh_value;
    });
    var wzh_today = wzh_todayStr();
    var wzh_bodyData = wzh_body || {};

    /* 认证 */
    if (wzh_method === 'POST' && wzh_clean === '/auth/login') {
      var wzh_username = String(wzh_bodyData.username || '').trim();
      return {
        token: 'static-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10),
        user: {
          id: 1,
          username: wzh_username,
          nickname: wzh_username === 'demo' ? '单词旅人' : wzh_username,
          avatarColor: '#3ddc97'
        }
      };
    }
    if (wzh_method === 'POST' && wzh_clean === '/auth/register') {
      var wzh_regName = String(wzh_bodyData.username || '').trim();
      return {
        token: 'static-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10),
        user: {
          id: 1,
          username: wzh_regName,
          nickname: String(wzh_bodyData.nickname || '').trim() || wzh_regName,
          avatarColor: '#3ddc97'
        }
      };
    }
    if (wzh_method === 'POST' && wzh_clean === '/auth/logout') {
      return null;
    }
    if (wzh_method === 'GET' && wzh_clean === '/auth/me') {
      return wzh_getUser();
    }

    /* 词书 */
    if (wzh_method === 'GET' && wzh_clean === '/books') {
      var wzh_books = wzh_staticBookData().map(function (wzh_book) {
        var wzh_stat = wzh_staticBookStat(wzh_state, wzh_book.id);
        return {
          id: wzh_book.id,
          name: wzh_book.name,
          level: wzh_book.level,
          tag: wzh_book.tag,
          description: wzh_book.description,
          totalWords: wzh_book.totalWords,
          learned: wzh_stat.learned,
          mastered: wzh_stat.mastered,
          coverStart: wzh_book.coverStart,
          coverEnd: wzh_book.coverEnd,
          sort: wzh_book.sort
        };
      }).sort(function (wzh_a, wzh_b) { return wzh_a.sort - wzh_b.sort; });
      return { list: wzh_books };
    }
    if (wzh_method === 'GET' && wzh_clean.indexOf('/books/') === 0) {
      var wzh_bookId = decodeURIComponent(wzh_clean.slice('/books/'.length));
      var wzh_target = null;
      wzh_staticBookData().forEach(function (wzh_book) {
        if (wzh_book.id === wzh_bookId) wzh_target = wzh_book;
      });
      if (!wzh_target) {
        throw new Error('词书不存在：' + wzh_bookId);
      }
      var wzh_bookStat = wzh_staticBookStat(wzh_state, wzh_bookId);
      var wzh_bookWords = wzh_staticWordData().filter(function (wzh_word) {
        return wzh_word.bookId === wzh_bookId;
      }).slice(0, 20).map(function (wzh_word) {
        return {
          id: wzh_word.id,
          bookId: wzh_word.bookId,
          word: wzh_word.word,
          phoneticUk: wzh_word.phoneticUk || '',
          phoneticUs: wzh_word.phoneticUs || '',
          pos: wzh_word.pos || [],
          meaning: wzh_word.meaning || '',
          meaningShort: wzh_word.meaningShort || '',
          root: wzh_word.root || '',
          difficulty: wzh_word.difficulty || 1
        };
      });
      return {
        book: {
          id: wzh_target.id,
          name: wzh_target.name,
          level: wzh_target.level,
          tag: wzh_target.tag,
          description: wzh_target.description,
          totalWords: wzh_target.totalWords,
          coverStart: wzh_target.coverStart,
          coverEnd: wzh_target.coverEnd,
          sort: wzh_target.sort,
          learned: wzh_bookStat.learned,
          mastered: wzh_bookStat.mastered
        },
        words: wzh_bookWords
      };
    }

    /* 单词详情 */
    if (wzh_method === 'GET' && wzh_clean.indexOf('/words/') === 0) {
      var wzh_detailId = decodeURIComponent(wzh_clean.slice('/words/'.length));
      var wzh_detailWord = null;
      wzh_staticWordData().forEach(function (wzh_word) {
        if (wzh_word.id === wzh_detailId) wzh_detailWord = wzh_word;
      });
      if (!wzh_detailWord) {
        throw new Error('单词不存在：' + wzh_detailId);
      }
      var wzh_detailBook = null;
      wzh_staticBookData().forEach(function (wzh_book) {
        if (wzh_book.id === wzh_detailWord.bookId) wzh_detailBook = wzh_book;
      });
      var wzh_detailProgress = wzh_state.progress[wzh_detailId] || null;
      var wzh_detailWrong = wzh_state.wrong[wzh_detailId] || null;
      var wzh_related = wzh_staticWordData().filter(function (wzh_word) {
        return wzh_word.bookId === wzh_detailWord.bookId && wzh_word.id !== wzh_detailId;
      }).slice(0, 6).map(function (wzh_word) {
        return {
          id: wzh_word.id,
          word: wzh_word.word,
          phonetic: wzh_word.phoneticUs || wzh_word.phoneticUk || '',
          meaningShort: wzh_word.meaningShort || wzh_word.meaning || ''
        };
      });
      return {
        word: wzh_staticMapWord(wzh_detailWord),
        book: wzh_detailBook ? {
          id: wzh_detailBook.id,
          name: wzh_detailBook.name,
          level: wzh_detailBook.level,
          tag: wzh_detailBook.tag,
          coverStart: wzh_detailBook.coverStart,
          coverEnd: wzh_detailBook.coverEnd
        } : null,
        progress: wzh_detailProgress ? {
          stage: Number(wzh_detailProgress.stage || 0),
          intervalDays: Number(wzh_detailProgress.intervalDays || 0),
          dueDate: wzh_detailProgress.dueDate || '',
          status: wzh_detailProgress.status || 'new',
          correctCount: 0,
          wrongCount: 0,
          lastResult: '',
          lastStudiedAt: ''
        } : null,
        wrong: {
          inWrong: !!wzh_detailWrong,
          wrongCount: Number((wzh_detailWrong || {}).wrongCount || 0),
          lastWrongAt: (wzh_detailWrong || {}).lastWrongAt || ''
        },
        related: wzh_related
      };
    }

    /* 学习与复习 */
    if (wzh_method === 'GET' && wzh_clean === '/study/today') {
      var wzh_queue = [];
      var wzh_allWords = wzh_staticWordData();
      wzh_allWords.forEach(function (wzh_word) {
        if (wzh_queue.length >= 20) return;
        var wzh_progress = wzh_state.progress[wzh_word.id];
        if (wzh_progress && wzh_progress.status !== 'mastered' &&
          String(wzh_progress.dueDate || '') <= wzh_today) {
          var wzh_reviewItem = wzh_staticMapWord(wzh_word);
          wzh_reviewItem.isNew = false;
          wzh_reviewItem.progress = {
            stage: wzh_progress.stage,
            status: wzh_progress.status,
            intervalDays: wzh_progress.intervalDays,
            dueDate: wzh_progress.dueDate
          };
          wzh_queue.push(wzh_reviewItem);
        }
      });
      wzh_allWords.forEach(function (wzh_word) {
        if (wzh_queue.length >= 20) return;
        if (wzh_state.progress[wzh_word.id]) return;
        var wzh_newItem = wzh_staticMapWord(wzh_word);
        wzh_newItem.isNew = true;
        wzh_newItem.progress = { stage: 0, status: 'new', intervalDays: 0, dueDate: null };
        wzh_queue.push(wzh_newItem);
      });
      return {
        newTarget: 10,
        newDone: wzh_state.todayNew,
        reviewDue: wzh_staticReviewDue(wzh_state),
        learnedTotal: Object.keys(wzh_state.progress).length,
        queue: wzh_queue
      };
    }
    if (wzh_method === 'POST' && wzh_clean === '/study/answer') {
      var wzh_answerId = String(wzh_bodyData.wordId || '').trim();
      var wzh_known = wzh_bodyData.known === true || wzh_bodyData.known === 'true';
      var wzh_found = null;
      wzh_staticWordData().forEach(function (wzh_word) {
        if (wzh_word.id === wzh_answerId) wzh_found = wzh_word;
      });
      if (!wzh_found) {
        throw new Error('单词不存在：' + wzh_answerId);
      }
      var wzh_intervals = [1, 2, 4, 7, 15, 30, 60];
      var wzh_old = wzh_state.progress[wzh_answerId];
      var wzh_isNew = !wzh_old;
      var wzh_oldStage = wzh_old ? Number(wzh_old.stage || 0) : 0;
      var wzh_stage = wzh_known ? Math.min(6, wzh_oldStage + 1) : Math.max(0, wzh_oldStage - 1);
      var wzh_interval = wzh_known ? wzh_intervals[wzh_stage] : 1;
      var wzh_status = wzh_known ? (wzh_stage >= 5 ? 'mastered' : 'review') : 'learning';
      var wzh_due = wzh_addDays(wzh_today, wzh_known ? wzh_interval : 1);
      wzh_state.progress[wzh_answerId] = {
        stage: wzh_stage,
        intervalDays: wzh_interval,
        dueDate: wzh_due,
        status: wzh_status
      };
      if (wzh_isNew) {
        wzh_state.todayNew += 1;
      } else {
        wzh_state.todayReview += 1;
      }
      if (wzh_known) {
        wzh_state.correct += 1;
      } else {
        wzh_state.wrongTotal += 1;
      }
      if (wzh_state.checkins[wzh_today]) {
        wzh_state.checkins[wzh_today].newCount = wzh_state.todayNew;
        wzh_state.checkins[wzh_today].reviewCount = wzh_state.todayReview;
      }
      wzh_staticSave(wzh_state);
      return {
        progress: {
          stage: wzh_stage,
          intervalDays: wzh_interval,
          dueDate: wzh_due,
          status: wzh_status
        },
        today: {
          newDone: wzh_state.todayNew,
          reviewDue: wzh_staticReviewDue(wzh_state)
        }
      };
    }
    if (wzh_method === 'GET' && wzh_clean === '/study/progress') {
      var wzh_filter = String(wzh_query.book_id || '').trim();
      var wzh_total = 0;
      var wzh_learned = 0;
      var wzh_mastered = 0;
      wzh_staticWordData().forEach(function (wzh_word) {
        if (wzh_filter && wzh_word.bookId !== wzh_filter) return;
        wzh_total += 1;
        var wzh_progress = wzh_state.progress[wzh_word.id];
        if (!wzh_progress) return;
        wzh_learned += 1;
        if (wzh_progress.status === 'mastered') wzh_mastered += 1;
      });
      return {
        total: wzh_total,
        learned: wzh_learned,
        mastered: wzh_mastered,
        learning: Math.max(0, wzh_learned - wzh_mastered)
      };
    }

    /* 测试与错题 */
    if (wzh_method === 'GET' && wzh_clean === '/quiz') {
      var wzh_count = parseInt(wzh_query.count, 10);
      if (!Number.isFinite(wzh_count) || wzh_count < 1) wzh_count = 10;
      if (wzh_count > 30) wzh_count = 30;
      var wzh_pool = wzh_staticWordData().slice();
      if (wzh_query.book_id) {
        wzh_pool = wzh_pool.filter(function (wzh_word) {
          return wzh_word.bookId === wzh_query.book_id;
        });
      }
      if (!wzh_pool.length) {
        return { questions: [] };
      }
      wzh_staticShuffle(wzh_pool);
      var wzh_limit = Math.min(wzh_count, wzh_pool.length);
      var wzh_questions = [];
      for (var wzh_i = 0; wzh_i < wzh_limit; wzh_i++) {
        var wzh_quizWord = wzh_pool[wzh_i];
        if (wzh_i % 2 === 0) {
          var wzh_options = [wzh_quizWord.meaning];
          var wzh_others = wzh_staticWordData().filter(function (wzh_word) {
            return wzh_word.id !== wzh_quizWord.id && wzh_word.meaning !== wzh_quizWord.meaning;
          });
          wzh_staticShuffle(wzh_others);
          for (var wzh_k = 0; wzh_k < wzh_others.length && wzh_options.length < 4; wzh_k++) {
            if (wzh_options.indexOf(wzh_others[wzh_k].meaning) < 0) {
              wzh_options.push(wzh_others[wzh_k].meaning);
            }
          }
          wzh_staticShuffle(wzh_options);
          wzh_questions.push({
            wordId: wzh_quizWord.id,
            type: 'choice',
            word: wzh_quizWord.word,
            options: wzh_options,
            answerIndex: wzh_options.indexOf(wzh_quizWord.meaning),
            meaning: wzh_quizWord.meaning
          });
        } else {
          wzh_questions.push({
            wordId: wzh_quizWord.id,
            type: 'spell',
            meaning: wzh_quizWord.meaning,
            phonetic: wzh_quizWord.phoneticUs || wzh_quizWord.phoneticUk || '',
            answer: wzh_quizWord.word
          });
        }
      }
      return { questions: wzh_questions };
    }
    if (wzh_method === 'POST' && wzh_clean === '/quiz/submit') {
      var wzh_answers = Array.isArray(wzh_bodyData.answers) ? wzh_bodyData.answers : [];
      if (!wzh_answers.length) {
        throw new Error('answers 不能为空，请提交本次答题结果');
      }
      var wzh_score = 0;
      var wzh_wrongList = [];
      wzh_answers.forEach(function (wzh_answer) {
        var wzh_answerId = String(wzh_answer.wordId || '').trim();
        var wzh_targetWord = null;
        wzh_staticWordData().forEach(function (wzh_word) {
          if (wzh_word.id === wzh_answerId) wzh_targetWord = wzh_word;
        });
        if (!wzh_targetWord) return;

        var wzh_isCorrect;
        if (wzh_answer.type === 'spell') {
          wzh_isCorrect = typeof wzh_answer.given === 'string' &&
            wzh_answer.given.trim().toLowerCase() === wzh_targetWord.word.toLowerCase();
        } else if (typeof wzh_answer.given === 'string' && wzh_answer.given.trim()) {
          wzh_isCorrect = wzh_answer.given.trim() === wzh_targetWord.meaning ||
            wzh_answer.given.trim() === wzh_targetWord.meaningShort;
        } else {
          wzh_isCorrect = wzh_answer.correct === true;
        }

        if (wzh_isCorrect) {
          wzh_score += 1;
        } else {
          wzh_wrongList.push({
            wordId: wzh_targetWord.id,
            word: wzh_targetWord.word,
            meaning: wzh_targetWord.meaning
          });
          var wzh_wrongRec = wzh_state.wrong[wzh_targetWord.id] || { wrongCount: 0, lastWrongAt: '' };
          wzh_wrongRec.wrongCount = Number(wzh_wrongRec.wrongCount || 0) + 1;
          wzh_wrongRec.lastWrongAt = wzh_today + ' ' + new Date().toTimeString().slice(0, 8);
          wzh_state.wrong[wzh_targetWord.id] = wzh_wrongRec;
          wzh_state.wrongTotal += 1;
        }
      });
      wzh_state.correct += wzh_score;
      wzh_staticSave(wzh_state);
      return {
        score: wzh_score,
        total: wzh_answers.length,
        accuracy: wzh_answers.length ? Math.round(wzh_score / wzh_answers.length * 100) : 0,
        wrong: wzh_wrongList
      };
    }
    if (wzh_method === 'GET' && wzh_clean === '/wrong') {
      var wzh_wrongItems = [];
      Object.keys(wzh_state.wrong).forEach(function (wzh_wordId) {
        var wzh_targetWord = null;
        wzh_staticWordData().forEach(function (wzh_word) {
          if (wzh_word.id === wzh_wordId) wzh_targetWord = wzh_word;
        });
        if (!wzh_targetWord) return;
        var wzh_wrongRec = wzh_state.wrong[wzh_wordId];
        wzh_wrongItems.push({
          wordId: wzh_wordId,
          word: wzh_targetWord.word,
          meaning: wzh_targetWord.meaning,
          phonetic: wzh_targetWord.phoneticUs || wzh_targetWord.phoneticUk || '',
          wrongCount: Number(wzh_wrongRec.wrongCount || 0),
          lastWrongAt: wzh_wrongRec.lastWrongAt
        });
      });
      wzh_wrongItems.sort(function (wzh_a, wzh_b) {
        return String(wzh_b.lastWrongAt).localeCompare(String(wzh_a.lastWrongAt));
      });
      return { list: wzh_wrongItems };
    }
    if (wzh_method === 'POST' && wzh_clean.indexOf('/wrong/') === 0) {
      var wzh_addId = decodeURIComponent(wzh_clean.slice('/wrong/'.length));
      var wzh_addWord = null;
      wzh_staticWordData().forEach(function (wzh_word) {
        if (wzh_word.id === wzh_addId) wzh_addWord = wzh_word;
      });
      if (!wzh_addWord) {
        throw new Error('单词不存在：' + wzh_addId);
      }
      var wzh_addRec = wzh_state.wrong[wzh_addId] || { wrongCount: 0, lastWrongAt: '' };
      wzh_addRec.wrongCount = Number(wzh_addRec.wrongCount || 0) + 1;
      wzh_addRec.lastWrongAt = wzh_today + ' ' + new Date().toTimeString().slice(0, 8);
      wzh_state.wrong[wzh_addId] = wzh_addRec;
      wzh_staticSave(wzh_state);
      return { inWrong: true, wrongCount: wzh_addRec.wrongCount, lastWrongAt: wzh_addRec.lastWrongAt };
    }
    if (wzh_method === 'DELETE' && wzh_clean.indexOf('/wrong/') === 0) {
      var wzh_deleteId = decodeURIComponent(wzh_clean.slice('/wrong/'.length));
      var wzh_deleted = !!wzh_state.wrong[wzh_deleteId];
      delete wzh_state.wrong[wzh_deleteId];
      wzh_staticSave(wzh_state);
      return { deleted: wzh_deleted };
    }

    /* 打卡与我的 */
    if (wzh_method === 'GET' && wzh_clean.indexOf('/checkin/') === 0) {
      var wzh_day = decodeURIComponent(wzh_clean.slice('/checkin/'.length));
      var wzh_dayRec = wzh_state.checkins[wzh_day] || null;
      return {
        date: wzh_day,
        checked: !!wzh_dayRec,
        newCount: Number((wzh_dayRec || {}).newCount || 0),
        reviewCount: Number((wzh_dayRec || {}).reviewCount || 0),
        words: []
      };
    }
    if (wzh_method === 'POST' && wzh_clean === '/checkin') {
      if (!wzh_state.checkins[wzh_today]) {
        wzh_state.checkins[wzh_today] = {
          newCount: wzh_state.todayNew,
          reviewCount: wzh_state.todayReview
        };
        wzh_staticSave(wzh_state);
      }
      var wzh_streakInfo = wzh_staticStreak(wzh_state);
      return {
        streak: wzh_streakInfo.streak,
        checked: true,
        days: wzh_streakInfo.days,
        totalCheckin: Object.keys(wzh_state.checkins).length
      };
    }
    if (wzh_method === 'GET' && wzh_clean === '/me/stats') {
      return wzh_staticStats(wzh_state);
    }
    if (wzh_method === 'GET' && wzh_clean === '/me/calendar') {
      var wzh_month = String(wzh_query.month || '').trim();
      if (!/^\d{4}-\d{2}$/.test(wzh_month)) {
        wzh_month = wzh_monthStr();
      }
      return { month: wzh_month, days: wzh_staticMonthDays(wzh_state, wzh_month) };
    }
    if (wzh_method === 'GET' && wzh_clean === '/daily/sentences') {
      return {
        list: wzh_staticSentenceData().map(function (wzh_item, wzh_index) {
          return {
            id: wzh_index + 1,
            en: wzh_item.en,
            cn: wzh_item.cn,
            author: wzh_item.author,
            sort: wzh_index + 1
          };
        })
      };
    }
    if (wzh_method === 'GET' && wzh_clean === '/daily/sentence') {
      var wzh_sentences = wzh_staticSentenceData();
      var wzh_now = new Date();
      var wzh_start = new Date(wzh_now.getFullYear(), 0, 0);
      var wzh_dayOfYear = Math.floor((wzh_now.getTime() - wzh_start.getTime()) / 86400000);
      var wzh_sentence = wzh_sentences[wzh_dayOfYear % wzh_sentences.length];
      return {
        id: wzh_dayOfYear % wzh_sentences.length + 1,
        en: wzh_sentence.en,
        cn: wzh_sentence.cn,
        author: wzh_sentence.author,
        date: wzh_today
      };
    }

    throw new Error('演示模式暂不支持该接口：' + wzh_method + ' ' + wzh_clean);
  }

  /**
   * 功能名称：wzh_staticRequest
   * 功能简介：模拟网络请求：延迟 120ms 后调用 wzh_staticRoute，
   *           成功返回 {code:0,msg:'ok',data}，失败抛出 Error，与真实请求层签名一致。
   */
  function wzh_staticRequest(wzh_path, wzh_options) {
    var wzh_opts = wzh_options || {};
    var wzh_method = String(wzh_opts.method || 'GET').toUpperCase();
    return new Promise(function (wzh_resolve, wzh_reject) {
      setTimeout(function () {
        try {
          var wzh_data = wzh_staticRoute(wzh_method, wzh_path, wzh_opts.body || {});
          console.log('[wzh_bb][静态演示] ' + wzh_method + ' ' + wzh_path, wzh_data);
          wzh_resolve({ code: 0, msg: 'ok', data: wzh_data });
        } catch (wzh_err) {
          console.warn('[wzh_bb][静态演示] ' + wzh_method + ' ' + wzh_path + ' 失败：' + wzh_err.message);
          wzh_reject(wzh_err);
        }
      }, 120);
    });
  }

  /**
   * 功能名称：wzh_staticTip
   * 功能简介：在静态演示环境插入一条可关闭的顶部提示，说明数据仅保存在本浏览器；
   *           点击右侧 × 后仅隐藏本页提示，不影响页面使用。
   */
  function wzh_staticTip() {
    if (!wzh_isStaticHost() || document.getElementById('wzh_static_tip')) return;
    if (!document.body) return;
    var wzh_el = document.createElement('div');
    wzh_el.id = 'wzh_static_tip';
    wzh_el.className = 'wzh_static_tip';
    wzh_el.innerHTML = '<span>静态演示模式 · 学习数据保存在本浏览器</span>' +
      '<button type="button" class="wzh_static_tip_close" aria-label="关闭提示">×</button>';
    wzh_el.querySelector('.wzh_static_tip_close').addEventListener('click', function () {
      wzh_el.remove();
    });
    document.body.appendChild(wzh_el);
  }

  wzh_staticTip();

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
    modal: wzh_modal,
    closeModal: wzh_closeModal,
    escape: wzh_escape,
    qs: wzh_qs,
    todayStr: wzh_todayStr,
    formatDate: wzh_formatDate,
    monthStr: wzh_monthStr,
    shiftMonth: wzh_shiftMonth,
    initial: wzh_initial,
    isStatic: wzh_isStaticHost
  };
})(window);
