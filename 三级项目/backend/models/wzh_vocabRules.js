/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_vocabRules 词汇校验与去重规则
 * 功能简介：只做纯函数处理，不访问数据库：
 *           1) wzh_vocabNormalize 把外部传入的词汇整理成入库字段并逐项校验；
 *           2) wzh_vocabDedupeKey 生成「词书 + 单词」去重键；
 *           3) wzh_vocabPlanImport 根据已有键集合规划批量导入，区分可入库、
 *              重复与非法数据，供模型层在一个事务里执行。
 */

var wzh_vocab_MAX_TAGS = 10;
var wzh_vocab_MAX_TAG_LEN = 20;
var wzh_vocab_MAX_EXAMPLES = 20;
var wzh_vocab_WORD_PATTERN = /^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F' .-]{0,63}$/;

/**
 * 功能名称：wzh_vocabText
 * 功能简介：把任意值转成去首尾空格的字符串，null/undefined 返回空串。
 */
function wzh_vocabText(wzh_value) {
  if (wzh_value === null || wzh_value === undefined) return '';
  return String(wzh_value).trim();
}

/**
 * 功能名称：wzh_vocabJson
 * 功能简介：把数组/对象序列化成 JSON 字符串；字符串原样保留，
 *           空值返回空串，序列化失败返回空串。
 */
function wzh_vocabJson(wzh_value) {
  if (wzh_value === null || wzh_value === undefined || wzh_value === '') return '';
  if (typeof wzh_value === 'string') return wzh_value;
  try {
    return JSON.stringify(wzh_value);
  } catch (wzh_err) {
    return '';
  }
}

/**
 * 功能名称：wzh_vocabTagList
 * 功能简介：把数组或「逗号分隔字符串」整理成标签数组：去空、去重、限量；
 *           返回 { tags, errors }，errors 记录超长或超量的原因。
 */
function wzh_vocabTagList(wzh_value) {
  var wzh_raw = [];
  if (Array.isArray(wzh_value)) {
    wzh_raw = wzh_value;
  } else if (typeof wzh_value === 'string') {
    wzh_raw = wzh_value.split(/[,，;；]/);
  }

  var wzh_errors = [];
  var wzh_seen = {};
  var wzh_tags = [];
  wzh_raw.forEach(function (wzh_tag) {
    var wzh_text = wzh_vocabText(wzh_tag);
    if (!wzh_text || wzh_seen[wzh_text]) return;
    if (wzh_text.length > wzh_vocab_MAX_TAG_LEN) {
      wzh_errors.push('标签「' + wzh_text + '」超过 ' + wzh_vocab_MAX_TAG_LEN + ' 个字符');
      return;
    }
    wzh_seen[wzh_text] = true;
    wzh_tags.push(wzh_text);
  });

  if (wzh_tags.length > wzh_vocab_MAX_TAGS) {
    wzh_errors.push('标签最多 ' + wzh_vocab_MAX_TAGS + ' 个');
    wzh_tags = wzh_tags.slice(0, wzh_vocab_MAX_TAGS);
  }
  return { tags: wzh_tags, errors: wzh_errors };
}

/**
 * 功能名称：wzh_vocabExampleList
 * 功能简介：把例句整理成 [{en,cn}]：支持对象、字符串与 JSON 字符串；
 *           去掉英文为空的条目，最多保留 20 条，返回 { list, errors }。
 */
