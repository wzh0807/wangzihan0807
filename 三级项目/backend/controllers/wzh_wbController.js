/**
 * 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_wbController 背单词前台控制器
 * 功能简介：处理 /api/wb 下的公开接口（分类/词书/单词/搜索/统计）、注册登录、
 *           收藏切换与列表、以及 AI 单词讲解；统一返回 { code, msg, data }。
 */

const wzh_model = require('../models/wzh_wbModel');
const {
  wzh_hashPassword,
  wzh_verifyPassword,
  wzh_generateToken,
  wzh_tokenExpiry
} = require('../config/wzh_auth');

/**
 * 功能名称：wzh_parseJsonArray
 * 功能简介：把数据库里的 JSON 字符串安全解析成数组；解析失败或值不是数组时返回空数组。
 */
function wzh_parseJsonArray(wzh_value) {
  if (Array.isArray(wzh_value)) {
    return wzh_value;
  }
  if (typeof wzh_value !== 'string' || !wzh_value.trim()) {
    return [];
  }
  try {
    var wzh_parsed = JSON.parse(wzh_value);
    return Array.isArray(wzh_parsed) ? wzh_parsed : [];
  } catch (wzh_err) {
    return [];
  }
}

/**
 * 功能名称：wzh_publicUser
 * 功能简介：裁剪用户对象，只保留前端需要的字段，绝不返回 password_hash。
 */
function wzh_publicUser(wzh_user) {
  return {
    id: wzh_user.id,
    username: wzh_user.username,
    nickname: wzh_user.nickname,
    avatar: wzh_user.avatar,
    role: wzh_user.role
  };
}

/**
 * 功能名称：wzh_categories
 * 功能简介：GET /api/wb/categories，返回分类及每个分类下的词书数量。
 */
async function wzh_categories(wzh_req, wzh_res) {
  try {
    var wzh_list = await wzh_model.wzh_listCategories();
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_list });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '分类获取失败：' + wzh_err.message, data: [] });
  }
}

/**
 * 功能名称：wzh_books
 * 功能简介：GET /api/wb/books，按可选 category 过滤返回词书列表。
 */
async function wzh_books(wzh_req, wzh_res) {
  try {
    var wzh_category = String(wzh_req.query.category || '').trim();
    var wzh_list = await wzh_model.wzh_listBooks(wzh_category);
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_list });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '词书获取失败：' + wzh_err.message, data: [] });
  }
}

/**
 * 功能名称：wzh_wordsList
 * 功能简介：GET /api/wb/words/list，按 book_id 过滤分页返回单词摘要，支持 kw 搜索。
 */
async function wzh_wordsList(wzh_req, wzh_res) {
  try {
    var wzh_data = await wzh_model.wzh_listWords({
      book_id: wzh_req.query.book_id,
      page: wzh_req.query.page,
      size: wzh_req.query.size,
      kw: wzh_req.query.kw
    });
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_data });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '单词列表获取失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_studyWords
 * 功能简介：GET /api/wb/words/study，返回学习卡片所需的完整单词数组，
 *           可选 book_id 过滤；pos / derivatives / examples 解析为数组。
 */
async function wzh_studyWords(wzh_req, wzh_res) {
  try {
    var wzh_rows = await wzh_model.wzh_listStudyWords(wzh_req.query.book_id);
    var wzh_list = wzh_rows.map(function (wzh_row) {
      return Object.assign({}, wzh_row, {
        pos: wzh_parseJsonArray(wzh_row.pos),
        derivatives: wzh_parseJsonArray(wzh_row.derivatives),
        examples: wzh_parseJsonArray(wzh_row.examples)
      });
    });
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_list });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '学习单词获取失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_wordsSearch
 * 功能简介：GET /api/wb/words/search，kw 必填，分页返回匹配的单词摘要。
 */
async function wzh_wordsSearch(wzh_req, wzh_res) {
  var wzh_kw = String(wzh_req.query.kw || '').trim();
  if (!wzh_kw) {
    return wzh_res.json({ code: -1, msg: '请输入搜索关键词 kw', data: null });
  }
  try {
    var wzh_data = await wzh_model.wzh_listWords({
      page: wzh_req.query.page,
      size: wzh_req.query.size,
      kw: wzh_kw
    });
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_data });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '搜索失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_wordDetail
 * 功能简介：GET /api/wb/words/detail，返回单词全字段（JSON 字段已解析为数组）、
 *           所属词书名称与同书 4 条相关推荐。
 */
