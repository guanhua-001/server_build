-- Increase dockingRecordId column size in docking_status_history table
-- to accommodate longer IDs (from VARCHAR(36) to VARCHAR(191)

ALTER TABLE `docking_status_history` 
MODIFY COLUMN `dockingRecordId` VARCHAR(191) NOT NULL;

