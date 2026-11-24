import Banner from "../components/Banner";
import { coincide, useRuta } from "../lib/ruta";
import Directorio from "./Directorio";
import PerfilInvestigador from "./PerfilInvestigador";

/* ---------- Entrada pública ----------
   Sitio que ve cualquier visitante, sin iniciar sesión. Decide qué pantalla mostrar
   según la ruta:
   /perfil/:nombre           resumen del perfil (p. ej. /perfil/ana-lopez-garcia, ver lib/perfiles.js)
   /perfil/:nombre/:seccion  una página del menú (id de data/menu.js, p. ej. /perfil/ana-lopez-garcia/docencia)
   cualquier otra ruta       directorio */
export default function PublicoApp() {
  const p = coincide("/perfil/:nombre/:seccion?", useRuta());
  // <> ... </> es un "fragmento": agrupa varios elementos sin agregar una etiqueta extra
  return (
    <>
      <Banner logo={<img src="/logos/cite.png" alt="CITE" className="h-12 sm:h-17" />} />
      {/* key: al pasar a otro investigador se reinicia el estado (datos, obras de ORCID) */}
      {p ? <PerfilInvestigador key={p.nombre} clave={p.nombre} seccion={p.seccion ?? null} /> : <Directorio />}
    </>
  );
}