function wzh_vocabExampleList(wzh_value) {
  if (wzh_value === null || wzh_value === undefined || wzh_value === '') {
    return { list: [], errors: [] };
  }
  var wzh_source = wzh_value;
  if (typeof wzh_value === 'string') {
    var wzh_text = wzh_value.trim();
    if (!wzh_text) return { list: [], errors: [] };
    try {
      wzh_source = JSON.parse(wzh_text);
    } catch (wzh_err) {
      return { list: [], errors: ['例句 examples 不是合法的 JSON'] };
    }
  }
  if (!Array.isArray(wzh_source)) {
    return { list: [], errors: ['例句 examples 必须是数组'] };
  }

  var wzh_errors = [];
  var wzh_list = [];
  wzh_source.forEach(function (wzh_item, wzh_index) {
    if (wzh_list.length >= wzh_vocab_MAX_EXAMPLES) return;
    var wzh_en = '';
    var wzh_cn = '';
    if (typeof wzh_item === 'string') {
      wzh_en = wzh_item;
    } else if (wzh_item && typeof wzh_item === 'object') {
      wzh_en = wzh_vocabText(wzh_item.en || wzh_item.english);
      wzh_cn = wzh_vocabText(wzh_item.cn || wzh_item.chinese);
    }
    if (!wzh_en) {
      wzh_errors.push('第 ' + (wzh_index + 1) + ' 条例句缺少英文内容');
      return;
    }
    if (wzh_en.length > 500 || wzh_cn.length > 500) {
      wzh_errors.push('第 ' + (wzh_index + 1) + ' 条例句超过 500 个字符');
      return;
    }
    wzh_list.push({ en: wzh_en, cn: wzh_cn });
  });
  return { list: wzh_list, errors: wzh_errors };
}

/**
 * 功能名称：wzh_vocabNormalize
 * 功能简介：校验并整理一条词汇，返回 { ok, errors, value }；
 *           value 里的字段与 wzh_wb_word 表一一对应，可直接入库。
 *           校验项：单词拼写与长度、所属词书、释义、难度 1~5、标签与例句格式。
 */
function wzh_vocabNormalize(wzh_raw) {
  var wzh_input = wzh_raw && typeof wzh_raw === 'object' ? wzh_raw : {};
  var wzh_errors = [];

  var wzh_word = wzh_vocabText(wzh_input.word);
  if (!wzh_word) {
    wzh_errors.push('单词 word 不能为空');
  } else if (!wzh_vocab_WORD_PATTERN.test(wzh_word)) {
    wzh_errors.push('单词 word 只能包含英文字母、空格、连字符、撇号或句点，且以字母开头');
  }

  var wzh_bookId = wzh_vocabText(wzh_input.book_id);
  if (!wzh_bookId) {
    wzh_errors.push('所属词书 book_id 不能为空');
  } else if (wzh_bookId.length > 32) {
    wzh_errors.push('所属词书 book_id 不能超过 32 个字符');
  }

  var wzh_meaning = wzh_vocabText(wzh_input.meaning);
  if (!wzh_meaning) {
    wzh_errors.push('释义 meaning 不能为空');
  } else if (wzh_meaning.length > 255) {
    wzh_errors.push('释义 meaning 不能超过 255 个字符');
  }

  var wzh_meaningShort = wzh_vocabText(wzh_input.meaning_short);
  if (wzh_meaningShort.length > 64) {
    wzh_errors.push('简短释义 meaning_short 不能超过 64 个字符');
  }

  var wzh_pos = wzh_vocabJson(wzh_input.pos);
  if (wzh_pos.length > 255) {
    wzh_errors.push('词性 pos 不能超过 255 个字符');
  }

  var wzh_difficulty = parseInt(wzh_input.difficulty, 10);
  if (!Number.isFinite(wzh_difficulty)) wzh_difficulty = 1;
  if (wzh_difficulty < 1 || wzh_difficulty > 5) {
    wzh_errors.push('难度 difficulty 必须是 1~5 的整数');
    wzh_difficulty = 1;
  }

  var wzh_frequency = parseInt(wzh_input.frequency, 10);
  if (!Number.isFinite(wzh_frequency) || wzh_frequency < 0) wzh_frequency = 0;

  var wzh_tagResult = wzh_vocabTagList(wzh_input.tags);
  wzh_tagResult.errors.forEach(function (wzh_msg) { wzh_errors.push(wzh_msg); });

  var wzh_exampleResult = wzh_vocabExampleList(wzh_input.examples);
  wzh_exampleResult.errors.forEach(function (wzh_msg) { wzh_errors.push(wzh_msg); });

  var wzh_derivatives = wzh_vocabJson(wzh_input.derivatives);
  if (wzh_derivatives.length > 4000) {
    wzh_errors.push('派生词 derivatives 内容过长');
  }

  var wzh_phoneticUk = wzh_vocabText(wzh_input.phonetic_uk);
  var wzh_phoneticUs = wzh_vocabText(wzh_input.phonetic_us);
  if (wzh_phoneticUk.length > 64) wzh_errors.push('英式音标不能超过 64 个字符');
  if (wzh_phoneticUs.length > 64) wzh_errors.push('美式音标不能超过 64 个字符');

  var wzh_root = wzh_vocabText(wzh_input.root);
  if (wzh_root.length > 128) wzh_errors.push('词根 root 不能超过 128 个字符');

  var wzh_unit = wzh_vocabText(wzh_input.unit);
  if (wzh_unit.length > 64) wzh_errors.push('单元 unit 不能超过 64 个字符');

  var wzh_categoryId = wzh_vocabText(wzh_input.category_id);
  if (wzh_categoryId.length > 32) wzh_errors.push('分类 category_id 不能超过 32 个字符');

  return {
    ok: wzh_errors.length === 0,
    errors: wzh_errors,
    value: {
      word: wzh_word,
      book_id: wzh_bookId,
      category_id: wzh_categoryId,
      unit: wzh_unit,
      phonetic_uk: wzh_phoneticUk,
      phonetic_us: wzh_phoneticUs,
      pos: wzh_pos,
      meaning: wzh_meaning,
      meaning_short: wzh_meaningShort,
      root: wzh_root,
      derivatives: wzh_derivatives,
      examples: JSON.stringify(wzh_exampleResult.list),
      frequency: wzh_frequency,
      difficulty: wzh_difficulty,
      tags: wzh_tagResult.tags.join(',')
    }
  };
}

