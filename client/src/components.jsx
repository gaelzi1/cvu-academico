import { useState } from "react";
import { PAISES } from "./paises";
import { normalizarOrcid, orcidValido } from "./orcid";

export const inputCls =
  "w-full rounded-lg border border-marco bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand";

const btnPrimary = "rounded-lg bg-brand px-4 py-2 text-sm text-white hover:bg-brand-hover hover:text-brand disabled:opacity-50";
const btnOutline = "rounded-lg border border-brand px-4 py-2 text-sm text-brand hover:bg-brand-hover";

/* ---------- Inicio de sesión de la administración ---------- */
export function Login({ onLogin }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      await onLogin(password);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={entrar} className="mx-auto mt-16 max-w-sm rounded-xl border border-marco bg-white p-6">
      <h2 className="mb-4 text-base font-medium">Administración del CVU</h2>
      <label className="flex flex-col gap-1 text-xs text-slate-500">
        Contraseña
        <input className={inputCls} type="password" autoFocus value={password}
          onChange={(e) => { setError(""); setPassword(e.target.value); }} />
      </label>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={enviando || !password} className={`mt-4 w-full ${btnPrimary}`}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}

/* ---------- Campo genérico ---------- */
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
    <label className={`flex flex-col gap-1 text-xs text-slate-500 ${tipo === "area" ? "sm:col-span-full" : ""}`}>
      {etiqueta}{opcional ? " (opcional)" : ""}
      {control}
    </label>
  );
}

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

