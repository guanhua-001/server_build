-- 将 posts 和 questions 表的 content 字段从 TEXT 改为 LONGTEXT，以支持更长的内容
-- 执行此 SQL 语句来更新数据库

-- 更新 posts 表的 content 字段
ALTER TABLE `posts` MODIFY `content` LONGTEXT NOT NULL;

-- 更新 questions 表的 content 字段
ALTER TABLE `questions` MODIFY `content` LONGTEXT NOT NULL;

