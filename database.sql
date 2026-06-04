CREATE DATABASE IF NOT EXISTS `campus_club_system`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `campus_club_system`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `Announcement`;
DROP TABLE IF EXISTS `FundTransaction`;
DROP TABLE IF EXISTS `Registration`;
DROP TABLE IF EXISTS `Activity`;
DROP TABLE IF EXISTS `Application`;
DROP TABLE IF EXISTS `Membership`;
DROP TABLE IF EXISTS `Club`;
DROP TABLE IF EXISTS `Student`;
DROP TABLE IF EXISTS `User`;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE `User` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(191) NOT NULL,
  `passwordHash` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `role` ENUM('ADMIN', 'TEACHER') NOT NULL DEFAULT 'ADMIN',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `User_username_key` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Student` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `studentNo` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `gender` ENUM('MALE', 'FEMALE', 'OTHER') NOT NULL,
  `grade` VARCHAR(191) NOT NULL,
  `major` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(191) NULL,
  `email` VARCHAR(191) NULL,
  `status` ENUM('ACTIVE', 'GRADUATED', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `Student_studentNo_key` (`studentNo`),
  UNIQUE KEY `Student_email_key` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Club` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(191) NOT NULL,
  `category` VARCHAR(191) NOT NULL,
  `adviser` VARCHAR(191) NOT NULL,
  `description` TEXT NOT NULL,
  `foundedAt` DATETIME(3) NULL,
  `status` ENUM('ACTIVE', 'PAUSED', 'ARCHIVED') NOT NULL DEFAULT 'ACTIVE',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `Club_name_key` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Membership` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `studentId` INT NOT NULL,
  `clubId` INT NOT NULL,
  `role` ENUM('PRESIDENT', 'VICE_PRESIDENT', 'OFFICER', 'MEMBER') NOT NULL DEFAULT 'MEMBER',
  `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `joinedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `Membership_studentId_clubId_key` (`studentId`, `clubId`),
  KEY `Membership_clubId_idx` (`clubId`),
  CONSTRAINT `Membership_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Membership_clubId_fkey` FOREIGN KEY (`clubId`) REFERENCES `Club` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Application` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `studentId` INT NOT NULL,
  `clubId` INT NOT NULL,
  `reason` TEXT NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  `reviewer` VARCHAR(191) NULL,
  `reviewedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `Application_clubId_idx` (`clubId`),
  KEY `Application_studentId_idx` (`studentId`),
  CONSTRAINT `Application_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Application_clubId_fkey` FOREIGN KEY (`clubId`) REFERENCES `Club` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Activity` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `clubId` INT NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `location` VARCHAR(191) NOT NULL,
  `description` TEXT NOT NULL,
  `startTime` DATETIME(3) NOT NULL,
  `endTime` DATETIME(3) NOT NULL,
  `capacity` INT NOT NULL,
  `status` ENUM('DRAFT', 'PUBLISHED', 'FINISHED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `Activity_clubId_idx` (`clubId`),
  KEY `Activity_startTime_idx` (`startTime`),
  CONSTRAINT `Activity_clubId_fkey` FOREIGN KEY (`clubId`) REFERENCES `Club` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Registration` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `activityId` INT NOT NULL,
  `studentId` INT NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
  `notes` VARCHAR(191) NULL,
  `registeredAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `Registration_activityId_studentId_key` (`activityId`, `studentId`),
  KEY `Registration_studentId_idx` (`studentId`),
  CONSTRAINT `Registration_activityId_fkey` FOREIGN KEY (`activityId`) REFERENCES `Activity` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Registration_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `FundTransaction` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `clubId` INT NOT NULL,
  `type` ENUM('INCOME', 'EXPENSE') NOT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `category` VARCHAR(191) NOT NULL,
  `description` VARCHAR(191) NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  `occurredAt` DATETIME(3) NOT NULL,
  `approvedBy` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `FundTransaction_clubId_idx` (`clubId`),
  KEY `FundTransaction_occurredAt_idx` (`occurredAt`),
  CONSTRAINT `FundTransaction_clubId_fkey` FOREIGN KEY (`clubId`) REFERENCES `Club` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Announcement` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `clubId` INT NULL,
  `title` VARCHAR(191) NOT NULL,
  `content` TEXT NOT NULL,
  `pinned` BOOLEAN NOT NULL DEFAULT false,
  `createdBy` VARCHAR(191) NOT NULL,
  `publishedAt` DATETIME(3) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `Announcement_clubId_idx` (`clubId`),
  KEY `Announcement_publishedAt_idx` (`publishedAt`),
  CONSTRAINT `Announcement_clubId_fkey` FOREIGN KEY (`clubId`) REFERENCES `Club` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
