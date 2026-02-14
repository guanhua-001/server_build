-- 添加 adminAuthorId 字段到 news 表
ALTER TABLE `news` ADD COLUMN `adminAuthorId` VARCHAR(191) NULL;

-- 添加外键约束
ALTER TABLE `news` ADD CONSTRAINT `news_adminAuthorId_fkey` FOREIGN KEY (`adminAuthorId`) REFERENCES `admin_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- 添加索引
CREATE INDEX `news_adminAuthorId_idx` ON `news`(`adminAuthorId`);

