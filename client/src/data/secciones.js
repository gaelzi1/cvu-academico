/* Secciones del CVU: describen los FORMULARIOS de la administración (qué campos tiene cada
   sección y de qué tipo es cada uno). El componente admin/Formulario.jsx lee esta lista y
   dibuja el formulario; así no hay que programar un formulario a mano por cada sección.

   Cada sección: { k: tabla de la BD (ver server/tables.js), t: título, f: lista de campos }
   Cada campo: [columna, etiqueta, tipo, opciones, opcional]
     - columna:  nombre de la columna en la tabla
     - etiqueta: texto que ve el usuario
     - tipo:     cómo se captura (ver abajo)
     - opciones: solo para "sel": lista de valores permitidos (null en los demás)
     - opcional: true si se puede dejar vacío
   Tipos: text | area | year | date | sel | inst | pais | cat | tipo
     text = una línea de texto     area = texto largo (varias líneas)
     year = año                    date = fecha completa
     sel  = lista desplegable      inst = institución (con sugerencias)
     pais = país (con sugerencias de data/paises.js)
   (cat y tipo se llenan con el catálogo de divulgación leído de la BD) */
export const SECCIONES = [
  { k: "proyecto_investigacion", t: "Proyectos de investigación", f: [
    ["nombre", "Nombre", "text"],
    ["descripcion", "Descripción", "area", null, true],
    ["anio_inicio", "Inicio (año)", "year"],
    ["anio_fin", "Fin (año)", "year", null, true],
    ["estado", "Estado", "sel", ["Concluido", "En proceso"]],
  ]},
  { k: "participacion_congreso", t: "Participación en congresos", f: [
    ["nombre_congreso", "Nombre", "text"],
    ["titulo_trabajo", "Título del trabajo", "text", null, true],
    ["rol", "Rol de participación", "sel", ["Organizador", "Conferencista magistral", "Moderador", "Ponente", "Participante en mesa redonda", "Póster"]],
    ["id_pais", "País", "pais"],
    ["fecha", "Fecha", "date"],
  ]},
  { k: "tesis_dirigida", t: "Tesis dirigidas", f: [
    ["nombre_tesis", "Nombre de la tesis", "text"],
    ["estudiante", "Estudiante", "text"],
    ["id_institucion", "Institución", "inst"],
  ]},
  { k: "docencia", t: "Docencia", f: [
    ["programa_educativo", "Programa educativo", "text"],
    ["asignatura", "Asignatura", "text"],
    ["id_institucion", "Institución", "inst"],
  ]},
  { k: "participacion_red", t: "Participación en redes", f: [
    ["nombre_red", "Nombre de la red", "text"],
    ["descripcion_participacion", "Descripción de la participación", "area", null, true],
    ["anio_inicio", "Inicio (año)", "year"],
    ["anio_fin", "Fin (año)", "year", null, true],
    ["id_institucion", "Institución", "inst"],
  ]},
  { k: "programa_educativo_diseno", t: "Diseño/actualización de programas educativos", f: [
    ["nombre_programa", "Nombre del programa", "text"],
    ["fecha_inicio", "Inicio", "date"],
    ["fecha_fin", "Fin", "date", null, true],
    ["id_institucion", "Institución", "inst"],
    ["descripcion_participacion", "Descripción de la participación", "area", null, true],
  ]},
  { k: "coordinacion", t: "Coordinaciones", f: [
    ["tipo", "Tipo", "sel", ["Programa", "Centro"]],
    ["actividad_producto", "Actividad o producto", "text"],
    ["anio_inicio", "Inicio (año)", "year"],
    ["anio_fin", "Fin (año)", "year", null, true],
    ["id_institucion", "Institución", "inst"],
  ]},
  { k: "evaluacion_jurado", t: "Evaluación: participación en jurado", f: [
    ["tipo", "Tipo", "sel", ["Convocatoria", "Premio"]],
    ["descripcion", "Descripción", "area", null, true],
    ["fecha", "Fecha", "date"],
  ]},
  { k: "evaluacion_secihti", t: "Evaluación: programas/proyectos SECIHTI", f: [
    ["programa_proyecto_convocatoria", "Programa, proyecto o convocatoria", "text"],
    ["anio", "Año", "year"],
    ["rol", "Rol", "sel", ["Presidencia", "Integrante"]],
    ["descripcion", "Descripción", "area", null, true],
  ]},
  { k: "dictaminacion_publicacion", t: "Evaluación: dictaminación de publicaciones", f: [
    ["titulo", "Título", "text"],
    ["rol", "Rol", "sel", ["Dictaminador(a)", "Revisor(a)"]],
    ["tipo", "Tipo", "sel", ["Dictamen técnico", "Dictamen académico"]],
    ["anio", "Año", "year"],
    ["descripcion", "Descripción", "area", null, true],
  ]},
  { k: "dictaminacion_especializada", t: "Evaluación: dictaminación especializada", f: [
    ["titulo", "Título", "text"],
    ["rol", "Rol", "sel", ["Dictaminador(a)"]],
    ["tipo", "Tipo", "sel", ["Dictamen técnico", "Certificado de autenticidad", "Peritaje", "Otro"]],
    ["anio", "Año", "year"],
    ["descripcion", "Descripción", "area", null, true],
  ]},
  { k: "divulgacion", t: "Divulgación", f: [
    ["_cat", "Categoría", "cat"],
    ["id_tipo", "Tipo", "tipo"],
    ["anio", "Año", "year"],
    ["rol", "Rol", "sel", ["Actor(a)", "Gestor(a)", "Participante"]],
    ["titulo", "Título", "text"],
    ["descripcion", "Descripción", "area", null, true],
    ["evidencia_url", "Evidencia (URL)", "text", null, true],
  ]},
  { k: "distincion_premio", t: "Distinciones y premios", f: [
    ["nombre", "Nombre del premio o la distinción", "text"],
    ["anio", "Año", "year"],
    ["tipo_logro", "Tipo de logro", "sel", ["SECIHTI", "Otro"]],
    ["id_institucion", "Institución", "inst"],
    ["id_pais", "País", "pais"],
    ["descripcion", "Descripción", "area", null, true],
  ]},
];