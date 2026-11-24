/* ---------------------------------------------------------------
   Menú lateral compartido por la administración (admin/Administracion.jsx)
   y el perfil público (publico/PerfilInvestigador.jsx).
   - Elemento simple:   { id, t, tabla }                       -> una página
   - Elemento con grupo: { id, t, hijos: [ {id, t, tabla, cat?} ] } -> cada hijo es su propia página
   - cat: nombre de la categoría de Divulgación (debe coincidir con cat_categoria_divulgacion)
   - pendiente: true = aún no existe tabla en la BD
   Campos de cada elemento:
   - id:    identificador corto; es el que aparece en la URL (/perfil/3/docencia)
   - t:     texto que se muestra en el menú
   - tabla: tabla de la BD con los registros de esa página (ver server/tables.js)
   - soloPerfil: true = solo aparece en el perfil público, no en la administración
   "obligatorios" y "opcionales" son los dos bloques del menú.
   Para agregar una sección nueva: créela aquí, en server/tables.js y en data/secciones.js.
---------------------------------------------------------------- */
export const MENU = {
  obligatorios: [
    { id: "orcid", t: "Producción académica", soloPerfil: true }, // solo en el perfil público; siempre primero
    { id: "proyectos", t: "Proyectos de investigación", tabla: "proyecto_investigacion" },
    { id: "congresos", t: "Participación en congresos", tabla: "participacion_congreso" },
    { id: "tesis", t: "Tesis dirigidas", tabla: "tesis_dirigida" },
    { id: "docencia", t: "Docencia", tabla: "docencia" },
    { id: "redes", t: "Participación en redes", tabla: "participacion_red" },
  ],
  opcionales: [
    { id: "programas", t: "Diseño/actualización de programas educativos", tabla: "programa_educativo_diseno" },
    { id: "coordinaciones", t: "Coordinaciones", tabla: "coordinacion" },
    {
      id: "evaluaciones", t: "Evaluaciones",
      hijos: [
        { id: "jurado", t: "Participación en jurado", tabla: "evaluacion_jurado" },
        { id: "secihti", t: "Evaluación de programas o proyectos SECIHTI", tabla: "evaluacion_secihti" },
        { id: "dict_pub", t: "Dictaminación de publicaciones", tabla: "dictaminacion_publicacion" },
        { id: "dict_esp", t: "Dictaminación especializada", tabla: "dictaminacion_especializada" },
      ],
    },
    {
      id: "divulgacion", t: "Divulgación",
      hijos: [
        { id: "div_escritos", t: "Medios escritos", tabla: "divulgacion", cat: "Medios escritos" },
        { id: "div_audiovisual", t: "Audiovisuales, radiofónicos y digitales", tabla: "divulgacion", cat: "Audiovisuales, radiofónicos y digitales" },
        { id: "div_museografia", t: "Museografía, espacios y educación no formal", tabla: "divulgacion", cat: "Museografía, espacios y educación no formal" },
        { id: "div_eventos", t: "Eventos de comunicación", tabla: "divulgacion", cat: "Eventos de comunicación" },
      ],
    },
    { id: "distinciones", t: "Distinciones y premios", tabla: "distincion_premio" },
  ],
};

// Lista plana de páginas (hojas); los hijos llevan el nombre de su grupo en "padre".
// Un grupo como "Evaluaciones" no es una página: sus hijos sí. HOJAS los pone todos en una
// sola lista, para buscar una página por id sin importar si está dentro de un grupo.
export const HOJAS = [...MENU.obligatorios, ...MENU.opcionales].flatMap((i) =>
  i.hijos ? i.hijos.map((h) => ({ ...h, padre: i.t })) : [i]
);

// Registros de una página, dado el objeto { tabla: filas[] } que devuelve /api/perfil/:id
// Las 4 páginas de Divulgación comparten la tabla "divulgacion": se separan por su categoría (_cat).
export const filasDe = (hoja, secciones) => {
  const filas = secciones?.[hoja.tabla] ?? [];
  return hoja.cat ? filas.filter((r) => r._cat === hoja.cat) : filas;
};