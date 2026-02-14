-- 移除机构名称的唯一性约束
-- 允许机构名称为空，不再要求唯一性

-- 方法1：直接删除索引（如果索引不存在会报错，但可以忽略）
-- ALTER TABLE `institutions` DROP INDEX `institutions_name_key`;

-- 方法2：使用存储过程安全删除（推荐）
DROP PROCEDURE IF EXISTS drop_index_if_exists;
DELIMITER $$
CREATE PROCEDURE drop_index_if_exists()
BEGIN
    DECLARE CONTINUE HANDLER FOR SQLEXCEPTION BEGIN END;
    SET @index_exists = (
        SELECT COUNT(*) 
        FROM information_schema.statistics 
        WHERE table_schema = DATABASE() 
        AND table_name = 'institutions' 
        AND index_name = 'institutions_name_key'
    );
    IF @index_exists > 0 THEN
        SET @sql = 'ALTER TABLE `institutions` DROP INDEX `institutions_name_key`';
        PREPARE stmt FROM @sql;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END$$
DELIMITER ;

CALL drop_index_if_exists();
DROP PROCEDURE IF EXISTS drop_index_if_exists;

