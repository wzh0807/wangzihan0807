/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：单词闪电战游戏逻辑
 * 功能简介：读取单词接口数据，在 60 秒内随机出题（中文释义四选一），
 *           统计得分、连击与正确率，最高分通过 /api/wb/game/best 写入 MySQL，
 *           支持键盘作答。
 */
(function (wzh_win, wzh_doc) {
  'use strict';

  // 单局时长（毫秒）与答错扣时（毫秒）
  var wzh_GAME_MS = 60000;
  var wzh_PENALTY_MS = 3000;

  // 游戏运行状态
  var wzh_state = {
    wzh_words: [],
    wzh_pool: [],
    wzh_score: 0,
    wzh_combo: 0,
    wzh_maxCombo: 0,
    wzh_correct: 0,
    wzh_total: 0,
    wzh_running: false,
    wzh_locked: false,
    wzh_endAt: 0,
    wzh_timer: null,
    wzh_nextTimer: null,
    wzh_current: null
  };

  /**
   * 功能名称：wzh_by_id
   * 功能简介：按 id 获取 DOM 元素，统一封装减少重复代码。
   */
  function wzh_by_id(wzh_id) {
    return wzh_doc.getElementById(wzh_id);
  }

  /**
   * 功能名称：wzh_shuffle
   * 功能简介：Fisher-Yates 洗牌，原地打乱数组并返回，用于打乱题目与选项顺序。
   */
  function wzh_shuffle(wzh_list) {
    for (var wzh_i = wzh_list.length - 1; wzh_i > 0; wzh_i--) {
      var wzh_j = Math.floor(Math.random() * (wzh_i + 1));
      var wzh_tmp = wzh_list[wzh_i];
      wzh_list[wzh_i] = wzh_list[wzh_j];
      wzh_list[wzh_j] = wzh_tmp;
    }
    return wzh_list;
  }

  /**
   * 功能名称：wzh_best_get
   * 功能简介：从 MySQL 状态快照读取历史最高分；未登录或未加载时返回 0。
   */
  function wzh_best_get() {
    return Number(wzh_win.wzh_state_get().gameBest) || 0;
  }

  /**
   * 功能名称：wzh_best_save
   * 功能简介：分数超过历史最高时更新内存快照，并 POST /game/best 写入 MySQL
   *           （服务端只增不减），返回当前最高分。
   */
  function wzh_best_save(wzh_score) {
    var wzh_best = wzh_best_get();
    if (wzh_score > wzh_best) {
      wzh_best = wzh_score;
      wzh_win.wzh_state_set('gameBest', wzh_best);
      if (typeof wzh_win.wzh_wb_is_login === 'function' && wzh_win.wzh_wb_is_login()) {
        wzh_win.wzh_wb_post('/game/best', { score: wzh_best }).then(function (wzh_data) {
          if (wzh_data && typeof wzh_data.best !== 'undefined') {
            wzh_win.wzh_state_set('gameBest', Number(wzh_data.best) || 0);
          }
        }).catch(function (wzh_err) {
          console.error('[wzh_wb_game] 最高分写入 MySQL 失败', wzh_err);
        });
      }
    }
    return wzh_best;
  }

  /**
   * 功能名称：wzh_load_words
   * 功能简介：请求 /words/list 取最多 150 个单词，按英文去重并过滤缺释义项；
   *           失败时输出 console.error 并弹出提示，返回空数组。
   */
  function wzh_load_words() {
    return wzh_wb_get('/words/list', { page: 1, size: 150 }).then(function (wzh_data) {
      var wzh_list = (wzh_data && wzh_data.list) || [];
      var wzh_seen = {};
      var wzh_result = [];
      wzh_list.forEach(function (wzh_item) {
        var wzh_word = String(wzh_item.word || '').trim();
        var wzh_meaning = String(wzh_item.meaning_short || wzh_item.meaning || '').trim();
        if (!wzh_word || !wzh_meaning || wzh_seen[wzh_word.toLowerCase()]) return;
        wzh_seen[wzh_word.toLowerCase()] = true;
        wzh_result.push({
          word: wzh_word,
          meaning: wzh_meaning,
          phonetic: wzh_item.phonetic_us || wzh_item.phonetic_uk || ''
        });
      });
      console.log('[wzh_wb_game] 载入单词', wzh_result.length);
      return wzh_result;
    }).catch(function (wzh_err) {
      console.error('[wzh_wb_game] 单词加载失败', wzh_err);
      wzh_wb_toast('单词加载失败：' + (wzh_err.message || '请稍后重试'), 'error');
      return [];
    });
  }

  /**
   * 功能名称：wzh_hud_update
   * 功能简介：把当前得分、连击与剩余秒数刷新到顶部三个统计块。
   */
  function wzh_hud_update() {
    var wzh_left = Math.max(0, wzh_state.wzh_endAt - Date.now());
    wzh_by_id('wzh_game_score').textContent = String(wzh_state.wzh_score);
    wzh_by_id('wzh_game_combo').textContent = String(wzh_state.wzh_combo);
    wzh_by_id('wzh_game_time').textContent = (wzh_left / 1000).toFixed(1);
    var wzh_bar = wzh_by_id('wzh_game_bar');
    wzh_bar.style.width = Math.max(0, wzh_left / wzh_GAME_MS * 100) + '%';
    wzh_bar.classList.toggle('wzh_is_low', wzh_left <= 10000);
  }

  /**
   * 功能名称：wzh_next_question
   * 功能简介：从题池取一个未出过的单词，生成 1 个正确项与 3 个干扰项，
   *           打乱后渲染 4 个选项按钮；题池用尽时重新洗牌。
   */
  function wzh_next_question() {
    if (!wzh_state.wzh_running) return;
    if (!wzh_state.wzh_pool.length) {
      wzh_state.wzh_pool = wzh_shuffle(wzh_state.wzh_words.slice());
    }
    wzh_state.wzh_current = wzh_state.wzh_pool.pop();
    wzh_state.wzh_locked = false;

    var wzh_options = [wzh_state.wzh_current.word];
    var wzh_guard = 0;
    while (wzh_options.length < 4 && wzh_guard < 200) {
      wzh_guard++;
      var wzh_candidate = wzh_state.wzh_words[Math.floor(Math.random() * wzh_state.wzh_words.length)];
      if (!wzh_candidate || wzh_options.indexOf(wzh_candidate.word) >= 0) continue;
      wzh_options.push(wzh_candidate.word);
    }
    wzh_shuffle(wzh_options);

    wzh_by_id('wzh_game_meaning').textContent = wzh_state.wzh_current.meaning;
    wzh_by_id('wzh_game_feedback').textContent = '';
    wzh_by_id('wzh_game_feedback').className = 'wzh_game_feedback';

    var wzh_box = wzh_by_id('wzh_game_options');
    wzh_box.innerHTML = wzh_options.map(function (wzh_word, wzh_index) {
      return '<button class="wzh_game_option" type="button" data-word="' +
        wzh_wb_escape(wzh_word) + '"><em>' + (wzh_index + 1) + '</em>' +
        wzh_wb_escape(wzh_word) + '</button>';
    }).join('');

    Array.prototype.forEach.call(wzh_box.querySelectorAll('.wzh_game_option'), function (wzh_btn) {
      wzh_btn.addEventListener('click', function () {
        wzh_answer(wzh_btn);
      });
    });
  }

  /**
   * 功能名称：wzh_answer
   * 功能简介：判定点击的选项是否正确：答对加分并累计连击，答错扣 3 秒并清零连击；
   *           锁定选项、标记颜色，短暂停顿后进入下一题。
   */
  function wzh_answer(wzh_btn) {
    if (!wzh_state.wzh_running || wzh_state.wzh_locked || !wzh_state.wzh_current) return;
    wzh_state.wzh_locked = true;
    wzh_state.wzh_total++;

    var wzh_correctWord = wzh_state.wzh_current.word;
    var wzh_picked = wzh_btn.getAttribute('data-word') || '';
    var wzh_isRight = wzh_picked === wzh_correctWord;
    var wzh_buttons = wzh_by_id('wzh_game_options').querySelectorAll('.wzh_game_option');

    Array.prototype.forEach.call(wzh_buttons, function (wzh_item) {
      wzh_item.disabled = true;
      if (wzh_item.getAttribute('data-word') === wzh_correctWord) {
        wzh_item.classList.add('wzh_is_right');
      }
    });

    var wzh_feedback = wzh_by_id('wzh_game_feedback');
    if (wzh_isRight) {
      wzh_state.wzh_combo++;
      wzh_state.wzh_maxCombo = Math.max(wzh_state.wzh_maxCombo, wzh_state.wzh_combo);
      wzh_state.wzh_correct++;
      var wzh_gain = 10 + Math.min(wzh_state.wzh_combo - 1, 5) * 2;
      wzh_state.wzh_score += wzh_gain;
      wzh_feedback.textContent = '答对 +' + wzh_gain + ' 分' +
        (wzh_state.wzh_combo > 1 ? ' · ' + wzh_state.wzh_combo + ' 连击' : '');
      wzh_feedback.className = 'wzh_game_feedback';
    } else {
      wzh_state.wzh_combo = 0;
      wzh_btn.classList.add('wzh_is_wrong');
      wzh_state.wzh_endAt -= wzh_PENALTY_MS;
      wzh_feedback.textContent = '答错，扣 3 秒 · 正确答案：' + wzh_correctWord;
      wzh_feedback.className = 'wzh_game_feedback wzh_is_bad';
    }

    wzh_hud_update();
    if (wzh_state.wzh_endAt <= Date.now()) {
      wzh_end_game();
      return;
    }
    wzh_state.wzh_nextTimer = wzh_win.setTimeout(wzh_next_question, wzh_isRight ? 450 : 850);
  }

  /**
   * 功能名称：wzh_tick
   * 功能简介：每 100ms 刷新倒计时进度条与剩余秒数，时间耗尽时结束本局。
   */
  function wzh_tick() {
    if (!wzh_state.wzh_running) return;
    wzh_hud_update();
    if (wzh_state.wzh_endAt <= Date.now()) {
      wzh_end_game();
    }
  }

  /**
   * 功能名称：wzh_end_game
   * 功能简介：停止计时与等待中的跳题，保存最高分，切换到结果面板并填充本局数据。
   */
  function wzh_end_game() {
    if (!wzh_state.wzh_running) return;
    wzh_state.wzh_running = false;
    wzh_state.wzh_locked = true;
    wzh_win.clearInterval(wzh_state.wzh_timer);
    wzh_win.clearTimeout(wzh_state.wzh_nextTimer);
    wzh_state.wzh_timer = null;

    var wzh_best = wzh_best_save(wzh_state.wzh_score);
    wzh_by_id('wzh_game_final_score').textContent = String(wzh_state.wzh_score);
    wzh_by_id('wzh_game_final_correct').textContent = wzh_state.wzh_correct + ' / ' + wzh_state.wzh_total;
    wzh_by_id('wzh_game_final_combo').textContent = String(wzh_state.wzh_maxCombo);
    wzh_by_id('wzh_game_final_best').textContent = String(wzh_best);
    wzh_by_id('wzh_game_best_intro').textContent = String(wzh_best);
    wzh_by_id('wzh_game_result_tip').textContent = wzh_state.wzh_score >= wzh_best && wzh_state.wzh_score > 0
      ? '新纪录！这波单词量拉满了。'
      : '再练一局，手速和词汇量都会涨。';

    wzh_by_id('wzh_game_play').classList.add('wzh_hidden');
    wzh_by_id('wzh_game_result').classList.remove('wzh_hidden');
    console.log('[wzh_wb_game] 本局结束', {
      score: wzh_state.wzh_score,
      correct: wzh_state.wzh_correct,
      total: wzh_state.wzh_total,
      maxCombo: wzh_state.wzh_maxCombo,
      best: wzh_best
    });
  }

  /**
   * 功能名称：wzh_start_game
   * 功能简介：加载单词并重置分数、连击、时间与题池，显示游戏面板并启动倒计时；
   *           单词不足 4 个时提示后返回。
   */
  function wzh_start_game() {
    var wzh_btn = wzh_by_id('wzh_game_start');
    wzh_btn.disabled = true;
    wzh_btn.textContent = '正在准备…';

    var wzh_wait = wzh_state.wzh_words.length ? Promise.resolve(wzh_state.wzh_words) : wzh_load_words();
    wzh_wait.then(function (wzh_words) {
      wzh_btn.disabled = false;
      wzh_btn.textContent = '开始挑战';
      if (wzh_words.length < 4) {
        wzh_wb_toast('单词太少，暂时无法开始游戏', 'error');
        return;
      }
      wzh_state.wzh_words = wzh_words;
      wzh_state.wzh_pool = wzh_shuffle(wzh_words.slice());
      wzh_state.wzh_score = 0;
      wzh_state.wzh_combo = 0;
      wzh_state.wzh_maxCombo = 0;
      wzh_state.wzh_correct = 0;
      wzh_state.wzh_total = 0;
      wzh_state.wzh_running = true;
      wzh_state.wzh_locked = false;
      wzh_state.wzh_endAt = Date.now() + wzh_GAME_MS;

      wzh_by_id('wzh_game_intro').classList.add('wzh_hidden');
      wzh_by_id('wzh_game_result').classList.add('wzh_hidden');
      wzh_by_id('wzh_game_play').classList.remove('wzh_hidden');
      wzh_by_id('wzh_game_bar').style.width = '100%';
      wzh_by_id('wzh_game_bar').classList.remove('wzh_is_low');
      wzh_hud_update();
      wzh_next_question();

      wzh_win.clearInterval(wzh_state.wzh_timer);
      wzh_state.wzh_timer = wzh_win.setInterval(wzh_tick, 100);
    });
  }

  /**
   * 功能名称：wzh_bind_events
   * 功能简介：绑定开始、再来一局按钮与键盘 1-4 快捷键；快捷键仅在游戏进行中生效。
   */
  function wzh_bind_events() {
    wzh_by_id('wzh_game_start').addEventListener('click', wzh_start_game);
    wzh_by_id('wzh_game_again').addEventListener('click', wzh_start_game);

    wzh_doc.addEventListener('keydown', function (wzh_event) {
      if (!wzh_state.wzh_running || wzh_state.wzh_locked) return;
      var wzh_index = Number(wzh_event.key) - 1;
      if (wzh_index < 0 || wzh_index > 3) return;
      var wzh_buttons = wzh_by_id('wzh_game_options').querySelectorAll('.wzh_game_option');
      if (wzh_buttons[wzh_index]) {
        wzh_event.preventDefault();
        wzh_answer(wzh_buttons[wzh_index]);
      }
    });
  }

  /**
   * 功能名称：wzh_init
   * 功能简介：页面启动入口：渲染历史最高分、绑定事件并预加载单词数据。
   */
  function wzh_init() {
    wzh_by_id('wzh_game_best_intro').textContent = String(wzh_best_get());
    wzh_bind_events();
    wzh_load_words().then(function (wzh_words) {
      wzh_state.wzh_words = wzh_words;
    });
    // MySQL 状态快照到达后刷新一次最高分，避免首屏显示 0
    if (wzh_win.wzh_state_ready && typeof wzh_win.wzh_state_ready.then === 'function') {
      wzh_win.wzh_state_ready.then(function () {
        wzh_by_id('wzh_game_best_intro').textContent = String(wzh_best_get());
      });
    }
  }

  if (wzh_doc.readyState === 'loading') {
    wzh_doc.addEventListener('DOMContentLoaded', wzh_init);
  } else {
    wzh_init();
  }
})(window, document);
