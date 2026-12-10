/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：个人中心脚本
 * 功能简介：未登录立即跳转登录页；校验 /api/wb/auth/me 并展示昵称、角色与学习统计，
 *           分页加载收藏列表、支持取消收藏与退出登录。
 */
(function (wzh_doc, wzh_win) {
  'use strict';

  var wzh_state = {
    wzh_page: 1,
    wzh_size: 6,
    wzh_total: 0,
    wzh_loading: false
  };

  /**
   * 功能名称：按 id 获取元素
   * 功能简介：统一封装 document.getElementById。
   */
  function wzh_by_id(wzh_id) {
    return wzh_doc.getElementById(wzh_id);
  }

  /* ---------- 用户信息 ---------- */

  /**
   * 功能名称：渲染用户资料
   * 功能简介：把昵称、用户名、角色写入个人中心头部，并用昵称首字生成头像文字。
   */
  function wzh_render_user(wzh_user) {
    if (!wzh_user) return;
    var wzh_name = wzh_user.nickname || wzh_user.username || '同学';
    var wzh_initial = String(wzh_name).trim().charAt(0).toUpperCase() || 'W';
    var wzh_role = wzh_user.role === 'admin' ? '管理员' : '普通用户';

    var wzh_avatar = wzh_by_id('wzh_profile_avatar');
    var wzh_name_el = wzh_by_id('wzh_profile_name');
    var wzh_username_el = wzh_by_id('wzh_profile_username');
    var wzh_role_el = wzh_by_id('wzh_profile_role');

    if (wzh_avatar) wzh_avatar.textContent = wzh_initial;
    if (wzh_name_el) wzh_name_el.textContent = wzh_name;
    if (wzh_username_el) wzh_username_el.textContent = '@' + (wzh_user.username || 'unknown');
    if (wzh_role_el) {
      wzh_role_el.textContent = wzh_role;
      wzh_role_el.classList.toggle('wzh_role_admin', wzh_user.role === 'admin');
    }

    // 管理员才显示「后台管理」入口；有后台 token 时直接进后台，否则先去后台登录
    var wzh_admin_entry = wzh_by_id('wzh_profile_admin');
    if (wzh_admin_entry) {
      if (wzh_user.role === 'admin') {
        var wzh_has_admin_token = false;
        try {
          wzh_has_admin_token = !!localStorage.getItem('wzh_admin_token');
        } catch (wzh_err) {
          wzh_has_admin_token = false;
        }
        wzh_admin_entry.setAttribute('href', wzh_has_admin_token ? 'admin.html' : 'admin-login.html');
        wzh_admin_entry.classList.remove('wzh_hidden');
      } else {
        wzh_admin_entry.classList.add('wzh_hidden');
      }
    }
  }

  /**
   * 功能名称：校验登录并读取用户资料
   * 功能简介：调用 /api/wb/auth/me 刷新用户信息；token 失效时清除本地状态并回登录页，
   *           网络错误时仅提示，不误删登录状态。
   */
  function wzh_load_me() {
    wzh_wb_get('/auth/me').then(function (wzh_user) {
      if (wzh_user) {
        wzh_wb_user_set(wzh_user);
        wzh_render_user(wzh_user);
      }
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_profile] 用户信息校验失败', wzh_err);
      var wzh_msg = wzh_err.message || '';
      if (wzh_err.wzh_code === 401 || /登录|token|未授权/i.test(wzh_msg)) {
        wzh_wb_login_clear();
        wzh_wb_toast('登录状态已失效，请重新登录', 'error');
        wzh_win.setTimeout(function () {
          wzh_wb_go_login();
        }, 700);
        return;
      }
      wzh_wb_toast('用户信息读取失败：' + wzh_msg, 'error');
    });
  }

  /* ---------- 学习统计 ---------- */

  /**
   * 功能名称：渲染学习统计
   * 功能简介：请求 /api/wb/stats，用数字滚动展示词库单词、词书与注册用户总数。
   */
  function wzh_load_stats() {
    wzh_wb_get('/stats').then(function (wzh_data) {
      var wzh_safe = wzh_data || {};
      wzh_wb_count_up(wzh_by_id('wzh_profile_word_count'), wzh_safe.wordCount || 0);
      wzh_wb_count_up(wzh_by_id('wzh_profile_book_count'), wzh_safe.bookCount || 0);
      wzh_wb_count_up(wzh_by_id('wzh_profile_user_count'), wzh_safe.userCount || 0);
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_profile] 统计加载失败', wzh_err);
    });
  }

  /* ---------- 收藏列表 ---------- */

  /**
   * 功能名称：加载收藏列表
   * 功能简介：按 page、size 请求 /api/wb/favorites，渲染收藏卡片与分页；
   *           失败显示中文错误与重试按钮。
   */
  function wzh_load_favorites() {
    if (wzh_state.wzh_loading) return;
    wzh_state.wzh_loading = true;

    var wzh_list_el = wzh_by_id('wzh_fav_list');
    var wzh_pager = wzh_by_id('wzh_fav_pager');
    var wzh_total_el = wzh_by_id('wzh_fav_total');
    if (wzh_list_el) wzh_list_el.innerHTML = wzh_wb_skeleton_html(2);
    if (wzh_pager) wzh_pager.classList.add('wzh_hidden');

    wzh_wb_get('/favorites', {
      page: wzh_state.wzh_page,
      size: wzh_state.wzh_size
    }).then(function (wzh_data) {
      wzh_state.wzh_loading = false;
      var wzh_safe = wzh_data || {};
      wzh_state.wzh_total = Number(wzh_safe.total) || 0;
      wzh_state.wzh_page = Number(wzh_safe.page) || wzh_state.wzh_page;
      wzh_state.wzh_size = Number(wzh_safe.size) || wzh_state.wzh_size;

      if (wzh_total_el) wzh_total_el.textContent = '共 ' + wzh_state.wzh_total + ' 个';
      wzh_wb_count_up(wzh_by_id('wzh_profile_fav_count'), wzh_state.wzh_total);
      wzh_render_favorites(wzh_safe.list || []);
    }).catch(function (wzh_err) {
      wzh_state.wzh_loading = false;
      console.error('[wzh_wb_profile] 收藏加载失败', wzh_err);
      if (wzh_list_el) {
        wzh_list_el.innerHTML = wzh_wb_state_html('error', '收藏加载失败', wzh_err.message || '请稍后重试。', true);
      }
      if (wzh_total_el) wzh_total_el.textContent = '加载失败';
      if (wzh_pager) wzh_pager.classList.add('wzh_hidden');
    });
  }

  /**
   * 功能名称：渲染收藏卡片
   * 功能简介：输出单词、音标、释义、收藏时间与取消收藏按钮；空列表时提示去词书收藏。
   */
  function wzh_render_favorites(wzh_list) {
    var wzh_list_el = wzh_by_id('wzh_fav_list');
    var wzh_pager = wzh_by_id('wzh_fav_pager');
    if (!wzh_list_el) return;

    if (!wzh_list.length) {
      wzh_list_el.innerHTML = wzh_wb_state_html('empty', '还没有收藏单词', '进入单词详情点击“收藏”，喜欢的词就会出现在这里。') +
        '<a class="wzh_btn wzh_btn_soft wzh_btn_sm" href="list.html" style="margin:2px auto 0">去逛词书</a>';
      if (wzh_pager) wzh_pager.classList.add('wzh_hidden');
      return;
    }

    var wzh_html = '';
    wzh_list.forEach(function (wzh_item) {
      var wzh_phonetic = wzh_item.phonetic_us || wzh_item.phonetic_uk || '';
      wzh_html += '<div class="wzh_fav_item">' +
        '<a class="wzh_fav_main" href="detail.html?id=' + encodeURIComponent(wzh_item.id || wzh_item.word_id || '') + '">' +
        '<div class="wzh_fav_word">' + wzh_wb_escape(wzh_item.word || '—') +
        (wzh_phonetic ? '<span class="wzh_word_phonetic"> ' + wzh_wb_escape(wzh_phonetic) + '</span>' : '') +
        '</div>' +
        '<div class="wzh_fav_meaning">' + wzh_wb_escape(wzh_item.meaning_short || wzh_item.meaning || '暂无释义') + '</div>' +
        '<div class="wzh_fav_time">收藏于 ' + wzh_wb_escape(wzh_item.created_at || '未知时间') + '</div>' +
        '</a>' +
        '<button class="wzh_fav_remove" type="button" data-wzh-remove="' +
        wzh_wb_escape(wzh_item.id || wzh_item.word_id || '') + '" aria-label="取消收藏">' +
        '<img class="wzh_icon" src="images/icons/wb-star.svg" alt=""></button>' +
        '</div>';
    });
    wzh_list_el.innerHTML = wzh_html;

    if (wzh_pager) {
      var wzh_pages = Math.max(1, Math.ceil(wzh_state.wzh_total / wzh_state.wzh_size));
      var wzh_prev = wzh_by_id('wzh_fav_prev');
      var wzh_next = wzh_by_id('wzh_fav_next');
      var wzh_info = wzh_by_id('wzh_fav_pager_info');
      if (wzh_pages <= 1) {
        wzh_pager.classList.add('wzh_hidden');
      } else {
        wzh_pager.classList.remove('wzh_hidden');
        if (wzh_prev) wzh_prev.disabled = wzh_state.wzh_page <= 1;
        if (wzh_next) wzh_next.disabled = wzh_state.wzh_page >= wzh_pages;
        if (wzh_info) wzh_info.innerHTML = '第 <b>' + wzh_state.wzh_page + '</b> / ' + wzh_pages + ' 页';
      }
    }
  }

  /**
   * 功能名称：收藏翻页
   * 功能简介：页码在合法范围时更新并重新加载收藏，然后滚动到收藏区域顶部。
   */
  function wzh_change_page(wzh_delta) {
    var wzh_pages = Math.max(1, Math.ceil(wzh_state.wzh_total / wzh_state.wzh_size));
    var wzh_next = wzh_state.wzh_page + wzh_delta;
    if (wzh_next < 1 || wzh_next > wzh_pages) return;
    wzh_state.wzh_page = wzh_next;
    wzh_load_favorites();
    wzh_win.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * 功能名称：取消收藏
   * 功能简介：对指定 word_id 调用 /api/wb/favorites/toggle，成功后刷新收藏列表并提示。
   */
  function wzh_remove_favorite(wzh_word_id, wzh_btn) {
    if (!wzh_word_id) return;
    if (wzh_btn) wzh_btn.disabled = true;

    wzh_wb_post('/favorites/toggle', { word_id: wzh_word_id }).then(function (wzh_data) {
      console.log('[wzh_wb_profile] 取消收藏结果', wzh_data);
      wzh_wb_toast('已取消收藏', 'success');
      if (wzh_state.wzh_total > 1 && wzh_state.wzh_page > 1) {
        var wzh_pages = Math.ceil((wzh_state.wzh_total - 1) / wzh_state.wzh_size);
        if (wzh_state.wzh_page > wzh_pages) wzh_state.wzh_page = Math.max(1, wzh_pages);
      }
      wzh_load_favorites();
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_profile] 取消收藏失败', wzh_err);
      if (wzh_btn) wzh_btn.disabled = false;
      if (wzh_err.wzh_code === 401) {
        wzh_wb_login_clear();
        wzh_wb_toast('登录已失效，请重新登录', 'error');
        wzh_wb_go_login();
        return;
      }
      wzh_wb_toast(wzh_err.message || '取消收藏失败，请稍后重试', 'error');
    });
  }

  /* ---------- 退出登录 ---------- */

  /**
   * 功能名称：退出登录
   * 功能简介：请求 /api/wb/auth/logout 删除服务端 token（失败也继续），
   *           清空本地登录状态后跳转登录页。
   */
  function wzh_logout() {
    var wzh_btn = wzh_by_id('wzh_profile_logout');
    if (wzh_btn) wzh_btn.disabled = true;

    wzh_wb_post('/auth/logout', {}).catch(function (wzh_err) {
      console.error('[wzh_wb_profile] 退出接口失败，仍继续清理本地状态', wzh_err);
    }).then(function () {
      wzh_wb_login_clear();
      wzh_wb_toast('已退出登录', 'success');
      wzh_win.setTimeout(function () {
        wzh_win.location.href = 'login.html';
      }, 600);
    });
  }

  /* ---------- 初始化 ---------- */

  /**
   * 功能名称：个人中心初始化
   * 功能简介：先做登录守卫（未登录跳 login 并带 redirect），再渲染缓存用户、
   *           绑定退出/收藏/分页事件并加载用户资料、统计与收藏。
   */
  function wzh_init() {
    if (!wzh_wb_require_login()) return;

    wzh_wb_render_nav('profile');
    wzh_render_user(wzh_wb_user_get());

    var wzh_logout_btn = wzh_by_id('wzh_profile_logout');
    if (wzh_logout_btn) wzh_logout_btn.addEventListener('click', wzh_logout);

    var wzh_prev = wzh_by_id('wzh_fav_prev');
    var wzh_next = wzh_by_id('wzh_fav_next');
    if (wzh_prev) wzh_prev.addEventListener('click', function () { wzh_change_page(-1); });
    if (wzh_next) wzh_next.addEventListener('click', function () { wzh_change_page(1); });

    var wzh_list_el = wzh_by_id('wzh_fav_list');
    if (wzh_list_el) {
      wzh_list_el.addEventListener('click', function (wzh_event) {
        var wzh_target = wzh_event.target;
        while (wzh_target && wzh_target !== wzh_list_el) {
          if (wzh_target.getAttribute && wzh_target.getAttribute('data-wzh-remove')) {
            wzh_remove_favorite(wzh_target.getAttribute('data-wzh-remove'), wzh_target);
            return;
          }
          if (wzh_target.getAttribute && wzh_target.getAttribute('data-wzh-retry')) {
            wzh_load_favorites();
            return;
          }
          wzh_target = wzh_target.parentNode;
        }
      });
    }

    wzh_load_me();
    wzh_load_stats();
    wzh_load_favorites();
  }

  if (wzh_doc.readyState === 'loading') {
    wzh_doc.addEventListener('DOMContentLoaded', wzh_init);
  } else {
    wzh_init();
  }
})(document, window);
