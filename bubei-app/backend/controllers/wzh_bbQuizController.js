/**
 * 作者：王子涵
 * 建立时间：2026-12-03
 * 使用模型：DeepSeek-V4.1-Flash
 * 功能名称：wzh_bbQuizController 测试与错题控制器
 * 功能简介：随机抽取单词生成选择题/拼写题，提交后服务端判分并把错词写入 wzh_bb_wrong；
 *           同时提供错题列表与删除错题接口。
 */

const wzh_model = require('../models/wzh_bbModel');
const { wzh_ok, wzh_fail, wzh_mapWord } = require('./wzh_bbCommon');

/**
 * 功能名称：wzh_shuffle
 * 功能简介：Fisher-Yates 洗牌算法，原地打乱数组并返回该数组；
 *           用于随机抽题与打乱选项顺序。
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
 * 功能名称：wzh_quiz
 * 功能简介：GET /api/bb/quiz?book_id=&count=10。随机取词，偶数位出选择题
 *           （4 个释义选项，干扰项取自其他单词），奇数位出拼写题；
 *           返回 questions 数组。
 */
async function wzh_quiz(wzh_req, wzh_res) {
  var wzh_bookId = String(wzh_req.query.book_id || '').trim();
  var wzh_count = parseInt(wzh_req.query.count, 10);
  if (!Number.isFinite(wzh_count) || wzh_count < 1) {
    wzh_count = 10;
  }
  if (wzh_count > 30) {
    wzh_count = 30;
  }

  var wzh_rows = await wzh_model.wzh_listWordsByBook(wzh_bookId);

  if (!wzh_rows.length) {
    return wzh_ok(wzh_res, { questions: [] });
  }

  // 全部候选释义池：用于生成选择题干扰项（同库其他词）
  var wzh_allRows = await wzh_model.wzh_listWordMeanings();

  var wzh_picked = wzh_shuffle(wzh_rows.slice()).slice(0, Math.min(wzh_count, wzh_rows.length));
  var wzh_questions = [];

  for (var wzh_i = 0; wzh_i < wzh_picked.length; wzh_i++) {
    var wzh_word = wzh_mapWord(wzh_picked[wzh_i]);

    if (wzh_i % 2 === 0) {
      // 选择题：正确释义 + 3 个来自其他单词的不重复释义
      var wzh_meaningSet = {};
      wzh_meaningSet[wzh_word.meaning] = true;
      var wzh_distractors = [];
      var wzh_candidates = wzh_shuffle(wzh_allRows.slice());
      for (var wzh_k = 0; wzh_k < wzh_candidates.length && wzh_distractors.length < 3; wzh_k++) {
        var wzh_candidate = wzh_candidates[wzh_k];
        if (wzh_candidate.id === wzh_word.id) {
          continue;
        }
        var wzh_candidateMeaning = String(wzh_candidate.meaning || '').trim();
        if (!wzh_candidateMeaning || wzh_meaningSet[wzh_candidateMeaning]) {
          continue;
        }
        wzh_meaningSet[wzh_candidateMeaning] = true;
        wzh_distractors.push(wzh_candidateMeaning);
      }

      var wzh_options = wzh_shuffle([wzh_word.meaning].concat(wzh_distractors));
      wzh_questions.push({
        wordId: wzh_word.id,
        type: 'choice',
        word: wzh_word.word,
        options: wzh_options,
        answerIndex: wzh_options.indexOf(wzh_word.meaning),
        meaning: wzh_word.meaning
      });
    } else {
      // 拼写题：给中文释义与音标，前端输入英文单词
      wzh_questions.push({
        wordId: wzh_word.id,
        type: 'spell',
        meaning: wzh_word.meaning,
        phonetic: wzh_word.phoneticUs || wzh_word.phoneticUk || '',
        answer: wzh_word.word
      });
    }
  }

  return wzh_ok(wzh_res, { questions: wzh_questions });
}

/**
 * 功能名称：wzh_quizSubmit
 * 功能简介：POST /api/bb/quiz/submit。逐题判分：拼写题以服务端单词为准比对，
 *           选择题以给定 correct 为准；错误写入/累加 wzh_bb_wrong；
 *           返回得分、正确率与错题列表。
 */
