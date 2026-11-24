import { useEffect, useRef, useState } from "react";
import { PAISES } from "../data/paises";
import { inputCls, btnPrimary, btnOutline, tarjeta } from "../components/ui";
import Icono from "../components/Icono";
import Etiqueta from "../components/Etiqueta";
import ErrorCampo, { conError } from "../components/ErrorCampo";
import { confirmarDescarte, useCambiosSinGuardar } from "../lib/cambios";

/* ---------- Campo genérico ---------- */
// Dibuja el control adecuado según el tipo declarado en data/secciones.js
// (texto, área, lista fija, catálogo de divulgación, año, fecha o país)
// Props: campo = [columna, etiqueta, tipo, opciones, opcional]; valores = todos los valores del
// formulario; onChange(columna, valor) = avisa al Formulario de un cambio; catalogo = divulgación;
// error = mensaje de error de este campo ("" = sin error), se muestra debajo del control
function Campo({ campo, valores, onChange, catalogo, error }) {
  const [k, etiqueta, tipo, opciones, opcional] = campo; // separa el arreglo en variables
  // Atributos comunes a cualquier control; se aplican con {...common}
  const common = {
    id: `f_${k}`,
    value: valores[k] ?? "",
    onChange: (e) => onChange(k, e.target.value),
    // Con error: borde rojo, aria-invalid (el lector de pantalla dice "no válido") y el mensaje ligado al campo
    ...conError(`f_${k}`, error),
    required: !opcional,
  };

  // Se elige el control según el tipo: <textarea> (texto largo), <select> (lista
  // desplegable, cada <option> es una opción) o <input> (campo de una línea)
  let control;
  if (tipo === "area") control = <textarea {...common} rows={3} />;
  else if (tipo === "sel")
    control = <select {...common}>{opciones.map((o) => <option key={o}>{o}</option>)}</select>;
  else if (tipo === "cat")
    control = <select {...common}>{Object.keys(catalogo).map((o) => <option key={o}>{o}</option>)}</select>;
  // Los tipos dependen de la categoría elegida en el campo _cat
  else if (tipo === "tipo")
    control = <select {...common}>{(catalogo[valores._cat] || []).map((o) => <option key={o}>{o}</option>)}</select>;
  else if (tipo === "year")
    control = <input {...common} type="number" min="1950" max="2100" placeholder="2024" />;
  else if (tipo === "date") control = <input {...common} type="date" />;
  else if (tipo === "pais")
    control = (
      <select {...common}>
        <option value="">Seleccione un país…</option>
        {PAISES.map((p) => <option key={p}>{p}</option>)}
      </select>
    );
  else // "text" e "inst"
    control = (
      // Institución: sugiere las del catálogo (datalist de Administracion.jsx)
      <input {...common} type="text" list={tipo === "inst" ? "instituciones" : undefined}
        autoComplete={tipo === "inst" ? "off" : undefined}
        placeholder={tipo === "inst" ? "Ej. Universidad Autónoma de Querétaro" : ""} />
    );

  return (
    <div className={`flex flex-col gap-1.5 ${tipo === "area" ? "sm:col-span-full" : ""}`}>
      <Etiqueta htmlFor={`f_${k}`} texto={etiqueta} opcional={opcional} />
      {control}
      <ErrorCampo id={`f_${k}`} error={error} />
    </div>
  );
}

// Valores de un registro nuevo: listas en su primera opción, lo demás vacío.
// cat: categoría fija de Divulgación (cuando la página es de una sola categoría)
// Devuelve un objeto { columna: valor } con un valor por cada campo de la sección
const valoresIniciales = (seccion, catalogo, cat) => {
  const primeraCat = cat ?? Object.keys(catalogo)[0]; // Object.keys = lista de nombres de propiedades
  const v = Object.fromEntries(
    seccion.f.map(([k, , t, o]) => [
      k,
      t === "sel" ? o[0] : t === "cat" ? primeraCat ?? "" : t === "tipo" ? catalogo[primeraCat]?.[0] ?? "" : "",
    ])
  );
  if (cat) v._cat = cat;
  return v;
};

// Valores de un registro existente (la API ya devuelve nombres de catálogo, no ids)
const valoresDeFila = (seccion, fila) => {
  const v = Object.fromEntries(seccion.f.map(([k]) => [k, fila[k] == null ? "" : String(fila[k])]));
  v._cat = fila._cat ?? "";
  return v;
};