async function wzh_wordDetail(wzh_req, wzh_res) {
  var wzh_id = String(wzh_req.query.id || '').trim();
  if (!wzh_id) {
    return wzh_res.json({ code: -1, msg: '缺少单词 id', data: null });
  }

  try {
    var wzh_row = await wzh_model.wzh_findWordById(wzh_id);
    if (!wzh_row) {
      return wzh_res.json({ code: -1, msg: '单词不存在：' + wzh_id, data: null });
    }

    var wzh_book = wzh_row.book_id ? await wzh_model.wzh_findBookById(wzh_row.book_id) : null;
    var wzh_related = wzh_row.book_id
      ? await wzh_model.wzh_findRelatedWords(wzh_row.book_id, wzh_row.id, 4)
      : [];

    var wzh_data = Object.assign({}, wzh_row, {
      pos: wzh_parseJsonArray(wzh_row.pos),
      derivatives: wzh_parseJsonArray(wzh_row.derivatives),
      examples: wzh_parseJsonArray(wzh_row.examples),
      book_name: wzh_book ? wzh_book.name : '',
      related: wzh_related
    });

    wzh_res.json({ code: 0, msg: 'ok', data: wzh_data });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '单词详情获取失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_quizOptionText
 * 功能简介：把一条单词记录转成四选一选项文本：词性 + 简短释义，
 *           没有简短释义时取完整释义的第一段。
 */
function wzh_quizOptionText(wzh_row) {
  var wzh_pos = wzh_parseJsonArray(wzh_row.pos);
  var wzh_label = '';
  if (wzh_pos.length) {
    var wzh_first = wzh_pos[0];
    wzh_label = typeof wzh_first === 'string' ? wzh_first : (wzh_first.pos || wzh_first.name || '');
  }
  var wzh_text = String(wzh_row.meaning_short || wzh_row.meaning || '').split(/[；;]/)[0].trim();
  if (!wzh_text) wzh_text = '暂无释义';
  return (wzh_label ? wzh_label + '. ' : '') + wzh_text;
}

/**
 * 功能名称：wzh_wordsQuiz
 * 功能简介：GET /api/wb/words/quiz，按单词 id 生成四选一释义题：
 *           正确项来自该词释义，干扰项从其他单词随机抽取，选项顺序随机。
 */
async function wzh_wordsQuiz(wzh_req, wzh_res) {
  var wzh_id = String(wzh_req.query.id || '').trim();
  if (!wzh_id) {
    return wzh_res.json({ code: -1, msg: '缺少单词 id', data: null });
  }

  try {
    var wzh_row = await wzh_model.wzh_findWordById(wzh_id);
    if (!wzh_row) {
      return wzh_res.json({ code: -1, msg: '单词不存在：' + wzh_id, data: null });
    }

    var wzh_correct = wzh_quizOptionText(wzh_row);
    var wzh_candidates = await wzh_model.wzh_findQuizDistractors(wzh_row.id, 12);
    var wzh_options = [{ wzh_text: wzh_correct, wzh_correct: true }];
    var wzh_used = {};
    wzh_used[wzh_correct] = true;

    wzh_candidates.forEach(function (wzh_item) {
      if (wzh_options.length >= 4) return;
      var wzh_text = wzh_quizOptionText(wzh_item);
      if (!wzh_text || wzh_used[wzh_text]) return;
      wzh_used[wzh_text] = true;
      wzh_options.push({ wzh_text: wzh_text, wzh_correct: false });
    });

    // 打乱选项顺序，正确答案位置不固定
    for (var wzh_i = wzh_options.length - 1; wzh_i > 0; wzh_i -= 1) {
      var wzh_j = Math.floor(Math.random() * (wzh_i + 1));
      var wzh_tmp = wzh_options[wzh_i];
      wzh_options[wzh_i] = wzh_options[wzh_j];
      wzh_options[wzh_j] = wzh_tmp;
    }

    var wzh_keys = ['A', 'B', 'C', 'D'];
    wzh_res.json({
      code: 0,
      msg: 'ok',
      data: {
        word_id: wzh_row.id,
        word: wzh_row.word,
        options: wzh_options.map(function (wzh_opt, wzh_index) {
          return {
            key: wzh_keys[wzh_index],
            meaning: wzh_opt.wzh_text,
            correct: wzh_opt.wzh_correct
          };
        })
      }
    });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '答案选项生成失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_stats
 * 功能简介：GET /api/wb/stats，返回单词、词书、用户、收藏四类总量。
 */
async function wzh_stats(wzh_req, wzh_res) {
  try {
    var wzh_totals = await wzh_model.wzh_statsTotals();
    wzh_res.json({
      code: 0,
      msg: 'ok',
      data: {
        wordCount: wzh_totals.words,
        bookCount: wzh_totals.books,
        userCount: wzh_totals.users,
        favoriteCount: wzh_totals.favorites
      }
    });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '统计获取失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_aiExplain
 * 功能简介：POST /api/wb/ai/explain，优先用硅基流动大模型生成 120 字内中文讲解；
 *           未配置 Key 或调用失败时，改用库内词根/释义/例句拼接本地讲解兜底。
 */
async function wzh_aiExplain(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_word = String(wzh_body.word || '').trim();
  if (!wzh_word) {
    return wzh_res.json({ code: -1, msg: '缺少单词 word', data: null });
  }

  try {
    var wzh_row = await wzh_model.wzh_findWordByText(wzh_word);
    var wzh_meaning = String(wzh_body.meaning || (wzh_row && wzh_row.meaning) || '').trim();
    var wzh_modelName = process.env.SILICONFLOW_MODEL || 'deepseek-ai/DeepSeek-V4-Flash';
    var wzh_local = wzh_buildLocalExplain(wzh_word, wzh_row, wzh_meaning);

    var wzh_base = (process.env.SILICONFLOW_BASE_URL || 'https://api.siliconflow.cn/v1').replace(/\/$/, '');
    var wzh_key = process.env.SILICONFLOW_API_KEY || '';

    if (!wzh_key) {
      return wzh_res.json({
        code: 0,
        msg: '未配置 SILICONFLOW_API_KEY，已返回本地讲解',
        data: { reply: wzh_local, source: 'local', model: 'local' }
      });
    }

    var wzh_prompt = [
      '单词：' + wzh_word,
      '释义：' + (wzh_meaning || '暂无'),
      '词根：' + ((wzh_row && wzh_row.root) || '暂无')
    ];
    var wzh_examples = wzh_parseJsonArray(wzh_row && wzh_row.examples);
    if (wzh_examples.length && wzh_examples[0].en) {
      wzh_prompt.push('例句：' + wzh_examples[0].en);
    }

    try {
      var wzh_up = await fetch(wzh_base + '/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + wzh_key
        },
        body: JSON.stringify({
          model: wzh_modelName,
          messages: [
            {
              role: 'system',
              content: '你是英语单词记忆助手，请用简体中文讲解，120 字以内，必须包含：词根或构词、记忆方法、一个英文例句（附中文翻译）。不要使用 Markdown 标题。'
            },
            { role: 'user', content: wzh_prompt.join('\n') }
          ],
          temperature: 0.7,
          max_tokens: 300
        }),
        signal: AbortSignal.timeout(30000)
      });

      var wzh_raw = await wzh_up.text();
      if (!wzh_up.ok) {
        throw new Error('上游返回 ' + wzh_up.status + '：' + wzh_raw.slice(0, 200));
      }

      var wzh_json = JSON.parse(wzh_raw);
      var wzh_reply = wzh_json.choices && wzh_json.choices[0] && wzh_json.choices[0].message
        ? String(wzh_json.choices[0].message.content || '').trim()
        : '';

      if (!wzh_reply) {
        throw new Error('大模型返回内容为空');
      }

      wzh_res.json({
        code: 0,
        msg: 'ok',
        data: { reply: wzh_reply, source: 'llm', model: wzh_json.model || wzh_modelName }
      });
    } catch (wzh_llmErr) {
      wzh_res.json({
        code: 0,
        msg: '大模型调用失败，已返回本地讲解：' + wzh_llmErr.message,
        data: { reply: wzh_local, source: 'local', model: 'local' }
      });
    }
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: 'AI 讲解失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_buildLocalExplain
 * 功能简介：用库内词根、派生词、例句拼出一段中文讲解，作为无 Key 或调用失败时的兜底；
 *           返回字符串，最多约 200 字。
 */
function wzh_buildLocalExplain(wzh_word, wzh_row, wzh_meaning) {
  var wzh_parts = [wzh_word + '：' + (wzh_meaning || (wzh_row && wzh_row.meaning_short) || '暂无释义') + '。'];

  if (wzh_row && wzh_row.root) {
    wzh_parts.push('词根：' + wzh_row.root + '。');
  }

  var wzh_derivatives = wzh_parseJsonArray(wzh_row && wzh_row.derivatives);
  if (wzh_derivatives.length) {
    wzh_parts.push('派生：' + String(wzh_derivatives[0]) + '。');
  }

  var wzh_examples = wzh_parseJsonArray(wzh_row && wzh_row.examples);
  if (wzh_examples.length && wzh_examples[0].en) {
    var wzh_first = wzh_examples[0];
    wzh_parts.push('例句：' + wzh_first.en + (wzh_first.cn ? '（' + wzh_first.cn + '）' : '') + '。');
  } else {
    wzh_parts.push('记忆法：结合词根拆解与语境联想记忆。');
  }

  return wzh_parts.join('').slice(0, 240);
}

/**
 * 功能名称：wzh_register
 * 功能简介：POST /api/wb/auth/register，校验用户名与密码格式、查重、哈希入库，
 *           成功后直接签发 token 并返回用户信息。
 */
async function wzh_register(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_username = String(wzh_body.username || '').trim();
  var wzh_password = typeof wzh_body.password === 'string' ? wzh_body.password : '';
  var wzh_nickname = String(wzh_body.nickname || '').trim() || wzh_username;

  if (!/^[A-Za-z0-9_]{3,20}$/.test(wzh_username)) {
    return wzh_res.json({ code: -1, msg: '用户名需为 3~20 位字母、数字或下划线', data: null });
  }
  if (wzh_password.length < 6) {
    return wzh_res.json({ code: -1, msg: '密码长度至少 6 位', data: null });
  }

  try {
    var wzh_exists = await wzh_model.wzh_findUserByUsername(wzh_username);
    if (wzh_exists) {
      return wzh_res.json({ code: -1, msg: '用户名已被注册', data: null });
    }

    var wzh_result = await wzh_model.wzh_createUser({
      username: wzh_username,
      password_hash: wzh_hashPassword(wzh_password),
      nickname: wzh_nickname.slice(0, 32),
      role: 'user'
    });

    var wzh_userId = wzh_result.insertId;
    var wzh_token = wzh_generateToken();
    await wzh_model.wzh_insertToken(wzh_userId, wzh_token, wzh_tokenExpiry());

    // 新用户自动收到一条欢迎消息；消息写入失败不影响注册结果
    try {
      await wzh_model.wzh_addMessage(wzh_userId, {
        type: 'system',
        title: '欢迎使用词蓝单词',
        content: '学习计划、学习记录、生词本与笔记都会自动保存到 MySQL，换设备登录也能同步。'
      });
    } catch (wzh_msgErr) {
      console.error('[wzh_wb] 欢迎消息写入失败', wzh_msgErr);
    }

    wzh_res.json({
      code: 0,
      msg: '注册成功',
      data: {
        token: wzh_token,
        user: { id: wzh_userId, username: wzh_username, nickname: wzh_nickname.slice(0, 32), role: 'user', avatar: null }
      }
    });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '注册失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_login
 * 功能简介：POST /api/wb/auth/login，按用户名取哈希校验密码，成功后签发 7 天 token。
 */
async function wzh_login(wzh_req, wzh_res) {
  var wzh_body = wzh_req.body || {};
  var wzh_username = String(wzh_body.username || '').trim();
  var wzh_password = typeof wzh_body.password === 'string' ? wzh_body.password : '';

  if (!wzh_username || !wzh_password) {
    return wzh_res.json({ code: -1, msg: '请输入用户名和密码', data: null });
  }

  try {
    var wzh_user = await wzh_model.wzh_findUserByUsername(wzh_username);
    if (!wzh_user || !wzh_verifyPassword(wzh_password, wzh_user.password_hash)) {
      return wzh_res.json({ code: -1, msg: '用户名或密码错误', data: null });
    }

    var wzh_token = wzh_generateToken();
    await wzh_model.wzh_insertToken(wzh_user.id, wzh_token, wzh_tokenExpiry());

    wzh_res.json({
      code: 0,
      msg: '登录成功',
      data: { token: wzh_token, user: wzh_publicUser(wzh_user) }
    });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '登录失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_me
 * 功能简介：GET /api/wb/auth/me，返回中间件解析出的当前登录用户信息。
 */
function wzh_me(wzh_req, wzh_res) {
  wzh_res.json({ code: 0, msg: 'ok', data: wzh_publicUser(wzh_req.wzh_user) });
}

/**
 * 功能名称：wzh_logout
 * 功能简介：POST /api/wb/auth/logout，删除当前请求携带的 token。
 */
async function wzh_logout(wzh_req, wzh_res) {
  try {
    await wzh_model.wzh_deleteToken(wzh_req.wzh_token);
    wzh_res.json({ code: 0, msg: '已退出登录', data: {} });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '退出登录失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_favoriteToggle
 * 功能简介：POST /api/wb/favorites/toggle，已收藏则取消、未收藏则新增；
 *           返回 { favorited } 表示操作后的状态。
 */
async function wzh_favoriteToggle(wzh_req, wzh_res) {
  var wzh_wordId = String((wzh_req.body && wzh_req.body.word_id) || '').trim();
  if (!wzh_wordId) {
    return wzh_res.json({ code: -1, msg: '缺少 word_id', data: null });
  }

  try {
    var wzh_word = await wzh_model.wzh_findWordById(wzh_wordId);
    if (!wzh_word) {
      return wzh_res.json({ code: -1, msg: '单词不存在：' + wzh_wordId, data: null });
    }

    var wzh_exist = await wzh_model.wzh_findFavorite(wzh_req.wzh_user.id, wzh_wordId);
    if (wzh_exist) {
      await wzh_model.wzh_removeFavorite(wzh_req.wzh_user.id, wzh_wordId);
      return wzh_res.json({ code: 0, msg: '已取消收藏', data: { favorited: false } });
    }

    await wzh_model.wzh_addFavorite(wzh_req.wzh_user.id, wzh_wordId);
    wzh_res.json({ code: 0, msg: '已收藏', data: { favorited: true } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '收藏操作失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_favorites
 * 功能简介：GET /api/wb/favorites，分页返回当前用户的收藏（单词摘要 + 收藏时间）。
 */
async function wzh_favorites(wzh_req, wzh_res) {
  try {
    var wzh_data = await wzh_model.wzh_listFavorites(
      wzh_req.wzh_user.id,
      wzh_req.query.page,
      wzh_req.query.size
    );
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_data });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '收藏列表获取失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_messages
 * 功能简介：GET /api/wb/messages，返回当前用户最近 50 条站内消息与未读数量，
 *           供个人中心角标和消息列表页使用。
 */
async function wzh_messages(wzh_req, wzh_res) {
  try {
    var wzh_uid = wzh_req.wzh_user.id;
    var wzh_list = await wzh_model.wzh_listMessages(wzh_uid, 50);
    var wzh_unread = await wzh_model.wzh_countUnread(wzh_uid);
    wzh_res.json({ code: 0, msg: 'ok', data: { list: wzh_list, unread: wzh_unread } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '消息获取失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_readMessage
 * 功能简介：POST /api/wb/messages/:id/read，把当前用户的一条消息标记为已读，
 *           返回最新未读数量。
 */
async function wzh_readMessage(wzh_req, wzh_res) {
  var wzh_id = Number(wzh_req.params.id);
  if (!wzh_id || wzh_id < 1) {
    return wzh_res.json({ code: -1, msg: '消息 id 不合法', data: null });
  }

  try {
    var wzh_uid = wzh_req.wzh_user.id;
    await wzh_model.wzh_markMessageRead(wzh_uid, wzh_id);
    var wzh_unread = await wzh_model.wzh_countUnread(wzh_uid);
    wzh_res.json({ code: 0, msg: '已标记为已读', data: { unread: wzh_unread } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '标记已读失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_readAllMessages
 * 功能简介：POST /api/wb/messages/read-all，把当前用户全部未读消息标记为已读，
 *           返回本次更新的条数与最新未读数（固定为 0）。
 */
async function wzh_readAllMessages(wzh_req, wzh_res) {
  try {
    var wzh_uid = wzh_req.wzh_user.id;
    var wzh_updated = await wzh_model.wzh_markAllMessagesRead(wzh_uid);
    wzh_res.json({ code: 0, msg: '全部消息已读', data: { updated: wzh_updated, unread: 0 } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '全部已读失败：' + wzh_err.message, data: null });
  }
}

module.exports = {
  wzh_categories: wzh_categories,
  wzh_books: wzh_books,
  wzh_wordsList: wzh_wordsList,
  wzh_studyWords: wzh_studyWords,
  wzh_wordsSearch: wzh_wordsSearch,
  wzh_wordDetail: wzh_wordDetail,
  wzh_wordsQuiz: wzh_wordsQuiz,
  wzh_stats: wzh_stats,
  wzh_aiExplain: wzh_aiExplain,
  wzh_register: wzh_register,
  wzh_login: wzh_login,
  wzh_me: wzh_me,
  wzh_logout: wzh_logout,
  wzh_favoriteToggle: wzh_favoriteToggle,
  wzh_favorites: wzh_favorites,
  wzh_messages: wzh_messages,
  wzh_readMessage: wzh_readMessage,
  wzh_readAllMessages: wzh_readAllMessages
};
