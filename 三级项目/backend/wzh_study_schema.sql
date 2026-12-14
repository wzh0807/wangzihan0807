-- 姓名：王子涵 | 学号：0807 | 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
--
-- 功能名称：学习进度与词汇记忆建表脚本
-- 功能简介：在 wzh_fullstack 数据库中重建学习计划、记忆记录、每日统计、
--           学习设置/偏好、打卡、生词本、已掌握、笔记、自定义词书、
--           句库、搜索历史与单词游戏最高分共 14 张表，字符集统一 utf8mb4。
-- 使用方式：先执行 wzh_wb_schema.sql 与 wzh_wb_seed.sql，再执行本文件；
--           本文件可反复执行（会先按依赖顺序删除旧表）。

SET NAMES utf8mb4;

USE wzh_fullstack;

-- 按依赖关系倒序删除，便于反复重建
DROP TABLE IF EXISTS wzh_wb_custom_book_word;
DROP TABLE IF EXISTS wzh_wb_custom_book;
DROP TABLE IF EXISTS wzh_wb_game_best;
DROP TABLE IF EXISTS wzh_wb_search_history;
DROP TABLE IF EXISTS wzh_wb_sentence;
DROP TABLE IF EXISTS wzh_wb_note;
DROP TABLE IF EXISTS wzh_wb_mastered;
DROP TABLE IF EXISTS wzh_wb_wordbook;
DROP TABLE IF EXISTS wzh_wb_checkin;
DROP TABLE IF EXISTS wzh_wb_study_pref;
DROP TABLE IF EXISTS wzh_wb_study_setting;
DROP TABLE IF EXISTS wzh_wb_study_day;
DROP TABLE IF EXISTS wzh_wb_study_record;
DROP TABLE IF EXISTS wzh_wb_study_plan;

