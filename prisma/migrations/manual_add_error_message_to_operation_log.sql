-- 添加 errorMessage 字段到 operation_logs 表
-- 用于记录 API 操作失败的错误信息

ALTER TABLE `operation_logs` 
ADD COLUMN `errorMessage` TEXT NULL COMMENT '错误信息，记录操作失败时的详细错误';

-- 添加索引以便快速查询失败的请求
CREATE INDEX `operation_logs_errorMessage_idx` ON `operation_logs` (`errorMessage`(255));

