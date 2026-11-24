-- =====================================================================
-- Migración 001: cuentas de usuario con perfiles (admin / investigador)
-- Para bases creadas antes de esta versión:
--   mysql -u root -p cvu_academico < database/migraciones/001_usuarios.sql
-- Las bases nuevas ya la incluyen en cvu_academico.sql.
--
-- ¿Qué es una migración? Un archivo SQL que actualiza una base de datos
-- que ya existe (con datos) a una versión nueva, sin borrar lo que tiene.
-- IF NOT EXISTS: si la tabla ya existe, no hace nada (se puede correr dos veces).
-- La explicación de cada palabra (INT, VARCHAR, FOREIGN KEY...) está al
-- inicio de database/cvu_academico.sql.
-- =====================================================================
CREATE TABLE IF NOT EXISTS usuario (
  id_usuario      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  correo          VARCHAR(150) NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL,           -- scrypt: "salt:hash" en hexadecimal
  rol             ENUM('admin','investigador') NOT NULL,
  id_investigador INT UNSIGNED NULL,               -- obligatorio si rol = investigador
  debe_cambiar    TINYINT(1) NOT NULL DEFAULT 1,   -- contraseña temporal: pedir cambio al entrar
  activo          TINYINT(1) NOT NULL DEFAULT 1,
  version_sesion  INT UNSIGNED NOT NULL DEFAULT 0, -- al cambiar contraseña se invalidan las sesiones abiertas
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_usuario_inv (id_investigador),     -- una cuenta por investigador
  CONSTRAINT fk_usuario_inv FOREIGN KEY (id_investigador)
    REFERENCES investigador(id_investigador) ON DELETE CASCADE
) ENGINE=InnoDB;
