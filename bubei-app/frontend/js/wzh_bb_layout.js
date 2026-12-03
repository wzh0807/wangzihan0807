/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_bb_layout 底部导航
 * 功能简介：为所有带 data-tab 的页面注入固定底部 Tab（今日/词书/测试/我的），
 *           根据 body 的 data-tab 值高亮当前页；data-tab="none" 的沉浸页不渲染。
 */
(function (wzh_global) {
  'use strict';

  // 四个主 Tab 的键、文字、链接与内联 SVG 图标路径
  var wzh_tabs = [
    {
      key: 'home',
      label: '今日',
      href: 'index.html',
      icon: '<path d="M4 11.2 12 4.5l8 6.7V20a1 1 0 0 1-1 1h-4.5v-6.2h-5V21H5a1 1 0 0 1-1-1z"/>'
    },
    {
      key: 'books',
      label: '词书',
      href: 'books.html',
      icon: '<path d="M12 6.2C10.2 4.9 7.8 4.2 4.6 4.2v13.1c3.2 0 5.6.7 7.4 2 1.8-1.3 4.2-2 7.4-2V4.2c-3.2 0-5.6.7-7.4 2z"/><path d="M12 6.2v13.1"/>'
    },
    {
      key: 'quiz',
      label: '测试',
      href: 'quiz.html',
      icon: '<path d="M9.5 9a2.6 2.6 0 1 1 3.8 2.3c-.9.5-1.3 1-1.3 2.1v.4"/><path d="M12 17.4h.01"/><circle cx="12" cy="12" r="8.6"/>'
    },
    {
      key: 'me',
      label: '我的',
      href: 'me.html',
      icon: '<circle cx="12" cy="8.2" r="3.6"/><path d="M5 20.2c.7-3.6 3.5-5.6 7-5.6s6.3 2 7 5.6"/>'
    }
  ];

  // 文件名到 Tab 键的映射：错题本归入测试，词书详情归入词书
  var wzh_fileMap = {
    'index.html': 'home',
    'books.html': 'books',
    'book.html': 'books',
    'quiz.html': 'quiz',
    'wrong.html': 'quiz',
    'me.html': 'me'
  };

  /**
   * 功能名称：wzh_guessTab
   * 功能简介：按当前文件名推断所属 Tab 键；无法识别时返回 home。
   */
  function wzh_guessTab() {
    var wzh_file = wzh_global.location.pathname.split('/').pop() || 'index.html';
    return wzh_fileMap[wzh_file] || 'home';
  }

  /**
   * 功能名称：wzh_tabIcon
   * 功能简介：把图标路径包成 24×24 的描边 SVG，返回字符串，供拼接 innerHTML。
   */
  function wzh_tabIcon(wzh_paths) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + wzh_paths + '</svg>';
  }

  /**
   * 功能名称：wzh_mountTabbar
   * 功能简介：读取 body[data-tab] 决定是否渲染；生成底部导航 DOM 并插入 body 末尾，
   *           已存在时直接跳过；data-tab 缺省时按文件名推断高亮项。
   */
  function wzh_mountTabbar() {
    var wzh_body = document.body;
    if (!wzh_body) {
      return;
    }
    var wzh_page = wzh_body.getAttribute('data-tab');
    if (wzh_page === 'none' || document.querySelector('.wzh_tabbar')) {
      return;
    }
    var wzh_active = wzh_page || wzh_guessTab();

    var wzh_html = '<nav class="wzh_tabbar" aria-label="主导航">';
    wzh_tabs.forEach(function (wzh_tab) {
      var wzh_isActive = wzh_tab.key === wzh_active;
      wzh_html += '<a class="wzh_tab' + (wzh_isActive ? ' wzh_is_active' : '') + '" href="' + wzh_tab.href + '"' +
        (wzh_isActive ? ' aria-current="page"' : '') + '>' +
        wzh_tabIcon(wzh_tab.icon) + '<span>' + wzh_tab.label + '</span></a>';
    });
    wzh_html += '</nav>';

    var wzh_wrap = document.createElement('div');
    wzh_wrap.innerHTML = wzh_html;
    wzh_body.appendChild(wzh_wrap.firstChild);
  }

  // 脚本位于 body 末尾，若 DOM 已就绪立即挂载，否则等 DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wzh_mountTabbar);
  } else {
    wzh_mountTabbar();
  }

  wzh_global.WZH_BB_LAYOUT = { mount: wzh_mountTabbar };
})(window);
