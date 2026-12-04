-- Tesorería: cuentas de banco, estado de las cajas, movimientos con medio, destino,
-- rubro, concepto, socio y anulación. Lo cargado antes se conserva: el banco único pasa
-- a ser la cuenta "Banco" y su texto pasa a ser el detalle.

-- CreateTable
CREATE TABLE `cuentas_bancarias` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(60) NOT NULL,
    `tipo` ENUM('BANCO', 'BILLETERA') NOT NULL DEFAULT 'BANCO',
    `alias` VARCHAR(60) NOT NULL DEFAULT '',
    `cbu` VARCHAR(30) NOT NULL DEFAULT '',
    `activa` BOOLEAN NOT NULL DEFAULT true,
    `paraCobrar` BOOLEAN NOT NULL DEFAULT false,
    `saldoInicial` INTEGER NOT NULL DEFAULT 0,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `cuentas_bancarias` (`nombre`, `tipo`, `activa`, `paraCobrar`) VALUES ('Banco', 'BANCO', true, true);

-- CreateTable
CREATE TABLE `cajas` (
    `seccion` VARCHAR(20) NOT NULL,
    `estado` ENUM('ACTIVA', 'PAUSA', 'CERRADA') NOT NULL DEFAULT 'ACTIVA',
    `saldoInicial` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`seccion`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `cajas` (`seccion`) VALUES ('reservas'), ('bar'), ('restaurante'), ('predio');

-- AlterTable: el texto libre pasa a ser el detalle; se suman medio, destino y lo demás.
ALTER TABLE `movimientos_caja`
    CHANGE COLUMN `concepto` `detalle` VARCHAR(160) NOT NULL,
    MODIFY `tipo` ENUM('INGRESO', 'EGRESO', 'TRANSFERENCIA', 'RETIRO_SOCIO', 'APORTE_SOCIO') NOT NULL,
    ADD COLUMN `cuentaId` INTEGER NULL,
    ADD COLUMN `destinoSeccion` VARCHAR(20) NULL,
    ADD COLUMN `destinoCuentaId` INTEGER NULL,
    ADD COLUMN `rubro` VARCHAR(40) NULL,
    ADD COLUMN `concepto` VARCHAR(40) NULL,
    ADD COLUMN `proveedor` VARCHAR(80) NULL,
    ADD COLUMN `socio` VARCHAR(40) NULL,
    ADD COLUMN `anuladoEn` DATETIME(3) NULL,
    ADD COLUMN `anuladoPor` VARCHAR(80) NULL,
    ADD COLUMN `motivoAnulacion` VARCHAR(160) NULL;

-- Lo que estaba en el banco pasa a la cuenta "Banco". Un pase entre cajones era dentro
-- de la misma caja: entra al otro cajón.
UPDATE `movimientos_caja` SET `cuentaId` = (SELECT MIN(`id`) FROM `cuentas_bancarias`) WHERE `cajon` = 'BANCO';
UPDATE `movimientos_caja`
    SET `destinoSeccion` = `seccion`,
        `destinoCuentaId` = CASE WHEN `cajon` = 'EFECTIVO' THEN (SELECT MIN(`id`) FROM `cuentas_bancarias`) ELSE NULL END
    WHERE `tipo` = 'TRANSFERENCIA';

ALTER TABLE `movimientos_caja` DROP COLUMN `cajon`;

-- AlterTable: los cobros por banco entran en la cuenta "Banco".
ALTER TABLE `pagos` ADD COLUMN `cuentaId` INTEGER NULL;
UPDATE `pagos` SET `cuentaId` = (SELECT MIN(`id`) FROM `cuentas_bancarias`) WHERE `forma` <> 'EFECTIVO';

ALTER TABLE `cuentas_de_mesa` ADD COLUMN `cuentaId` INTEGER NULL;
UPDATE `cuentas_de_mesa` SET `cuentaId` = (SELECT MIN(`id`) FROM `cuentas_bancarias`) WHERE `forma` IS NOT NULL AND `forma` <> 'EFECTIVO';

-- CreateIndex
CREATE INDEX `movimientos_caja_cuentaId_idx` ON `movimientos_caja`(`cuentaId`);
CREATE INDEX `movimientos_caja_destinoCuentaId_idx` ON `movimientos_caja`(`destinoCuentaId`);
CREATE INDEX `pagos_cuentaId_idx` ON `pagos`(`cuentaId`);
CREATE INDEX `cuentas_de_mesa_cuentaId_idx` ON `cuentas_de_mesa`(`cuentaId`);

-- AddForeignKey
ALTER TABLE `movimientos_caja` ADD CONSTRAINT `movimientos_caja_cuentaId_fkey` FOREIGN KEY (`cuentaId`) REFERENCES `cuentas_bancarias`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `movimientos_caja` ADD CONSTRAINT `movimientos_caja_destinoCuentaId_fkey` FOREIGN KEY (`destinoCuentaId`) REFERENCES `cuentas_bancarias`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `pagos` ADD CONSTRAINT `pagos_cuentaId_fkey` FOREIGN KEY (`cuentaId`) REFERENCES `cuentas_bancarias`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `cuentas_de_mesa` ADD CONSTRAINT `cuentas_de_mesa_cuentaId_fkey` FOREIGN KEY (`cuentaId`) REFERENCES `cuentas_bancarias`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
