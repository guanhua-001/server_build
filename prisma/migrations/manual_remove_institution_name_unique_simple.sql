-- 移除机构名称的唯一性约束（简化版本）
-- 允许机构名称为空，不再要求唯一性
-- 
-- 注意：如果索引不存在，此语句会报错，但可以安全忽略
-- 或者先执行查询检查索引是否存在：
-- SHOW INDEX FROM `institutions` WHERE Key_name = 'institutions_name_key';

ALTER TABLE `institutions` DROP INDEX `institutions_name_key`;

