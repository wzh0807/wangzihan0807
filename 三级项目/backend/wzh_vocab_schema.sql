-- 姓名：王子涵 | 学号：24001010807 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
--
-- 功能名称：词汇扩充模块表结构升级脚本
-- 功能简介：在已有 wzh_wb_word 表上补充 分类、单元、标签、更新时间 字段，
--           清理同词书内的重复单词后建立唯一键，并增加常用检索索引。
-- 使用方式：已执行过 wzh_wb_schema.sql 的数据库只需执行本文件一次；
--           全新环境直接执行 wzh_wb_schema.sql 即可（已包含这些字段与索引）。

SET NAMES utf8mb4;

USE wzh_fullstack;

-- 1. 先把旧数据规整到新字段约束内，避免修改列定义时失败
UPDATE wzh_wb_word SET meaning = '' WHERE meaning IS NULL;
UPDATE wzh_wb_word SET difficulty = 1 WHERE difficulty IS NULL OR difficulty < 1;
UPDATE wzh_wb_word SET difficulty = 5 WHERE difficulty > 5;

-- 2. 补充字段（difficulty 收敛为 1~5 的 TINYINT）
ALTER TABLE wzh_wb_word
  ADD COLUMN category_id VARCHAR(32) NULL AFTER book_id,
  ADD COLUMN unit VARCHAR(64) NULL AFTER category_id,
  ADD COLUMN tags VARCHAR(255) NULL AFTER difficulty,
  ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at,
  MODIFY COLUMN difficulty TINYINT DEFAULT 1,
  MODIFY COLUMN meaning VARCHAR(255) NOT NULL;

-- 3. 清理同一本词书内的重复单词，只保留 id 最小的一条
DELETE wzh_old
  FROM wzh_wb_word wzh_old
  JOIN wzh_wb_word wzh_keep
    ON wzh_keep.book_id = wzh_old.book_id
   AND wzh_keep.word = wzh_old.word
   AND wzh_keep.id < wzh_old.id;

-- 4. 同词书内单词唯一 + 检索索引
ALTER TABLE wzh_wb_word
  ADD UNIQUE KEY uk_book_word (book_id, word),
  ADD KEY idx_word (word),
  ADD KEY idx_category (category_id),
  ADD KEY idx_difficulty (difficulty),
  ADD KEY idx_created (created_at);
