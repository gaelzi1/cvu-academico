import { urlSegura } from "../lib/url";
import { btnOutline, btnDanger, tarjeta } from "../components/ui";
import Icono from "../components/Icono";
import { rutaPerfil } from "../lib/perfiles";

/* ---------- Ficha del investigador ----------
   Tarjeta de la administración con los datos del investigador elegido y los botones
   Editar / Ver perfil público / Eliminar. */
// Las acciones sobre el investigador viven en su propia tarjeta (cerca de lo que modifican)
// Props: inv = investigador; todos = lista completa de investigadores (para armar la dirección
// del perfil con su nombre, ver lib/perfiles.js); onEditar / onEliminar = qué hacer al pulsar cada botón
// (onEliminar no se pasa a quien no es admin, y entonces el botón no aparece)
export default function FichaInvestigador({ inv, todos, onEditar, onEliminar }) {
  // Primera letra del nombre y del apellido, p. ej. "AG", para cuando no hay foto
  const iniciales = [inv.nombre?.[0], inv.apellido_paterno?.[0]].filter(Boolean).join("");
  const foto = urlSegura(inv.foto_url);
  const dato = "inline-flex items-center gap-1.5 text-sm text-slate-600";

  return (
    <section className={`${tarjeta} mb-6 p-5`}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/15 text-lg font-semibold text-brand-strong">
          {foto ? <img src={foto} alt="" className="h-full w-full object-cover" /> : iniciales}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold text-slate-900">{inv.nombre_completo}</h2>
            {inv.snii && (
              <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-xs font-medium text-brand-strong">SNII · {inv.snii}</span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5">
            {inv.institucion && <span className={dato}><Icono n="institucion" /> {inv.institucion}</span>}
            <a href={`mailto:${inv.correo}`} className={`${dato} hover:text-slate-900 hover:underline`}><Icono n="correo" /> {inv.correo}</a>
            {inv.telefono && <span className={dato}><Icono n="telefono" /> {inv.telefono}</span>}
            {inv.orcid && (
              <a href={`https://orcid.org/${inv.orcid}`} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-strong hover:underline">
                ORCID {inv.orcid}
              </a>
            )}
          </div>
          {inv.breve_semblanza && <p className="mt-3 line-clamp-2 max-w-3xl text-sm text-slate-600">{inv.breve_semblanza}</p>}
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
          <button onClick={onEditar} className={btnOutline}><Icono n="editar" /> Editar datos</button>
          {/* <a> normal (no Enlace) porque abre el perfil en una pestaña nueva */}
          <a href={rutaPerfil(inv, todos)} target="_blank" rel="noreferrer" className={btnOutline}>
            <Icono n="externo" /> Ver perfil público
          </a>
          {onEliminar && <button onClick={onEliminar} className={btnDanger}><Icono n="borrar" /> Eliminar</button>}
        </div>
      </div>
    </section>
  );
}
