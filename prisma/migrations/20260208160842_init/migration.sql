-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `password` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `avatar` TEXT NULL,
    `bio` VARCHAR(191) NULL DEFAULT '这个人很懒,啥也没写',
    `position` VARCHAR(191) NULL,
    `userType` ENUM('MEDICAL_INSTITUTION', 'ENTERPRISE', 'CRO', 'SMO', 'SINGLE') NOT NULL DEFAULT 'ENTERPRISE',
    `status` ENUM('ACTIVE', 'INACTIVE', 'BANNED') NOT NULL DEFAULT 'ACTIVE',
    `lastLoginAt` DATETIME(3) NULL,
    `lastLoginIp` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `idCardFront` TEXT NULL,
    `idCardBack` TEXT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    UNIQUE INDEX `users_phone_key`(`phone`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_follows` (
    `id` VARCHAR(191) NOT NULL,
    `followerId` VARCHAR(191) NOT NULL,
    `followingId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `user_follows_followingId_fkey`(`followingId`),
    UNIQUE INDEX `user_follows_followerId_followingId_key`(`followerId`, `followingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `company_info` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `companyName` VARCHAR(191) NOT NULL,
    `creditCode` VARCHAR(191) NULL,
    `legalPerson` VARCHAR(191) NULL,
    `registeredCapital` VARCHAR(191) NULL,
    `establishmentDate` VARCHAR(191) NULL,
    `businessScope` TEXT NULL,
    `registeredAddress` TEXT NULL,
    `officeAddress` TEXT NULL,
    `contactName` VARCHAR(191) NULL,
    `contactPhone` VARCHAR(191) NULL,
    `contactEmail` VARCHAR(191) NULL,
    `businessLicense` TEXT NULL,
    `organizationCode` TEXT NULL,
    `taxRegistration` TEXT NULL,
    `mainBusiness` TEXT NULL,
    `productServices` TEXT NULL,
    `targetMarket` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `authorizationLetter` TEXT NULL,

    UNIQUE INDEX `company_info_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cro_info` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `organizationName` VARCHAR(191) NOT NULL,
    `creditCode` VARCHAR(191) NULL,
    `contactName` VARCHAR(191) NULL,
    `contactPhone` VARCHAR(191) NULL,
    `contactEmail` VARCHAR(191) NULL,
    `businessLicense` TEXT NULL,
    `gcpProof` TEXT NULL,
    `labCert` TEXT NULL,
    `clinicalStages` LONGTEXT NULL,
    `therapeuticAreas` LONGTEXT NULL,
    `projectRecords` LONGTEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `authorizationLetter` TEXT NULL,

    UNIQUE INDEX `cro_info_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `smo_info` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `organizationName` VARCHAR(191) NOT NULL,
    `creditCode` VARCHAR(191) NULL,
    `contactName` VARCHAR(191) NULL,
    `contactPhone` VARCHAR(191) NULL,
    `contactEmail` VARCHAR(191) NULL,
    `businessLicense` TEXT NULL,
    `qualifications` TEXT NULL,
    `serviceScope` TEXT NULL,
    `serviceRegions` TEXT NULL,
    `cooperativeInstitutions` TEXT NULL,
    `teamSize` TEXT NULL,
    `professionalBackground` TEXT NULL,
    `caseRecords` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `authorizationLetter` TEXT NULL,

    UNIQUE INDEX `smo_info_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_users` (
    `id` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `password` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `avatar` VARCHAR(191) NULL,
    `role` ENUM('SUPER_ADMIN', 'OPERATOR', 'CONTENT_OPERATOR', 'ANALYST') NOT NULL DEFAULT 'OPERATOR',
    `roleId` VARCHAR(191) NULL,
    `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    `permissions` TEXT NULL,
    `lastLoginAt` DATETIME(3) NULL,
    `lastLoginIp` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `admin_users_username_key`(`username`),
    INDEX `admin_users_roleId_idx`(`roleId`),
    INDEX `admin_users_username_idx`(`username`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_operation_logs` (
    `id` VARCHAR(191) NOT NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `module` VARCHAR(191) NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `target` VARCHAR(191) NULL,
    `detail` TEXT NULL,
    `ip` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'success',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `admin_operation_logs_adminId_idx`(`adminId`),
    INDEX `admin_operation_logs_module_idx`(`module`),
    INDEX `admin_operation_logs_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_menus` (
    `id` VARCHAR(191) NOT NULL,
    `parentId` VARCHAR(191) NULL,
    `name` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `path` VARCHAR(191) NULL,
    `icon` VARCHAR(191) NULL,
    `type` ENUM('DIRECTORY', 'MENU', 'BUTTON') NOT NULL DEFAULT 'MENU',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,
    `isEnabled` BOOLEAN NOT NULL DEFAULT true,
    `component` VARCHAR(191) NULL,
    `remark` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `system_menus_parentId_idx`(`parentId`),
    INDEX `system_menus_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_permissions` (
    `id` VARCHAR(191) NOT NULL,
    `menuId` VARCHAR(191) NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `type` ENUM('CREATE', 'READ', 'UPDATE', 'DELETE', 'EXPORT', 'IMPORT', 'AUDIT', 'CUSTOM') NOT NULL DEFAULT 'CUSTOM',
    `remark` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `system_permissions_code_key`(`code`),
    INDEX `system_permissions_menuId_idx`(`menuId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_roles` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `isEnabled` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `system_roles_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `role_menus` (
    `id` VARCHAR(191) NOT NULL,
    `roleId` VARCHAR(191) NOT NULL,
    `menuId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `role_menus_roleId_idx`(`roleId`),
    INDEX `role_menus_menuId_idx`(`menuId`),
    UNIQUE INDEX `role_menus_roleId_menuId_key`(`roleId`, `menuId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `role_permissions` (
    `id` VARCHAR(191) NOT NULL,
    `roleId` VARCHAR(191) NOT NULL,
    `permissionId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `role_permissions_roleId_idx`(`roleId`),
    INDEX `role_permissions_permissionId_idx`(`permissionId`),
    UNIQUE INDEX `role_permissions_roleId_permissionId_key`(`roleId`, `permissionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `institutions` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `englishName` VARCHAR(191) NULL,
    `level` ENUM('LEVEL_3A', 'LEVEL_3B', 'LEVEL_2A', 'LEVEL_2B', 'OTHER') NOT NULL DEFAULT 'LEVEL_3A',
    `region` VARCHAR(191) NOT NULL,
    `city` VARCHAR(191) NULL,
    `icon` VARCHAR(191) NULL DEFAULT 'domain',
    `logo` TEXT NULL,
    `description` TEXT NULL,
    `tags` TEXT NULL,
    `projectCount` INTEGER NOT NULL DEFAULT 0,
    `viewCount` INTEGER NOT NULL DEFAULT 0,
    `updateDate` DATETIME(3) NULL,
    `alliance` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `fax` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `workTime` VARCHAR(191) NULL,
    `address` VARCHAR(191) NULL,
    `aliases` TEXT NULL,
    `preSurveyDays` VARCHAR(191) NULL,
    `approvalDays` VARCHAR(191) NULL,
    `ethicsDays` VARCHAR(191) NULL,
    `contractDays` VARCHAR(191) NULL,
    `geneticDays` VARCHAR(191) NULL,
    `launchDays` VARCHAR(191) NULL,
    `parallelProcess` BOOLEAN NOT NULL DEFAULT false,
    `projectTypes` TEXT NULL,
    `managementScope` TEXT NULL,
    `drugFiling` VARCHAR(191) NULL,
    `deviceFiling` VARCHAR(191) NULL,
    `certDate` VARCHAR(191) NULL,
    `deviceFilingDate` VARCHAR(191) NULL,
    `ethicsMeetingSchedule` VARCHAR(191) NULL,
    `ethicsSubmitDeadline` VARCHAR(191) NULL,
    `ethicsFastTrack` BOOLEAN NOT NULL DEFAULT false,
    `ethicsRecognition` BOOLEAN NOT NULL DEFAULT false,
    `ethicsMeetingFrequency` VARCHAR(191) NULL,
    `ethicsMeetingForm` VARCHAR(191) NULL,
    `ethicsReviewFee` TEXT NULL,
    `ethicsRelatedPolicies` TEXT NULL,
    `ethicsProcessContent` LONGTEXT NULL,
    `ethicsMaterialsContent` LONGTEXT NULL,
    `ethicsPhone` VARCHAR(191) NULL,
    `ethicsFax` VARCHAR(191) NULL,
    `ethicsEmail` VARCHAR(191) NULL,
    `ethicsWorkTime` VARCHAR(191) NULL,
    `ethicsWebsite` TEXT NULL,
    `ethicsRegionCity` VARCHAR(191) NULL,
    `ethicsDetailAddress` TEXT NULL,
    `policyContent` TEXT NULL,
    `policyFiles` TEXT NULL,
    `extra` LONGTEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `institutions_name_key`(`name`),
    UNIQUE INDEX `institutions_userId_key`(`userId`),
    INDEX `institutions_region_idx`(`region`),
    INDEX `institutions_name_idx`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `institution_type_mappings` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `type` ENUM('DRUG_CERTIFIED', 'DRUG_FILED', 'DEVICE_FILED', 'PHASE1_BE', 'STEM_CELL') NOT NULL,

    UNIQUE INDEX `institution_type_mappings_institutionId_type_key`(`institutionId`, `type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `institution_contacts` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `role` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `institution_contacts_institutionId_fkey`(`institutionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `uploaded_files` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `url` LONGTEXT NOT NULL,
    `originalName` TEXT NOT NULL,
    `mimeType` VARCHAR(191) NULL,
    `size` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uploaded_files_key_key`(`key`),
    INDEX `uploaded_files_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `departments` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `leader` VARCHAR(191) NULL,
    `projectCount` INTEGER NOT NULL DEFAULT 0,
    `floorLocation` TEXT NULL,
    `projectExperience` LONGTEXT NULL,
    `phase23Experience` TEXT NULL,
    `completedProjects` LONGTEXT NULL,
    `introduction` LONGTEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `departments_institutionId_fkey`(`institutionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `announcements` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `content` TEXT NULL,
    `isTop` BOOLEAN NOT NULL DEFAULT false,
    `isPublished` BOOLEAN NOT NULL DEFAULT true,
    `publishedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `institutionId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `news` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `summary` TEXT NULL,
    `content` TEXT NULL,
    `category` ENUM('POLICY', 'REPORT', 'INNOVATION', 'GUIDE', 'STATISTICS', 'EXPERIENCE') NOT NULL,
    `image` VARCHAR(191) NULL,
    `isFeatured` BOOLEAN NOT NULL DEFAULT false,
    `viewCount` INTEGER NOT NULL DEFAULT 0,
    `isPublished` BOOLEAN NOT NULL DEFAULT true,
    `publishedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `authorId` VARCHAR(191) NULL,

    INDEX `news_category_idx`(`category`),
    INDEX `news_isFeatured_idx`(`isFeatured`),
    INDEX `news_authorId_idx`(`authorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `posts` (
    `id` VARCHAR(191) NOT NULL,
    `authorId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `content` TEXT NOT NULL,
    `category` ENUM('TECH_DISCUSSION', 'EXPERIENCE', 'RESOURCE', 'QA', 'INDUSTRY') NOT NULL,
    `tags` TEXT NULL,
    `likeCount` INTEGER NOT NULL DEFAULT 0,
    `viewCount` INTEGER NOT NULL DEFAULT 0,
    `isTop` BOOLEAN NOT NULL DEFAULT false,
    `isPublished` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `posts_authorId_idx`(`authorId`),
    INDEX `posts_category_idx`(`category`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `comments` (
    `id` VARCHAR(191) NOT NULL,
    `postId` VARCHAR(191) NOT NULL,
    `authorId` VARCHAR(191) NOT NULL,
    `content` TEXT NOT NULL,
    `parentId` VARCHAR(191) NULL,
    `likeCount` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `comments_postId_idx`(`postId`),
    INDEX `comments_authorId_idx`(`authorId`),
    INDEX `comments_parentId_fkey`(`parentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `comment_likes` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `commentId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `comment_likes_commentId_idx`(`commentId`),
    UNIQUE INDEX `comment_likes_userId_commentId_key`(`userId`, `commentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `questions` (
    `id` VARCHAR(191) NOT NULL,
    `authorId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `content` TEXT NOT NULL,
    `tags` TEXT NULL,
    `viewCount` INTEGER NOT NULL DEFAULT 0,
    `answerCount` INTEGER NOT NULL DEFAULT 0,
    `isResolved` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `questions_authorId_idx`(`authorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `answers` (
    `id` VARCHAR(191) NOT NULL,
    `questionId` VARCHAR(191) NOT NULL,
    `authorId` VARCHAR(191) NOT NULL,
    `content` TEXT NOT NULL,
    `likeCount` INTEGER NOT NULL DEFAULT 0,
    `isAccepted` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `answers_questionId_idx`(`questionId`),
    INDEX `answers_authorId_idx`(`authorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `articles` (
    `id` VARCHAR(191) NOT NULL,
    `authorId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `summary` TEXT NULL,
    `content` TEXT NOT NULL,
    `coverImage` VARCHAR(191) NULL,
    `tags` TEXT NULL,
    `viewCount` INTEGER NOT NULL DEFAULT 0,
    `likeCount` INTEGER NOT NULL DEFAULT 0,
    `isPublished` BOOLEAN NOT NULL DEFAULT true,
    `publishedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `articles_authorId_idx`(`authorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `services` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `subtitle` VARCHAR(191) NULL,
    `icon` VARCHAR(191) NULL,
    `description` TEXT NULL,
    `features` JSON NULL,
    `image` VARCHAR(191) NULL,
    `price` DECIMAL(10, 2) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `introduction` TEXT NULL,
    `indications` VARCHAR(500) NULL,
    `progress` VARCHAR(100) NULL,
    `establishmentTime` DATETIME(3) NULL,
    `trialCategory` VARCHAR(200) NULL,
    `centerCount` INTEGER NULL,
    `centerExpectations` TEXT NULL,
    `researcherExpectations` TEXT NULL,
    `enrollmentSpeed` VARCHAR(500) NULL,
    `enrollmentProgress` TEXT NULL,
    `otherRequirements` TEXT NULL,
    `potentialAssessment` JSON NULL,
    `contactName` VARCHAR(100) NOT NULL,
    `contactPhone` VARCHAR(50) NOT NULL,
    `contactCompanyName` VARCHAR(200) NOT NULL,
    `contactEmail` VARCHAR(100) NOT NULL,
    `contactPosition` VARCHAR(100) NOT NULL,
    `attachments` JSON NULL,
    `survey` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `favorites` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `targetId` VARCHAR(191) NOT NULL,
    `targetType` ENUM('INSTITUTION', 'POST', 'QUESTION', 'ARTICLE', 'NEWS', 'PROJECT') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `favorites_userId_idx`(`userId`),
    INDEX `favorites_targetType_idx`(`targetType`),
    UNIQUE INDEX `favorites_userId_targetId_targetType_key`(`userId`, `targetId`, `targetType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `messages` (
    `id` VARCHAR(191) NOT NULL,
    `senderId` VARCHAR(191) NOT NULL,
    `receiverId` VARCHAR(191) NOT NULL,
    `content` TEXT NOT NULL,
    `isRead` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `messages_senderId_idx`(`senderId`),
    INDEX `messages_receiverId_idx`(`receiverId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `type` ENUM('SYSTEM', 'COMMENT', 'LIKE', 'FOLLOW', 'ANSWER', 'MENTION') NOT NULL,
    `title` VARCHAR(191) NULL,
    `content` TEXT NOT NULL,
    `link` VARCHAR(191) NULL,
    `isRead` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notifications_userId_idx`(`userId`),
    INDEX `notifications_type_idx`(`type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `hot_topics` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `count` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `hot_topics_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `regions` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `level` ENUM('PROVINCE', 'CITY', 'DISTRICT') NOT NULL,
    `parentCode` VARCHAR(191) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `regions_code_key`(`code`),
    INDEX `regions_level_idx`(`level`),
    INDEX `regions_parentCode_idx`(`parentCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_audits` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `reason` VARCHAR(191) NULL,
    `auditorId` VARCHAR(191) NULL,
    `auditedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `user_audits_status_idx`(`status`),
    INDEX `user_audits_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `content_audits` (
    `id` VARCHAR(191) NOT NULL,
    `contentType` VARCHAR(191) NOT NULL,
    `contentId` VARCHAR(191) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `reason` VARCHAR(191) NULL,
    `auditorId` VARCHAR(191) NULL,
    `auditedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `content_audits_status_idx`(`status`),
    INDEX `content_audits_contentType_idx`(`contentType`),
    INDEX `content_audits_contentId_idx`(`contentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `projects` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `subtitle` VARCHAR(191) NULL,
    `projectNo` VARCHAR(191) NULL,
    `sponsorId` VARCHAR(191) NULL,
    `type` ENUM('DRUG', 'DEVICE', 'OTHER') NOT NULL DEFAULT 'DRUG',
    `phase` ENUM('PHASE_1', 'PHASE_2', 'PHASE_3', 'PHASE_4', 'OTHER') NULL,
    `category` ENUM('SAFETY', 'EFFICACY', 'SAFETY_EFFICACY', 'BE_BA', 'PK_PD', 'OTHER') NULL,
    `scope` ENUM('DOMESTIC', 'INTERNATIONAL', 'NK') NULL,
    `status` ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'PUBLISHED', 'CLOSED') NOT NULL DEFAULT 'DRAFT',
    `indication` VARCHAR(191) NULL,
    `description` TEXT NULL,
    `icon` VARCHAR(191) NULL,
    `features` JSON NULL,
    `image` TEXT NULL,
    `price` DECIMAL(10, 2) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT false,
    `introduction` TEXT NULL,
    `indications` VARCHAR(500) NULL,
    `progress` VARCHAR(100) NULL,
    `establishmentTime` DATETIME(3) NULL,
    `trialCategory` VARCHAR(200) NULL,
    `centerCount` INTEGER NULL,
    `centerExpectations` TEXT NULL,
    `researcherExpectations` TEXT NULL,
    `enrollmentSpeed` VARCHAR(500) NULL,
    `enrollmentProgress` TEXT NULL,
    `otherRequirements` TEXT NULL,
    `potentialAssessment` JSON NULL,
    `contactName` VARCHAR(100) NULL,
    `contactPhone` VARCHAR(50) NULL,
    `contactCompanyName` VARCHAR(200) NULL,
    `contactEmail` VARCHAR(100) NULL,
    `contactPosition` VARCHAR(100) NULL,
    `attachments` JSON NULL,
    `survey` VARCHAR(500) NULL,
    `targetCount` INTEGER NULL,
    `currentCount` INTEGER NOT NULL DEFAULT 0,
    `startDate` DATETIME(3) NULL,
    `endDate` DATETIME(3) NULL,
    `compensation` VARCHAR(191) NULL,
    `requirements` TEXT NULL,
    `exclusions` TEXT NULL,
    `auditReason` VARCHAR(191) NULL,
    `auditorId` VARCHAR(191) NULL,
    `auditedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `submitterType` VARCHAR(50) NULL,
    `drugName` VARCHAR(200) NULL,
    `drugType` VARCHAR(200) NULL,
    `mechanismOfAction` VARCHAR(500) NULL,
    `studyType` VARCHAR(500) NULL,
    `plannedSubjects` INTEGER NULL,
    `controlGroup` VARCHAR(500) NULL,
    `primaryEndpoint` TEXT NULL,
    `secondaryEndpoint` TEXT NULL,
    `inclusionCriteria` TEXT NULL,
    `exclusionCriteria` TEXT NULL,
    `institutionRequirements` TEXT NULL,

    UNIQUE INDEX `projects_projectNo_key`(`projectNo`),
    INDEX `projects_sponsorId_idx`(`sponsorId`),
    INDEX `projects_status_idx`(`status`),
    INDEX `projects_type_idx`(`type`),
    INDEX `projects_isActive_idx`(`isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `project_claims` (
    `id` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `message` TEXT NULL,
    `reason` VARCHAR(191) NULL,
    `auditorId` VARCHAR(191) NULL,
    `auditedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `project_claims_projectId_idx`(`projectId`),
    INDEX `project_claims_userId_idx`(`userId`),
    INDEX `project_claims_status_idx`(`status`),
    UNIQUE INDEX `project_claims_projectId_userId_key`(`projectId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `docking_records` (
    `id` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NULL,
    `institutionId` VARCHAR(191) NULL,
    `sponsorId` VARCHAR(191) NOT NULL,
    `researcherId` VARCHAR(191) NULL,
    `status` ENUM('PENDING', 'CONTACTING', 'NEGOTIATING', 'CONTRACTED', 'CANCELLED', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `contactName` VARCHAR(191) NULL,
    `contactPhone` VARCHAR(191) NULL,
    `contactEmail` VARCHAR(191) NULL,
    `remark` TEXT NULL,
    `claimToken` VARCHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `docking_records_projectId_idx`(`projectId`),
    INDEX `docking_records_institutionId_idx`(`institutionId`),
    INDEX `docking_records_sponsorId_idx`(`sponsorId`),
    INDEX `docking_records_status_idx`(`status`),
    INDEX `docking_records_claimToken_idx`(`claimToken`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `docking_status_history` (
    `id` VARCHAR(36) NOT NULL,
    `dockingRecordId` VARCHAR(36) NOT NULL,
    `parentId` VARCHAR(36) NULL,
    `status` ENUM('PENDING', 'CONTACTING', 'NEGOTIATING', 'CONTRACTED', 'CANCELLED', 'FAILED') NOT NULL,
    `remark` TEXT NULL,
    `operatorId` VARCHAR(36) NULL,
    `operatorName` VARCHAR(100) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `createdAt`(`createdAt`),
    INDEX `dockingRecordId`(`dockingRecordId`),
    INDEX `parentId`(`parentId`),
    INDEX `status`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `docking_emails` (
    `id` VARCHAR(191) NOT NULL,
    `dockingRecordId` VARCHAR(191) NULL,
    `templateType` VARCHAR(191) NULL,
    `subject` VARCHAR(191) NOT NULL,
    `content` TEXT NOT NULL,
    `recipients` TEXT NULL,
    `cc` TEXT NULL,
    `status` ENUM('PENDING', 'SENT', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `sentAt` DATETIME(3) NULL,
    `errorMsg` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `docking_emails_dockingRecordId_idx`(`dockingRecordId`),
    INDEX `docking_emails_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `operation_logs` (
    `id` VARCHAR(191) NOT NULL,
    `ip` VARCHAR(191) NOT NULL,
    `userAgent` TEXT NOT NULL,
    `userId` VARCHAR(191) NULL,
    `method` VARCHAR(191) NOT NULL,
    `path` VARCHAR(500) NOT NULL,
    `query` TEXT NULL,
    `params` TEXT NULL,
    `body` TEXT NULL,
    `statusCode` INTEGER NOT NULL,
    `duration` INTEGER NOT NULL,
    `requestTime` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `operation_logs_ip_idx`(`ip`),
    INDEX `operation_logs_userId_idx`(`userId`),
    INDEX `operation_logs_method_idx`(`method`),
    INDEX `operation_logs_path_idx`(`path`),
    INDEX `operation_logs_statusCode_idx`(`statusCode`),
    INDEX `operation_logs_requestTime_idx`(`requestTime`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `security_logs` (
    `id` VARCHAR(191) NOT NULL,
    `eventType` VARCHAR(191) NOT NULL,
    `severity` VARCHAR(191) NOT NULL,
    `ip` VARCHAR(191) NOT NULL,
    `userAgent` TEXT NULL,
    `userId` VARCHAR(191) NULL,
    `path` VARCHAR(191) NULL,
    `payload` TEXT NULL,
    `description` TEXT NOT NULL,
    `handled` BOOLEAN NOT NULL DEFAULT false,
    `handledBy` VARCHAR(191) NULL,
    `handledAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `security_logs_eventType_idx`(`eventType`),
    INDEX `security_logs_severity_idx`(`severity`),
    INDEX `security_logs_ip_idx`(`ip`),
    INDEX `security_logs_userId_idx`(`userId`),
    INDEX `security_logs_handled_idx`(`handled`),
    INDEX `security_logs_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_about` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `heroTitle` VARCHAR(191) NOT NULL DEFAULT '关于我们',
    `heroDescription` TEXT NULL,
    `missionTitle` VARCHAR(191) NOT NULL DEFAULT '我们的使命',
    `missionContent1` TEXT NULL,
    `missionContent2` TEXT NULL,
    `milestonesTitle` VARCHAR(191) NOT NULL DEFAULT '发展历程',
    `teamTitle` VARCHAR(191) NOT NULL DEFAULT '核心团队',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `site_about_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_about_stats` (
    `id` VARCHAR(191) NOT NULL,
    `aboutId` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `value` VARCHAR(191) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_about_stats_aboutId_idx`(`aboutId`),
    INDEX `site_about_stats_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_about_values` (
    `id` VARCHAR(191) NOT NULL,
    `aboutId` VARCHAR(191) NOT NULL,
    `icon` VARCHAR(191) NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_about_values_aboutId_idx`(`aboutId`),
    INDEX `site_about_values_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_about_team_members` (
    `id` VARCHAR(191) NOT NULL,
    `aboutId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `role` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `imageUrl` VARCHAR(191) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_about_team_members_aboutId_idx`(`aboutId`),
    INDEX `site_about_team_members_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_about_milestones` (
    `id` VARCHAR(191) NOT NULL,
    `aboutId` VARCHAR(191) NOT NULL,
    `year` VARCHAR(191) NOT NULL,
    `event` TEXT NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_about_milestones_aboutId_idx`(`aboutId`),
    INDEX `site_about_milestones_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_contact` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `heroTitle` VARCHAR(191) NOT NULL DEFAULT '联系我们',
    `heroDescription` TEXT NULL,
    `formTitle` VARCHAR(191) NOT NULL DEFAULT '发送消息',
    `infoTitle` VARCHAR(191) NOT NULL DEFAULT '联系方式',
    `socialTitle` VARCHAR(191) NOT NULL DEFAULT '关注我们',
    `officeTitle` VARCHAR(191) NOT NULL DEFAULT '办公地点',
    `mapTitle` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `site_contact_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_contact_infos` (
    `id` VARCHAR(191) NOT NULL,
    `contactId` VARCHAR(191) NOT NULL,
    `icon` VARCHAR(191) NULL,
    `title` VARCHAR(191) NOT NULL,
    `content` TEXT NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_contact_infos_contactId_idx`(`contactId`),
    INDEX `site_contact_infos_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_offices` (
    `id` VARCHAR(191) NOT NULL,
    `contactId` VARCHAR(191) NOT NULL,
    `city` VARCHAR(191) NOT NULL,
    `address` TEXT NOT NULL,
    `type` VARCHAR(191) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_offices_contactId_idx`(`contactId`),
    INDEX `site_offices_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_social_links` (
    `id` VARCHAR(191) NOT NULL,
    `contactId` VARCHAR(191) NOT NULL,
    `platform` VARCHAR(191) NOT NULL,
    `icon` VARCHAR(191) NULL,
    `url` TEXT NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_social_links_contactId_idx`(`contactId`),
    INDEX `site_social_links_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_inquiry_types` (
    `id` VARCHAR(191) NOT NULL,
    `contactId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_inquiry_types_contactId_idx`(`contactId`),
    INDEX `site_inquiry_types_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_home` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `siteName` VARCHAR(100) NOT NULL DEFAULT 'ClinicalHub',
    `logoUrl` TEXT NULL,
    `badge` VARCHAR(191) NOT NULL DEFAULT '全国领先的临床试验服务平台',
    `titleLine1` VARCHAR(191) NOT NULL DEFAULT '连接机构资源',
    `titleLine2` VARCHAR(191) NOT NULL DEFAULT '推动医药创新',
    `description` TEXT NULL,
    `backgroundImage` TEXT NULL,
    `hotSearchTitle` VARCHAR(191) NOT NULL DEFAULT '热门搜索：',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `site_home_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_home_stats` (
    `id` VARCHAR(191) NOT NULL,
    `homeId` VARCHAR(191) NOT NULL,
    `icon` VARCHAR(191) NOT NULL DEFAULT 'apartment',
    `value` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_home_stats_homeId_idx`(`homeId`),
    INDEX `site_home_stats_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_home_hot_search` (
    `id` VARCHAR(191) NOT NULL,
    `homeId` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `url` VARCHAR(191) NOT NULL DEFAULT '/institution',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_home_hot_search_homeId_idx`(`homeId`),
    INDEX `site_home_hot_search_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_footer` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `logoIcon` VARCHAR(191) NULL DEFAULT 'local_hospital',
    `logoText` VARCHAR(191) NOT NULL DEFAULT 'ClinicHub',
    `description` TEXT NULL,
    `phone` VARCHAR(50) NULL,
    `address` TEXT NULL,
    `email` VARCHAR(100) NULL,
    `copyright` VARCHAR(191) NULL DEFAULT '© 2025 ClinicHub Platform. All rights reserved.',
    `icpNumber` VARCHAR(100) NULL,
    `icpUrl` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `site_footer_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_footer_columns` (
    `id` VARCHAR(191) NOT NULL,
    `footerId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_footer_columns_footerId_idx`(`footerId`),
    INDEX `site_footer_columns_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_footer_column_items` (
    `id` VARCHAR(191) NOT NULL,
    `columnId` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `url` TEXT NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_footer_column_items_columnId_idx`(`columnId`),
    INDEX `site_footer_column_items_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_footer_links` (
    `id` VARCHAR(191) NOT NULL,
    `footerId` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `url` TEXT NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `site_footer_links_footerId_idx`(`footerId`),
    INDEX `site_footer_links_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_service` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `content` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `site_service_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_project` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NULL DEFAULT '临床研究项目信息平台',
    `subtitle` VARCHAR(191) NULL DEFAULT '智能匹配 · 高效对接 · 全程追踪',
    `backgroundImage` TEXT NULL,
    `activeProjects` INTEGER NOT NULL DEFAULT 0,
    `preparingProjects` INTEGER NOT NULL DEFAULT 0,
    `partnerInstitutions` INTEGER NOT NULL DEFAULT 0,
    `successRate` VARCHAR(191) NULL DEFAULT '89%',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `site_project_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_meta` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NULL DEFAULT '临床试验全链条服务平台',
    `description` TEXT NULL,
    `keywords` TEXT NULL,
    `author` VARCHAR(191) NULL,
    `ogTitle` TEXT NULL,
    `ogDescription` TEXT NULL,
    `ogImage` TEXT NULL,
    `ogType` VARCHAR(191) NULL DEFAULT 'website',
    `ogSiteName` VARCHAR(191) NULL,
    `twitterCard` VARCHAR(191) NULL DEFAULT 'summary_large_image',
    `twitterTitle` TEXT NULL,
    `twitterDescription` TEXT NULL,
    `twitterImage` TEXT NULL,
    `canonicalUrl` TEXT NULL,
    `robots` VARCHAR(191) NULL DEFAULT 'index,follow',
    `viewport` VARCHAR(191) NULL DEFAULT 'width=device-width, initial-scale=1',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `site_meta_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `contact_messages` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `company` VARCHAR(191) NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `inquiryType` VARCHAR(191) NULL,
    `message` TEXT NOT NULL,
    `status` ENUM('NEW', 'PROCESSING', 'DONE', 'SPAM') NOT NULL DEFAULT 'NEW',
    `remark` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `contact_messages_email_idx`(`email`),
    INDEX `contact_messages_status_idx`(`status`),
    INDEX `contact_messages_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `institution_search_keywords` (
    `id` VARCHAR(191) NOT NULL,
    `keyword` VARCHAR(200) NOT NULL,
    `count` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `institution_search_keywords_keyword_key`(`keyword`),
    INDEX `institution_search_keywords_count_idx`(`count`),
    INDEX `institution_search_keywords_updatedAt_idx`(`updatedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `email_records` (
    `id` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NULL,
    `projectTitle` VARCHAR(500) NULL,
    `fromEmail` VARCHAR(200) NOT NULL,
    `fromName` VARCHAR(200) NULL,
    `toEmail` VARCHAR(200) NOT NULL,
    `toName` VARCHAR(200) NULL,
    `subject` VARCHAR(500) NOT NULL,
    `content` TEXT NOT NULL,
    `status` ENUM('PENDING', 'SENT', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `errorMessage` TEXT NULL,
    `sentAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `email_records_projectId_idx`(`projectId`),
    INDEX `email_records_toEmail_idx`(`toEmail`),
    INDEX `email_records_status_idx`(`status`),
    INDEX `email_records_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `email_templates` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `type` ENUM('PROJECT_APPLICATION', 'CLAIM_NOTIFICATION', 'CUSTOM') NOT NULL DEFAULT 'CUSTOM',
    `subject` VARCHAR(500) NOT NULL,
    `content` LONGTEXT NOT NULL,
    `description` TEXT NULL,
    `isDefault` BOOLEAN NOT NULL DEFAULT false,
    `variables` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdBy` VARCHAR(36) NULL,
    `updatedBy` VARCHAR(36) NULL,

    INDEX `idx_isDefault`(`isDefault`),
    INDEX `idx_type`(`type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `user_follows` ADD CONSTRAINT `user_follows_followerId_fkey` FOREIGN KEY (`followerId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_follows` ADD CONSTRAINT `user_follows_followingId_fkey` FOREIGN KEY (`followingId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `company_info` ADD CONSTRAINT `company_info_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cro_info` ADD CONSTRAINT `cro_info_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `smo_info` ADD CONSTRAINT `smo_info_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admin_operation_logs` ADD CONSTRAINT `admin_operation_logs_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `admin_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `system_menus` ADD CONSTRAINT `system_menus_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `system_menus`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `system_permissions` ADD CONSTRAINT `system_permissions_menuId_fkey` FOREIGN KEY (`menuId`) REFERENCES `system_menus`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_menus` ADD CONSTRAINT `role_menus_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `system_roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_menus` ADD CONSTRAINT `role_menus_menuId_fkey` FOREIGN KEY (`menuId`) REFERENCES `system_menus`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `system_roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_permissionId_fkey` FOREIGN KEY (`permissionId`) REFERENCES `system_permissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `institutions` ADD CONSTRAINT `institutions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `institution_type_mappings` ADD CONSTRAINT `institution_type_mappings_institutionId_fkey` FOREIGN KEY (`institutionId`) REFERENCES `institutions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `institution_contacts` ADD CONSTRAINT `institution_contacts_institutionId_fkey` FOREIGN KEY (`institutionId`) REFERENCES `institutions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `departments` ADD CONSTRAINT `departments_institutionId_fkey` FOREIGN KEY (`institutionId`) REFERENCES `institutions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `announcements` ADD CONSTRAINT `announcements_institutionId_fkey` FOREIGN KEY (`institutionId`) REFERENCES `institutions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `news` ADD CONSTRAINT `news_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `posts` ADD CONSTRAINT `posts_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `comments` ADD CONSTRAINT `comments_postId_fkey` FOREIGN KEY (`postId`) REFERENCES `posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `comments` ADD CONSTRAINT `comments_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `comments` ADD CONSTRAINT `comments_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `comments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `questions` ADD CONSTRAINT `questions_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `answers` ADD CONSTRAINT `answers_questionId_fkey` FOREIGN KEY (`questionId`) REFERENCES `questions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `answers` ADD CONSTRAINT `answers_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `articles` ADD CONSTRAINT `articles_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `messages` ADD CONSTRAINT `messages_senderId_fkey` FOREIGN KEY (`senderId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `messages` ADD CONSTRAINT `messages_receiverId_fkey` FOREIGN KEY (`receiverId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_claims` ADD CONSTRAINT `project_claims_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `docking_records` ADD CONSTRAINT `docking_records_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `docking_emails` ADD CONSTRAINT `docking_emails_dockingRecordId_fkey` FOREIGN KEY (`dockingRecordId`) REFERENCES `docking_records`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_about_stats` ADD CONSTRAINT `site_about_stats_aboutId_fkey` FOREIGN KEY (`aboutId`) REFERENCES `site_about`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_about_values` ADD CONSTRAINT `site_about_values_aboutId_fkey` FOREIGN KEY (`aboutId`) REFERENCES `site_about`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_about_team_members` ADD CONSTRAINT `site_about_team_members_aboutId_fkey` FOREIGN KEY (`aboutId`) REFERENCES `site_about`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_about_milestones` ADD CONSTRAINT `site_about_milestones_aboutId_fkey` FOREIGN KEY (`aboutId`) REFERENCES `site_about`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_contact_infos` ADD CONSTRAINT `site_contact_infos_contactId_fkey` FOREIGN KEY (`contactId`) REFERENCES `site_contact`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_offices` ADD CONSTRAINT `site_offices_contactId_fkey` FOREIGN KEY (`contactId`) REFERENCES `site_contact`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_social_links` ADD CONSTRAINT `site_social_links_contactId_fkey` FOREIGN KEY (`contactId`) REFERENCES `site_contact`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_inquiry_types` ADD CONSTRAINT `site_inquiry_types_contactId_fkey` FOREIGN KEY (`contactId`) REFERENCES `site_contact`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_home_stats` ADD CONSTRAINT `site_home_stats_homeId_fkey` FOREIGN KEY (`homeId`) REFERENCES `site_home`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_home_hot_search` ADD CONSTRAINT `site_home_hot_search_homeId_fkey` FOREIGN KEY (`homeId`) REFERENCES `site_home`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_footer_columns` ADD CONSTRAINT `site_footer_columns_footerId_fkey` FOREIGN KEY (`footerId`) REFERENCES `site_footer`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_footer_column_items` ADD CONSTRAINT `site_footer_column_items_columnId_fkey` FOREIGN KEY (`columnId`) REFERENCES `site_footer_columns`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `site_footer_links` ADD CONSTRAINT `site_footer_links_footerId_fkey` FOREIGN KEY (`footerId`) REFERENCES `site_footer`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
