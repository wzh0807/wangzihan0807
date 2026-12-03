-- 作者：王子涵
-- 建立时间：2026-12-03
-- 使用模型：DeepSeek-V4.1-Flash
-- 功能名称：wzh_bubei 数据库建表脚本
-- 功能简介：创建 wzh_bubei 库及 8 张业务表（词书、单词、用户、令牌、学习进度、
--           错题、打卡、每日一句），含索引与外键；可反复执行重建。
-- 使用方式：mysql -uroot -p < wzh_bb_schema.sql
--           （Windows 下可写全路径，例如 & "D:\phpstudy_pro\Extensions\MySQL5.7.26\bin\mysql.exe" -uroot -p < 本文件）

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS wzh_bubei
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE wzh_bubei;

-- 按外键依赖倒序删除，方便反复重建
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS wzh_bb_checkin;
DROP TABLE IF EXISTS wzh_bb_wrong;
DROP TABLE IF EXISTS wzh_bb_progress;
DROP TABLE IF EXISTS wzh_bb_token;
DROP TABLE IF EXISTS wzh_bb_sentence;
DROP TABLE IF EXISTS wzh_bb_word;
DROP TABLE IF EXISTS wzh_bb_book;
DROP TABLE IF EXISTS wzh_bb_user;
SET FOREIGN_KEY_CHECKS = 1;

