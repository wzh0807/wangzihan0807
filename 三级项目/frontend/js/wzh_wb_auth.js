/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：登录 / 注册表单脚本
 * 功能简介：按页面存在的表单自动区分登录与注册；用正则校验用户名、密码与确认密码，
 *           调用 /api/wb/auth/* 接口，成功后保存 token 与用户并按 redirect 安全回跳。
 */
(function (wzh_doc, wzh_win) {
  'use strict';

  var wzh_USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;
  var wzh_PASSWORD_RE = /^\S{6,64}$/;

  /**
   * 功能名称：按 id 获取元素
   * 功能简介：统一封装 document.getElementById。
   */
  function wzh_by_id(wzh_id) {
    return wzh_doc.getElementById(wzh_id);
  }

  /**
   * 功能名称：显示字段错误
   * 功能简介：给输入框容器加错误边框，并把中文提示写入错误节点显示出来。
   */
  function wzh_set_error(wzh_box_id, wzh_error_id, wzh_message) {
    var wzh_box = wzh_by_id(wzh_box_id);
    var wzh_error = wzh_by_id(wzh_error_id);
    if (wzh_box) wzh_box.classList.add('wzh_input_error');
    if (wzh_error) {
      wzh_error.textContent = wzh_message;
      wzh_error.classList.add('wzh_show');
    }
  }

  /**
   * 功能名称：清除字段错误
   * 功能简介：移除输入框错误边框与错误文案，输入时调用。
   */
  function wzh_clear_error(wzh_box_id, wzh_error_id) {
    var wzh_box = wzh_by_id(wzh_box_id);
    var wzh_error = wzh_by_id(wzh_error_id);
    if (wzh_box) wzh_box.classList.remove('wzh_input_error');
    if (wzh_error) {
      wzh_error.textContent = '';
      wzh_error.classList.remove('wzh_show');
    }
  }

  /**
   * 功能名称：校验用户名
   * 功能简介：要求 3–20 位字母、数字或下划线；不合法返回中文提示，合法返回空字符串。
   */
  function wzh_check_username(wzh_value) {
    var wzh_text = String(wzh_value || '').trim();
    if (!wzh_text) return '请输入用户名';
    if (!wzh_USERNAME_RE.test(wzh_text)) return '用户名需为 3–20 位字母、数字或下划线';
    return '';
  }

  /**
   * 功能名称：校验密码
   * 功能简介：要求 6–20 位且不含空格；不合法返回中文提示，合法返回空字符串。
   */
  function wzh_check_password(wzh_value) {
    var wzh_text = String(wzh_value || '');
    if (!wzh_text) return '请输入密码';
    if (!wzh_PASSWORD_RE.test(wzh_text)) return '密码至少 6 位且不含空格';
    return '';
  }

  /**
   * 功能名称：同步登录/注册互跳链接
   * 功能简介：若地址栏带 redirect，则把它附加到“去注册/去登录”链接，保持回跳目标不丢失。
   */
  function wzh_sync_links() {
    var wzh_raw = wzh_wb_query('redirect');
    if (!wzh_raw) return;
    var wzh_target = wzh_wb_safe_redirect('profile.html');
    var wzh_suffix = '?redirect=' + encodeURIComponent(wzh_target);

    var wzh_register_link = wzh_by_id('wzh_login_register_link');
    if (wzh_register_link) wzh_register_link.href = 'register.html' + wzh_suffix;

    var wzh_login_link = wzh_by_id('wzh_register_login_link');
    if (wzh_login_link) wzh_login_link.href = 'login.html' + wzh_suffix;
  }

  /**
   * 功能名称：绑定密码显示切换
   * 功能简介：点击“显示/隐藏”按钮切换输入框 type，并同步按钮文字。
   */
  function wzh_bind_toggle(wzh_btn_id, wzh_input_id) {
    var wzh_btn = wzh_by_id(wzh_btn_id);
    var wzh_input = wzh_by_id(wzh_input_id);
    if (!wzh_btn || !wzh_input) return;
    wzh_btn.addEventListener('click', function () {
      var wzh_visible = wzh_input.type === 'text';
      wzh_input.type = wzh_visible ? 'password' : 'text';
      wzh_btn.textContent = wzh_visible ? '显示' : '隐藏';
    });
  }

  /**
   * 功能名称：绑定输入即清除错误
   * 功能简介：输入框有内容变化时移除该字段的红色错误提示，提升表单体验。
   */
  function wzh_bind_clear_on_input(wzh_input_id, wzh_box_id, wzh_error_id) {
    var wzh_input = wzh_by_id(wzh_input_id);
    if (!wzh_input) return;
    wzh_input.addEventListener('input', function () {
      wzh_clear_error(wzh_box_id, wzh_error_id);
    });
  }

  /* ---------- 登录 ---------- */

  /**
   * 功能名称：校验登录表单
   * 功能简介：依次校验用户名与密码，返回是否全部通过，并在失败字段上显示中文提示。
   */
  function wzh_validate_login() {
    var wzh_username = wzh_by_id('wzh_login_username');
    var wzh_password = wzh_by_id('wzh_login_password');
    var wzh_ok = true;

    var wzh_username_err = wzh_check_username(wzh_username ? wzh_username.value : '');
    if (wzh_username_err) {
      wzh_set_error('wzh_login_username_box', 'wzh_login_username_error', wzh_username_err);
      wzh_ok = false;
    }
    var wzh_password_err = wzh_check_password(wzh_password ? wzh_password.value : '');
    if (wzh_password_err) {
      wzh_set_error('wzh_login_password_box', 'wzh_login_password_error', wzh_password_err);
      wzh_ok = false;
    }
    return wzh_ok;
  }

  /**
   * 功能名称：提交登录
   * 功能简介：校验通过后调用 /api/wb/auth/login，保存 token 与 user，
   *           提示成功后按 redirect 回跳；失败用中文 toast 展示后端消息。
   */
  function wzh_submit_login(wzh_event) {
    wzh_event.preventDefault();
    var wzh_submit = wzh_by_id('wzh_login_submit');
    if (wzh_submit && wzh_submit.disabled) return;
    if (!wzh_validate_login()) {
      wzh_wb_toast('请先按提示修正表单', 'error');
      return;
    }

    var wzh_username = wzh_by_id('wzh_login_username');
    var wzh_password = wzh_by_id('wzh_login_password');
    wzh_wb_btn_loading(wzh_submit, true, '登录中');

    wzh_wb_post('/auth/login', {
      username: wzh_username.value.trim(),
      password: wzh_password.value
    }).then(function (wzh_data) {
      wzh_wb_btn_loading(wzh_submit, false, '登录');
      if (!wzh_wb_login_save(wzh_data)) throw new Error('登录响应缺少 token');
      var wzh_user = wzh_data.user || {};
      var wzh_is_admin = wzh_user.role === 'admin';

      // 管理员走独立后台：写入后台登录态，跳过前台 redirect，直接进入管理界面
      if (wzh_is_admin) {
        try {
          wzh_win.localStorage.setItem('wzh_admin_token', wzh_data.token);
          wzh_win.localStorage.setItem('wzh_admin_user', JSON.stringify(wzh_user));
        } catch (wzh_storeErr) {
          console.error('[wzh_wb_auth] 后台登录态写入失败', wzh_storeErr);
        }
        wzh_wb_toast('管理员登录成功，正在进入后台', 'success');
        wzh_win.setTimeout(function () {
          wzh_win.location.href = 'admin.html';
        }, 600);
        return;
      }

      wzh_wb_toast('登录成功，欢迎回来', 'success');
      var wzh_target = wzh_wb_safe_redirect('profile.html');
      // 普通账号登录时清掉可能残留的后台登录态，保证两种界面互不串用
      try {
        wzh_win.localStorage.removeItem('wzh_admin_token');
        wzh_win.localStorage.removeItem('wzh_admin_user');
      } catch (wzh_cleanErr) {
        console.error('[wzh_wb_auth] 清理后台登录态失败', wzh_cleanErr);
      }
      wzh_win.setTimeout(function () {
        wzh_win.location.href = wzh_target;
      }, 600);
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_auth] 登录失败', wzh_err);
      wzh_wb_btn_loading(wzh_submit, false, '登录');
      if (wzh_err.wzh_code === -1 || wzh_err.wzh_code === 401) {
        wzh_set_error('wzh_login_password_box', 'wzh_login_password_error', wzh_err.message || '用户名或密码错误');
      }
      wzh_wb_toast(wzh_err.message || '登录失败，请稍后重试', 'error');
    });
  }

  /* ---------- 注册 ---------- */

  /**
   * 功能名称：校验注册表单
   * 功能简介：校验用户名、可选昵称、密码与确认密码是否一致，返回是否全部通过。
   */
  function wzh_validate_register() {
    var wzh_username = wzh_by_id('wzh_register_username');
    var wzh_nickname = wzh_by_id('wzh_register_nickname');
    var wzh_password = wzh_by_id('wzh_register_password');
    var wzh_confirm = wzh_by_id('wzh_register_confirm');
    var wzh_ok = true;

    var wzh_username_err = wzh_check_username(wzh_username ? wzh_username.value : '');
    if (wzh_username_err) {
      wzh_set_error('wzh_register_username_box', 'wzh_register_username_error', wzh_username_err);
      wzh_ok = false;
    }

    var wzh_nick_value = wzh_nickname ? wzh_nickname.value.trim() : '';
    if (wzh_nick_value && (wzh_nick_value.length < 2 || wzh_nick_value.length > 16)) {
      wzh_set_error('wzh_register_nickname_box', 'wzh_register_nickname_error', '昵称需为 2–16 个字符');
      wzh_ok = false;
    }

    var wzh_password_err = wzh_check_password(wzh_password ? wzh_password.value : '');
    if (wzh_password_err) {
      wzh_set_error('wzh_register_password_box', 'wzh_register_password_error', wzh_password_err);
      wzh_ok = false;
    }

    var wzh_confirm_value = wzh_confirm ? wzh_confirm.value : '';
    if (!wzh_confirm_value) {
      wzh_set_error('wzh_register_confirm_box', 'wzh_register_confirm_error', '请再次输入密码');
      wzh_ok = false;
    } else if (wzh_password && wzh_confirm_value !== wzh_password.value) {
      wzh_set_error('wzh_register_confirm_box', 'wzh_register_confirm_error', '两次输入的密码不一致');
      wzh_ok = false;
    }

    return wzh_ok;
  }

  /**
   * 功能名称：提交注册
   * 功能简介：校验通过后调用 /api/wb/auth/register，成功即保存登录状态并回跳；
   *           用户名重复等错误会定位到对应字段并 toast 提示。
   */
  function wzh_submit_register(wzh_event) {
    wzh_event.preventDefault();
    var wzh_submit = wzh_by_id('wzh_register_submit');
    if (wzh_submit && wzh_submit.disabled) return;
    if (!wzh_validate_register()) {
      wzh_wb_toast('请先按提示修正表单', 'error');
      return;
    }

    var wzh_username = wzh_by_id('wzh_register_username');
    var wzh_nickname = wzh_by_id('wzh_register_nickname');
    var wzh_password = wzh_by_id('wzh_register_password');
    wzh_wb_btn_loading(wzh_submit, true, '注册中');

    wzh_wb_post('/auth/register', {
      username: wzh_username.value.trim(),
      password: wzh_password.value,
      nickname: wzh_nickname.value.trim()
    }).then(function (wzh_data) {
      wzh_wb_btn_loading(wzh_submit, false, '注册并登录');
      if (!wzh_wb_login_save(wzh_data)) throw new Error('注册响应缺少 token');
      wzh_wb_toast('注册成功，已自动登录', 'success');
      var wzh_target = wzh_wb_safe_redirect('profile.html');
      wzh_win.setTimeout(function () {
        wzh_win.location.href = wzh_target;
      }, 700);
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_auth] 注册失败', wzh_err);
      wzh_wb_btn_loading(wzh_submit, false, '注册并登录');
      var wzh_message = wzh_err.message || '注册失败，请稍后重试';
      if (wzh_message.indexOf('用户名') > -1 || wzh_message.indexOf('已存在') > -1) {
        wzh_set_error('wzh_register_username_box', 'wzh_register_username_error', wzh_message);
      }
      wzh_wb_toast(wzh_message, 'error');
    });
  }

  /* ---------- 初始化 ---------- */

  /**
   * 功能名称：登录注册页初始化
   * 功能简介：根据页面存在的表单绑定登录或注册逻辑，并统一绑定密码显示切换与 error 清除。
   */
  function wzh_init() {
    wzh_wb_render_nav('');
    wzh_sync_links();

    // 后台令牌过期时会跳回统一登录页并带 expired=1，这里给出中文提示
    if (wzh_win.location.search.indexOf('expired=1') !== -1) {
      wzh_wb_toast('登录状态已失效，请重新登录', 'info');
    }

    var wzh_login_form = wzh_by_id('wzh_login_form');
    var wzh_register_form = wzh_by_id('wzh_register_form');

    if (wzh_login_form) {
      wzh_bind_toggle('wzh_login_pwd_toggle', 'wzh_login_password');
      wzh_bind_clear_on_input('wzh_login_username', 'wzh_login_username_box', 'wzh_login_username_error');
      wzh_bind_clear_on_input('wzh_login_password', 'wzh_login_password_box', 'wzh_login_password_error');
      wzh_login_form.addEventListener('submit', wzh_submit_login);
    }

    if (wzh_register_form) {
      wzh_bind_toggle('wzh_register_pwd_toggle', 'wzh_register_password');
      wzh_bind_toggle('wzh_register_confirm_toggle', 'wzh_register_confirm');
      wzh_bind_clear_on_input('wzh_register_username', 'wzh_register_username_box', 'wzh_register_username_error');
      wzh_bind_clear_on_input('wzh_register_nickname', 'wzh_register_nickname_box', 'wzh_register_nickname_error');
      wzh_bind_clear_on_input('wzh_register_password', 'wzh_register_password_box', 'wzh_register_password_error');
      wzh_bind_clear_on_input('wzh_register_confirm', 'wzh_register_confirm_box', 'wzh_register_confirm_error');
      wzh_register_form.addEventListener('submit', wzh_submit_register);
    }
  }

  if (wzh_doc.readyState === 'loading') {
    wzh_doc.addEventListener('DOMContentLoaded', wzh_init);
  } else {
    wzh_init();
  }
})(document, window);
