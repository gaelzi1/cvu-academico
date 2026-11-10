import { useEffect, useRef, useState } from "react";
import { PAISES } from "../data/paises";
import { inputCls, btnPrimary, btnOutline, tarjeta } from "../components/ui";
import Icono from "../components/Icono";
import Etiqueta from "../components/Etiqueta";

/* ---------- Campo genérico ---------- */
// Dibuja el control adecuado según el tipo declarado en data/secciones.js
// (texto, área, lista fija, catálogo de divulgación, año, fecha o país)
function Campo({ campo, valores, onChange, catalogo }) {
  const [k, etiqueta, tipo, opciones, opcional] = campo;
  const common = {
    id: `f_${k}`,
    value: valores[k] ?? "",
    onChange: (e) => onChange(k, e.target.value),
    className: inputCls,
  };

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
  else
    control = (
      <input {...common} type="text"
        placeholder={tipo === "pais" ? "Ej. México" : tipo === "inst" ? "Ej. UNAM" : ""} />
    );

  return (
    <div className={`flex flex-col gap-1.5 ${tipo === "area" ? "sm:col-span-full" : ""}`}>
      <Etiqueta htmlFor={`f_${k}`} texto={etiqueta} opcional={opcional} />
      {control}
    </div>
  );
}

// Valores de un registro nuevo: listas en su primera opción, lo demás vacío.
// cat: categoría fija de Divulgación (cuando la página es de una sola categoría)
const valoresIniciales = (seccion, catalogo, cat) => {
  const primeraCat = cat ?? Object.keys(catalogo)[0];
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
export default function Formulario({ seccion, catalogo, cat, inicial, onSave, onCancel }) {
  const editando = Boolean(inicial);
  const [valores, setValores] = useState(() =>
    editando ? valoresDeFila(seccion, inicial) : valoresIniciales(seccion, catalogo, cat)
  );
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const ref = useRef(null);

  // El formulario sustituye a la tabla: al aparecer, lleva la vista a su inicio
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const cambiar = (k, v) => {
    setError("");
    setValores((prev) => {
      const nuevo = { ...prev, [k]: v };
      // Al cambiar de categoría, el tipo anterior ya no es válido: se elige el primero de la nueva
      if (k === "_cat") nuevo.id_tipo = catalogo[v]?.[0] ?? "";
      return nuevo;
    });
  };

  // Validación rápida en el navegador (obligatorios y rangos de años/fechas);
  // el servidor y la BD vuelven a validar
  const guardar = async () => {
    const r = {};
    for (const [k, etiqueta, , , opcional] of seccion.f) {
      const v = String(valores[k] ?? "").trim();
      if (!v && !opcional) return setError(`Falta completar: ${etiqueta}`);
      r[k] = v;
    }
    if (r.anio_fin && r.anio_inicio && +r.anio_fin < +r.anio_inicio)
      return setError("El año fin no puede ser menor al de inicio");
    if (r.fecha_fin && r.fecha_fin < r.fecha_inicio)
      return setError("La fecha fin no puede ser menor a la de inicio");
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
    <section ref={ref}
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
            <Campo key={campo[0]} campo={campo} valores={valores} onChange={cambiar} catalogo={catalogo} />
          ))}
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button onClick={guardar} disabled={guardando || sinTipos} className={btnPrimary}>
            {!editando && <Icono n="mas" />}
            {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Agregar registro"}
          </button>
          <button onClick={onCancel} disabled={guardando} className={btnOutline}>Cancelar</button>
        </div>
      </div>
    </section>
  );
}
