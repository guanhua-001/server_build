-- 将 news 表的 content 字段从 TEXT 改为 LONGTEXT，以支持更长的内容
-- 执行此 SQL 语句来更新数据库
ALTER TABLE `news` MODIFY `content` LONGTEXT NULL;

