-- 手动添加 faviconUrl 字段到 site_meta 表
-- 执行时间: 2024
-- 说明: 为 SiteMeta 模型添加 faviconUrl 字段，用于存储网站图标 URL

ALTER TABLE `site_meta` 
ADD COLUMN `faviconUrl` TEXT NULL COMMENT '网站图标URL (Favicon)' 
AFTER `author`;

