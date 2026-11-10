import { useState } from "react";
import { normalizarOrcid, orcidValido } from "../lib/orcid";
import { inputCls, btnPrimary, btnOutline, tarjeta } from "../components/ui";
import Etiqueta from "../components/Etiqueta";

/* ---------- Alta / edición de investigador ---------- */
const NIVELES_SNII = ["Candidato/a", "Nivel I", "Nivel II", "Nivel III", "Emérito/a"];

// inicial: investigador a editar (null = alta). onCancel = null oculta "Cancelar"
// (pasa cuando aún no hay ningún investigador y el formulario es obligatorio)
export default function FormInvestigador({ inicial, onSave, onCancel }) {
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

  // Campos de texto: [clave, etiqueta, tipo de input]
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

  // Se valida el ORCID antes de enviar para dar un mensaje inmediato; se manda ya normalizado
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

  // Campos agrupados por tema para que el formulario se lea por bloques
  const grupos = [
    ["Datos personales", texto.filter(([k]) => ["nombre", "apellido_paterno", "apellido_materno"].includes(k))],
    ["Contacto e identificación", texto.filter(([k]) => ["correo", "telefono", "orcid"].includes(k))],
    ["Perfil académico", texto.filter(([k]) => ["institucion", "foto_url"].includes(k))],
  ];

  return (
    <section className={`${tarjeta} mb-6`}>
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-base font-semibold text-slate-900">{editando ? "Editar investigador" : "Nuevo investigador"}</h2>
        <p className="mt-0.5 text-sm text-slate-500">Los campos marcados como opcionales pueden quedar vacíos.</p>
      </div>
      <div className="space-y-6 p-5">
        {grupos.map(([titulo, campos], gi) => (
          <fieldset key={titulo}>
            <legend className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{titulo}</legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {campos.map(([k, l, tipo]) => {
                const opcional = l.includes("(opcional)");
                return (
                  <div key={k} className="flex flex-col gap-1.5">
                    <Etiqueta htmlFor={`inv_${k}`} texto={l.replace(/ \((opcional|obligatorio)\)/, "")} opcional={opcional} />
                    <input id={`inv_${k}`} className={inputCls} type={tipo} value={v[k]} onChange={set(k)}
                      placeholder={k === "orcid" ? "0000-0000-0000-0000" : k === "foto_url" ? "https://…" : undefined} />
                  </div>
                );
              })}
              {gi === 2 && (
                <div className="flex flex-col gap-1.5">
                  <Etiqueta htmlFor="inv_snii" texto="SNII" />
                  <select id="inv_snii" className={inputCls} value={v.snii} onChange={set("snii")}>
                    <option value="">Sin nivel</option>
                    {NIVELES_SNII.map((n) => <option key={n}>{n}</option>)}
                  </select>
                </div>
              )}
              {gi === 2 && (
                <div className="flex flex-col gap-1.5 sm:col-span-full">
                  <Etiqueta htmlFor="inv_semblanza" texto="Breve semblanza" opcional />
                  <textarea id="inv_semblanza" className={inputCls} rows={4} value={v.breve_semblanza} onChange={set("breve_semblanza")} />
                </div>
              )}
            </div>
          </fieldset>
        ))}
        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
        )}
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
        {onCancel && <button onClick={onCancel} className={btnOutline}>Cancelar</button>}
        <button onClick={guardar} className={btnPrimary}>{editando ? "Guardar cambios" : "Crear investigador"}</button>
      </div>
    </section>
  );
}
