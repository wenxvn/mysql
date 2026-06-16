SHOW CREATE TABLE student;


-- 一、创建并选择数据库
CREATE DATABASE IF NOT EXISTS `campus_club_system`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `campus_club_system`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 二、按外键依赖关系删除旧表，便于重复执行本脚本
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

-- 三、创建数据表

-- 用户表：保存系统后台账号，包括管理员和教师账号
CREATE TABLE `User` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '用户编号，主键',
  `username` VARCHAR(191) NOT NULL COMMENT '登录账号',
  `passwordHash` VARCHAR(191) NOT NULL COMMENT '密码哈希值，不保存明文密码',
  `name` VARCHAR(191) NOT NULL COMMENT '用户姓名',
  `role` ENUM('ADMIN', 'TEACHER') NOT NULL DEFAULT 'ADMIN' COMMENT '用户角色：ADMIN 管理员，TEACHER 教师',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `User_username_key` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='系统用户表';

-- 学生表：保存学生的基础档案信息
CREATE TABLE `Student` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '学生编号，主键',
  `studentNo` VARCHAR(191) NOT NULL COMMENT '学号',
  `name` VARCHAR(191) NOT NULL COMMENT '学生姓名',
  `gender` ENUM('MALE', 'FEMALE', 'OTHER') NOT NULL COMMENT '性别',
  `grade` VARCHAR(191) NOT NULL COMMENT '年级',
  `major` VARCHAR(191) NOT NULL COMMENT '专业',
  `phone` VARCHAR(191) NULL COMMENT '联系电话',
  `email` VARCHAR(191) NULL COMMENT '电子邮箱',
  `status` ENUM('ACTIVE', 'GRADUATED', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE' COMMENT '学生状态',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `Student_studentNo_key` (`studentNo`),
  UNIQUE KEY `Student_email_key` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='学生信息表';

-- 社团表：保存社团基础信息和运行状态
CREATE TABLE `Club` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '社团编号，主键',
  `name` VARCHAR(191) NOT NULL COMMENT '社团名称',
  `category` VARCHAR(191) NOT NULL COMMENT '社团类别',
  `adviser` VARCHAR(191) NOT NULL COMMENT '指导教师',
  `description` TEXT NOT NULL COMMENT '社团简介',
  `foundedAt` DATETIME(3) NULL COMMENT '成立时间',
  `status` ENUM('ACTIVE', 'PAUSED', 'ARCHIVED') NOT NULL DEFAULT 'ACTIVE' COMMENT '社团状态',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `Club_name_key` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='社团信息表';

-- 社团成员表：保存学生加入社团后的成员关系和职务信息
CREATE TABLE `Membership` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '成员关系编号，主键',
  `studentId` INT NOT NULL COMMENT '学生编号，外键',
  `clubId` INT NOT NULL COMMENT '社团编号，外键',
  `role` ENUM('PRESIDENT', 'VICE_PRESIDENT', 'OFFICER', 'MEMBER') NOT NULL DEFAULT 'MEMBER' COMMENT '成员职务',
  `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE' COMMENT '成员状态',
  `joinedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '入社时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `Membership_studentId_clubId_key` (`studentId`, `clubId`),
  KEY `Membership_clubId_idx` (`clubId`),
  CONSTRAINT `Membership_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Membership_clubId_fkey` FOREIGN KEY (`clubId`) REFERENCES `Club` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='社团成员表';

-- 入社申请表：保存学生申请加入社团及审核结果
CREATE TABLE `Application` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '申请编号，主键',
  `studentId` INT NOT NULL COMMENT '学生编号，外键',
  `clubId` INT NOT NULL COMMENT '社团编号，外键',
  `reason` TEXT NOT NULL COMMENT '申请理由',
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING' COMMENT '审核状态',
  `reviewer` VARCHAR(191) NULL COMMENT '审核人',
  `reviewedAt` DATETIME(3) NULL COMMENT '审核时间',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `Application_clubId_idx` (`clubId`),
  KEY `Application_studentId_idx` (`studentId`),
  CONSTRAINT `Application_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Application_clubId_fkey` FOREIGN KEY (`clubId`) REFERENCES `Club` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='入社申请表';

-- 活动表：保存社团活动安排和发布状态
CREATE TABLE `Activity` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '活动编号，主键',
  `clubId` INT NOT NULL COMMENT '社团编号，外键',
  `title` VARCHAR(191) NOT NULL COMMENT '活动标题',
  `location` VARCHAR(191) NOT NULL COMMENT '活动地点',
  `description` TEXT NOT NULL COMMENT '活动说明',
  `startTime` DATETIME(3) NOT NULL COMMENT '开始时间',
  `endTime` DATETIME(3) NOT NULL COMMENT '结束时间',
  `capacity` INT NOT NULL COMMENT '人数上限',
  `status` ENUM('DRAFT', 'PUBLISHED', 'FINISHED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT' COMMENT '活动状态',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `Activity_clubId_idx` (`clubId`),
  KEY `Activity_startTime_idx` (`startTime`),
  CONSTRAINT `Activity_clubId_fkey` FOREIGN KEY (`clubId`) REFERENCES `Club` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='社团活动表';

-- 活动报名表：保存学生参加活动的报名记录
CREATE TABLE `Registration` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '报名编号，主键',
  `activityId` INT NOT NULL COMMENT '活动编号，外键',
  `studentId` INT NOT NULL COMMENT '学生编号，外键',
  `status` ENUM('PENDING', 'APPROVED', 'CANCELLED') NOT NULL DEFAULT 'PENDING' COMMENT '报名状态',
  `notes` VARCHAR(191) NULL COMMENT '备注',
  `registeredAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '报名时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `Registration_activityId_studentId_key` (`activityId`, `studentId`),
  KEY `Registration_studentId_idx` (`studentId`),
  CONSTRAINT `Registration_activityId_fkey` FOREIGN KEY (`activityId`) REFERENCES `Activity` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Registration_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='活动报名表';

-- 经费流水表：保存社团经费收入、支出和审核信息
CREATE TABLE `FundTransaction` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '经费流水编号，主键',
  `clubId` INT NOT NULL COMMENT '社团编号，外键',
  `type` ENUM('INCOME', 'EXPENSE') NOT NULL COMMENT '收支类型',
  `amount` DECIMAL(10, 2) NOT NULL COMMENT '金额',
  `category` VARCHAR(191) NOT NULL COMMENT '经费类别',
  `description` VARCHAR(191) NOT NULL COMMENT '事项说明',
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING' COMMENT '审核状态',
  `occurredAt` DATETIME(3) NOT NULL COMMENT '发生时间',
  `approvedBy` VARCHAR(191) NULL COMMENT '审批人',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `FundTransaction_clubId_idx` (`clubId`),
  KEY `FundTransaction_occurredAt_idx` (`occurredAt`),
  CONSTRAINT `FundTransaction_clubId_fkey` FOREIGN KEY (`clubId`) REFERENCES `Club` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='经费流水表';

-- 公告表：保存系统公告和社团公告信息
CREATE TABLE `Announcement` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '公告编号，主键',
  `clubId` INT NULL COMMENT '社团编号，外键；为空表示系统公告',
  `title` VARCHAR(191) NOT NULL COMMENT '公告标题',
  `content` TEXT NOT NULL COMMENT '公告内容',
  `pinned` BOOLEAN NOT NULL DEFAULT false COMMENT '是否置顶',
  `createdBy` VARCHAR(191) NOT NULL COMMENT '发布人',
  `publishedAt` DATETIME(3) NOT NULL COMMENT '发布时间',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `Announcement_clubId_idx` (`clubId`),
  KEY `Announcement_publishedAt_idx` (`publishedAt`),
  CONSTRAINT `Announcement_clubId_fkey` FOREIGN KEY (`clubId`) REFERENCES `Club` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='公告信息表';

-- ============================================================
-- 四、插入示例数据
-- ============================================================

-- 系统用户示例：密码分别为 admin123、teacher123，数据库中保存的是 bcrypt 哈希
INSERT INTO `User` (`id`, `username`, `passwordHash`, `name`, `role`) VALUES
(1, 'admin', '$2b$10$0Uy7A6r6/MK0MmbuN1IH0ec3hF0jMtcxaOzCybgF.fvd3O18IRkTq', '社团管理老师', 'ADMIN'),
(2, 'teacher', '$2b$10$gu42fe5N.ntlxs3/k/697.cwLFflB2zqzNL4mxksCIZkrKlu7Dhui', '审核演示教师', 'TEACHER');

-- 学生基础数据
INSERT INTO `Student` (`id`, `studentNo`, `name`, `gender`, `grade`, `major`, `phone`, `email`, `status`) VALUES
(1, '2400160401', '林书瑶', 'FEMALE', '2024级', '计算机科学与技术', '13800010001', '2400160401@example.edu', 'ACTIVE'),
(2, '2400160402', '周启航', 'MALE', '2024级', '软件工程', '13800010002', '2400160402@example.edu', 'ACTIVE'),
(3, '2400160403', '宋知微', 'FEMALE', '2024级', '人工智能', '13800010003', '2400160403@example.edu', 'ACTIVE'),
(4, '2400160404', '沈亦航', 'MALE', '2024级', '数据科学与大数据技术', '13800010004', '2400160404@example.edu', 'ACTIVE'),
(5, '2300160301', '赵清越', 'FEMALE', '2023级', '信息安全', '13800010005', '2300160301@example.edu', 'ACTIVE'),
(6, '2300160302', '陈思远', 'MALE', '2023级', '网络工程', '13800010006', '2300160302@example.edu', 'ACTIVE'),
(7, '2200160201', '许知夏', 'FEMALE', '2022级', '数字媒体技术', '13800010007', '2200160201@example.edu', 'ACTIVE'),
(8, '2200160202', '唐亦辰', 'MALE', '2022级', '人工智能', '13800010008', '2200160202@example.edu', 'ACTIVE'),
(9, '2100160101', '秦嘉言', 'MALE', '2021级', '计算机科学与技术', '13800010009', '2100160101@example.edu', 'ACTIVE'),
(10, '2100160102', '顾南栀', 'FEMALE', '2021级', '英语', '13800010010', '2100160102@example.edu', 'ACTIVE');

-- 社团基础数据
INSERT INTO `Club` (`id`, `name`, `category`, `adviser`, `description`, `foundedAt`, `status`) VALUES
(1, '程序设计协会', '学术科技', '王明', '组织算法训练、编程竞赛、开源项目协作和技术分享。', '2018-09-12 00:00:00.000', 'ACTIVE'),
(2, '人工智能协会', '学术科技', '郑予安', '开展机器学习入门、模型应用实践和论文分享活动。', '2021-04-16 00:00:00.000', 'ACTIVE'),
(3, '网络安全协会', '学术科技', '梁承', '组织 CTF 训练、攻防演练和安全意识宣传。', '2020-06-18 00:00:00.000', 'ACTIVE'),
(4, '摄影社', '文化艺术', '刘岚', '开展校园摄影、后期修图、影像展览和活动拍摄。', '2019-03-20 00:00:00.000', 'ACTIVE'),
(5, '辩论社', '语言表达', '何琪', '开展辩论训练、校内赛、主题沙龙和表达训练。', '2020-11-15 00:00:00.000', 'ACTIVE'),
(6, '青年志愿者协会', '公益实践', '孙洁', '负责社区服务、校园志愿活动和公益项目。', '2016-05-08 00:00:00.000', 'ACTIVE');

-- 社团成员关系数据：体现学生与社团之间的多对多关系
INSERT INTO `Membership` (`id`, `studentId`, `clubId`, `role`, `status`, `joinedAt`) VALUES
(1, 1, 1, 'PRESIDENT', 'ACTIVE', '2024-09-08 00:00:00.000'),
(2, 2, 1, 'OFFICER', 'ACTIVE', '2024-09-09 00:00:00.000'),
(3, 3, 2, 'PRESIDENT', 'ACTIVE', '2024-09-08 00:00:00.000'),
(4, 4, 2, 'MEMBER', 'ACTIVE', '2024-09-10 00:00:00.000'),
(5, 5, 3, 'PRESIDENT', 'ACTIVE', '2023-09-12 00:00:00.000'),
(6, 6, 3, 'MEMBER', 'ACTIVE', '2023-09-15 00:00:00.000'),
(7, 7, 4, 'PRESIDENT', 'ACTIVE', '2022-09-10 00:00:00.000'),
(8, 8, 4, 'MEMBER', 'ACTIVE', '2022-09-12 00:00:00.000'),
(9, 9, 5, 'PRESIDENT', 'ACTIVE', '2021-09-08 00:00:00.000'),
(10, 10, 5, 'MEMBER', 'ACTIVE', '2021-09-11 00:00:00.000'),
(11, 1, 6, 'MEMBER', 'ACTIVE', '2024-10-01 00:00:00.000'),
(12, 5, 6, 'OFFICER', 'ACTIVE', '2023-10-01 00:00:00.000');

-- 入社申请数据：体现申请、审核和驳回等业务状态
INSERT INTO `Application` (`id`, `studentId`, `clubId`, `reason`, `status`, `reviewer`, `reviewedAt`, `createdAt`) VALUES
(1, 1, 1, '希望参加算法训练并提升工程实践能力。', 'APPROVED', '社团管理老师', '2025-09-09 18:00:00.000', '2025-09-09 09:00:00.000'),
(2, 3, 2, '希望系统学习机器学习项目实践。', 'PENDING', NULL, NULL, '2026-06-01 09:00:00.000'),
(3, 5, 3, '希望参加 CTF 入门训练。', 'APPROVED', '社团管理老师', '2026-05-21 18:00:00.000', '2026-05-21 09:00:00.000'),
(4, 7, 4, '想学习人像摄影和校园活动拍摄。', 'APPROVED', '社团管理老师', '2025-09-20 18:00:00.000', '2025-09-20 09:00:00.000'),
(5, 9, 5, '希望参与公共表达训练。', 'PENDING', NULL, NULL, '2026-05-28 09:00:00.000'),
(6, 6, 1, '希望加入程序设计协会参加周赛。', 'REJECTED', '社团管理老师', '2026-04-10 18:00:00.000', '2026-04-10 09:00:00.000');

-- 活动数据：体现社团发布活动和活动容量限制
INSERT INTO `Activity` (`id`, `clubId`, `title`, `location`, `description`, `startTime`, `endTime`, `capacity`, `status`) VALUES
(1, 1, '算法周赛与题解复盘', '实验楼 A305', '围绕动态规划、图论和模拟题开展训练。', '2026-06-08 19:00:00.000', '2026-06-08 21:00:00.000', 60, 'PUBLISHED'),
(2, 2, '机器学习入门工作坊', '实验楼 C402', '讲解分类模型、特征工程和模型评估。', '2026-06-10 18:30:00.000', '2026-06-10 20:30:00.000', 50, 'PUBLISHED'),
(3, 3, 'CTF 新生训练营', '实验楼 B307', '围绕 Web、Crypto、Reverse 基础题开展训练。', '2026-06-13 19:00:00.000', '2026-06-13 21:00:00.000', 45, 'PUBLISHED'),
(4, 4, '校园夜景拍摄实践', '图书馆广场', '讲解夜景参数设置并进行现场拍摄。', '2026-06-12 19:30:00.000', '2026-06-12 21:30:00.000', 30, 'PUBLISHED'),
(5, 5, '校内辩论邀请赛', '教学楼 D101', '组织主题辩论赛和评委点评。', '2026-06-20 14:00:00.000', '2026-06-20 16:00:00.000', 64, 'PUBLISHED'),
(6, 6, '端午社区服务', '青云社区', '协助社区开展节日慰问和秩序维护。', '2026-06-15 08:30:00.000', '2026-06-15 10:30:00.000', 40, 'FINISHED');

-- 活动报名数据：同一学生不能重复报名同一活动
INSERT INTO `Registration` (`id`, `activityId`, `studentId`, `status`, `notes`, `registeredAt`) VALUES
(1, 1, 1, 'APPROVED', '按时参加', '2026-06-01 09:00:00.000'),
(2, 1, 2, 'APPROVED', NULL, '2026-06-01 10:00:00.000'),
(3, 2, 3, 'APPROVED', '自带电脑', '2026-06-01 11:00:00.000'),
(4, 2, 4, 'PENDING', NULL, '2026-06-01 12:00:00.000'),
(5, 3, 5, 'APPROVED', NULL, '2026-06-02 09:00:00.000'),
(6, 3, 6, 'APPROVED', NULL, '2026-06-02 10:00:00.000'),
(7, 4, 7, 'APPROVED', '携带相机', '2026-06-02 11:00:00.000'),
(8, 4, 8, 'CANCELLED', '临时请假', '2026-06-02 12:00:00.000'),
(9, 5, 9, 'APPROVED', NULL, '2026-06-03 09:00:00.000'),
(10, 5, 10, 'PENDING', NULL, '2026-06-03 10:00:00.000'),
(11, 6, 1, 'APPROVED', NULL, '2026-06-03 11:00:00.000'),
(12, 6, 5, 'APPROVED', NULL, '2026-06-03 12:00:00.000');

-- 经费流水数据：体现收入、支出和审核状态
INSERT INTO `FundTransaction` (`id`, `clubId`, `type`, `amount`, `category`, `description`, `status`, `occurredAt`, `approvedBy`) VALUES
(1, 1, 'INCOME', 3200.00, '学校拨款', '程序设计协会年度活动经费', 'APPROVED', '2026-03-01 00:00:00.000', '社团管理老师'),
(2, 1, 'EXPENSE', 680.00, '活动物料', '算法周赛奖品采购', 'APPROVED', '2026-05-10 00:00:00.000', '社团管理老师'),
(3, 2, 'INCOME', 3650.00, '学校拨款', '人工智能协会年度活动经费', 'APPROVED', '2026-03-01 00:00:00.000', '社团管理老师'),
(4, 2, 'EXPENSE', 780.00, '设备耗材', '工作坊实验材料', 'PENDING', '2026-05-11 00:00:00.000', NULL),
(5, 3, 'INCOME', 4100.00, '学校拨款', '网络安全协会年度活动经费', 'APPROVED', '2026-03-01 00:00:00.000', '社团管理老师'),
(6, 4, 'EXPENSE', 520.00, '宣传印刷', '摄影活动海报制作', 'APPROVED', '2026-05-12 00:00:00.000', '社团管理老师'),
(7, 5, 'INCOME', 2800.00, '学校拨款', '辩论社年度活动经费', 'APPROVED', '2026-03-01 00:00:00.000', '社团管理老师'),
(8, 6, 'EXPENSE', 460.00, '公益物资', '端午社区服务物资采购', 'PENDING', '2026-06-01 00:00:00.000', NULL);

-- 公告数据：clubId 为空表示系统公告，不为空表示指定社团公告
INSERT INTO `Announcement` (`id`, `clubId`, `title`, `content`, `pinned`, `createdBy`, `publishedAt`) VALUES
(1, NULL, '六月社团活动备案提醒', '各社团须在活动开始前三天完成活动发布与场地备案。', true, '社团管理老师', '2026-06-01 09:00:00.000'),
(2, NULL, '社团招新材料提交通知', '请各社团在六月十五日前提交招新海报、干部名单和活动计划。', true, '社团管理老师', '2026-06-03 10:00:00.000'),
(3, 1, '算法周赛报名开放', '周赛面向全校开放，报名后由协会干部统一审核。', false, '程序设计协会', '2026-06-02 12:00:00.000'),
(4, 4, '校园夜景拍摄集合通知', '请报名同学携带相机或手机，按时到图书馆广场集合。', false, '摄影社', '2026-06-02 16:30:00.000'),
(5, 6, '端午社区服务名单确认', '请已报名同学在活动前一天确认交通安排和服务岗位。', false, '青年志愿者协会', '2026-06-04 08:30:00.000');

-- ============================================================
-- 五、常用 SQL 查询与操作示例
-- ============================================================

-- 查询 1：查看所有有效学生
SELECT
  `id`,
  `studentNo`,
  `name`,
  `grade`,
  `major`
FROM `Student`
WHERE `status` = 'ACTIVE'
ORDER BY `studentNo`;

-- 查询 2：多表连接查询，查看社团成员及其职务
SELECT
  c.`name` AS `clubName`,
  s.`studentNo`,
  s.`name` AS `studentName`,
  m.`role` AS `memberRole`,
  m.`joinedAt`
FROM `Membership` m
JOIN `Student` s ON s.`id` = m.`studentId`
JOIN `Club` c ON c.`id` = m.`clubId`
WHERE m.`status` = 'ACTIVE'
ORDER BY c.`id`, m.`role`;

-- 查询 3：分组统计每个社团的有效成员数量
SELECT
  c.`name` AS `clubName`,
  COUNT(m.`id`) AS `activeMemberCount`
FROM `Club` c
LEFT JOIN `Membership` m
  ON m.`clubId` = c.`id`
 AND m.`status` = 'ACTIVE'
GROUP BY c.`id`, c.`name`
ORDER BY `activeMemberCount` DESC;

-- 查询 4：统计每个社团的经费收入、支出和余额
SELECT
  c.`name` AS `clubName`,
  COALESCE(SUM(CASE WHEN f.`type` = 'INCOME' THEN f.`amount` ELSE 0 END), 0) AS `totalIncome`,
  COALESCE(SUM(CASE WHEN f.`type` = 'EXPENSE' THEN f.`amount` ELSE 0 END), 0) AS `totalExpense`,
  COALESCE(SUM(CASE WHEN f.`type` = 'INCOME' THEN f.`amount` ELSE -f.`amount` END), 0) AS `balance`
FROM `Club` c
LEFT JOIN `FundTransaction` f
  ON f.`clubId` = c.`id`
 AND f.`status` = 'APPROVED'
GROUP BY c.`id`, c.`name`
ORDER BY `balance` DESC;

-- 查询 5：查看待审核的入社申请
SELECT
  a.`id` AS `applicationId`,
  s.`name` AS `studentName`,
  c.`name` AS `clubName`,
  a.`reason`,
  a.`createdAt`
FROM `Application` a
JOIN `Student` s ON s.`id` = a.`studentId`
JOIN `Club` c ON c.`id` = a.`clubId`
WHERE a.`status` = 'PENDING'
ORDER BY a.`createdAt` DESC;

-- 创建视图：社团概览视图，便于课程作业展示视图对象
CREATE OR REPLACE VIEW `v_club_summary` AS
SELECT
  c.`id` AS `clubId`,
  c.`name` AS `clubName`,
  c.`category`,
  c.`adviser`,
  c.`status`,
  COUNT(DISTINCT m.`id`) AS `memberCount`,
  COUNT(DISTINCT a.`id`) AS `activityCount`
FROM `Club` c
LEFT JOIN `Membership` m
  ON m.`clubId` = c.`id`
 AND m.`status` = 'ACTIVE'
LEFT JOIN `Activity` a
  ON a.`clubId` = c.`id`
GROUP BY c.`id`, c.`name`, c.`category`, c.`adviser`, c.`status`;

-- 查询 6：使用视图查看社团概览
SELECT * FROM `v_club_summary` ORDER BY `memberCount` DESC;

-- 更新示例：演示审核入社申请。使用事务和回滚，不改变最终示例数据。
START TRANSACTION;
UPDATE `Application`
SET
  `status` = 'APPROVED',
  `reviewer` = '社团管理老师',
  `reviewedAt` = CURRENT_TIMESTAMP(3)
WHERE `id` = 2
  AND `status` = 'PENDING';
SELECT `id`, `status`, `reviewer`, `reviewedAt` FROM `Application` WHERE `id` = 2;
ROLLBACK;

-- 删除示例：演示取消一条报名记录。使用事务和回滚，不改变最终示例数据。
START TRANSACTION;
DELETE FROM `Registration`
WHERE `activityId` = 4
  AND `studentId` = 8;
SELECT * FROM `Registration` WHERE `activityId` = 4;
ROLLBACK;
