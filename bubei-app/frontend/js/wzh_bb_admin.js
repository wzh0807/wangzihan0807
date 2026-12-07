/**
 * 作者：王子涵
 * 建立时间：2026-12-07
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：后台管理脚本
 * 功能简介：校验管理员登录态，加载仪表盘统计并绘制 Canvas 图表；
 *           实现词书 / 单词 / 用户 3 个实体的搜索、分页与增删改弹窗表单。
 */
(function () {
  'use strict';

  var wzh_state = {
    view: 'dash',
    books: { page: 1, size: 8, kw: '', total: 0 },
    words: { page: 1, size: 8, kw: '', bookId: '', total: 0 },
    users: { page: 1, size: 8, kw: '', total: 0 },
    modal: { type: '', record: null }
  };

  var wzh_TITLES = {
    dash: ['数据概览', '全部数据来自 /api/bb/admin 统计与列表接口'],
    books: ['词书管理', '支持搜索、分页、新增、编辑与删除，删除会级联移除该书单词'],
    words: ['单词管理', '覆盖前台列表与详情字段，可按词书筛选'],
    users: ['用户管理', '展示学习进度、错题与打卡数量，可编辑昵称']
  };

  /**
   * 功能名称：wzh_getData
   * 功能简介：请求 GET 接口并直接返回 body.data，简化各页面取数。
   */
  async function wzh_getData(wzh_path) {
    var wzh_body = await WZH_BB.get(wzh_path);
    return wzh_body.data;
  }

  /**
   * 功能名称：wzh_put
   * 功能简介：以 PUT 方法提交 JSON，供编辑词书 / 单词 / 用户使用。
   */
  function wzh_put(wzh_path, wzh_body) {
    return WZH_BB.api(wzh_path, { method: 'PUT', body: wzh_body });
  }

  /**
   * 功能名称：wzh_el
   * 功能简介：按 id 读取元素，简写重复的 document.getElementById。
   */
  function wzh_el(wzh_id) {
    return document.getElementById(wzh_id);
  }

  /**
   * 功能名称：wzh_toast
   * 功能简介：底部提示，wzh_isErr 为 true 时使用红色背景。
   */
  function wzh_toast(wzh_msg, wzh_isErr) {
    var wzh_old = document.querySelector('.wzh_ad_toast');
    if (wzh_old) wzh_old.remove();
    var wzh_box = document.createElement('div');
    wzh_box.className = 'wzh_ad_toast' + (wzh_isErr ? ' wzh_ad_toast_err' : '');
    wzh_box.textContent = wzh_msg;
    document.body.appendChild(wzh_box);
    requestAnimationFrame(function () { wzh_box.classList.add('wzh_ad_is_show'); });
    setTimeout(function () {
      wzh_box.classList.remove('wzh_ad_is_show');
      setTimeout(function () { wzh_box.remove(); }, 250);
    }, 2200);
  }

  /**
   * 功能名称：wzh_renderPager
   * 功能简介：在当前容器渲染「上一页 / 页码 / 下一页」，点击后回调指定页码。
   */
  function wzh_renderPager(wzh_box, wzh_page, wzh_size, wzh_total, wzh_onGo) {
    var wzh_pages = Math.max(1, Math.ceil(wzh_total / wzh_size));
    wzh_box.innerHTML = '';
    var wzh_prev = document.createElement('button');
    wzh_prev.className = 'wzh_ad_btn wzh_ad_btn_ghost wzh_ad_btn_sm';
    wzh_prev.textContent = '上一页';
    wzh_prev.disabled = wzh_page <= 1;
    var wzh_next = document.createElement('button');
    wzh_next.className = 'wzh_ad_btn wzh_ad_btn_ghost wzh_ad_btn_sm';
    wzh_next.textContent = '下一页';
    wzh_next.disabled = wzh_page >= wzh_pages;
    var wzh_info = document.createElement('span');
    wzh_info.textContent = '第 ' + wzh_page + ' / ' + wzh_pages + ' 页 · 共 ' + wzh_total + ' 条';

    wzh_prev.addEventListener('click', function () { if (wzh_page > 1) wzh_onGo(wzh_page - 1); });
    wzh_next.addEventListener('click', function () { if (wzh_page < wzh_pages) wzh_onGo(wzh_page + 1); });

    wzh_box.appendChild(wzh_info);
    wzh_box.appendChild(wzh_prev);
    wzh_box.appendChild(wzh_next);
  }

  /* ---------------- 视图切换 ---------------- */

  /**
   * 功能名称：wzh_switchView
   * 功能简介：切换概览 / 词书 / 单词 / 用户视图，同步菜单高亮与标题，
   *           首次进入某个视图时加载其数据。
   */
  function wzh_switchView(wzh_view) {
    wzh_state.view = wzh_view;
    document.querySelectorAll('.wzh_ad_menu_item').forEach(function (wzh_btn) {
      wzh_btn.classList.toggle('wzh_ad_is_active', wzh_btn.getAttribute('data-view') === wzh_view);
    });
    document.querySelectorAll('.wzh_ad_view').forEach(function (wzh_sec) {
      wzh_sec.hidden = wzh_sec.id !== ('wzh_ad_' + wzh_view);
    });
    wzh_el('wzh_ad_title').textContent = wzh_TITLES[wzh_view][0];
    wzh_el('wzh_ad_sub').textContent = wzh_TITLES[wzh_view][1];

    if (wzh_view === 'dash') wzh_loadDashboard();
    if (wzh_view === 'books') wzh_loadBooks();
    if (wzh_view === 'words') {
      wzh_fillBookOptions().then(function () {
        wzh_el('wzh_ad_word_book').value = wzh_state.words.bookId || '';
        wzh_loadWords();
      });
    }
    if (wzh_view === 'users') wzh_loadUsers();
  }

  /* ---------------- 仪表盘与图表 ---------------- */

  /**
   * 功能名称：wzh_setupCanvas
   * 功能简介：按设备像素比设置画布物理尺寸，返回 2D 上下文，保证高分屏清晰。
   */
  function wzh_setupCanvas(wzh_canvas) {
    var wzh_rect = wzh_canvas.getBoundingClientRect();
    var wzh_dpr = window.devicePixelRatio || 1;
    wzh_canvas.width = Math.floor(wzh_rect.width * wzh_dpr);
    wzh_canvas.height = Math.floor(wzh_rect.height * wzh_dpr);
    var wzh_ctx = wzh_canvas.getContext('2d');
    wzh_ctx.setTransform(wzh_dpr, 0, 0, wzh_dpr, 0, 0);
    return { ctx: wzh_ctx, width: wzh_rect.width, height: wzh_rect.height };
  }

  /**
   * 功能名称：wzh_drawBar
   * 功能简介：绘制柱状图：自动缩放纵轴、显示数值与横轴标签，用于各词书单词数。
   */
  function wzh_drawBar(wzh_canvas, wzh_items) {
    var wzh_c = wzh_setupCanvas(wzh_canvas);
    var wzh_ctx = wzh_c.ctx;
    var wzh_pad = { top: 18, right: 12, bottom: 42, left: 34 };
    var wzh_w = wzh_c.width - wzh_pad.left - wzh_pad.right;
    var wzh_h = wzh_c.height - wzh_pad.top - wzh_pad.bottom;
    var wzh_max = Math.max.apply(null, wzh_items.map(function (wzh_i) { return wzh_i.total; }).concat([1]));

    wzh_ctx.clearRect(0, 0, wzh_c.width, wzh_c.height);
    wzh_ctx.strokeStyle = '#e2e9e7';
    wzh_ctx.fillStyle = '#8b9aa8';
    wzh_ctx.font = '11px "Microsoft YaHei"';
    for (var wzh_g = 0; wzh_g <= 4; wzh_g++) {
      var wzh_y = wzh_pad.top + wzh_h - (wzh_h * wzh_g) / 4;
      wzh_ctx.beginPath();
      wzh_ctx.moveTo(wzh_pad.left, wzh_y);
      wzh_ctx.lineTo(wzh_pad.left + wzh_w, wzh_y);
      wzh_ctx.stroke();
      wzh_ctx.fillText(String(Math.round((wzh_max * wzh_g) / 4)), 4, wzh_y + 4);
    }

    var wzh_step = wzh_w / Math.max(1, wzh_items.length);
    var wzh_barW = Math.min(26, wzh_step * 0.5);
    var wzh_hitBars = [];
    wzh_items.forEach(function (wzh_item, wzh_idx) {
      var wzh_x = wzh_pad.left + wzh_step * wzh_idx + (wzh_step - wzh_barW) / 2;
      wzh_hitBars.push({
        x0: wzh_pad.left + wzh_step * wzh_idx,
        x1: wzh_pad.left + wzh_step * (wzh_idx + 1),
        item: wzh_item
      });
      var wzh_barH = (wzh_h * wzh_item.total) / wzh_max;
      var wzh_grad = wzh_ctx.createLinearGradient(0, wzh_pad.top, 0, wzh_pad.top + wzh_h);
      wzh_grad.addColorStop(0, '#3ddc97');
      wzh_grad.addColorStop(1, '#16a374');
      wzh_ctx.fillStyle = wzh_grad;
      wzh_ctx.beginPath();
      wzh_ctx.roundRect(wzh_x, wzh_pad.top + wzh_h - wzh_barH, wzh_barW, wzh_barH, [6, 6, 0, 0]);
      wzh_ctx.fill();
      wzh_ctx.fillStyle = '#4a5a68';
      wzh_ctx.fillText(String(wzh_item.total), wzh_x + wzh_barW / 2 - 6, wzh_pad.top + wzh_h - wzh_barH - 5);
      wzh_ctx.save();
      wzh_ctx.translate(wzh_x + wzh_barW / 2, wzh_pad.top + wzh_h + 12);
      wzh_ctx.rotate(-Math.PI / 7);
      wzh_ctx.fillStyle = '#8b9aa8';
      wzh_ctx.fillText(wzh_item.name.slice(0, 6), -18, 0);
      wzh_ctx.restore();
    });
    // 记录每根柱子的横向命中范围，供 canvas 点击跳转到对应词书的单词列表
    wzh_canvas._wzh_hitBars = wzh_hitBars;
  }

  /**
   * 功能名称：wzh_drawLine
   * 功能简介：绘制 7 天打卡折线图：含网格、数据点与日期标签。
   */
  function wzh_drawLine(wzh_canvas, wzh_items) {
    var wzh_c = wzh_setupCanvas(wzh_canvas);
    var wzh_ctx = wzh_c.ctx;
    var wzh_pad = { top: 18, right: 14, bottom: 30, left: 34 };
    var wzh_w = wzh_c.width - wzh_pad.left - wzh_pad.right;
    var wzh_h = wzh_c.height - wzh_pad.top - wzh_pad.bottom;
    var wzh_max = Math.max.apply(null, wzh_items.map(function (wzh_i) { return wzh_i.total; }).concat([1]));

    wzh_ctx.clearRect(0, 0, wzh_c.width, wzh_c.height);
    wzh_ctx.strokeStyle = '#e2e9e7';
    wzh_ctx.fillStyle = '#8b9aa8';
    wzh_ctx.font = '11px "Microsoft YaHei"';
    for (var wzh_g = 0; wzh_g <= 4; wzh_g++) {
      var wzh_y = wzh_pad.top + wzh_h - (wzh_h * wzh_g) / 4;
      wzh_ctx.beginPath();
      wzh_ctx.moveTo(wzh_pad.left, wzh_y);
      wzh_ctx.lineTo(wzh_pad.left + wzh_w, wzh_y);
      wzh_ctx.stroke();
      wzh_ctx.fillText(String(Math.round((wzh_max * wzh_g) / 4)), 4, wzh_y + 4);
    }

    var wzh_n = Math.max(1, wzh_items.length - 1);
    var wzh_points = wzh_items.map(function (wzh_item, wzh_idx) {
      return {
        x: wzh_pad.left + (wzh_w * wzh_idx) / wzh_n,
        y: wzh_pad.top + wzh_h - (wzh_h * wzh_item.total) / wzh_max,
        item: wzh_item
      };
    });

    wzh_ctx.strokeStyle = '#16a374';
    wzh_ctx.lineWidth = 2;
    wzh_ctx.beginPath();
    wzh_points.forEach(function (wzh_p, wzh_i) {
      if (wzh_i === 0) wzh_ctx.moveTo(wzh_p.x, wzh_p.y);
      else wzh_ctx.lineTo(wzh_p.x, wzh_p.y);
    });
    wzh_ctx.stroke();
    // 记录数据点，供点击折线查看当天打卡次数
    wzh_canvas._wzh_points = wzh_points;

    wzh_points.forEach(function (wzh_p) {
      wzh_ctx.fillStyle = '#fff';
      wzh_ctx.strokeStyle = '#16a374';
      wzh_ctx.beginPath();
      wzh_ctx.arc(wzh_p.x, wzh_p.y, 4, 0, Math.PI * 2);
      wzh_ctx.fill();
      wzh_ctx.stroke();
      wzh_ctx.fillStyle = '#4a5a68';
      wzh_ctx.fillText(String(wzh_p.item.total), wzh_p.x - 3, wzh_p.y - 9);
      wzh_ctx.fillStyle = '#8b9aa8';
      wzh_ctx.fillText(wzh_p.item.day, wzh_p.x - 14, wzh_pad.top + wzh_h + 18);
    });
  }

  /**
   * 功能名称：wzh_bindChartClicks
   * 功能简介：为两张图表绑定一次性点击：柱状图按横向位置定位词书，跳转到单词管理并按
   *           该书筛选；折线图按最近的数据点提示当天打卡次数。绑定标记存在 canvas 上。
   */
  function wzh_bindChartClicks() {
    var wzh_barCanvas = wzh_el('wzh_ad_chart_books');
    var wzh_lineCanvas = wzh_el('wzh_ad_chart_checkin');

    if (wzh_barCanvas && !wzh_barCanvas._wzhBound) {
      wzh_barCanvas._wzhBound = true;
      wzh_barCanvas.style.cursor = 'pointer';
      wzh_barCanvas.addEventListener('click', function (wzh_event) {
        var wzh_rect = wzh_barCanvas.getBoundingClientRect();
        var wzh_x = wzh_event.clientX - wzh_rect.left;
        var wzh_bars = wzh_barCanvas._wzh_hitBars || [];
        var wzh_pick = null;
        wzh_bars.forEach(function (wzh_bar) {
          if (wzh_x >= wzh_bar.x0 && wzh_x <= wzh_bar.x1) wzh_pick = wzh_bar.item;
        });
        if (!wzh_pick || !wzh_pick.id) return;
        wzh_state.words.bookId = wzh_pick.id;
        wzh_state.words.kw = '';
        wzh_state.words.page = 1;
        wzh_el('wzh_ad_word_kw').value = '';
        wzh_switchView('words');
        wzh_toast('已筛选「' + wzh_pick.name + '」的单词');
      });
    }

    if (wzh_lineCanvas && !wzh_lineCanvas._wzhBound) {
      wzh_lineCanvas._wzhBound = true;
      wzh_lineCanvas.style.cursor = 'pointer';
      wzh_lineCanvas.addEventListener('click', function (wzh_event) {
        var wzh_rect = wzh_lineCanvas.getBoundingClientRect();
        var wzh_x = wzh_event.clientX - wzh_rect.left;
        var wzh_points = wzh_lineCanvas._wzh_points || [];
        var wzh_best = null;
        var wzh_bestDist = Infinity;
        wzh_points.forEach(function (wzh_point) {
          var wzh_dist = Math.abs(wzh_point.x - wzh_x);
          if (wzh_dist < wzh_bestDist) {
            wzh_bestDist = wzh_dist;
            wzh_best = wzh_point;
          }
        });
        if (wzh_best) wzh_toast(wzh_best.item.day + ' 打卡 ' + wzh_best.item.total + ' 次');
      });
    }
  }

  /**
   * 功能名称：wzh_loadDashboard
   * 功能简介：请求统计接口，填充 4 个统计卡并绘制柱状图与折线图。
   */
  async function wzh_loadDashboard() {
    try {
      var wzh_data = await wzh_getData('/admin/stat/overview');
      wzh_el('wzh_ad_st_books').textContent = wzh_data.totals.books;
      wzh_el('wzh_ad_st_words').textContent = wzh_data.totals.words;
      wzh_el('wzh_ad_st_users').textContent = wzh_data.totals.users;
      wzh_el('wzh_ad_st_checkins').textContent = wzh_data.totals.todayCheckins;
      wzh_drawBar(wzh_el('wzh_ad_chart_books'), wzh_data.bookWords.length ? wzh_data.bookWords : [{ name: '暂无', total: 0 }]);
      wzh_drawLine(wzh_el('wzh_ad_chart_checkin'), wzh_data.checkinDays.length ? wzh_data.checkinDays : [{ day: '今日', total: 0 }]);
      wzh_bindChartClicks();
    } catch (wzh_err) {
      wzh_toast(wzh_err.message, true);
    }
  }

  /* ---------------- 词书管理 ---------------- */

  /**
   * 功能名称：wzh_loadBooks
   * 功能简介：按当前页码与关键词请求词书列表并渲染表格与分页。
   */
  async function wzh_loadBooks() {
    var wzh_s = wzh_state.books;
    try {
      var wzh_data = await wzh_getData('/admin/books?page=' + wzh_s.page + '&size=' + wzh_s.size + '&kw=' + encodeURIComponent(wzh_s.kw));
      wzh_s.total = wzh_data.total;
      var wzh_body = wzh_el('wzh_ad_book_body');
      wzh_body.innerHTML = '';
      if (!wzh_data.list.length) {
        wzh_body.innerHTML = '<tr><td colspan="7" class="wzh_ad_empty">没有匹配的词书</td></tr>';
      }
      wzh_data.list.forEach(function (wzh_row) {
        var wzh_tr = document.createElement('tr');
        wzh_tr.innerHTML = '<td>' + WZH_BB.escape(wzh_row.id) + '</td>' +
          '<td><span class="wzh_ad_dot" style="background:' + WZH_BB.escape(wzh_row.coverStart) + '"></span>' + WZH_BB.escape(wzh_row.name) + '</td>' +
          '<td>' + WZH_BB.escape(wzh_row.level) + '</td>' +
          '<td><span class="wzh_ad_tag">' + WZH_BB.escape(wzh_row.tag) + '</span></td>' +
          '<td>' + wzh_row.totalWords + '</td>' +
          '<td>' + wzh_row.sort + '</td>' +
          '<td class="wzh_ad_td_actions"></td>';
        var wzh_td = wzh_tr.querySelector('.wzh_ad_td_actions');
        wzh_td.appendChild(wzh_makeBtn('单词', 'ghost', function () {
          wzh_state.words.bookId = wzh_row.id;
          wzh_state.words.kw = '';
          wzh_state.words.page = 1;
          wzh_el('wzh_ad_word_kw').value = '';
          wzh_switchView('words');
          wzh_toast('已筛选「' + wzh_row.name + '」的单词');
        }));
        wzh_td.appendChild(wzh_makeBtn('编辑', 'ghost', function () { wzh_openBookForm(wzh_row); }));
        wzh_td.appendChild(wzh_makeBtn('删除', 'danger', function () { wzh_removeBook(wzh_row); }));
        wzh_body.appendChild(wzh_tr);
      });
      wzh_renderPager(wzh_el('wzh_ad_book_pager'), wzh_s.page, wzh_s.size, wzh_s.total, function (wzh_page) {
        wzh_s.page = wzh_page;
        wzh_loadBooks();
      });
    } catch (wzh_err) {
      wzh_toast(wzh_err.message, true);
    }
  }

  /**
   * 功能名称：wzh_makeBtn
   * 功能简介：生成表格行内小按钮并绑定点击回调。
   */
  function wzh_makeBtn(wzh_text, wzh_type, wzh_onClick) {
    var wzh_btn = document.createElement('button');
    wzh_btn.type = 'button';
    wzh_btn.className = 'wzh_ad_btn wzh_ad_btn_sm wzh_ad_btn_' + wzh_type;
    wzh_btn.textContent = wzh_text;
    wzh_btn.style.marginRight = '6px';
    wzh_btn.addEventListener('click', wzh_onClick);
    return wzh_btn;
  }

  /**
   * 功能名称：wzh_openBookForm
   * 功能简介：打开词书新增/编辑弹窗，record 为空表示新增。
   */
  function wzh_openBookForm(wzh_record) {
    wzh_state.modal = { type: 'book', record: wzh_record || null };
    var wzh_r = wzh_record || {};
    wzh_el('wzh_ad_modal_title').textContent = wzh_record ? '编辑词书' : '新增词书';
    wzh_el('wzh_ad_modal_body').innerHTML =
      '<div class="wzh_ad_field_row">' +
      '<div class="wzh_ad_field"><label>词书 id（英文）</label><input id="wzh_f_id" value="' + WZH_BB.escape(wzh_r.id || '') + '" ' + (wzh_record ? 'disabled' : '') + '></div>' +
      '<div class="wzh_ad_field"><label>名称</label><input id="wzh_f_name" value="' + WZH_BB.escape(wzh_r.name || '') + '"></div>' +
      '</div>' +
      '<div class="wzh_ad_field_row">' +
      '<div class="wzh_ad_field"><label>难度标签</label><input id="wzh_f_level" value="' + WZH_BB.escape(wzh_r.level || '') + '"></div>' +
      '<div class="wzh_ad_field"><label>分类标签</label><input id="wzh_f_tag" value="' + WZH_BB.escape(wzh_r.tag || '考试') + '"></div>' +
      '</div>' +
      '<div class="wzh_ad_field"><label>简介</label><input id="wzh_f_desc" value="' + WZH_BB.escape(wzh_r.description || '') + '"></div>' +
      '<div class="wzh_ad_field_row">' +
      '<div class="wzh_ad_field"><label>封面起始色</label><input id="wzh_f_cs" value="' + WZH_BB.escape(wzh_r.coverStart || '#3ddc97') + '"></div>' +
      '<div class="wzh_ad_field"><label>封面结束色</label><input id="wzh_f_ce" value="' + WZH_BB.escape(wzh_r.coverEnd || '#167a5b') + '"></div>' +
      '</div>' +
      '<div class="wzh_ad_field"><label>排序（越小越靠前）</label><input id="wzh_f_sort" type="number" value="' + (wzh_r.sort || 0) + '"></div>';
    wzh_openModal();
  }

  /**
   * 功能名称：wzh_saveBook
   * 功能简介：收集词书表单并提交，新增用 POST、编辑用 PUT，成功后刷新列表。
   */
  async function wzh_saveBook() {
    var wzh_id = wzh_el('wzh_f_id').value.trim();
    var wzh_body = {
      id: wzh_id,
      name: wzh_el('wzh_f_name').value.trim(),
      level: wzh_el('wzh_f_level').value.trim(),
      tag: wzh_el('wzh_f_tag').value.trim(),
      description: wzh_el('wzh_f_desc').value.trim(),
      coverStart: wzh_el('wzh_f_cs').value.trim(),
      coverEnd: wzh_el('wzh_f_ce').value.trim(),
      sort: Number(wzh_el('wzh_f_sort').value || 0)
    };
    if (!wzh_id || !wzh_body.name) {
      wzh_toast('id 与名称不能为空', true);
      return;
    }
    try {
      if (wzh_state.modal.record) {
        await wzh_put('/admin/books/' + encodeURIComponent(wzh_id), wzh_body);
      } else {
        await WZH_BB.post('/admin/books', wzh_body);
      }
      wzh_closeModal();
      wzh_toast('词书已保存');
      wzh_loadBooks();
    } catch (wzh_err) {
      wzh_toast(wzh_err.message, true);
    }
  }

  /**
   * 功能名称：wzh_removeBook
   * 功能简介：确认后删除词书并刷新列表。
   */
  async function wzh_removeBook(wzh_row) {
    if (!confirm('删除词书「' + wzh_row.name + '」及其全部单词？')) return;
    try {
      await WZH_BB.del('/admin/books/' + encodeURIComponent(wzh_row.id));
      wzh_toast('已删除');
      wzh_loadBooks();
    } catch (wzh_err) {
      wzh_toast(wzh_err.message, true);
    }
  }

  /* ---------------- 单词管理 ---------------- */

  /**
   * 功能名称：wzh_fillBookOptions
   * 功能简介：加载全部词书填充单词筛选与表单下拉，仅首次或列表为空时请求。
   */
  async function wzh_fillBookOptions() {
    var wzh_select = wzh_el('wzh_ad_word_book');
    if (wzh_select.options.length > 1) return;
    try {
      var wzh_data = await wzh_getData('/admin/books?page=1&size=50&kw=');
      wzh_data.list.forEach(function (wzh_book) {
        var wzh_opt = document.createElement('option');
        wzh_opt.value = wzh_book.id;
        wzh_opt.textContent = wzh_book.name;
        wzh_select.appendChild(wzh_opt);
      });
    } catch (wzh_err) {
      wzh_toast(wzh_err.message, true);
    }
  }

  /**
   * 功能名称：wzh_loadWords
   * 功能简介：按页码、关键词与词书筛选请求单词列表并渲染。
   */
  async function wzh_loadWords() {
    var wzh_s = wzh_state.words;
    var wzh_url = '/admin/words?page=' + wzh_s.page + '&size=' + wzh_s.size +
      '&kw=' + encodeURIComponent(wzh_s.kw) + '&book_id=' + encodeURIComponent(wzh_s.bookId);
    try {
      var wzh_data = await wzh_getData(wzh_url);
      wzh_s.total = wzh_data.total;
      var wzh_body = wzh_el('wzh_ad_word_body');
      wzh_body.innerHTML = '';
      if (!wzh_data.list.length) {
        wzh_body.innerHTML = '<tr><td colspan="7" class="wzh_ad_empty">没有匹配的单词</td></tr>';
      }
      wzh_data.list.forEach(function (wzh_row) {
        var wzh_tr = document.createElement('tr');
        wzh_tr.innerHTML = '<td>' + WZH_BB.escape(wzh_row.id) + '</td>' +
          '<td><strong>' + WZH_BB.escape(wzh_row.word) + '</strong></td>' +
          '<td>' + WZH_BB.escape(wzh_row.phoneticUk) + '</td>' +
          '<td>' + WZH_BB.escape(wzh_row.meaning) + '</td>' +
          '<td>' + wzh_row.difficulty + '</td>' +
          '<td>' + WZH_BB.escape(wzh_row.bookName) + '</td>' +
          '<td class="wzh_ad_td_actions"></td>';
        var wzh_td = wzh_tr.querySelector('.wzh_ad_td_actions');
        wzh_td.appendChild(wzh_makeBtn('编辑', 'ghost', function () { wzh_openWordForm(wzh_row); }));
        wzh_td.appendChild(wzh_makeBtn('删除', 'danger', function () { wzh_removeWord(wzh_row); }));
        wzh_body.appendChild(wzh_tr);
      });
      wzh_renderPager(wzh_el('wzh_ad_word_pager'), wzh_s.page, wzh_s.size, wzh_s.total, function (wzh_page) {
        wzh_s.page = wzh_page;
        wzh_loadWords();
      });
    } catch (wzh_err) {
      wzh_toast(wzh_err.message, true);
    }
  }

  /**
   * 功能名称：wzh_openWordForm
   * 功能简介：打开单词新增/编辑弹窗；新增时需要手填 id，词书下拉取当前列表。
   */
  function wzh_openWordForm(wzh_record) {
    wzh_state.modal = { type: 'word', record: wzh_record || null };
    var wzh_r = wzh_record || {};
    var wzh_opts = Array.prototype.map.call(wzh_el('wzh_ad_word_book').options, function (wzh_opt) {
      if (!wzh_opt.value) return '';
      var wzh_sel = (wzh_record ? wzh_record.bookId : wzh_state.words.bookId) === wzh_opt.value ? ' selected' : '';
      return '<option value="' + WZH_BB.escape(wzh_opt.value) + '"' + wzh_sel + '>' + WZH_BB.escape(wzh_opt.textContent) + '</option>';
    }).join('');

    wzh_el('wzh_ad_modal_title').textContent = wzh_record ? '编辑单词' : '新增单词';
    wzh_el('wzh_ad_modal_body').innerHTML =
      '<div class="wzh_ad_field_row">' +
      '<div class="wzh_ad_field"><label>单词 id</label><input id="wzh_f_id" value="' + WZH_BB.escape(wzh_r.id || '') + '" ' + (wzh_record ? 'disabled' : '') + '></div>' +
      '<div class="wzh_ad_field"><label>英文单词</label><input id="wzh_f_word" value="' + WZH_BB.escape(wzh_r.word || '') + '"></div>' +
      '</div>' +
      '<div class="wzh_ad_field_row">' +
      '<div class="wzh_ad_field"><label>英式音标</label><input id="wzh_f_uk" value="' + WZH_BB.escape(wzh_r.phoneticUk || '') + '"></div>' +
      '<div class="wzh_ad_field"><label>美式音标</label><input id="wzh_f_us" value="' + WZH_BB.escape(wzh_r.phoneticUs || '') + '"></div>' +
      '</div>' +
      '<div class="wzh_ad_field"><label>中文释义</label><input id="wzh_f_meaning" value="' + WZH_BB.escape(wzh_r.meaning || '') + '"></div>' +
      '<div class="wzh_ad_field_row">' +
      '<div class="wzh_ad_field"><label>简短释义</label><input id="wzh_f_short" value="' + WZH_BB.escape(wzh_r.meaningShort || '') + '"></div>' +
      '<div class="wzh_ad_field"><label>所属词书</label><select id="wzh_f_book">' + wzh_opts + '</select></div>' +
      '</div>' +
      '<div class="wzh_ad_field"><label>词根词缀</label><input id="wzh_f_root" value="' + WZH_BB.escape(wzh_r.root || '') + '"></div>' +
      '<div class="wzh_ad_field"><label>难度（1-3）</label><input id="wzh_f_diff" type="number" min="1" max="3" value="' + (wzh_r.difficulty || 1) + '"></div>';
    wzh_openModal();
  }

  /**
   * 功能名称：wzh_saveWord
   * 功能简介：收集单词表单并提交；词性、派生词、例句沿用原有值（编辑时保留）。
   */
  async function wzh_saveWord() {
    var wzh_body = {
      id: wzh_el('wzh_f_id').value.trim(),
      word: wzh_el('wzh_f_word').value.trim(),
      phoneticUk: wzh_el('wzh_f_uk').value.trim(),
      phoneticUs: wzh_el('wzh_f_us').value.trim(),
      meaning: wzh_el('wzh_f_meaning').value.trim(),
      meaningShort: wzh_el('wzh_f_short').value.trim(),
      root: wzh_el('wzh_f_root').value.trim(),
      difficulty: Number(wzh_el('wzh_f_diff').value || 1),
      bookId: wzh_el('wzh_f_book').value
    };
    if (!wzh_body.id || !wzh_body.word || !wzh_body.meaning) {
      wzh_toast('id、单词与释义不能为空', true);
      return;
    }
    try {
      if (wzh_state.modal.record) {
        await wzh_put('/admin/words/' + encodeURIComponent(wzh_body.id), wzh_body);
      } else {
        await WZH_BB.post('/admin/words', wzh_body);
      }
      wzh_closeModal();
      wzh_toast('单词已保存');
      wzh_loadWords();
    } catch (wzh_err) {
      wzh_toast(wzh_err.message, true);
    }
  }

  /**
   * 功能名称：wzh_removeWord
   * 功能简介：确认后删除单词并刷新列表。
   */
  async function wzh_removeWord(wzh_row) {
    if (!confirm('删除单词「' + wzh_row.word + '」及其学习进度与错题？')) return;
    try {
      await WZH_BB.del('/admin/words/' + encodeURIComponent(wzh_row.id));
      wzh_toast('已删除');
      wzh_loadWords();
    } catch (wzh_err) {
      wzh_toast(wzh_err.message, true);
    }
  }

  /* ---------------- 用户管理 ---------------- */

  /**
   * 功能名称：wzh_loadUsers
   * 功能简介：按页码与关键词请求用户列表并渲染。
   */
  async function wzh_loadUsers() {
    var wzh_s = wzh_state.users;
    try {
      var wzh_data = await wzh_getData('/admin/users?page=' + wzh_s.page + '&size=' + wzh_s.size + '&kw=' + encodeURIComponent(wzh_s.kw));
      wzh_s.total = wzh_data.total;
      var wzh_body = wzh_el('wzh_ad_user_body');
      wzh_body.innerHTML = '';
      wzh_data.list.forEach(function (wzh_row) {
        var wzh_tr = document.createElement('tr');
        wzh_tr.innerHTML = '<td>' + wzh_row.id + '</td>' +
          '<td>' + WZH_BB.escape(wzh_row.username) + '</td>' +
          '<td><span class="wzh_ad_dot" style="background:' + WZH_BB.escape(wzh_row.avatarColor) + '"></span>' + WZH_BB.escape(wzh_row.nickname) + '</td>' +
          '<td>' + wzh_row.learned + '</td>' +
          '<td>' + wzh_row.wrongs + '</td>' +
          '<td>' + wzh_row.checkins + '</td>' +
          '<td>' + WZH_BB.escape(wzh_row.createdAt) + '</td>' +
          '<td class="wzh_ad_td_actions"></td>';
        var wzh_td = wzh_tr.querySelector('.wzh_ad_td_actions');
        wzh_td.appendChild(wzh_makeBtn('编辑', 'ghost', function () { wzh_openUserForm(wzh_row); }));
        wzh_td.appendChild(wzh_makeBtn('删除', 'danger', function () { wzh_removeUser(wzh_row); }));
        wzh_body.appendChild(wzh_tr);
      });
      wzh_renderPager(wzh_el('wzh_ad_user_pager'), wzh_s.page, wzh_s.size, wzh_s.total, function (wzh_page) {
        wzh_s.page = wzh_page;
        wzh_loadUsers();
      });
    } catch (wzh_err) {
      wzh_toast(wzh_err.message, true);
    }
  }

  /**
   * 功能名称：wzh_openUserForm
   * 功能简介：打开用户编辑弹窗，仅允许修改昵称与头像底色。
   */
  function wzh_openUserForm(wzh_record) {
    wzh_state.modal = { type: 'user', record: wzh_record };
    wzh_el('wzh_ad_modal_title').textContent = '编辑用户 · ' + wzh_record.username;
    wzh_el('wzh_ad_modal_body').innerHTML =
      '<div class="wzh_ad_field"><label>昵称</label><input id="wzh_f_nick" value="' + WZH_BB.escape(wzh_record.nickname) + '"></div>' +
      '<div class="wzh_ad_field"><label>头像底色（十六进制）</label><input id="wzh_f_color" value="' + WZH_BB.escape(wzh_record.avatarColor) + '"></div>';
    wzh_openModal();
  }

  /**
   * 功能名称：wzh_saveUser
   * 功能简介：提交用户昵称与头像颜色修改。
   */
  async function wzh_saveUser() {
    var wzh_nick = wzh_el('wzh_f_nick').value.trim();
    if (!wzh_nick) {
      wzh_toast('昵称不能为空', true);
      return;
    }
    try {
      await wzh_put('/admin/users/' + wzh_state.modal.record.id, {
        nickname: wzh_nick,
        avatarColor: wzh_el('wzh_f_color').value.trim()
      });
      wzh_closeModal();
      wzh_toast('用户已更新');
      wzh_loadUsers();
    } catch (wzh_err) {
      wzh_toast(wzh_err.message, true);
    }
  }

  /**
   * 功能名称：wzh_removeUser
   * 功能简介：确认后删除用户及其全部学习数据。
   */
  async function wzh_removeUser(wzh_row) {
    if (!confirm('删除用户「' + wzh_row.username + '」及其全部学习数据？')) return;
    try {
      await WZH_BB.del('/admin/users/' + wzh_row.id);
      wzh_toast('已删除');
      wzh_loadUsers();
    } catch (wzh_err) {
      wzh_toast(wzh_err.message, true);
    }
  }

  /* ---------------- 弹窗与事件 ---------------- */

  /**
   * 功能名称：wzh_openModal
   * 功能简介：显示弹窗。
   */
  function wzh_openModal() {
    wzh_el('wzh_ad_modal').classList.add('wzh_ad_is_open');
  }

  /**
   * 功能名称：wzh_closeModal
   * 功能简介：隐藏弹窗并清空表单。
   */
  function wzh_closeModal() {
    wzh_el('wzh_ad_modal').classList.remove('wzh_ad_is_open');
    wzh_el('wzh_ad_modal_body').innerHTML = '';
  }

  /**
   * 功能名称：wzh_saveModal
   * 功能简介：按当前弹窗类型分发到对应保存函数。
   */
  function wzh_saveModal() {
    if (wzh_state.modal.type === 'book') return wzh_saveBook();
    if (wzh_state.modal.type === 'word') return wzh_saveWord();
    if (wzh_state.modal.type === 'user') return wzh_saveUser();
  }

  /**
   * 功能名称：wzh_bindEvents
   * 功能简介：绑定菜单切换、搜索、新增、弹窗与退出登录事件。
   */
  function wzh_bindEvents() {
    document.querySelectorAll('.wzh_ad_menu_item').forEach(function (wzh_btn) {
      wzh_btn.addEventListener('click', function () { wzh_switchView(wzh_btn.getAttribute('data-view')); });
    });

    // 概览统计卡：点击跳到对应管理视图
    document.querySelectorAll('[data-wzh-jump]').forEach(function (wzh_btn) {
      wzh_btn.addEventListener('click', function () {
        wzh_switchView(wzh_btn.getAttribute('data-wzh-jump'));
      });
    });

    wzh_el('wzh_ad_book_search').addEventListener('click', function () {
      wzh_state.books.kw = wzh_el('wzh_ad_book_kw').value.trim();
      wzh_state.books.page = 1;
      wzh_loadBooks();
    });
    wzh_el('wzh_ad_book_kw').addEventListener('keydown', function (wzh_e) {
      if (wzh_e.key === 'Enter') wzh_el('wzh_ad_book_search').click();
    });
    wzh_el('wzh_ad_book_add').addEventListener('click', function () { wzh_openBookForm(null); });

    wzh_el('wzh_ad_word_search').addEventListener('click', function () {
      wzh_state.words.kw = wzh_el('wzh_ad_word_kw').value.trim();
      wzh_state.words.bookId = wzh_el('wzh_ad_word_book').value;
      wzh_state.words.page = 1;
      wzh_loadWords();
    });
    wzh_el('wzh_ad_word_kw').addEventListener('keydown', function (wzh_e) {
      if (wzh_e.key === 'Enter') wzh_el('wzh_ad_word_search').click();
    });
    wzh_el('wzh_ad_word_add').addEventListener('click', function () { wzh_openWordForm(null); });

    wzh_el('wzh_ad_user_search').addEventListener('click', function () {
      wzh_state.users.kw = wzh_el('wzh_ad_user_kw').value.trim();
      wzh_state.users.page = 1;
      wzh_loadUsers();
    });
    wzh_el('wzh_ad_user_kw').addEventListener('keydown', function (wzh_e) {
      if (wzh_e.key === 'Enter') wzh_el('wzh_ad_user_search').click();
    });

    wzh_el('wzh_ad_modal_save').addEventListener('click', wzh_saveModal);
    wzh_el('wzh_ad_modal_close').addEventListener('click', wzh_closeModal);
    wzh_el('wzh_ad_modal_cancel').addEventListener('click', wzh_closeModal);

    wzh_el('wzh_ad_logout').addEventListener('click', function () {
      WZH_BB.clearAuth();
      location.replace('login.html');
    });

    window.addEventListener('resize', function () {
      if (wzh_state.view === 'dash') wzh_loadDashboard();
    });
  }

  /* ---------------- 初始化 ---------------- */

  /**
   * 功能名称：wzh_init
   * 功能简介：校验登录态与管理员身份，渲染当前用户并加载概览数据。
   */
  async function wzh_init() {
    if (!WZH_BB.isLogin()) {
      location.replace('login.html?redirect=admin.html');
      return;
    }
    try {
      var wzh_me = await wzh_getData('/auth/me');
      var wzh_user = wzh_me.user;
      wzh_el('wzh_ad_user').textContent = wzh_user.nickname + ' · @' + wzh_user.username;
      if (wzh_user.username !== 'admin') {
        wzh_el('wzh_ad_user').textContent = '当前账号不是管理员';
        document.querySelector('main.wzh_ad_main').innerHTML =
          '<div class="wzh_ad_empty" style="margin-top:80px">需要管理员账号（admin）才能访问后台，' +
          '<a href="index.html">返回前台</a> 或 <a href="login.html">切换账号</a>。</div>';
        return;
      }
      wzh_bindEvents();
      wzh_loadDashboard();
    } catch (wzh_err) {
      WZH_BB.toast('登录已失效，请重新登录', true);
      location.replace('login.html?redirect=admin.html');
    }
  }

  wzh_init();
})();
