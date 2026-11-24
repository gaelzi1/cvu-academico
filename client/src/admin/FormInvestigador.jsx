import { useEffect, useRef, useState } from "react";
import { normalizarOrcid, orcidValido } from "../lib/orcid";
import { inputCls, btnPrimary, btnOutline, tarjeta } from "../components/ui";
import Etiqueta from "../components/Etiqueta";
import ErrorCampo, { conError } from "../components/ErrorCampo";
import { confirmarDescarte, useCambiosSinGuardar } from "../lib/cambios";
import { urlSegura } from "../lib/url";
import { prepararFoto } from "../lib/imagen";

/* ---------- Alta / edición de investigador ----------
   Formulario con los datos personales del investigador (no sus secciones del CVU). */
// Deben coincidir con la lista SNII de server/routes/investigadores.js
const NIVELES_SNII = ["Candidato/a", "Nivel I", "Nivel II", "Nivel III", "Emérito/a"];

// Correo con forma básica algo@dominio.ext (el servidor vuelve a validar)
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Campos de texto: [clave, etiqueta, tipo de input, opcional, ayuda, placeholder]
// La ayuda se muestra siempre debajo del campo (no solo cuando hay error) para prevenir errores
const CAMPOS = [
  ["nombre", "Nombre", "text", false],
  ["apellido_paterno", "Apellido paterno", "text", false],
  ["apellido_materno", "Apellido materno", "text", true],
  ["correo", "Correo", "email", false, null, "nombre@institucion.mx"],
  ["telefono", "Teléfono", "tel", true],
  ["orcid", "ORCID iD", "text", false, "16 dígitos; también puede pegar la URL de orcid.org.", "0000-0000-0000-0000"],
  ["institucion", "Institución", "text", false, "Elija una de la lista si ya existe, para no repetirla con otro nombre.", "Universidad Autónoma de Querétaro"],
];

// Campos agrupados por tema para que el formulario se lea por bloques
const GRUPOS = [
  ["Datos personales", ["nombre", "apellido_paterno", "apellido_materno"]],
  ["Contacto e identificación", ["correo", "telefono", "orcid"]],
  ["Perfil académico", ["institucion"]],
];