/* ---------- Formulario de sección (alta o edición) ---------- */
// inicial: registro a editar; sin él, el formulario agrega un registro nuevo
// seccion: campos a mostrar (data/secciones.js); catalogo: categorías y tipos de divulgación;
// cat: categoría fija; onSave(valores): guarda; onCancel: cierra sin guardar
export default function Formulario({ seccion, catalogo, cat, inicial, onSave, onCancel }) {
  const editando = Boolean(inicial);
  // useState(() => ...): el valor inicial se calcula una sola vez, al aparecer el formulario
  const [valores, setValores] = useState(() =>
    editando ? valoresDeFila(seccion, inicial) : valoresIniciales(seccion, catalogo, cat)
  );
  const [iniciales] = useState(valores); // para saber si hay cambios sin guardar
  const [error, setError] = useState(""); // error general (p. ej. el que devuelve el servidor)
  const [errores, setErrores] = useState({}); // { columna: mensaje } de cada campo con problema
  const [guardando, setGuardando] = useState(false);
  const ref = useRef(null); // apunta al <section> del formulario (ver ref={ref} abajo)

  // Hay cambios si algún valor es distinto del que tenía al abrir el formulario
  const sucio = seccion.f.some(([k]) => (valores[k] ?? "") !== (iniciales[k] ?? ""));
  useCambiosSinGuardar(sucio && !guardando);
  const cancelar = () => { if (confirmarDescarte(sucio)) onCancel(); };

  // El formulario sustituye a la tabla: al aparecer, lleva la vista a su inicio
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  // Lo llama cada Campo al escribir o elegir algo
  const cambiar = (k, v) => {
    setError("");
    setErrores((prev) => ({ ...prev, [k]: "" })); // al corregir el campo se quita su error
    // setValores(prev => ...): se calcula el nuevo estado a partir del anterior (prev)
    setValores((prev) => {
      const nuevo = { ...prev, [k]: v };
      // Al cambiar de categoría, el tipo anterior ya no es válido: se elige el primero de la nueva
      if (k === "_cat") nuevo.id_tipo = catalogo[v]?.[0] ?? "";
      return nuevo;
    });
  };

  // Validación rápida en el navegador (obligatorios y rangos de años/fechas);
  // el servidor y la BD vuelven a validar
  // Se revisan TODOS los campos a la vez: cada error aparece debajo de su campo y el
  // cursor se lleva al primero, en lugar de corregir uno, enviar y descubrir el siguiente.
  // e.preventDefault(): el <form> no recarga la página al enviarse (con Enter o el botón)
  const guardar = async (e) => {
    e.preventDefault();
    const r = {}; // valores ya limpios que se enviarán
    const errs = {};
    for (const [k, , , , opcional] of seccion.f) {
      const v = String(valores[k] ?? "").trim();
      if (!v && !opcional) errs[k] = "Este campo es obligatorio";
      r[k] = v;
    }
    // +texto convierte el texto en número ("2020" -> 2020) para compararlo
    if (r.anio_fin && r.anio_inicio && +r.anio_fin < +r.anio_inicio)
      errs.anio_fin = "No puede ser menor al año de inicio";
    if (r.fecha_fin && r.fecha_inicio && r.fecha_fin < r.fecha_inicio)
      errs.fecha_fin = "No puede ser anterior a la fecha de inicio";
    setErrores(errs);
    const primero = seccion.f.find(([k]) => errs[k]);
    if (primero) return document.getElementById(`f_${primero[0]}`)?.focus();
    if (cat) r._cat = cat;
    setGuardando(true);
    try {
      await onSave(r); // al guardar, la administración cierra el formulario
    } catch (e) {
      setError(e.message);
      setGuardando(false);
    }
  };

  // Categoría sin tipos en la BD (p. ej. "Eventos de comunicación"): no se puede guardar nada
  const sinTipos = cat && !catalogo[cat]?.length;

  return (
    // <form>: Enter en un campo envía el formulario; noValidate: los mensajes son los nuestros, no los del navegador
    <form ref={ref} onSubmit={guardar} noValidate aria-label={editando ? "Editar registro" : "Agregar registro"}
      className={`${tarjeta} scroll-mt-40 ${editando ? "border-brand-strong ring-2 ring-brand/30" : ""}`}>
      <div className={`flex items-center justify-between gap-3 border-b px-5 py-3 ${editando ? "border-brand/30 bg-brand/5" : "border-slate-100"}`}>
        <h3 className="text-sm font-semibold text-slate-900">
          {editando ? "Editar registro" : "Agregar registro"}
        </h3>
        {editando && (
          <span className="rounded-full bg-brand-strong px-2.5 py-0.5 text-xs font-medium text-white">Editando</span>
        )}
      </div>
      <div className="p-5">
        {sinTipos && (
          <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Esta categoría aún no tiene tipos en el catálogo (tabla cat_tipo_divulgacion), por lo que no se pueden registrar elementos.
          </p>
        )}
        <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {seccion.f.map((campo) => (
            <Campo key={campo[0]} campo={campo} valores={valores} onChange={cambiar} catalogo={catalogo}
              error={errores[campo[0]]} />
          ))}
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button type="submit" disabled={guardando || sinTipos} className={btnPrimary}>
            {!editando && <Icono n="mas" />}
            {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Agregar registro"}
          </button>
          <button type="button" onClick={cancelar} disabled={guardando} className={btnOutline}>Cancelar</button>
        </div>
      </div>
    </form>
  );
}
