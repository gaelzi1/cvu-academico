import Banner from "../components/Banner";
import { coincide, useRuta } from "../lib/ruta";
import Directorio from "./Directorio";
import PerfilInvestigador from "./PerfilInvestigador";

/* ---------- Entrada pública ----------
   /perfil/:id           resumen del perfil
   /perfil/:id/:seccion  una página del menú (id de data/menu.js, p. ej. /perfil/3/docencia)
   cualquier otra ruta   directorio */
export default function PublicoApp() {
  const p = coincide("/perfil/:id/:seccion?", useRuta());
  const id = p && /^\d+$/.test(p.id) ? Number(p.id) : null;
  return (
    <>
      <Banner logo={<img src="/logos/cite.png" alt="CITE" className="h-17" />} />
      {/* key: al pasar a otro investigador se reinicia el estado (datos, obras de ORCID) */}
      {id ? <PerfilInvestigador key={id} id={id} seccion={p.seccion ?? null} /> : <Directorio />}
    </>
  );
}
