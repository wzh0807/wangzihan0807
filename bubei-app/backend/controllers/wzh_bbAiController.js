/**
 * 作者：王子涵
 * 建立时间：2026-12-07
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：AI 单词讲解控制器
 * 功能简介：接收单词 id，组装词根、释义与例句提示词后调用大模型，
 *           返回词根拆解、记忆技巧、常见搭配等讲解；未配置密钥或调用失败时
 *           使用本地模板生成讲解，保证学习页功能可用。
 */

const wzh_model = require('../models/wzh_bbModel');
const { wzh_ok, wzh_fail, wzh_parseJson } = require('./wzh_bbCommon');

/**
 * 功能名称：wzh_localExplain
 * 功能简介：无密钥时的本地讲解：依据词根、派生词与首条例句拼接记忆提示。
 */
function wzh_localExplain(wzh_word) {
  var wzh_parts = [];
  wzh_parts.push('【' + wzh_word.word + '】' + (wzh_word.meaning || ''));
  if (wzh_word.root) {
    wzh_parts.push('词根提示：' + wzh_word.root + '。可以先记住词根含义，再结合前后缀推测整词。');
  }
  var wzh_derivatives = wzh_parseJson(wzh_word.derivatives, []);
  if (wzh_derivatives.length) {
    wzh_parts.push('派生词：' + wzh_derivatives.join('；') + '。把同根词放在一起记，效率更高。');
  }
  var wzh_examples = wzh_parseJson(wzh_word.examples, []);
  if (wzh_examples.length) {
    wzh_parts.push('例句记忆：' + wzh_examples[0].en + '（' + wzh_examples[0].cn + '）');
  }
  wzh_parts.push('建议：先读音标跟读两遍，再用例句自己造一个句子，24 小时内复习一次。');
  return wzh_parts.join('\n');
}

/**
 * 功能名称：wzh_callLLM
 * 功能简介：调用 OpenAI 兼容接口生成讲解，30 秒超时；未配置密钥时抛出异常由上层降级。
 */
async function wzh_callLLM(wzh_messages) {
  var wzh_key = process.env.LLM_API_KEY;
  if (!wzh_key) {
    throw new Error('未配置 LLM_API_KEY');
  }
  var wzh_base = (process.env.LLM_BASE_URL || 'https://api.siliconflow.cn/v1').replace(/\/+$/, '');
  var wzh_modelName = process.env.LLM_MODEL || 'deepseek-ai/DeepSeek-V3';
  var wzh_abort = new AbortController();
  var wzh_timer = setTimeout(function () { wzh_abort.abort(); }, 30000);
  try {
    var wzh_resp = await fetch(wzh_base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + wzh_key },
      body: JSON.stringify({ model: wzh_modelName, messages: wzh_messages, stream: false, temperature: 0.4 }),
      signal: wzh_abort.signal
    });
    if (!wzh_resp.ok) {
      throw new Error('模型服务返回 HTTP ' + wzh_resp.status);
    }
    var wzh_data = await wzh_resp.json();
    var wzh_text = wzh_data.choices && wzh_data.choices[0] && wzh_data.choices[0].message
      ? wzh_data.choices[0].message.content
      : '';
    if (!wzh_text) throw new Error('模型返回内容为空');
    return wzh_text;
  } finally {
    clearTimeout(wzh_timer);
  }
}

/**
 * 功能名称：wzh_explain
 * 功能简介：POST /api/bb/ai/explain，body { word_id }。返回 { text, mode }，
 *           mode 为 llm（真实模型）或 local（本地模板）。
 */
async function wzh_explain(wzh_req, wzh_res) {
  var wzh_wordId = String((wzh_req.body && wzh_req.body.word_id) || '').trim();
  if (!wzh_wordId) {
    return wzh_fail(wzh_res, 'word_id 不能为空', 4006);
  }
  var wzh_rows = await wzh_model.wzh_findWordById(wzh_wordId);
  if (!wzh_rows.length) {
    return wzh_fail(wzh_res, '单词不存在', 4044);
  }
  var wzh_word = wzh_rows[0];
  var wzh_examples = wzh_parseJson(wzh_word.examples, []);
  var wzh_prompt = '单词：' + wzh_word.word + '\n音标：' + (wzh_word.phonetic_uk || '') +
    '\n释义：' + (wzh_word.meaning || '') + '\n词根：' + (wzh_word.root || '') +
    '\n例句：' + (wzh_examples[0] ? wzh_examples[0].en + ' / ' + wzh_examples[0].cn : '无');

  var wzh_messages = [
    {
      role: 'system',
      content: '你是英语词汇讲解助手，面向中国大学生。请用简体中文分点讲解：1.词根词缀拆解；' +
        '2.记忆技巧（联想或谐音）；3.两个常见搭配；4.一个易混词辨析。总字数不超过 220 字，不要使用 Markdown 标题。'
    },
    { role: 'user', content: wzh_prompt }
  ];

  try {
    // 终端留证：打印发送给模型的提示词与模型返回
    console.log('[wzh_bb_ai] 发送给模型的 messages：', JSON.stringify(wzh_messages, null, 2));
    var wzh_text = await wzh_callLLM(wzh_messages);
    console.log('[wzh_bb_ai] 模型返回：', wzh_text);
    return wzh_ok(wzh_res, { text: wzh_text, mode: 'llm' });
  } catch (wzh_err) {
    console.warn('[wzh_bb_ai] 降级为本地讲解：', wzh_err.message);
    return wzh_ok(wzh_res, { text: wzh_localExplain(wzh_word), mode: 'local' });
  }
}

module.exports = { wzh_explain: wzh_explain };
