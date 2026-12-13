-- Fix missing DeliveryZone table + seed Rwanda districts (SmartLink / MySQL)
-- Run on HDEV SSH:
--   mysql -u backend_2_smartlink -p backend_2_smartlink < scripts/fix-delivery-zones.sql
-- Or paste into the HDEV Databases SQL tab.

CREATE TABLE IF NOT EXISTS `DeliveryZone` (
  `id` VARCHAR(191) NOT NULL,
  `district` VARCHAR(120) NOT NULL,
  `province` VARCHAR(80) NOT NULL,
  `fee` INT NOT NULL,
  `active` BOOLEAN NOT NULL DEFAULT true,
  `sortOrder` INT NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `DeliveryZone_district_key` (`district`),
  INDEX `DeliveryZone_active_sortOrder_idx` (`active`, `sortOrder`),
  INDEX `DeliveryZone_province_sortOrder_idx` (`province`, `sortOrder`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Also create Payout if missing (admin withdraw page)
CREATE TABLE IF NOT EXISTS `Payout` (
  `id` VARCHAR(191) NOT NULL,
  `customerReference` VARCHAR(191) NOT NULL,
  `internalRef` VARCHAR(191) NULL,
  `msisdn` VARCHAR(191) NOT NULL,
  `phoneDisplay` VARCHAR(191) NOT NULL,
  `registeredName` VARCHAR(191) NULL,
  `amount` INT NOT NULL,
  `txnCharge` INT NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'RWF',
  `providerId` VARCHAR(191) NOT NULL,
  `providerLabel` VARCHAR(191) NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'draft',
  `statusMessage` TEXT NULL,
  `narration` VARCHAR(120) NULL,
  `initiatedBy` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `Payout_customerReference_key` (`customerReference`),
  INDEX `Payout_status_idx` (`status`),
  INDEX `Payout_msisdn_idx` (`msisdn`),
  INDEX `Payout_createdAt_idx` (`createdAt`),
  INDEX `Payout_internalRef_idx` (`internalRef`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Seed districts (skip if district already exists)
INSERT IGNORE INTO `DeliveryZone`
  (`id`, `district`, `province`, `fee`, `active`, `sortOrder`, `createdAt`, `updatedAt`)
VALUES
  (REPLACE(UUID(), '-', ''), 'Nyarugenge', 'Kigali', 5000, true, 1, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Kicukiro', 'Kigali', 6000, true, 2, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Gasabo', 'Kigali', 7000, true, 3, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Kamonyi', 'South', 12000, true, 10, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Bugesera', 'East', 14000, true, 11, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Rwamagana', 'East', 15000, true, 12, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Rulindo', 'North', 15000, true, 13, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Muhanga', 'South', 16000, true, 14, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Kayonza', 'East', 18000, true, 20, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Gicumbi', 'North', 18000, true, 21, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Gakenke', 'North', 18000, true, 22, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Nyanza', 'South', 18000, true, 23, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Ruhango', 'South', 18000, true, 24, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Gisagara', 'South', 20000, true, 25, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Huye', 'South', 20000, true, 26, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Ngoma', 'East', 20000, true, 27, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Gatsibo', 'East', 22000, true, 28, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Nyagatare', 'East', 24000, true, 29, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Kirehe', 'East', 24000, true, 30, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Musanze', 'North', 22000, true, 31, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Burera', 'North', 24000, true, 32, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Nyamagabe', 'South', 22000, true, 33, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Nyaruguru', 'South', 24000, true, 34, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Karongi', 'West', 22000, true, 35, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Ngororero', 'West', 22000, true, 36, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Nyabihu', 'West', 24000, true, 37, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Rubavu', 'West', 26000, true, 38, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Rutsiro', 'West', 24000, true, 39, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Nyamasheke', 'West', 28000, true, 40, NOW(3), NOW(3)),
  (REPLACE(UUID(), '-', ''), 'Rusizi', 'West', 30000, true, 41, NOW(3), NOW(3));

-- Verify
SELECT COUNT(*) AS delivery_zones FROM `DeliveryZone`;
SELECT district, province, fee FROM `DeliveryZone` ORDER BY sortOrder LIMIT 10;
