/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：打卡日历脚本
 * 功能简介：按月渲染学习打卡日历，标出有学习记录的日期与当天学习量，
 *           支持切换到上一个月或下一个月，并显示当月打卡天数与总学习量。
 */
(function (wzh_doc, wzh_win) {
  'use strict';

  var wzh_cal_offset = 0;

  /**
   * 功能名称：补零
   * 功能简介：小于 10 的数字前补 0，用于生成 YYYY-MM-DD。
   */
  function wzh_cal_pad(wzh_num) {
    return wzh_num < 10 ? '0' + wzh_num : String(wzh_num);
  }

  /**
   * 功能名称：日期键
   * 功能简介：把年月日转成本地 YYYY-MM-DD 字符串。
   */
  function wzh_cal_key(wzh_year, wzh_month, wzh_day) {
    return wzh_year + '-' + wzh_cal_pad(wzh_month) + '-' + wzh_cal_pad(wzh_day);
  }

  /**
   * 功能名称：渲染日历
   * 功能简介：按当前偏移量计算月份，绘制星期表头与日期格；
   *           有学习记录的日期高亮并显示当天词数，今天加描边。
   */
  function wzh_cal_render() {
    var wzh_root = wzh_doc.getElementById('wzh_st_root');
    if (!wzh_root) return;

    var wzh_days = wzh_win.wzh_st_days_get();
    var wzh_now = new Date();
    var wzh_view = new Date(wzh_now.getFullYear(), wzh_now.getMonth() + wzh_cal_offset, 1);
    var wzh_year = wzh_view.getFullYear();
    var wzh_month = wzh_view.getMonth() + 1;
    var wzh_firstWeek = wzh_view.getDay();
    var wzh_daysInMonth = new Date(wzh_year, wzh_month, 0).getDate();
    var wzh_todayKey = wzh_cal_key(wzh_now.getFullYear(), wzh_now.getMonth() + 1, wzh_now.getDate());

    var wzh_cells = '';
    for (var wzh_i = 0; wzh_i < wzh_firstWeek; wzh_i++) {
      wzh_cells += '<span class="wzh_st_cal_day wzh_st_cal_day_empty"></span>';
    }
    var wzh_monthCount = 0;
    for (var wzh_d = 1; wzh_d <= wzh_daysInMonth; wzh_d++) {
      var wzh_key = wzh_cal_key(wzh_year, wzh_month, wzh_d);
      var wzh_day = wzh_days[wzh_key] || {};
      var wzh_count = (Number(wzh_day.new) || 0) + (Number(wzh_day.review) || 0);
      if (wzh_count > 0) wzh_monthCount += 1;
      var wzh_cls = 'wzh_st_cal_day' +
        (wzh_count > 0 ? ' wzh_st_cal_day_done' : '') +
        (wzh_key === wzh_todayKey ? ' wzh_st_cal_day_today' : '');
      wzh_cells += '<span class="' + wzh_cls + '" title="' + wzh_key + '">' + wzh_d +
        (wzh_count > 0 ? '<small>' + wzh_count + '</small>' : '') + '</span>';
    }

    wzh_root.innerHTML =
      '<div class="wzh_st_topbar">' +
      '<div class="wzh_st_nav">' +
      '<a class="wzh_st_close wzh_st_back" href="profile.html" data-wzh-back="profile.html" aria-label="返回上一页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7"/></svg></a>' +
      '<a class="wzh_st_close wzh_st_home" href="index.html" aria-label="返回首页">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.5V20h11V9.5"/></svg></a>' +
      '</div>' +
      '<div class="wzh_st_topbar_title">打卡日历</div>' +
      '</div>' +
      '<section class="wzh_st_panel" style="margin-top:16px">' +
      '<div class="wzh_st_cal_head">' +
      '<span class="wzh_st_cal_month">' + wzh_year + ' 年 ' + wzh_month + ' 月</span>' +
      '<span class="wzh_st_cal_nav">' +
      '<button type="button" id="wzh_cal_prev" aria-label="上一个月">‹</button>' +
      '<button type="button" id="wzh_cal_next" aria-label="下一个月">›</button>' +
      '</span></div>' +
      '<div class="wzh_st_cal_week"><span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span></div>' +
      '<div class="wzh_st_cal_grid">' + wzh_cells + '</div>' +
      '</section>' +
      '<section class="wzh_st_panel">' +
      '<div class="wzh_st_panel_title">本月概览</div>' +
      '<div class="wzh_st_summary">' +
      '<div><b>' + wzh_monthCount + '</b><span>打卡天数</span></div>' +
      '<div><b>' + wzh_win.wzh_st_streak() + '</b><span>当前连续（天）</span></div>' +
      '<div><b>' + Object.keys(wzh_win.wzh_st_records_get()).length + '</b><span>累计学词</span></div>' +
      '</div>' +
      '<a class="wzh_btn wzh_btn_primary wzh_btn_block" href="study.html" style="margin-top:16px">开始今天的学习</a>' +
      '</section>';

    wzh_doc.getElementById('wzh_cal_prev').addEventListener('click', function () {
      wzh_cal_offset -= 1;
      wzh_cal_render();
    });
    wzh_doc.getElementById('wzh_cal_next').addEventListener('click', function () {
      // 不允许查看未来月份
      if (wzh_cal_offset >= 0) return;
      wzh_cal_offset += 1;
      wzh_cal_render();
    });

    // 今天之后不再允许前进，按当前偏移禁用按钮
    var wzh_next = wzh_doc.getElementById('wzh_cal_next');
    if (wzh_next && wzh_cal_offset >= 0) {
      wzh_next.disabled = true;
      wzh_next.style.opacity = .35;
    }
  }

  /**
   * 功能名称：日历页初始化
   * 功能简介：重置到当前月并渲染日历；MySQL 状态快照到达后再渲染一次，
   *           保证打卡日期与累计学词来自数据库。
   */
  function wzh_cal_init() {
    wzh_cal_offset = 0;
    wzh_cal_render();
    if (wzh_win.wzh_state_ready && typeof wzh_win.wzh_state_ready.then === 'function') {
      wzh_win.wzh_state_ready.then(function () {
        wzh_cal_offset = 0;
        wzh_cal_render();
      });
    }
  }

  wzh_win.wzh_st_init_calendar = wzh_cal_init;
})(document, window);
