/**
 * 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 *
 * 功能名称：wzh_vocabController 词汇扩充控制器
 * 功能简介：处理词汇的分页查询、详情、新增、修改、删除与批量导入；
 *           统一返回 { code, msg, data }，校验失败时把具体原因放在 data.errors。
 */

const wzh_model = require('../models/wzh_vocabModel');

/**
 * 功能名称：wzh_vocabErrors
 * 功能简介：把模型返回的 errors 数组拼成一句可读提示。
 */
function wzh_vocabErrors(wzh_errors) {
  var wzh_list = Array.isArray(wzh_errors) ? wzh_errors : [];
  return wzh_list.length ? wzh_list.join('；') : '请求处理失败';
}

/**
 * 功能名称：wzh_vocabList
 * 功能简介：GET /api/wb/vocab，按关键词、词书、分类、单元、难度、标签分页查询。
 */
async function wzh_vocabList(wzh_req, wzh_res) {
  try {
    var wzh_data = await wzh_model.wzh_vocabList({
      kw: wzh_req.query.kw,
      book_id: wzh_req.query.book_id,
      category_id: wzh_req.query.category_id,
      unit: wzh_req.query.unit,
      difficulty: wzh_req.query.difficulty,
      tag: wzh_req.query.tag,
      page: wzh_req.query.page,
      size: wzh_req.query.size
    });
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_data });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '词汇查询失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_vocabDetail
 * 功能简介：GET /api/wb/vocab/:id，返回单个词汇详情；不存在时提示 404 语义。
 */
async function wzh_vocabDetail(wzh_req, wzh_res) {
  try {
    var wzh_row = await wzh_model.wzh_vocabGet(wzh_req.params.id);
    if (!wzh_row) {
      return wzh_res.json({ code: -1, msg: '词汇不存在：' + wzh_req.params.id, data: null });
    }
    wzh_res.json({ code: 0, msg: 'ok', data: wzh_row });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '词汇详情获取失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_vocabCreate
 * 功能简介：POST /api/admin/wb/vocab，新增一条词汇；重复或校验失败时返回原因。
 */
async function wzh_vocabCreate(wzh_req, wzh_res) {
  try {
    var wzh_result = await wzh_model.wzh_vocabCreate(wzh_req.body || {});
    if (!wzh_result.ok) {
      return wzh_res.json({
        code: -1,
        msg: wzh_vocabErrors(wzh_result.errors),
        data: { duplicated: !!wzh_result.duplicated, errors: wzh_result.errors || [] }
      });
    }
    wzh_res.json({ code: 0, msg: '词汇新增成功', data: { id: wzh_result.id } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '词汇新增失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_vocabUpdate
 * 功能简介：PUT /api/admin/wb/vocab/:id，局部更新词汇字段。
 */
async function wzh_vocabUpdate(wzh_req, wzh_res) {
  try {
    var wzh_result = await wzh_model.wzh_vocabUpdate(wzh_req.params.id, wzh_req.body || {});
    if (!wzh_result.ok) {
      return wzh_res.json({
        code: -1,
        msg: wzh_vocabErrors(wzh_result.errors),
        data: {
          notFound: !!wzh_result.notFound,
          duplicated: !!wzh_result.duplicated,
          errors: wzh_result.errors || []
        }
      });
    }
    wzh_res.json({ code: 0, msg: '词汇更新成功', data: { id: wzh_req.params.id } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '词汇更新失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_vocabDelete
 * 功能简介：DELETE /api/admin/wb/vocab/:id，删除词汇；不存在时返回提示。
 */
async function wzh_vocabDelete(wzh_req, wzh_res) {
  try {
    var wzh_result = await wzh_model.wzh_vocabDelete(wzh_req.params.id);
    if (!wzh_result.ok) {
      return wzh_res.json({ code: -1, msg: '词汇不存在：' + wzh_req.params.id, data: null });
    }
    wzh_res.json({ code: 0, msg: '词汇已删除', data: { id: wzh_req.params.id } });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '词汇删除失败：' + wzh_err.message, data: null });
  }
}

/**
 * 功能名称：wzh_vocabImport
 * 功能简介：POST /api/admin/wb/vocab/import，批量导入词汇；
 *           请求体支持 { items: [...] } 或直接传数组；
 *           任一条非法或词书不存在则整批不写入（事务回滚），重复词自动跳过。
 */
async function wzh_vocabImport(wzh_req, wzh_res) {
  var wzh_items = Array.isArray(wzh_req.body) ? wzh_req.body : (wzh_req.body && wzh_req.body.items);
  try {
    var wzh_result = await wzh_model.wzh_vocabImport(wzh_items);
    if (!wzh_result.ok) {
      return wzh_res.json({
        code: -1,
        msg: wzh_vocabErrors(wzh_result.errors),
        data: {
          invalid: wzh_result.invalid || [],
          duplicated: wzh_result.duplicated || []
        }
      });
    }
    wzh_res.json({
      code: 0,
      msg: '批量导入完成：新增 ' + wzh_result.inserted + ' 条，跳过重复 ' + wzh_result.duplicated.length + ' 条',
      data: wzh_result
    });
  } catch (wzh_err) {
    wzh_res.json({ code: -1, msg: '批量导入失败：' + wzh_err.message, data: null });
  }
}

module.exports = {
  wzh_vocabList: wzh_vocabList,
  wzh_vocabDetail: wzh_vocabDetail,
  wzh_vocabCreate: wzh_vocabCreate,
  wzh_vocabUpdate: wzh_vocabUpdate,
  wzh_vocabDelete: wzh_vocabDelete,
  wzh_vocabImport: wzh_vocabImport
};
