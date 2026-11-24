import { api } from "./api";

/* =====================================================================
   DIRECCIONES DE LOS PERFILES CON EL NOMBRE DEL INVESTIGADOR
   ---------------------------------------------------------------------
   En lugar de /perfil/3, el perfil público usa el nombre:
       Ana María López García  ->  /perfil/ana-maria-lopez-garcia
   A esa parte de la dirección se le llama "slug": minúsculas, sin acentos
   ni signos, y con guiones en lugar de espacios.

   - Si dos investigadores se llaman igual, a cada uno se le agrega su id
     al final para distinguirlos: /perfil/ana-lopez-3 y /perfil/ana-lopez-8
   - Las direcciones viejas con número (/perfil/3) siguen funcionando: el
     perfil las cambia solo por la del nombre.
   - Si se corrige el nombre de un investigador, su dirección cambia.

   El slug no se guarda en la base de datos: se calcula a partir de la
   lista pública de investigadores (la misma del directorio).
   ===================================================================== */

// "Ana María López" -> "ana-maria-lopez"
// normalize("NFD") separa cada letra de su acento (á -> a + ´) y el primer replace borra los acentos;
// después todo lo que no sea letra o número se vuelve guion, y se quitan los guiones de las orillas
export const slug = (texto = "") =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "investigador";

// Slug de un investigador dentro de la lista completa (con su id si hay otro con el mismo nombre)
export function slugPerfil(inv, lista) {
  const s = slug(inv.nombre_completo);
  const repetido = lista.some((o) => o.id !== inv.id && slug(o.nombre_completo) === s);
  return repetido ? `${s}-${inv.id}` : s;
}

// Dirección del perfil público de un investigador
export const rutaPerfil = (inv, lista) => `/perfil/${slugPerfil(inv, lista)}`;

// La lista se pide una sola vez y se reutiliza al pasar de un perfil a otro
let cache = null;
const lista = (recargar = false) => {
  if (!cache || recargar) cache = api.investigadores().catch((e) => { cache = null; throw e; });
  return cache;
};

/* Busca al investigador de una dirección: clave = slug (o número, en direcciones viejas).
   Devuelve { inv, slug } con el slug correcto, o null si no existe. Si no lo encuentra en la
   lista guardada, la vuelve a pedir una vez (pudo haberse agregado hace un momento). */
export async function buscarPerfil(clave) {
  const encontrar = (todos) => {
    const inv = /^\d+$/.test(clave)
      ? todos.find((i) => i.id === Number(clave))
      : todos.find((i) => slugPerfil(i, todos) === clave.toLowerCase());
    return inv ? { inv, slug: slugPerfil(inv, todos) } : null;
  };
  return encontrar(await lista()) ?? encontrar(await lista(true));
}
