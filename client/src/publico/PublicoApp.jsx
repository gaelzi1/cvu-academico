import Banner from "../components/Banner";
import Directorio from "./Directorio";
import PerfilInvestigador from "./PerfilInvestigador";

/* ---------- Entrada pública: /perfil/:id muestra un perfil; cualquier otra ruta, el directorio ---------- */
export default function PublicoApp() {
  const m = window.location.pathname.match(/^\/perfil\/(\d+)/);
  return (
    <>
      <Banner logo={<img src="/logos/cite.png" alt="CITE" className="h-17" />} />
      {m ? <PerfilInvestigador id={Number(m[1])} /> : <Directorio />}
    </>
  );
}
