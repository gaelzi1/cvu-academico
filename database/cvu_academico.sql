-- =====================================================================
-- Base de datos: cvu_academico  (MySQL 8.0+)
-- Propuesta de modelo relacional para el registro de trayectoria académica
--
-- Este archivo crea la base de datos desde cero. Se ejecuta una vez:
--   mysql -u root -p < database/cvu_academico.sql
-- En SQL, todo lo que va después de "--" en una línea es un comentario.
--
-- GUÍA RÁPIDA PARA LEER ESTE ARCHIVO
--   CREATE TABLE nombre ( ... )  crea una tabla; cada línea dentro es una columna:
--                                nombre_columna  TIPO  reglas
--   Tipos de dato:
--     INT / SMALLINT        número entero (SMALLINT = más pequeño)
--     UNSIGNED              sin negativos
--     VARCHAR(n)            texto de hasta n caracteres
--     CHAR(n)               texto de exactamente n caracteres
--     TEXT                  texto largo
--     YEAR / DATE           año / fecha (AAAA-MM-DD)
--     TIMESTAMP             fecha y hora
--     TINYINT(1)            se usa como sí/no (1 = sí, 0 = no)
--     ENUM('a','b')         solo acepta uno de los valores de la lista
--   Reglas:
--     PRIMARY KEY           llave primaria: identifica cada fila; no se repite
--     AUTO_INCREMENT        MySQL asigna el número solo (1, 2, 3...)
--     NOT NULL / NULL       obligatorio / puede quedar vacío
--     UNIQUE                no puede haber dos filas con el mismo valor
--     DEFAULT x             valor si no se indica otro
--     FOREIGN KEY (col) REFERENCES otra(col)
--                           llave foránea: la columna apunta a una fila de otra
--                           tabla (p. ej. id_institucion apunta a institucion).
--                           MySQL impide guardar un id que no exista allá.
--     ON DELETE CASCADE     si se borra la fila de la otra tabla (p. ej. el
--                           investigador), se borran también las que apuntan a ella
--     CHECK (condición)     MySQL rechaza la fila si no cumple la condición
--     CONSTRAINT nombre     da un nombre a la regla (aparece en los mensajes de error)
--   ENGINE=InnoDB           tipo de almacenamiento; necesario para llaves foráneas
--                           y transacciones
--   utf8mb4                 codificación que admite acentos, ñ y cualquier idioma
-- =====================================================================
CREATE DATABASE IF NOT EXISTS cvu_academico
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE cvu_academico;

-- =====================================================================
-- 1. TABLAS BASE Y CATÁLOGOS COMPARTIDOS
-- =====================================================================

