-- 姓名：王子涵 | 学号：0807 | 时间：2026-12-13 | 大模型：DeepSeek-V4.1-Flash
--
-- 功能名称：站内消息表
-- 功能简介：为个人中心的消息入口提供 MySQL 存储——每条消息属于一个用户，
--           记录类型、标题、正文与已读状态；并为已有用户写入三条欢迎/提示消息。
-- 使用方式：在 wzh_wb_schema.sql 之后执行；本文件可反复执行。

SET NAMES utf8mb4;

USE wzh_fullstack;

DROP TABLE IF EXISTS wzh_wb_message;

CREATE TABLE wzh_wb_message (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '接收用户 id',
  type ENUM('system','study','account') NOT NULL DEFAULT 'system' COMMENT '消息类型',
  title VARCHAR(120) NOT NULL COMMENT '消息标题',
  content VARCHAR(500) NOT NULL COMMENT '消息正文',
  is_read TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已读',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
  PRIMARY KEY (id),
  KEY idx_message_user_time (user_id, created_at),
  KEY idx_message_user_read (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='站内消息';

-- 给已有账号各写三条演示消息：欢迎、学习提示、数据迁移说明
INSERT INTO wzh_wb_message (user_id, type, title, content, is_read, created_at)
SELECT id, 'system', '欢迎使用词蓝单词',
       '学习计划、学习记录、生词本与笔记都会自动保存到 MySQL，换设备登录也能同步。',
       0, DATE_SUB(NOW(), INTERVAL 2 DAY)
  FROM wzh_wb_user;

INSERT INTO wzh_wb_message (user_id, type, title, content, is_read, created_at)
SELECT id, 'study', '每日学习小贴士',
       '先完成当日新词，再复习到期单词；连续打卡可以在日历里看到自己的学习轨迹。',
       0, DATE_SUB(NOW(), INTERVAL 1 DAY)
  FROM wzh_wb_user;

INSERT INTO wzh_wb_message (user_id, type, title, content, is_read, created_at)
SELECT id, 'account', '学习数据已迁移到 MySQL',
       '本次更新后，学习计划、记忆记录、生词本、笔记、搜索历史与游戏最高分全部保存在数据库。',
       1, DATE_SUB(NOW(), INTERVAL 3 HOUR)
  FROM wzh_wb_user;
