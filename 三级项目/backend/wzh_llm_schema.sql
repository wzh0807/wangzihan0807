-- 姓名：王子涵 | 学号：0807 | 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
--
-- 功能名称：LLM 知识库建表脚本
-- 功能简介：把原先写入 backend/data/wzh_kb.json 的知识库改为 MySQL 存储，
--           文件元信息与文本分块分别落在两张表，删除文件时级联删除分块。
-- 使用方式：在 wzh_wb_schema.sql 之后执行；本文件可反复执行。

SET NAMES utf8mb4;

USE wzh_fullstack;

DROP TABLE IF EXISTS wzh_llm_kb_chunk;
DROP TABLE IF EXISTS wzh_llm_kb_file;

-- 知识库文件：一条上传记录对应一行，id 形如 kb_1734xxxx_ab12
CREATE TABLE wzh_llm_kb_file (
  id VARCHAR(40) NOT NULL COMMENT '文件 id',
  name VARCHAR(120) NOT NULL COMMENT '文件名',
  size INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '文件字节数',
  char_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '字符数',
  chunk_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '切块数量',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
  PRIMARY KEY (id),
  KEY idx_kb_file_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='LLM 知识库文件';

-- 知识库分块：按 file_id + chunk_index 唯一，文本内容存 TEXT
CREATE TABLE wzh_llm_kb_chunk (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  file_id VARCHAR(40) NOT NULL COMMENT '所属文件 id',
  chunk_index INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '块序号，从 0 开始',
  content TEXT NOT NULL COMMENT '分块正文',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_kb_chunk_file_index (file_id, chunk_index),
  KEY idx_kb_chunk_file (file_id),
  CONSTRAINT fk_kb_chunk_file FOREIGN KEY (file_id)
    REFERENCES wzh_llm_kb_file (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='LLM 知识库文本分块';
