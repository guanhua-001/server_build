-- 将 auditReason 字段从 VARCHAR(191) 改为 TEXT 以支持长文本
ALTER TABLE `projects` MODIFY COLUMN `auditReason` TEXT NULL;

