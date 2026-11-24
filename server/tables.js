/* =====================================================================
   LISTA BLANCA DE TABLAS Y COLUMNAS EDITABLES
   ---------------------------------------------------------------------
   Refleja las tablas de database/cvu_academico.sql. Solo lo declarado
   aquí puede leerse o escribirse desde la API.

   ¿Por qué una "lista blanca"? La ruta genérica /api/:tabla recibe el
   nombre de la tabla desde el navegador. Si se usara ese texto tal cual
   dentro del SQL, alguien podría mandar un nombre malicioso. Con esta
   lista, el servidor solo acepta los nombres que están aquí.

   Formato de cada entrada:
     nombre_de_tabla: {
       pk:   columna que es la "llave primaria" (el id único de cada fila),
       cols: columnas que el usuario puede llenar en el formulario
     }

   Las columnas id_institucion, id_pais e id_tipo se reciben como NOMBRE
   (p. ej. "UNAM") y el servidor las convierte al id correspondiente
   (ver resolverRef en consultas.js).
   ===================================================================== */
export const TABLES = {
  proyecto_investigacion: { pk: "id_proyecto", cols: ["nombre", "descripcion", "anio_inicio", "anio_fin", "estado"] },
  participacion_congreso: { pk: "id_participacion", cols: ["nombre_congreso", "titulo_trabajo", "rol", "id_pais", "fecha"] },
  tesis_dirigida: { pk: "id_tesis", cols: ["nombre_tesis", "estudiante", "id_institucion"] },
  docencia: { pk: "id_docencia", cols: ["programa_educativo", "asignatura", "id_institucion"] },
  participacion_red: { pk: "id_red", cols: ["nombre_red", "descripcion_participacion", "anio_inicio", "anio_fin", "id_institucion"] },
  programa_educativo_diseno: { pk: "id_diseno", cols: ["nombre_programa", "fecha_inicio", "fecha_fin", "id_institucion", "descripcion_participacion"] },
  coordinacion: { pk: "id_coordinacion", cols: ["tipo", "actividad_producto", "anio_inicio", "anio_fin", "id_institucion"] },
  evaluacion_jurado: { pk: "id_jurado", cols: ["tipo", "descripcion", "fecha"] },
  evaluacion_secihti: { pk: "id_eval_secihti", cols: ["programa_proyecto_convocatoria", "anio", "rol", "descripcion"] },
  dictaminacion_publicacion: { pk: "id_dict_pub", cols: ["titulo", "rol", "tipo", "anio", "descripcion"] },
  dictaminacion_especializada: { pk: "id_dict_esp", cols: ["titulo", "rol", "tipo", "anio", "descripcion"] },
  distincion_premio: { pk: "id_distincion", cols: ["nombre", "anio", "tipo_logro", "id_institucion", "id_pais", "descripcion"] },
  divulgacion: { pk: "id_divulgacion", cols: ["id_tipo", "anio", "rol", "titulo", "descripcion", "evidencia_url"] },
};
