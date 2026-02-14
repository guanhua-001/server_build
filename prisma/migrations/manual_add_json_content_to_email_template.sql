-- 为 email_templates 表添加 jsonContent 字段
ALTER TABLE `email_templates` 
ADD COLUMN `jsonContent` LONGTEXT NULL COMMENT '邮件模板JSON数据（用于编辑）' AFTER `content`;

