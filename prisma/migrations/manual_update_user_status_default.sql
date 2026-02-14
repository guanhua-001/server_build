-- 手动更新 users 表的 status 字段默认值
-- 将新注册用户的默认状态从 ACTIVE 改为 BANNED
-- 执行时间: 2026-02-09

-- 修改 users 表的 status 字段默认值
ALTER TABLE `users` 
MODIFY COLUMN `status` ENUM('ACTIVE', 'INACTIVE', 'BANNED') NOT NULL DEFAULT 'BANNED';

-- 注意：此 SQL 只会影响之后新创建的用户记录
-- 已存在的用户记录不会自动修改，如需批量更新已存在用户，请执行以下 SQL（可选）：
-- UPDATE `users` SET `status` = 'BANNED' WHERE `status` = 'ACTIVE' AND `createdAt` > '2026-02-09 00:00:00';