// inicial: investigador a editar (null = alta). onCancel = null oculta "Cancelar"
// (pasa cuando aún no hay ningún investigador y el formulario es obligatorio).
// ofrecerCuenta: muestra la casilla "Crear su cuenta de acceso" (solo admin, en un alta)
export default function FormInvestigador({ inicial, onSave, onCancel, ofrecerCuenta = false }) {
  const editando = Boolean(inicial);
  // Valores de los campos. Al editar se llenan con los datos actuales; en un alta, vacíos.
  // (inicial?.[k] ?? "" = el dato del investigador, o "" si no hay investigador)
  const [iniciales] = useState(() =>
    Object.fromEntries([...CAMPOS.map(([k]) => k), "snii", "breve_semblanza"].map((k) => [k, inicial?.[k] ?? ""]))
  );
  const [v, setV] = useState(iniciales);
  const [error, setError] = useState(""); // error general (el que devuelve el servidor)
  const [errores, setErrores] = useState({}); // { campo: mensaje }
  const [guardando, setGuardando] = useState(false);
  // Foto: undefined = sin cambios; Blob = foto nueva elegida; null = quitar la actual.
  // Se sube al guardar (ver guardarInvestigador en Administracion.jsx)
  const [foto, setFoto] = useState(undefined);
  const [errorFoto, setErrorFoto] = useState("");
  const [crearCuenta, setCrearCuenta] = useState(ofrecerCuenta); // marcada por defecto
  const [vistaPrevia, setVistaPrevia] = useState(null); // dirección temporal para ver la foto nueva
  const inputFoto = useRef(null);

  // URL.createObjectURL crea una dirección local para mostrar el Blob; se libera al cambiar
  useEffect(() => {
    if (!foto) return setVistaPrevia(null);
    const url = URL.createObjectURL(foto);
    setVistaPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [foto]);

  const fotoMostrada = foto === null ? null : vistaPrevia || urlSegura(inicial?.foto_url);

  const elegirFoto = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!archivo) return;
    setErrorFoto("");
    try {
      setFoto(await prepararFoto(archivo));
    } catch (err) {
      setErrorFoto(err.message);
    }
  };

  // Aviso al salir con cambios sin guardar (ver lib/cambios.js)
  const sucio = foto !== undefined || Object.keys(iniciales).some((k) => v[k] !== iniciales[k]);
  useCambiosSinGuardar(sucio && !guardando);

  // set("correo") devuelve la función que actualiza ese campo al escribir (y quita su error)
  const set = (k) => (e) => {
    setError("");
    setErrores({ ...errores, [k]: "" });
    setV({ ...v, [k]: e.target.value });
  };

  // Se revisan todos los campos a la vez y el cursor va al primero con error.
  // El ORCID se manda ya normalizado.
  const guardar = async (e) => {
    e.preventDefault();
    const errs = {};
    for (const [k, , , opcional] of CAMPOS) if (!opcional && !v[k].trim()) errs[k] = "Este campo es obligatorio";
    if (!errs.correo && !CORREO.test(v.correo.trim())) errs.correo = "Escriba un correo válido, p. ej. nombre@institucion.mx";
    const orcid = normalizarOrcid(v.orcid);
    if (!errs.orcid && (!orcid || !orcidValido(orcid))) errs.orcid = "ORCID iD no válido. Ejemplo: 0000-0002-1825-0097";
    setErrores(errs);
    const primero = CAMPOS.find(([k]) => errs[k]);
    if (primero) return document.getElementById(`inv_${primero[0]}`)?.focus();

    setGuardando(true);
    try {
      await onSave({ ...v, orcid, ...(ofrecerCuenta && { crear_cuenta: crearCuenta }) }, foto);
    } catch (err) {
      setError(err.message);
      setGuardando(false);
    }
  };

  const cancelar = () => { if (confirmarDescarte(sucio)) onCancel(); };

  return (
    // <form>: Enter en un campo envía; noValidate: se usan nuestros mensajes, no los del navegador
    <form onSubmit={guardar} noValidate className={`${tarjeta} mb-6`}
      aria-label={editando ? "Editar investigador" : "Nuevo investigador"}>
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-base font-semibold text-slate-900">{editando ? "Editar investigador" : "Nuevo investigador"}</h2>
        <p className="mt-0.5 text-sm text-slate-500">Los campos marcados como opcionales pueden quedar vacíos.</p>
      </div>
      <div className="space-y-6 p-5">
        {GRUPOS.map(([titulo, claves], gi) => (
          <fieldset key={titulo}>
            <legend className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{titulo}</legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CAMPOS.filter(([k]) => claves.includes(k)).map(([k, l, tipo, opcional, ayuda, placeholder]) => {
                const id = `inv_${k}`;
                const err = conError(id, errores[k]);
                return (
                  <div key={k} className="flex flex-col gap-1.5">
                    <Etiqueta htmlFor={id} texto={l} opcional={opcional} />
                    <input id={id} type={tipo} value={v[k]} onChange={set(k)} placeholder={placeholder}
                      required={!opcional} {...err}
                      // Institución: sugiere las del catálogo (datalist de Administracion.jsx)
                      list={k === "institucion" ? "instituciones" : undefined}
                      // La ayuda también se liga al campo para que el lector de pantalla la lea
                      aria-describedby={[err["aria-describedby"], ayuda && `${id}-ayuda`].filter(Boolean).join(" ") || undefined}
                      autoComplete={k === "correo" ? "email" : k === "telefono" ? "tel" : k === "nombre" ? "given-name" : "off"} />
                    {ayuda && <p id={`${id}-ayuda`} className="text-xs text-slate-500">{ayuda}</p>}
                    <ErrorCampo id={id} error={errores[k]} />
                  </div>
                );
              })}
              {/* gi = número de grupo; el tercero (2) agrega además la foto, la lista SNII y la semblanza */}
              {gi === 2 && (
                <div className="flex flex-col gap-1.5 sm:col-span-full">
                  <Etiqueta htmlFor="inv_foto" texto="Foto" opcional />
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/15 text-lg font-semibold text-brand-strong">
                      {fotoMostrada
                        ? <img src={fotoMostrada} alt="Vista previa de la foto" className="h-full w-full object-cover" />
                        : [v.nombre[0], v.apellido_paterno[0]].filter(Boolean).join("").toUpperCase()}
                    </div>
                    {/* El input de archivo real queda oculto; el botón lo abre */}
                    <input ref={inputFoto} id="inv_foto" type="file" accept="image/jpeg,image/png,image/webp"
                      className="sr-only" onChange={elegirFoto} aria-describedby="inv_foto-ayuda" />
                    <button type="button" className={btnOutline} onClick={() => inputFoto.current?.click()}>
                      {fotoMostrada ? "Cambiar foto" : "Subir foto"}
                    </button>
                    {fotoMostrada && (
                      <button type="button" className={btnOutline} onClick={() => { setFoto(inicial?.foto_url ? null : undefined); setErrorFoto(""); }}>
                        Quitar foto
                      </button>
                    )}
                  </div>
                  <p id="inv_foto-ayuda" className="text-xs text-slate-500">
                    JPG, PNG o WebP. Se reduce automáticamente; se recomienda una foto cuadrada del rostro.
                  </p>
                  {errorFoto && <p role="alert" className="text-xs text-red-700">{errorFoto}</p>}
                </div>
              )}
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
        {ofrecerCuenta && (
          <fieldset>
            <legend className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Acceso a la administración</legend>
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={crearCuenta} onChange={(e) => setCrearCuenta(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-strong" aria-describedby="inv_cuenta-ayuda" />
              <span>
                <span className="text-sm font-medium text-slate-700">Crear su cuenta de acceso</span>
                <span id="inv_cuenta-ayuda" className="block text-xs text-slate-500">
                  Podrá entrar con su correo{v.correo.trim() && <> (<strong>{v.correo.trim()}</strong>)</>} y editar solo su CVU.
                  Se generará una contraseña temporal que deberá cambiar al entrar por primera vez.
                </span>
              </span>
            </label>
          </fieldset>
        )}
        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
        )}
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
        {onCancel && <button type="button" onClick={cancelar} disabled={guardando} className={btnOutline}>Cancelar</button>}
        <button type="submit" disabled={guardando} className={btnPrimary}>
          {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Crear investigador"}
        </button>
      </div>
    </form>
  );
}
