-- 添加机构发布状态字段
ALTER TABLE `institutions` 
ADD COLUMN `isPublished` BOOLEAN NOT NULL DEFAULT TRUE 
AFTER `extra`;

-- 为已存在的机构设置默认值为已发布
UPDATE `institutions` SET `isPublished` = TRUE WHERE `isPublished` IS NULL;

