/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：媒体全屏查看器
 * 功能简介：点击带 data-wzh-media 的视频或图片缩略图时，平滑展开全屏沉浸层：
 *           视频自动静音播放（可用控件开声音），图片按屏幕等比完整展示；
 *           支持右上角关闭按钮、点击背景、Esc 键退出，退出后暂停并释放视频。
 */

(function (wzh_doc, wzh_win) {
  'use strict';

  var wzh_view = null;
  var wzh_stage = null;
  var wzh_title = null;
  var wzh_video = null;
  var wzh_opened = false;

  /**
   * 功能名称：创建查看器骨架
   * 功能简介：首次使用时把全屏遮罩、内容舞台、标题与关闭按钮插入 body，
   *           避免每个页面重复写结构。
   */
  function wzh_build() {
    if (wzh_view) return;
    wzh_view = wzh_doc.createElement('div');
    wzh_view.className = 'wzh_media_view';
    wzh_view.setAttribute('role', 'dialog');
    wzh_view.setAttribute('aria-modal', 'true');
    wzh_view.setAttribute('aria-hidden', 'true');
    wzh_view.innerHTML =
      '<div class="wzh_media_bar">' +
      '<span class="wzh_media_title" id="wzh_media_title"></span>' +
      '<button class="wzh_media_close" type="button" aria-label="关闭">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>' +
      '</button>' +
      '</div>' +
      '<div class="wzh_media_stage" id="wzh_media_stage"></div>';
    wzh_doc.body.appendChild(wzh_view);
    wzh_stage = wzh_view.querySelector('.wzh_media_stage');
    wzh_title = wzh_view.querySelector('.wzh_media_title');

    wzh_view.addEventListener('click', function (wzh_event) {
      // 点击背景或关闭按钮关闭；点击媒体本身不关闭
      if (wzh_event.target === wzh_view || wzh_event.target.closest('.wzh_media_close')) {
        wzh_close();
      }
    });
  }

  /**
   * 功能名称：打开媒体
   * 功能简介：按类型渲染视频或图片，添加展开类触发过渡，并锁定页面滚动；
   *           视频设置 autoplay + muted 后立即 play()，失败时保留控件供手动播放。
   */
  function wzh_open(wzh_type, wzh_src, wzh_poster, wzh_name) {
    if (!wzh_src) return;
    wzh_build();
    wzh_stage.innerHTML = '';
    wzh_video = null;
    wzh_title.textContent = wzh_name || '';

    if (wzh_type === 'video') {
      var wzh_el = wzh_doc.createElement('video');
      wzh_el.className = 'wzh_media_video';
      wzh_el.src = wzh_src;
      if (wzh_poster) wzh_el.poster = wzh_poster;
      wzh_el.controls = true;
      wzh_el.autoplay = true;
      wzh_el.playsInline = true;
      wzh_el.muted = true;
      wzh_el.loop = false;
      wzh_stage.appendChild(wzh_el);
      wzh_video = wzh_el;
      var wzh_play = wzh_el.play();
      if (wzh_play && typeof wzh_play.catch === 'function') {
        wzh_play.catch(function () {
          // 浏览器拦截自动播放时保留控件，用户点一下即可播放
        });
      }
    } else {
      var wzh_img = wzh_doc.createElement('img');
      wzh_img.className = 'wzh_media_image';
      wzh_img.src = wzh_src;
      wzh_img.alt = wzh_name || '';
      wzh_stage.appendChild(wzh_img);
    }

    wzh_view.setAttribute('aria-hidden', 'false');
    wzh_doc.body.classList.add('wzh_media_lock');
    wzh_opened = true;
    // 下一帧再加展开类，保证过渡从当前状态开始
    wzh_win.requestAnimationFrame(function () {
      wzh_view.classList.add('wzh_media_open');
    });
  }

  /**
   * 功能名称：关闭媒体
   * 功能简介：移除展开类触发淡出与缩放过渡，暂停并清空视频，解锁页面滚动；
   *           延迟清空舞台，避免关闭动画期间内容突然消失。
   */
  function wzh_close() {
    if (!wzh_opened || !wzh_view) return;
    wzh_opened = false;
    wzh_view.classList.remove('wzh_media_open');
    wzh_view.setAttribute('aria-hidden', 'true');
    wzh_doc.body.classList.remove('wzh_media_lock');
    if (wzh_video) {
      try {
        wzh_video.pause();
      } catch (wzh_err) {
        console.warn('[wzh_media_viewer] 暂停视频失败', wzh_err);
      }
      wzh_video = null;
    }
    wzh_win.setTimeout(function () {
      if (!wzh_opened && wzh_stage) wzh_stage.innerHTML = '';
    }, 300);
  }

  // 事件委托：缩略图可能随时渲染，无需逐页绑定
  wzh_doc.addEventListener('click', function (wzh_event) {
    var wzh_trigger = wzh_event.target && wzh_event.target.closest
      ? wzh_event.target.closest('[data-wzh-media]') : null;
    if (!wzh_trigger) return;
    wzh_event.preventDefault();
    wzh_event.stopPropagation();

    var wzh_type = wzh_trigger.getAttribute('data-wzh-media') || 'image';
    var wzh_src = wzh_trigger.getAttribute('data-wzh-src');
    var wzh_poster = wzh_trigger.getAttribute('data-wzh-poster') || '';
    var wzh_name = wzh_trigger.getAttribute('data-wzh-title') || '';

    // 未显式写 src 时，从内部的 img / video 推断
    if (!wzh_src) {
      var wzh_inner = wzh_trigger.querySelector('img, video');
      if (wzh_inner) {
        wzh_src = wzh_inner.getAttribute('src');
        if (!wzh_src && wzh_inner.tagName === 'VIDEO' && wzh_inner.querySelector('source')) {
          wzh_src = wzh_inner.querySelector('source').getAttribute('src');
        }
        if (!wzh_poster && wzh_inner.getAttribute('poster')) wzh_poster = wzh_inner.getAttribute('poster');
      }
    }
    wzh_open(wzh_type, wzh_src, wzh_poster, wzh_name);
  });

  // Esc 关闭
  wzh_doc.addEventListener('keydown', function (wzh_event) {
    if (wzh_event.key === 'Escape' && wzh_opened) wzh_close();
  });
})(document, window);