-- 学习计划：每个用户一条，记录在学词书、每日新词上限与复习上限
CREATE TABLE wzh_wb_study_plan (
  user_id INT NOT NULL COMMENT '用户 id，对应 wzh_wb_user.id',
  book_id VARCHAR(32) NOT NULL COMMENT '在学词书 id，对应 wzh_wb_book.id',
  new_per_day TINYINT UNSIGNED NOT NULL DEFAULT 20 COMMENT '每日新词上限',
  review_limit SMALLINT UNSIGNED NOT NULL DEFAULT 60 COMMENT '每日复习上限',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  KEY idx_plan_book (book_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户学习计划';

-- 记忆记录：每个用户每个单词一条，stage 对应 0/1/2/4/7/15/30 天间隔阶梯
CREATE TABLE wzh_wb_study_record (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户 id',
  word_id VARCHAR(32) NOT NULL COMMENT '单词 id',
  stage TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '记忆阶段 0~6',
  due_date DATE NOT NULL COMMENT '下次复习日期',
  first_date DATE NOT NULL COMMENT '首次学习日期',
  last_date DATE NOT NULL COMMENT '最近学习日期',
  reviews INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '累计复习次数',
  lapses INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '累计遗忘次数',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_record_user_word (user_id, word_id),
  KEY idx_record_user_due (user_id, due_date),
  KEY idx_record_word (word_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户单词记忆记录';

-- 每日统计：新学、复习、认识、测验题数与答对数
CREATE TABLE wzh_wb_study_day (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户 id',
  day DATE NOT NULL COMMENT '统计日期',
  new_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '当日新学词数',
  review_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '当日复习词数',
  known_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '当日选择「认识」的次数',
  quiz_total INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '当日测验题数',
  quiz_right INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '当日测验答对数',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_day_user_day (user_id, day),
  KEY idx_day_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户每日学习统计';

-- 学习设置：发音口音、语速、主题、提醒与每日新词数
CREATE TABLE wzh_wb_study_setting (
  user_id INT NOT NULL COMMENT '用户 id',
  accent ENUM('us','uk') NOT NULL DEFAULT 'us' COMMENT '发音口音',
  rate DECIMAL(3,2) NOT NULL DEFAULT 0.90 COMMENT '朗读语速',
  theme ENUM('paper','night') NOT NULL DEFAULT 'paper' COMMENT '界面主题',
  remind TINYINT(1) NOT NULL DEFAULT 1 COMMENT '是否开启学习提醒',
  remind_time CHAR(5) NOT NULL DEFAULT '20:00' COMMENT '提醒时间 HH:mm',
  new_per_day TINYINT UNSIGNED NOT NULL DEFAULT 20 COMMENT '每日新词数',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户学习设置';

-- 学习偏好：自动发音、拼写提示、听音选义、拆分助记、混淆辨析与每组复习数
CREATE TABLE wzh_wb_study_pref (
  user_id INT NOT NULL COMMENT '用户 id',
  auto_speak TINYINT(1) NOT NULL DEFAULT 1 COMMENT '自动发音',
  spell_hint TINYINT(1) NOT NULL DEFAULT 1 COMMENT '拼写提示',
  listen_type TINYINT(1) NOT NULL DEFAULT 0 COMMENT '听音选义题型',
  split_mnemonic TINYINT(1) NOT NULL DEFAULT 1 COMMENT '拆分助记',
  confuse TINYINT(1) NOT NULL DEFAULT 1 COMMENT '混淆项辨析',
  review_limit SMALLINT UNSIGNED NOT NULL DEFAULT 20 COMMENT '每组复习词数',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户学习偏好';

-- 打卡：每个用户每天最多一条
CREATE TABLE wzh_wb_checkin (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户 id',
  day DATE NOT NULL COMMENT '打卡日期',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_checkin_user_day (user_id, day),
  KEY idx_checkin_user (user_id, day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户学习打卡';

-- 生词本：同一用户同一单词只能收藏一次
CREATE TABLE wzh_wb_wordbook (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户 id',
  word_id VARCHAR(32) NOT NULL COMMENT '单词 id',
  word VARCHAR(64) NOT NULL DEFAULT '' COMMENT '单词原文',
  meaning VARCHAR(255) NOT NULL DEFAULT '' COMMENT '中文释义',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_wordbook_user_word (user_id, word_id),
  KEY idx_wordbook_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户生词本';

-- 已掌握：标记后学习与复习队列跳过该单词
CREATE TABLE wzh_wb_mastered (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户 id',
  word_id VARCHAR(32) NOT NULL COMMENT '单词 id',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_mastered_user_word (user_id, word_id),
  KEY idx_mastered_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户已掌握单词';

-- 单词笔记：每个用户每个单词一条，文本清空时删除
CREATE TABLE wzh_wb_note (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户 id',
  word_id VARCHAR(32) NOT NULL COMMENT '单词 id',
  word VARCHAR(64) NOT NULL DEFAULT '' COMMENT '单词原文',
  content TEXT NOT NULL COMMENT '笔记正文',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_note_user_word (user_id, word_id),
  KEY idx_note_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户单词笔记';

-- 自定义词书：id 为自增整数，接口层输出为 custom_<id>
CREATE TABLE wzh_wb_custom_book (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户 id',
  name VARCHAR(64) NOT NULL COMMENT '词书名称',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_book_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户自定义词书';

-- 自定义词书单词：id 为自增整数，接口层输出为 cw_<id>；
-- 词书删除时级联删除单词，避免孤立数据
CREATE TABLE wzh_wb_custom_book_word (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  book_id INT UNSIGNED NOT NULL COMMENT '自定义词书 id',
  word VARCHAR(64) NOT NULL COMMENT '单词',
  meaning VARCHAR(255) NOT NULL DEFAULT '' COMMENT '中文释义',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_book_word_book (book_id),
  CONSTRAINT fk_book_word_book FOREIGN KEY (book_id)
    REFERENCES wzh_wb_custom_book (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户自定义词书单词';

-- 句库：用户保存的例句与翻译
CREATE TABLE wzh_wb_sentence (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户 id',
  word VARCHAR(64) NOT NULL DEFAULT '' COMMENT '所属单词',
  en_sentence VARCHAR(255) NOT NULL COMMENT '英文例句',
  cn_sentence VARCHAR(255) NOT NULL DEFAULT '' COMMENT '中文翻译',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sentence_user (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户句库';

-- 搜索历史：每个用户每个关键词一条，接口层只保留最近 8 条
CREATE TABLE wzh_wb_search_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户 id',
  keyword VARCHAR(64) NOT NULL COMMENT '搜索关键词',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_history_user_keyword (user_id, keyword),
  KEY idx_history_user_time (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户搜索历史';

-- 单词闪电战最高分：每个用户一条
CREATE TABLE wzh_wb_game_best (
  user_id INT NOT NULL COMMENT '用户 id',
  best_score INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '历史最高分',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户单词游戏最高分';