-- Instituciones (se reutiliza en casi todas las secciones)
CREATE TABLE institucion (
  id_institucion INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre         VARCHAR(200) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- Dueño de todos los registros (permite varios investigadores en la BD)
CREATE TABLE investigador (
  id_investigador INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre          VARCHAR(100) NOT NULL,
  apellido_paterno VARCHAR(100) NOT NULL,
  apellido_materno VARCHAR(100) NULL,
  correo          VARCHAR(150) NOT NULL UNIQUE,
  orcid           CHAR(19) NULL UNIQUE,
  telefono        VARCHAR(25) NULL,
  snii            ENUM('Candidato/a','Nivel I','Nivel II','Nivel III','Emérito/a') NULL,
  breve_semblanza TEXT NULL,
  foto_url        VARCHAR(500) NULL,
  id_institucion  INT UNSIGNED NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_inv_inst FOREIGN KEY (id_institucion) REFERENCES institucion(id_institucion)
) ENGINE=InnoDB;

CREATE TABLE pais (
  id_pais  SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  iso2     CHAR(2) NULL UNIQUE,
  nombre   VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- Cuentas para entrar a la administración (perfiles admin e investigador).
-- El primer admin se crea con: npm --prefix server run crear-admin -- correo contraseña
CREATE TABLE usuario (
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

-- =====================================================================
-- 2. PROYECTOS DE INVESTIGACIÓN
-- =====================================================================
CREATE TABLE proyecto_investigacion (
  id_proyecto     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador INT UNSIGNED NOT NULL,
  nombre          VARCHAR(255) NOT NULL,
  descripcion     TEXT NULL,
  anio_inicio     YEAR NOT NULL,
  anio_fin        YEAR NULL,                       -- NULL si sigue en proceso
  estado          ENUM('Concluido','En proceso') NOT NULL,
  CONSTRAINT fk_proy_inv FOREIGN KEY (id_investigador)
    REFERENCES investigador(id_investigador) ON DELETE CASCADE,
  CONSTRAINT ck_proy_anios CHECK (anio_fin IS NULL OR anio_fin >= anio_inicio)
) ENGINE=InnoDB;

-- =====================================================================
-- 3. PARTICIPACIÓN EN CONGRESOS
-- =====================================================================
CREATE TABLE participacion_congreso (
  id_participacion INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador  INT UNSIGNED NOT NULL,
  nombre_congreso  VARCHAR(255) NOT NULL,
  titulo_trabajo   VARCHAR(255) NULL,              -- no aplica p. ej. a organizador
  rol              ENUM('Organizador','Conferencista magistral','Moderador',
                        'Ponente','Participante en mesa redonda','Póster') NOT NULL,
  id_pais          SMALLINT UNSIGNED NOT NULL,
  fecha            DATE NOT NULL,
  CONSTRAINT fk_cong_inv  FOREIGN KEY (id_investigador) REFERENCES investigador(id_investigador) ON DELETE CASCADE,
  CONSTRAINT fk_cong_pais FOREIGN KEY (id_pais) REFERENCES pais(id_pais)
) ENGINE=InnoDB;

-- =====================================================================
-- 4. TESIS DIRIGIDAS
-- =====================================================================
CREATE TABLE tesis_dirigida (
  id_tesis        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador INT UNSIGNED NOT NULL,
  nombre_tesis    VARCHAR(300) NOT NULL,
  estudiante      VARCHAR(200) NOT NULL,
  id_institucion  INT UNSIGNED NOT NULL,
  CONSTRAINT fk_tesis_inv  FOREIGN KEY (id_investigador) REFERENCES investigador(id_investigador) ON DELETE CASCADE,
  CONSTRAINT fk_tesis_inst FOREIGN KEY (id_institucion)  REFERENCES institucion(id_institucion)
) ENGINE=InnoDB;

-- =====================================================================
-- 5. DOCENCIA
-- =====================================================================
CREATE TABLE docencia (
  id_docencia        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador    INT UNSIGNED NOT NULL,
  programa_educativo VARCHAR(200) NOT NULL,
  asignatura         VARCHAR(200) NOT NULL,
  id_institucion     INT UNSIGNED NOT NULL,
  CONSTRAINT fk_doc_inv  FOREIGN KEY (id_investigador) REFERENCES investigador(id_investigador) ON DELETE CASCADE,
  CONSTRAINT fk_doc_inst FOREIGN KEY (id_institucion)  REFERENCES institucion(id_institucion)
) ENGINE=InnoDB;

-- =====================================================================
-- 6. PARTICIPACIÓN EN REDES
-- =====================================================================
CREATE TABLE participacion_red (
  id_red          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador INT UNSIGNED NOT NULL,
  nombre_red      VARCHAR(255) NOT NULL,
  descripcion_participacion TEXT NULL,
  anio_inicio     YEAR NOT NULL,
  anio_fin        YEAR NULL,
  id_institucion  INT UNSIGNED NOT NULL,
  CONSTRAINT fk_red_inv  FOREIGN KEY (id_investigador) REFERENCES investigador(id_investigador) ON DELETE CASCADE,
  CONSTRAINT fk_red_inst FOREIGN KEY (id_institucion)  REFERENCES institucion(id_institucion),
  CONSTRAINT ck_red_anios CHECK (anio_fin IS NULL OR anio_fin >= anio_inicio)
) ENGINE=InnoDB;

-- =====================================================================
-- 7. DISEÑO / ACTUALIZACIÓN DE PROGRAMAS EDUCATIVOS
-- =====================================================================
CREATE TABLE programa_educativo_diseno (
  id_diseno       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador INT UNSIGNED NOT NULL,
  nombre_programa VARCHAR(255) NOT NULL,
  fecha_inicio    DATE NOT NULL,
  fecha_fin       DATE NULL,
  id_institucion  INT UNSIGNED NOT NULL,
  descripcion_participacion TEXT NULL,
  CONSTRAINT fk_pe_inv  FOREIGN KEY (id_investigador) REFERENCES investigador(id_investigador) ON DELETE CASCADE,
  CONSTRAINT fk_pe_inst FOREIGN KEY (id_institucion)  REFERENCES institucion(id_institucion),
  CONSTRAINT ck_pe_fechas CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio)
) ENGINE=InnoDB;

-- =====================================================================
-- 8. COORDINACIONES
-- =====================================================================
CREATE TABLE coordinacion (
  id_coordinacion INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador INT UNSIGNED NOT NULL,
  tipo            ENUM('Programa','Centro') NOT NULL,
  actividad_producto VARCHAR(300) NOT NULL,
  anio_inicio     YEAR NOT NULL,
  anio_fin        YEAR NULL,
  id_institucion  INT UNSIGNED NOT NULL,
  CONSTRAINT fk_coord_inv  FOREIGN KEY (id_investigador) REFERENCES investigador(id_investigador) ON DELETE CASCADE,
  CONSTRAINT fk_coord_inst FOREIGN KEY (id_institucion)  REFERENCES institucion(id_institucion),
  CONSTRAINT ck_coord_anios CHECK (anio_fin IS NULL OR anio_fin >= anio_inicio)
) ENGINE=InnoDB;

-- =====================================================================
-- 9. EVALUACIONES
-- =====================================================================

-- 9.1 Participación en jurado
CREATE TABLE evaluacion_jurado (
  id_jurado       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador INT UNSIGNED NOT NULL,
  tipo            ENUM('Convocatoria','Premio') NOT NULL,
  descripcion     TEXT NULL,
  fecha           DATE NOT NULL,
  CONSTRAINT fk_jur_inv FOREIGN KEY (id_investigador) REFERENCES investigador(id_investigador) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9.2 Evaluación de programas o proyectos SECIHTI
CREATE TABLE evaluacion_secihti (
  id_eval_secihti INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador INT UNSIGNED NOT NULL,
  programa_proyecto_convocatoria VARCHAR(300) NOT NULL,
  anio            YEAR NOT NULL,
  rol             ENUM('Presidencia','Integrante') NOT NULL,
  descripcion     TEXT NULL,
  CONSTRAINT fk_sec_inv FOREIGN KEY (id_investigador) REFERENCES investigador(id_investigador) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9.3 Dictaminación de publicaciones
CREATE TABLE dictaminacion_publicacion (
  id_dict_pub     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador INT UNSIGNED NOT NULL,
  titulo          VARCHAR(300) NOT NULL,
  rol             ENUM('Dictaminador(a)','Revisor(a)') NOT NULL,
  tipo            ENUM('Dictamen técnico','Dictamen académico') NOT NULL,
  anio            YEAR NOT NULL,
  descripcion     TEXT NULL,
  CONSTRAINT fk_dpub_inv FOREIGN KEY (id_investigador) REFERENCES investigador(id_investigador) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9.4 Dictaminación especializada
CREATE TABLE dictaminacion_especializada (
  id_dict_esp     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador INT UNSIGNED NOT NULL,
  titulo          VARCHAR(300) NOT NULL,
  rol             ENUM('Dictaminador(a)') NOT NULL DEFAULT 'Dictaminador(a)',
  tipo            ENUM('Dictamen técnico','Certificado de autenticidad','Peritaje','Otro') NOT NULL,
  anio            YEAR NOT NULL,
  descripcion     TEXT NULL,
  CONSTRAINT fk_desp_inv FOREIGN KEY (id_investigador) REFERENCES investigador(id_investigador) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
-- 10. DIVULGACIÓN
--     Una sola tabla de hechos + catálogo jerárquico (categoría > tipo)
-- =====================================================================
CREATE TABLE cat_categoria_divulgacion (
  id_categoria TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre       VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE cat_tipo_divulgacion (
  id_tipo      SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_categoria TINYINT UNSIGNED NOT NULL,
  nombre       VARCHAR(200) NOT NULL,
  UNIQUE KEY uq_tipo_cat (id_categoria, nombre),
  CONSTRAINT fk_tipodiv_cat FOREIGN KEY (id_categoria) REFERENCES cat_categoria_divulgacion(id_categoria)
) ENGINE=InnoDB;

CREATE TABLE divulgacion (
  id_divulgacion  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_investigador INT UNSIGNED NOT NULL,
  id_tipo         SMALLINT UNSIGNED NOT NULL,   -- la categoría se deduce del tipo
  anio            YEAR NOT NULL,
  rol             ENUM('Actor(a)','Gestor(a)','Participante') NOT NULL,
  titulo          VARCHAR(300) NOT NULL,
  descripcion     TEXT NULL,                    -- no aplica a medios escritos
  evidencia_url   VARCHAR(500) NULL,            -- URL o ruta del archivo; no aplica a medios escritos
  CONSTRAINT fk_div_inv  FOREIGN KEY (id_investigador) REFERENCES investigador(id_investigador) ON DELETE CASCADE,
  CONSTRAINT fk_div_tipo FOREIGN KEY (id_tipo) REFERENCES cat_tipo_divulgacion(id_tipo)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Datos iniciales de catálogos
-- ---------------------------------------------------------------------
INSERT INTO cat_categoria_divulgacion (id_categoria, nombre) VALUES
  (1,'Medios escritos'),
  (2,'Audiovisuales, radiofónicos y digitales'),
  (3,'Museografía, espacios y educación no formal'),
  (4,'Eventos de comunicación');

INSERT INTO cat_tipo_divulgacion (id_categoria, nombre) VALUES
  -- 1. Medios escritos
  (1,'Entrevista o reportaje periodístico'),
  (1,'Nota o crónica periodística'),
  (1,'Guion'),
  (1,'Infografía'),
  (1,'Blog'),
  -- 2. Audiovisuales, radiofónicos y digitales
  (2,'Animación'),
  (2,'Cápsulas de video (reels, Facebook, TikTok o YouTube)'),
  (2,'Documentales'),
  (2,'Cortometraje'),
  (2,'Largometraje'),
  (2,'Podcast en ciencia y humanidades'),
  (2,'Programa de radio'),
  (2,'Audiolibro'),
  (2,'Cápsula o spot de televisión'),
  (2,'Campañas en redes sociales, hilos en X, carruseles en Instagram o retos científicos, o en Facebook'),
  -- 3. Museografía, espacios y educación no formal
  (3,'Exhibiciones permanentes y temporales'),
  (3,'Exposiciones itinerantes'),
  (3,'Galerías virtuales'),
  (3,'Dispositivos para exposiciones'),
  (3,'Unidades móviles'),
  (3,'Senderos interpretativos'),
  (3,'Material para planetarios');
  -- 4. Eventos de comunicación: la lista de tipos del documento original
  --    es idéntica a la de la categoría 2 (probable copia). Confirmar y
  --    cargar aquí los tipos correctos, p. ej.:
  --    INSERT INTO cat_tipo_divulgacion (id_categoria, nombre) VALUES (4,'...');

-- =====================================================================
-- Vista de ejemplo: divulgación con categoría y tipo legibles
-- =====================================================================
CREATE VIEW v_divulgacion AS
SELECT d.id_divulgacion, d.id_investigador, c.nombre AS categoria,
       t.nombre AS tipo, d.anio, d.rol, d.titulo, d.descripcion, d.evidencia_url
FROM divulgacion d
JOIN cat_tipo_divulgacion t      ON t.id_tipo = d.id_tipo
JOIN cat_categoria_divulgacion c ON c.id_categoria = t.id_categoria;
