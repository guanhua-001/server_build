INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('3ff9673c-e09a-47e6-a66c-36cadc5c2834', 
NULL,
 'system', 
 '系统管理',
  NULL,
   'SettingOutlined',
    'DIRECTORY',
    1,
    1,
    1,
    NULL,
    NULL, 
    '2026-01-12 17:11:30.057', 
    '2026-01-12 17:11:30.057'
    );

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('5ef66d11-59ee-4d07-a21b-87b1f109c777', NULL, 'members', '会员管理', NULL, 'TeamOutlined', 'DIRECTORY', 3, 1, 1, NULL, NULL, '2026-01-12 17:11:30.461', '2026-01-12 17:11:30.461');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('55040445-108e-417c-9998-0e24a05fd6ac', '5ef66d11-59ee-4d07-a21b-87b1f109c777', 'members-list', '会员信息', '/members/list', NULL, 'MENU', 1, 1, 1, 'MemberListPage', NULL, '2026-01-12 17:11:30.473', '2026-01-12 17:11:30.473');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c6e', '5ef66d11-59ee-4d07-a21b-87b1f109c777', 'institutions-list', '机构信息', '/institutions/list', NULL, 'MENU', 2, 1, 1, 'InstitutionListPage', NULL, '2026-01-12 17:11:30.473', '2026-01-12 17:11:30.473');



INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('e48a1fea-d18e-45bd-9197-a1dbd2f52849', NULL, 'content', '内容管理', NULL, 'FileTextOutlined', 'DIRECTORY', 4, 1, 1, NULL, NULL, '2026-01-12 17:11:30.539', '2026-01-12 17:11:30.539');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('a94f40de-ab9e-4948-a277-8cbb0cc857c3', 'e48a1fea-d18e-45bd-9197-a1dbd2f52849', 'content-audit', '内容审核', '/content/audit', NULL, 'MENU', 1, 1, 1, 'ContentAuditPage', NULL, '2026-01-12 17:11:30.548', '2026-01-12 17:11:30.548');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('92f7f934-be8a-494b-8e99-e5e1c483e0a2', 'e48a1fea-d18e-45bd-9197-a1dbd2f52849', 'content-publish', '内容发布', '/content/publish', NULL, 'MENU', 2, 1, 1, 'ContentPublishPage', NULL, '2026-01-12 17:11:30.622', '2026-01-12 17:11:30.622');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('fb4842d6-ec66-4c93-8318-1a0a9f6364fb', 'e48a1fea-d18e-45bd-9197-a1dbd2f52849', 'comments-list', '评论列表', '/comments/list', NULL, 'MENU', 3, 1, 1, 'CommentsListPage', NULL, '2026-01-12 17:11:30.650', '2026-01-12 17:11:30.650');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('b743d0c9-a33c-484b-991c-a5959a35b14e', NULL, 'projects', '项目管理', NULL, 'ProjectOutlined', 'DIRECTORY', 5, 1, 1, NULL, NULL, '2026-01-12 17:11:30.731', '2026-01-12 17:11:30.731');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('b8e9f0a1-c2d3-4e5f-8a7b-8c9d0e1f2a3b', NULL, 'email-management', '邮件管理', NULL, 'MailOutlined', 'DIRECTORY', 6, 1, 1, NULL, NULL, '2026-01-12 17:11:30.740', '2026-01-12 17:11:30.740');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('742f9d02-58a4-4777-826c-92bb2b50c45e', 'b743d0c9-a33c-484b-991c-a5959a35b14e', 'projects-audit', '项目审核', '/projects/audit', NULL, 'MENU', 1, 1, 1, 'ProjectAuditPage', NULL, '2026-01-12 17:11:30.753', '2026-01-12 17:11:30.753');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('7e0ed596-3e78-4e87-85f5-db0a6dc598eb', 'b743d0c9-a33c-484b-991c-a5959a35b14e', 'projects-list', '项目信息', '/projects/list', NULL, 'MENU', 2, 1, 1, 'ProjectListPage', NULL, '2026-01-12 17:11:30.833', '2026-01-12 17:11:30.833');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('59a9adc3-5b6c-4974-b742-279e7f82d46b', 'b743d0c9-a33c-484b-991c-a5959a35b14e', 'projects-claims', '项目认领', '/projects/claims', NULL, 'MENU', 3, 1, 1, 'ProjectClaimsPage', NULL, '2026-01-12 17:11:30.908', '2026-01-12 17:11:30.908');


INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('95bb01f2-1355-43f6-aa5a-9d2c60ca3811', 'b743d0c9-a33c-484b-991c-a5959a35b14e', 'docking-records', '对接记录', '/docking/records', NULL, 'MENU', 1, 1, 1, 'DockingRecordsPage', NULL, '2026-01-12 17:11:30.998', '2026-01-12 17:11:30.998');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('dc2ab65b-491f-46b7-8ccd-8d32acbfccab', 'b8e9f0a1-c2d3-4e5f-8a7b-8c9d0e1f2a3b', 'docking-emails', '发送管理', '/docking/emails', NULL, 'MENU', 1, 1, 1, 'DockingEmailsPage', NULL, '2026-01-12 17:11:31.055', '2026-01-12 17:11:31.055');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d', 'b8e9f0a1-c2d3-4e5f-8a7b-8c9d0e1f2a3b', 'email-template', '模板管理', '/email-template', NULL, 'MENU', 2, 1, 1, 'EmailTemplatePage', NULL, '2026-01-12 17:11:31.060', '2026-01-12 17:11:31.060');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('28efd507-ed05-425a-9249-4cb1d076c44f', NULL, 'dashboard', '数据看板', '/statistics/dashboard', 'DashboardOutlined', 'MENU', 0, 1, 1, 'DashboardPage', NULL, '2026-01-12 18:07:44.496', '2026-01-12 18:07:44.496');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('95dd61a6-03d5-470d-b66b-238601334a94', NULL, 'site', '官网管理', NULL, 'GlobalOutlined', 'DIRECTORY', 7, 1, 1, NULL, NULL, '2026-01-13 15:36:47.255', '2026-01-13 15:36:47.255');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('01a59a09-6d73-44f4-9d26-3b6873361404', '95dd61a6-03d5-470d-b66b-238601334a94', 'site-about', '关于我们', '/site/about', NULL, 'MENU', 1, 1, 1, 'SiteAboutPage', NULL, '2026-01-13 15:36:47.26', '2026-01-13 15:36:47.26');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('05c42cbd-e1fe-4fc6-86c3-9dc54d11e81b', '95dd61a6-03d5-470d-b66b-238601334a94', 'site-contact', '联系我们', '/site/contact', NULL, 'MENU', 2, 1, 1, 'SiteContactPage', NULL, '2026-01-13 15:36:47.266', '2026-01-13 15:36:47.266');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('5353e396-56c3-4fd7-8ba0-4e5ff798f155', '95dd61a6-03d5-470d-b66b-238601334a94', 'site-messages', '官网留言', '/site/messages', NULL, 'MENU', 3, 1, 1, 'SiteMessagesPage', NULL, '2026-01-13 15:36:47.271', '2026-01-13 15:36:47.271');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('48f91545-d8a0-4cdc-850e-b102cb89b45d', '95dd61a6-03d5-470d-b66b-238601334a94', 'site-footer', '页脚配置', '/site/footer', NULL, 'MENU', 4, 1, 1, 'SiteFooterPage', NULL, '2026-01-13 15:36:47.283', '2026-01-13 15:36:47.283');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('61d7ef02-f66b-4b43-800b-7757d46fcebb', '95dd61a6-03d5-470d-b66b-238601334a94', 'site-meta', 'SEO配置', '/site/meta', NULL, 'MENU', 5, 1, 1, 'SiteMetaPage', NULL, '2026-01-13 16:10:35.809', '2026-01-13 16:10:35.809');


INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES (
  '78901234-5678-4abc-8def-1234567890ab',
  '95dd61a6-03d5-470d-b66b-238601334a94',
  'site-project',
  '项目配置',
  '/site/project',
  NULL,
  'MENU',
  6,
  1,
  1,
  'SiteProjectPage',
  '官网项目相关配置管理',
  '2026-01-15 10:00:00.000',
  '2026-01-15 10:00:00.000'
);

SET @__site_menu_id := (
  SELECT `id` FROM `system_menus` WHERE `name` = 'site' LIMIT 1
);

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`)
VALUES (
           '78901234-5678-4abc-8def-1234567899ab',
           @__site_menu_id,
           'site-privacy',
           '隐私政策',
           '/site/privacy',
           NULL,
           'MENU',
           7,
           1,
           1,
           'SitePrivacyPage',
           '官网隐私政策',
           '2026-01-15 10:00:00.000',
           '2026-01-15 10:00:00.000'
       );

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`)
VALUES (
           '78901234-5678-4abc-8def-1234567790ab',
           @__site_menu_id,
           'site-terms',
           '服务条款',
           '/site/terms',
           NULL,
           'MENU',
           8,
           1,
           1,
           'SiteTermsPage',
           '官网服务条款',
           '2026-01-15 10:00:00.000',
           '2026-01-15 10:00:00.000'
       );


INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('fc58940b-7a77-4e2b-8ca1-8ad3e8aff4ad', '95dd61a6-03d5-470d-b66b-238601334a94', 'site-home', '首页配置', '/site/home', NULL, 'MENU', 0, 1, 1, 'SiteHomePage', NULL, '2026-01-13 15:53:14.746', '2026-01-13 15:53:14.746');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('d9447537-b0cc-440a-a6b4-e8612e737855', '3ff9673c-e09a-47e6-a66c-36cadc5c2834', 'system-permissions', '用户管理', '/system/permissions', NULL, 'MENU', 1, 1, 1, 'SystemPermissionsPage', NULL, '2026-01-12 17:11:30.149', '2026-01-14 07:45:02.891');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('1922f6a0-3676-4c8b-92ec-f09be53fd47f', '3ff9673c-e09a-47e6-a66c-36cadc5c2834', 'system_roles', '角色权限', '/system/roles', NULL, 'MENU', 4, 1, 1, 'SystemRolesPage', NULL, '2026-01-12 18:07:44.545', '2026-01-14 07:45:02.962');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('ee88b45b-ea39-47cd-9469-4cdf3e8fd77c', '3ff9673c-e09a-47e6-a66c-36cadc5c2834', 'system-logs', '日志管理', '/system/logs', NULL, 'MENU', 2, 1, 1, 'SystemLogsPage', NULL, '2026-01-12 17:11:30.264', '2026-01-14 07:45:02.964');

INSERT INTO `system_menus` (`id`, `parentId`, `name`, `title`, `path`, `icon`, `type`, `sortOrder`, `isVisible`, `isEnabled`, `component`, `remark`, `createdAt`, `updatedAt`) 
VALUES ('6f8d3581-73b1-4d47-a11b-ae36d6adb036', '3ff9673c-e09a-47e6-a66c-36cadc5c2834', 'system_logs', '操作日志', '/system/logs/operation', 'FileSearchOutlined', 'MENU', 3, 0, 0, NULL, NULL, '2026-01-13 15:33:31.23', '2026-01-14 07:45:02.967');