/* ---------- Formulario de sección ---------- */
export function Formulario({ seccion, catalogo, cat, onAdd }) {
  const [valores, setValores] = useState(() => valoresIniciales(seccion, catalogo, cat));
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cambiar = (k, v) => {
    setError("");
    setValores((prev) => {
      const nuevo = { ...prev, [k]: v };
      if (k === "_cat") nuevo.id_tipo = catalogo[v]?.[0] ?? "";
      return nuevo;
    });
  };

  const agregar = async () => {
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
      await onAdd(r);
      setValores(valoresIniciales(seccion, catalogo, cat));
    } catch (e) {
      setError(e.message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="mb-4 rounded-xl border border-marco bg-white p-4">
      <h2 className="mb-3 text-base font-medium">{seccion.t}</h2>
      {cat && !catalogo[cat]?.length && (
        <p className="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Esta categoría aún no tiene tipos en el catálogo (tabla cat_tipo_divulgacion), por lo que no se pueden registrar elementos.
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {seccion.f.map((campo) => (
          <Campo key={campo[0]} campo={campo} valores={valores} onChange={cambiar} catalogo={catalogo} />
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      <button onClick={agregar} disabled={guardando} className={`mt-3 ${btnPrimary}`}>
        {guardando ? "Guardando…" : "Agregar registro"}
      </button>
    </section>
  );
}

/* ---------- Tabla de registros ---------- */
export function Tabla({ seccion, filas, cargando, onDelete }) {
  const visibles = seccion.f.filter(([k, , t]) => t !== "area" && k !== "evidencia_url").slice(0, 5);

  return (
    <section className="mb-4 rounded-xl border border-marco bg-white p-4">
      <h2 className="mb-3 text-base font-medium">Registros ({filas.length})</h2>
      {cargando ? (
        <p className="text-sm text-slate-500">Cargando…</p>
      ) : filas.length === 0 ? (
        <p className="text-sm text-slate-500">Aún no hay registros.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                {visibles.map(([k, etiqueta]) => <th key={k} className="px-2 py-2 font-semibold">{etiqueta}</th>)}
                <th />
              </tr>
            </thead>
            <tbody>
              {filas.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 align-top hover:bg-brand-hover/15">
                  {visibles.map(([k]) => <td key={k} className="px-2 py-2">{r[k]}</td>)}
                  <td className="px-2 py-2">
                    <button onClick={() => onDelete(r.id)} className="text-red-700 hover:underline">Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* ---------- Alta / edición de investigador ---------- */
export const NIVELES_SNII = ["Candidato/a", "Nivel I", "Nivel II", "Nivel III", "Emérito/a"];

export function FormInvestigador({ inicial, onSave, onCancel }) {
  const editando = Boolean(inicial);
  const [v, setV] = useState({
    nombre: inicial?.nombre ?? "",
    apellido_paterno: inicial?.apellido_paterno ?? "",
    apellido_materno: inicial?.apellido_materno ?? "",
    correo: inicial?.correo ?? "",
    orcid: inicial?.orcid ?? "",
    telefono: inicial?.telefono ?? "",
    institucion: inicial?.institucion ?? "",
    foto_url: inicial?.foto_url ?? "",
    snii: inicial?.snii ?? "",
    breve_semblanza: inicial?.breve_semblanza ?? "",
  });
  const [error, setError] = useState("");
  const set = (k) => (e) => { setError(""); setV({ ...v, [k]: e.target.value }); };

  const texto = [
    ["nombre", "Nombre", "text"],
    ["apellido_paterno", "Apellido paterno", "text"],
    ["apellido_materno", "Apellido materno (opcional)", "text"],
    ["correo", "Correo", "email"],
    ["orcid", "ORCID iD (obligatorio)", "text"],
    ["telefono", "Teléfono (opcional)", "tel"],
    ["institucion", "Institución (opcional)", "text"],
    ["foto_url", "URL de la foto (opcional)", "text"],
  ];

  const guardar = async () => {
    const orcid = normalizarOrcid(v.orcid);
    if (!orcid || !orcidValido(orcid))
      return setError("Ingrese un ORCID iD válido, por ejemplo 0000-0002-1825-0097 (también puede pegar la URL de orcid.org)");
    try {
      await onSave({ ...v, orcid });
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <section className="mb-4 rounded-xl border border-marco bg-white p-4">
      <h2 className="mb-3 text-base font-medium">{editando ? "Editar investigador" : "Nuevo investigador"}</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {texto.map(([k, l, tipo]) => (
          <label key={k} className="flex flex-col gap-1 text-xs text-slate-500">
            {l}
            <input className={inputCls} type={tipo} value={v[k]} onChange={set(k)} />
          </label>
        ))}
        <label className="flex flex-col gap-1 text-xs text-slate-500">
          SNII
          <select className={inputCls} value={v.snii} onChange={set("snii")}>
            <option value="">Sin nivel</option>
            {NIVELES_SNII.map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-slate-500 sm:col-span-full">
          Breve semblanza (opcional)
          <textarea className={inputCls} rows={4} value={v.breve_semblanza} onChange={set("breve_semblanza")} />
        </label>
      </div>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button onClick={guardar} className={btnPrimary}>{editando ? "Guardar cambios" : "Crear investigador"}</button>
        {onCancel && <button onClick={onCancel} className={btnOutline}>Cancelar</button>}
      </div>
    </section>
  );
}

/* ---------- Ficha del investigador ---------- */
export function Ficha({ inv }) {
  return (
    <section className="mb-4 rounded-xl border border-marco bg-white p-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-base font-medium">{inv.nombre_completo}</h2>
        {inv.snii && <span className="rounded bg-brand-hover/20 px-2 py-0.5 text-xs text-brand">SNII: {inv.snii}</span>}
        <span className="text-sm text-slate-500">{inv.correo}</span>
        {inv.telefono && <span className="text-sm text-slate-500">{inv.telefono}</span>}
        {inv.institucion && <span className="text-sm text-slate-500">{inv.institucion}</span>}
        {inv.orcid && (
          <a href={`https://orcid.org/${inv.orcid}`} target="_blank" rel="noreferrer" className="text-sm font-medium text-marco hover:underline">
            ORCID: {inv.orcid}
          </a>
        )}
      </div>
      {inv.breve_semblanza && <p className="mt-2 text-sm text-slate-700">{inv.breve_semblanza}</p>}
    </section>
  );
}