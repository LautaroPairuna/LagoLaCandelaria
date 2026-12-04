-- Clientes y WhatsApp pasa a tener su propio permiso. Nadie pierde acceso: quien entraba
-- por Reservas lo suma.
UPDATE `user` SET `role` = REPLACE(`role`, ' ', '') WHERE `role` LIKE '% %';
UPDATE `user` SET `role` = CONCAT(`role`, ',clientes') WHERE FIND_IN_SET('reservas', `role`) > 0 AND FIND_IN_SET('clientes', `role`) = 0;
