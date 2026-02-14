-- 手动添加机构推荐首页字段
-- 用于控制机构是否在首页推荐展示
-- 执行时间: 2026-01-15

-- 添加 recommendHome 字段到 institutions 表
ALTER TABLE `institutions` 
ADD COLUMN `recommendHome` BOOLEAN NOT NULL DEFAULT FALSE 
AFTER `isPublished`;

-- 为已存在的机构设置默认值为未推荐（可选，因为 DEFAULT FALSE 已经处理了新记录）
-- UPDATE `institutions` SET `recommendHome` = FALSE WHERE `recommendHome` IS NULL;