-- 词书：封面用两段渐变颜色，tag 区分考试/留学/口语/职场
CREATE TABLE wzh_bb_book (
  id VARCHAR(16) NOT NULL COMMENT '词书标识，如 cet4',
  name VARCHAR(64) NOT NULL COMMENT '词书名称',
  level VARCHAR(32) NOT NULL DEFAULT '' COMMENT '难度标签，如 CET-4',
  tag VARCHAR(32) NOT NULL DEFAULT '考试' COMMENT '分类标签：考试/留学/口语/职场',
  description VARCHAR(255) NOT NULL DEFAULT '' COMMENT '一句话简介',
  total_words INT NOT NULL DEFAULT 0 COMMENT '词书实际收录词数',
  cover_start VARCHAR(16) NOT NULL DEFAULT '#3ddc97' COMMENT '封面渐变起始色',
  cover_end VARCHAR(16) NOT NULL DEFAULT '#167a5b' COMMENT '封面渐变结束色',
  sort INT NOT NULL DEFAULT 0 COMMENT '词书墙排序，越小越靠前',
  PRIMARY KEY (id),
  KEY idx_wzh_bb_book_sort (sort)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='词书';

-- 单词：pos/derivatives/examples 存 JSON，字段名与前端约定一致
CREATE TABLE wzh_bb_word (
  id VARCHAR(16) NOT NULL COMMENT '单词标识，如 cet4001',
  word VARCHAR(64) NOT NULL COMMENT '英文单词',
  phonetic_uk VARCHAR(64) NOT NULL DEFAULT '' COMMENT '英式音标',
  phonetic_us VARCHAR(64) NOT NULL DEFAULT '' COMMENT '美式音标',
  pos JSON NULL COMMENT '词性数组，如 ["n","v"]',
  meaning VARCHAR(255) NOT NULL DEFAULT '' COMMENT '中文释义',
  meaning_short VARCHAR(64) NOT NULL DEFAULT '' COMMENT '简短释义',
  root VARCHAR(128) NOT NULL DEFAULT '' COMMENT '词根词缀说明',
  derivatives JSON NULL COMMENT '派生词数组',
  examples JSON NULL COMMENT '例句数组，元素为 {en,cn}',
  difficulty TINYINT NOT NULL DEFAULT 1 COMMENT '难度 1-3',
  book_id VARCHAR(16) NOT NULL COMMENT '所属词书 id',
  PRIMARY KEY (id),
  KEY idx_wzh_bb_word_book (book_id),
  KEY idx_wzh_bb_word_difficulty (difficulty),
  CONSTRAINT fk_wzh_bb_word_book FOREIGN KEY (book_id)
    REFERENCES wzh_bb_book (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='单词';

-- 用户：password_hash 存「盐:scrypt哈希」，绝不存明文密码
CREATE TABLE wzh_bb_user (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '用户主键',
  username VARCHAR(32) NOT NULL COMMENT '登录用户名',
  password_hash VARCHAR(255) NOT NULL COMMENT 'scrypt 加盐哈希',
  nickname VARCHAR(32) NOT NULL DEFAULT '' COMMENT '昵称',
  avatar_color VARCHAR(16) NOT NULL DEFAULT '#3ddc97' COMMENT '头像底色',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_wzh_bb_user_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户';

-- 登录令牌：一个 token 一行，过期后由业务或中间件清理
CREATE TABLE wzh_bb_token (
  token VARCHAR(64) NOT NULL COMMENT '64 位十六进制令牌',
  user_id INT UNSIGNED NOT NULL COMMENT '所属用户',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '签发时间',
  expire_at DATETIME NOT NULL COMMENT '过期时间',
  PRIMARY KEY (token),
  KEY idx_wzh_bb_token_user (user_id),
  KEY idx_wzh_bb_token_expire (expire_at),
  CONSTRAINT fk_wzh_bb_token_user FOREIGN KEY (user_id)
    REFERENCES wzh_bb_user (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='登录令牌';

-- 学习进度：同一用户同一单词唯一，stage 0-6 对应简化 SM-2 间隔
CREATE TABLE wzh_bb_progress (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '进度主键',
  user_id INT UNSIGNED NOT NULL COMMENT '用户 id',
  word_id VARCHAR(16) NOT NULL COMMENT '单词 id',
  stage TINYINT NOT NULL DEFAULT 0 COMMENT '记忆阶段 0-6',
  interval_days INT NOT NULL DEFAULT 0 COMMENT '下次复习间隔（天）',
  due_date DATE NULL COMMENT '下次到期日期',
  status ENUM('new','learning','review','mastered') NOT NULL DEFAULT 'new' COMMENT '学习状态',
  correct_count INT NOT NULL DEFAULT 0 COMMENT '累计答对次数',
  wrong_count INT NOT NULL DEFAULT 0 COMMENT '累计答错次数',
  last_result VARCHAR(16) NULL COMMENT '最近一次结果 known/unknown',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最近更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_wzh_bb_progress_user_word (user_id, word_id),
  KEY idx_wzh_bb_progress_due (user_id, due_date),
  KEY idx_wzh_bb_progress_status (user_id, status),
  CONSTRAINT fk_wzh_bb_progress_user FOREIGN KEY (user_id)
    REFERENCES wzh_bb_user (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_wzh_bb_progress_word FOREIGN KEY (word_id)
    REFERENCES wzh_bb_word (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='学习进度';

-- 错题本：同一用户同一单词唯一，答错一次累加一次
CREATE TABLE wzh_bb_wrong (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '错题主键',
  user_id INT UNSIGNED NOT NULL COMMENT '用户 id',
  word_id VARCHAR(16) NOT NULL COMMENT '单词 id',
  wrong_count INT NOT NULL DEFAULT 1 COMMENT '累计答错次数',
  last_wrong_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '最近答错时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_wzh_bb_wrong_user_word (user_id, word_id),
  KEY idx_wzh_bb_wrong_time (user_id, last_wrong_at),
  CONSTRAINT fk_wzh_bb_wrong_user FOREIGN KEY (user_id)
    REFERENCES wzh_bb_user (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_wzh_bb_wrong_word FOREIGN KEY (word_id)
    REFERENCES wzh_bb_word (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='错题本';

-- 打卡：同一用户同一天唯一，当天重复调用幂等
CREATE TABLE wzh_bb_checkin (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '打卡主键',
  user_id INT UNSIGNED NOT NULL COMMENT '用户 id',
  checkin_date DATE NOT NULL COMMENT '打卡日期',
  new_count INT NOT NULL DEFAULT 0 COMMENT '当天新学词数',
  review_count INT NOT NULL DEFAULT 0 COMMENT '当天复习词数',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_wzh_bb_checkin_user_date (user_id, checkin_date),
  KEY idx_wzh_bb_checkin_date (user_id, checkin_date),
  CONSTRAINT fk_wzh_bb_checkin_user FOREIGN KEY (user_id)
    REFERENCES wzh_bb_user (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='每日打卡';

-- 每日一句：按 sort 排序，接口按当天日期取模轮换
CREATE TABLE wzh_bb_sentence (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '句子主键',
  en TEXT NOT NULL COMMENT '英文原句',
  cn TEXT NOT NULL COMMENT '中文翻译',
  author VARCHAR(64) NOT NULL DEFAULT '' COMMENT '作者',
  sort INT NOT NULL DEFAULT 0 COMMENT '排序值',
  PRIMARY KEY (id),
  KEY idx_wzh_bb_sentence_sort (sort)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='每日一句';
