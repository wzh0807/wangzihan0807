-- 姓名：王子涵 | 学号：0807 | 时间：2026-12-02 | 大模型：DeepSeek-V4.1-Flash
--
-- 功能名称：背单词模块建表脚本
-- 功能简介：在 wzh_fullstack 数据库中重建背单词所需的 6 张表
--           （分类、词书、单词、用户、登录令牌、收藏），字符集统一 utf8mb4。
-- 使用方式：先执行本文件，再执行 wzh_wb_seed.sql 导入种子数据。

SET NAMES utf8mb4;

USE wzh_fullstack;

-- 按依赖关系倒序删除，便于反复重建
DROP TABLE IF EXISTS wzh_wb_favorite;
DROP TABLE IF EXISTS wzh_wb_token;
DROP TABLE IF EXISTS wzh_wb_word;
DROP TABLE IF EXISTS wzh_wb_book;
DROP TABLE IF EXISTS wzh_wb_user;
DROP TABLE IF EXISTS wzh_wb_category;

-- 词书分类：如考试进阶、出国留学、日常口语、职场商务
CREATE TABLE wzh_wb_category (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  sort INT DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 词书：一个分类下挂多本词书
CREATE TABLE wzh_wb_book (
  id VARCHAR(32) PRIMARY KEY,
  category_id VARCHAR(32),
  name VARCHAR(64) NOT NULL,
  level VARCHAR(32),
  cover VARCHAR(255),
  total_words INT DEFAULT 0,
  learned INT DEFAULT 0,
  progress INT DEFAULT 0,
  rating DECIMAL(3,1) DEFAULT 0,
  users INT DEFAULT 0,
  tags VARCHAR(255),
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 单词：pos / derivatives / examples 以 JSON 字符串存储
-- category_id / unit / tags 供词汇扩充模块做分类、单元与标签检索；
-- uk_book_word 保证同一本词书内单词不重复，idx_* 提升检索与筛选效率。
CREATE TABLE wzh_wb_word (
  id VARCHAR(32) PRIMARY KEY,
  book_id VARCHAR(32),
  category_id VARCHAR(32),
  unit VARCHAR(64),
  word VARCHAR(64) NOT NULL,
  phonetic_uk VARCHAR(64),
  phonetic_us VARCHAR(64),
  pos VARCHAR(32),
  meaning VARCHAR(255) NOT NULL,
  meaning_short VARCHAR(64),
  root VARCHAR(128),
  derivatives TEXT,
  examples TEXT,
  frequency INT DEFAULT 0,
  difficulty TINYINT DEFAULT 1,
  tags VARCHAR(255),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_book_word (book_id, word),
  KEY idx_word (word),
  KEY idx_category (category_id),
  KEY idx_difficulty (difficulty),
  KEY idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 用户：password_hash 存 scrypt 的「salt:hash」，role 区分普通用户与管理员
CREATE TABLE wzh_wb_user (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(32) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nickname VARCHAR(32),
  avatar VARCHAR(255),
  role VARCHAR(16) DEFAULT 'user',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 登录令牌：每个 token 一条记录，过期后由中间件清理
CREATE TABLE wzh_wb_token (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 收藏：同一用户对同一单词只能收藏一次
CREATE TABLE wzh_wb_favorite (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  word_id VARCHAR(32) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_word (user_id, word_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
