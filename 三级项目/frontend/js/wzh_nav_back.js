/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：通用返回导航
 * 功能简介：为所有二级/详情页的左上角返回按钮统一行为与样式：
 *           1) 有同源上一页时执行 history.back()，返回上一级页面；
 *           2) 直接打开页面（无来源）时按按钮自身 href 回到约定的上级页面；
 *           3) 用事件委托绑定，学习页等动态渲染出来的返回按钮同样生效。
 */

(function (wzh_doc, wzh_win) {
  'use strict';

  // 覆盖新老两套页面的返回按钮：data-wzh-back 优先级最高
  var wzh_nav_selector = [
    '[data-wzh-back]',
    '.wzh_flat_bar_btn[aria-label^="返回"]',
    '.wzh_head_btn[aria-label^="返回"]',
    '.wzh_book_iconbtn[aria-label^="返回"]',
    '.wzh_promo_back',
    '.wzh_cet_back',
    '.wzh_wb_back',
    '.wzh_today_back',
    '.wzh_st_back'
  ].join(',');

  /**
   * 功能名称：是否有同源上一页
   * 功能简介：document.referrer 与当前页面同源且历史记录多于 1 条时返回 true，
   *           用于区分「从上一页进入」与「直接打开链接」。
   */
  function wzh_has_history() {
    if (!wzh_win.history || wzh_win.history.length < 2) return false;
    if (!wzh_doc.referrer) return false;
    try {
      return new URL(wzh_doc.referrer).origin === wzh_win.location.origin;
    } catch (wzh_err) {
      return false;
    }
  }

  // 事件委托：动态插入的返回按钮也无需重新绑定
  wzh_doc.addEventListener('click', function (wzh_event) {
    var wzh_target = wzh_event.target;
    var wzh_btn = wzh_target && wzh_target.closest ? wzh_target.closest(wzh_nav_selector) : null;
    if (!wzh_btn) return;

    var wzh_fallback = wzh_btn.getAttribute('data-wzh-back') || wzh_btn.getAttribute('href') || 'index.html';
    if (wzh_has_history()) {
      wzh_event.preventDefault();
      wzh_win.history.back();
      return;
    }
    // 直接打开时：href 为空或 # 的按钮按 fallback 回上级
    var wzh_href = wzh_btn.getAttribute('href');
    if (!wzh_href || wzh_href === '#') {
      wzh_event.preventDefault();
      wzh_win.location.href = wzh_fallback;
    }
  });
})(document, window);