/**
 * 功能名称：wzh_vocabDedupeKey
 * 功能简介：生成去重键「小写词书 id::小写单词」，同一本词书内不区分大小写；
 *           词书为空时返回空串，调用方据此判定数据不完整。
 */
function wzh_vocabDedupeKey(wzh_bookId, wzh_word) {
  var wzh_book = wzh_vocabText(wzh_bookId).toLowerCase();
  var wzh_text = wzh_vocabText(wzh_word).toLowerCase();
  if (!wzh_book || !wzh_text) return '';
  return wzh_book + '::' + wzh_text;
}

/**
 * 功能名称：wzh_vocabPlanImport
 * 功能简介：批量导入规划——逐条校验，剔除批次内重复与数据库已存在的键，
 *           返回 { ok, invalid, duplicates, valid }。
 *           ok 为 false 表示存在非法数据，模型层会整批拒绝，保证原子性。
 */
function wzh_vocabPlanImport(wzh_existingKeys, wzh_items) {
  var wzh_existing = wzh_existingKeys || {};
  var wzh_list = Array.isArray(wzh_items) ? wzh_items : [];
  var wzh_seen = {};
  var wzh_invalid = [];
  var wzh_duplicates = [];
  var wzh_valid = [];

  wzh_list.forEach(function (wzh_raw, wzh_index) {
    var wzh_result = wzh_vocabNormalize(wzh_raw);
    if (!wzh_result.ok) {
      wzh_invalid.push({ index: wzh_index, word: wzh_vocabText(wzh_raw && wzh_raw.word), errors: wzh_result.errors });
      return;
    }
    var wzh_key = wzh_vocabDedupeKey(wzh_result.value.book_id, wzh_result.value.word);
    if (wzh_seen[wzh_key]) {
      wzh_duplicates.push({ index: wzh_index, word: wzh_result.value.word, reason: '同一批次内重复' });
      return;
    }
    wzh_seen[wzh_key] = true;
    if (wzh_existing[wzh_key]) {
      wzh_duplicates.push({ index: wzh_index, word: wzh_result.value.word, reason: '数据库中已存在' });
      return;
    }
    wzh_valid.push({ index: wzh_index, value: wzh_result.value });
  });

  return {
    ok: wzh_invalid.length === 0,
    invalid: wzh_invalid,
    duplicates: wzh_duplicates,
    valid: wzh_valid
  };
}

module.exports = {
  wzh_vocabNormalize: wzh_vocabNormalize,
  wzh_vocabDedupeKey: wzh_vocabDedupeKey,
  wzh_vocabPlanImport: wzh_vocabPlanImport,
  wzh_vocabTagList: wzh_vocabTagList,
  wzh_vocabExampleList: wzh_vocabExampleList
};
