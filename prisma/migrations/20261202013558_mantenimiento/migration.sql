-- CreateTable
CREATE TABLE `mantenimiento_tareas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tarea` VARCHAR(160) NOT NULL,
    `lugar` VARCHAR(60) NOT NULL DEFAULT '',
    `prioridad` ENUM('ALTA', 'MEDIA', 'BAJA') NOT NULL DEFAULT 'MEDIA',
    `aCargo` VARCHAR(80) NOT NULL DEFAULT '',
    `estado` ENUM('PENDIENTE', 'EN_CURSO', 'HECHO') NOT NULL DEFAULT 'PENDIENTE',
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,

    INDEX `mantenimiento_tareas_estado_idx`(`estado`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `vencimientos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(120) NOT NULL,
    `vence` DATE NOT NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,

    INDEX `vencimientos_vence_idx`(`vence`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