async function wzh_quizSubmit(wzh_req, wzh_res) {
  var wzh_userId = wzh_req.wzh_user.id;
  var wzh_answers = (wzh_req.body || {}).answers;

  if (!Array.isArray(wzh_answers) || !wzh_answers.length) {
    return wzh_fail(wzh_res, 'answers 不能为空，请提交本次答题结果');
  }

  // 一次性查出本次涉及的全部单词，避免逐题查询
  var wzh_ids = [];
  var wzh_seen = {};
  wzh_answers.forEach(function (wzh_item) {
    var wzh_id = String((wzh_item && wzh_item.wordId) || '').trim();
    if (wzh_id && !wzh_seen[wzh_id]) {
      wzh_seen[wzh_id] = true;
      wzh_ids.push(wzh_id);
    }
  });

  var wzh_wordMap = {};
  if (wzh_ids.length) {
    var wzh_wordRows = await wzh_model.wzh_listWordsByIds(wzh_ids);
    wzh_wordRows.forEach(function (wzh_row) {
      wzh_wordMap[wzh_row.id] = wzh_row;
    });
  }

  var wzh_score = 0;
  var wzh_wrong = [];

  for (var wzh_i = 0; wzh_i < wzh_answers.length; wzh_i++) {
    var wzh_answer = wzh_answers[wzh_i] || {};
    var wzh_wordId = String(wzh_answer.wordId || '').trim();
    var wzh_word = wzh_wordMap[wzh_wordId];
    if (!wzh_word) {
      continue;
    }

    var wzh_type = wzh_answer.type === 'spell' ? 'spell' : 'choice';
    var wzh_given = wzh_answer.given;
    var wzh_isCorrect;

    if (wzh_type === 'spell') {
      // 拼写题不信任前端 correct，直接与数据库单词做忽略大小写比对
      wzh_isCorrect = typeof wzh_given === 'string' &&
        wzh_given.trim().toLowerCase() === String(wzh_word.word).toLowerCase();
    } else if (typeof wzh_given === 'string' && wzh_given.trim()) {
      // 选择题若传的是释义文本，直接比对释义
      wzh_isCorrect = wzh_given.trim() === wzh_word.meaning || wzh_given.trim() === wzh_word.meaning_short;
    } else {
      // 选择题传的是选项下标：无法还原选项顺序，采用前端判定的 correct
      wzh_isCorrect = wzh_answer.correct === true;
    }

    if (wzh_isCorrect) {
      wzh_score += 1;
    } else {
      wzh_wrong.push({
        wordId: wzh_word.id,
        word: wzh_word.word,
        meaning: wzh_word.meaning
      });
      await wzh_model.wzh_upsertWrong(wzh_userId, wzh_word.id);
    }
  }

  var wzh_total = wzh_answers.length;
  var wzh_accuracy = wzh_total ? Math.round((wzh_score / wzh_total) * 100) : 0;

  return wzh_ok(wzh_res, {
    score: wzh_score,
    total: wzh_total,
    accuracy: wzh_accuracy,
    wrong: wzh_wrong
  });
}

/**
 * 功能名称：wzh_wrongList
 * 功能简介：GET /api/bb/wrong。联查单词表返回当前用户的错题本，
 *           按最近答错时间倒序，含错误次数与音标。
 */
async function wzh_wrongList(wzh_req, wzh_res) {
  var wzh_rows = await wzh_model.wzh_listWrong(wzh_req.wzh_user.id);

  var wzh_list = wzh_rows.map(function (wzh_row) {
    return {
      wordId: wzh_row.word_id,
      word: wzh_row.word,
      meaning: wzh_row.meaning,
      phonetic: wzh_row.phonetic_us || wzh_row.phonetic_uk || '',
      wrongCount: Number(wzh_row.wrong_count || 0),
      lastWrongAt: wzh_row.last_wrong_at
    };
  });

  return wzh_ok(wzh_res, { list: wzh_list });
}

/**
 * 功能名称：wzh_wrongDelete
 * 功能简介：DELETE /api/bb/wrong/:wordId。删除当前用户的一条错题记录；
 *           返回 {deleted} 表示是否真的删掉了记录。
 */
async function wzh_wrongDelete(wzh_req, wzh_res) {
  var wzh_wordId = String(wzh_req.params.wordId || '').trim();
  if (!wzh_wordId) {
    return wzh_fail(wzh_res, '缺少 wordId');
  }

  var wzh_result = await wzh_model.wzh_deleteWrong(wzh_req.wzh_user.id, wzh_wordId);

  return wzh_ok(wzh_res, { deleted: wzh_result.affectedRows > 0 });
}

module.exports = {
  wzh_quiz: wzh_quiz,
  wzh_quizSubmit: wzh_quizSubmit,
  wzh_wrongList: wzh_wrongList,
  wzh_wrongDelete: wzh_wrongDelete
};
