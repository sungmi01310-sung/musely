-- CreateTable
CREATE TABLE `members` (
    `id` VARCHAR(36) NOT NULL,
    `email` VARCHAR(254) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `name` VARCHAR(20) NULL,
    `role` ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `members_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `beauty_profiles` (
    `id` VARCHAR(36) NOT NULL,
    `memberId` VARCHAR(36) NOT NULL,
    `skinType` ENUM('dry', 'oily', 'combination', 'sensitive') NOT NULL,
    `concerns` JSON NOT NULL,
    `avoidIngredients` JSON NOT NULL,
    `currentActives` JSON NOT NULL,
    `preferredScentFamilies` JSON NOT NULL,
    `occasion` ENUM('daily', 'office', 'date', 'special') NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `beauty_profiles_memberId_key`(`memberId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `products` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `brand` VARCHAR(60) NOT NULL,
    `category` VARCHAR(30) NOT NULL,
    `ingredients` JSON NULL,
    `ingredientDataStatus` ENUM('UNKNOWN', 'SAMPLE', 'VERIFIED') NOT NULL DEFAULT 'UNKNOWN',
    `keyIngredients` JSON NOT NULL,
    `description` TEXT NULL,
    `imageUrl` VARCHAR(500) NULL,
    `isSample` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `products_category_idx`(`category`),
    INDEX `products_brand_idx`(`brand`),
    INDEX `products_deletedAt_idx`(`deletedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `fragrances` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `brand` VARCHAR(60) NOT NULL,
    `scentFamilies` JSON NOT NULL,
    `concentration` VARCHAR(40) NULL,
    `topNotes` JSON NOT NULL,
    `heartNotes` JSON NOT NULL,
    `baseNotes` JSON NOT NULL,
    `occasions` JSON NOT NULL,
    `ingredients` JSON NULL,
    `ingredientDataStatus` ENUM('UNKNOWN', 'SAMPLE', 'VERIFIED') NOT NULL DEFAULT 'UNKNOWN',
    `description` TEXT NULL,
    `imageUrl` VARCHAR(500) NULL,
    `isSample` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `fragrances_brand_idx`(`brand`),
    INDEX `fragrances_deletedAt_idx`(`deletedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `recommendation_jobs` (
    `id` VARCHAR(36) NOT NULL,
    `memberId` VARCHAR(36) NOT NULL,
    `profileId` VARCHAR(36) NULL,
    `profileSnapshot` JSON NOT NULL,
    `track` ENUM('COSMETIC', 'FRAGRANCE', 'BOTH') NOT NULL,
    `status` ENUM('PENDING', 'RUNNING', 'DONE', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `aiJobId` VARCHAR(100) NULL,
    `errorCode` VARCHAR(50) NULL,
    `errorMessage` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `completedAt` DATETIME(3) NULL,

    UNIQUE INDEX `recommendation_jobs_aiJobId_key`(`aiJobId`),
    INDEX `recommendation_jobs_memberId_createdAt_idx`(`memberId`, `createdAt`),
    INDEX `recommendation_jobs_status_idx`(`status`),
    INDEX `recommendation_jobs_profileId_idx`(`profileId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `recommendations` (
    `id` VARCHAR(36) NOT NULL,
    `jobId` VARCHAR(36) NOT NULL,
    `memberId` VARCHAR(36) NOT NULL,
    `track` ENUM('COSMETIC', 'FRAGRANCE', 'BOTH') NOT NULL,
    `summary` TEXT NOT NULL,
    `recommendedProducts` JSON NOT NULL,
    `recommendedFragrances` JSON NOT NULL,
    `reasons` JSON NOT NULL,
    `cautions` JSON NOT NULL,
    `relaxationLevel` INTEGER NOT NULL DEFAULT 0,
    `blockedBy` JSON NULL,
    `isSample` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `recommendations_jobId_key`(`jobId`),
    INDEX `recommendations_memberId_createdAt_idx`(`memberId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `feedbacks` (
    `id` VARCHAR(36) NOT NULL,
    `memberId` VARCHAR(36) NOT NULL,
    `recommendationId` VARCHAR(36) NOT NULL,
    `rating` ENUM('LIKE', 'DISLIKE') NOT NULL,
    `comment` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `feedbacks_recommendationId_idx`(`recommendationId`),
    UNIQUE INDEX `feedbacks_memberId_recommendationId_key`(`memberId`, `recommendationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `beauty_profiles` ADD CONSTRAINT `beauty_profiles_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recommendation_jobs` ADD CONSTRAINT `recommendation_jobs_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recommendation_jobs` ADD CONSTRAINT `recommendation_jobs_profileId_fkey` FOREIGN KEY (`profileId`) REFERENCES `beauty_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recommendations` ADD CONSTRAINT `recommendations_jobId_fkey` FOREIGN KEY (`jobId`) REFERENCES `recommendation_jobs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recommendations` ADD CONSTRAINT `recommendations_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feedbacks` ADD CONSTRAINT `feedbacks_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `members`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feedbacks` ADD CONSTRAINT `feedbacks_recommendationId_fkey` FOREIGN KEY (`recommendationId`) REFERENCES `recommendations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
