/* =====================================================================
   /api/orcid/:id — resumen del registro público de ORCID (API v3.0)
   ---------------------------------------------------------------------
   El navegador no le pregunta directamente a ORCID: le pregunta a esta
   API, que consulta ORCID, resume la respuesta (ver server/orcid.js) y
   la guarda en "caché" una hora.

   Caché = copia temporal de un resultado para no volver a pedirlo.
   Si dos personas abren el mismo perfil, la segunda recibe la copia
   guardada al instante, sin esperar a ORCID.
   ===================================================================== */
import { Router } from "express";
import { HttpError, ah } from "../http.js";
import { normalizarOrcid, orcidValido, resumirRegistro } from "../orcid.js";

const cacheOrcid = new Map(); // id -> { t, datos }; el Map conserva el orden de inserción
const UNA_HORA = 60 * 60 * 1000;
const MAX_CACHE = 500; // límite de entradas para que la memoria no crezca sin control

// Guarda en caché: primero quita lo vencido y, si aún está lleno, la entrada más antigua
function guardarEnCache(id, datos) {
  const ahora = Date.now();
  for (const [k, e] of cacheOrcid) if (ahora - e.t >= UNA_HORA) cacheOrcid.delete(k);
  // keys().next().value = la primera llave del Map, que es la más antigua
  if (cacheOrcid.size >= MAX_CACHE) cacheOrcid.delete(cacheOrcid.keys().next().value);
  cacheOrcid.delete(id); // al reinsertarlo queda al final (el más reciente)
  cacheOrcid.set(id, { t: ahora, datos });
}

const router = Router();

// GET /api/orcid/0000-0002-1825-0097
router.get("/:id", ah(async (req, res) => {
  const id = normalizarOrcid(req.params.id);
  if (!id || !orcidValido(id)) throw new HttpError(400, "ORCID iD inválido");
  // Si está en caché y tiene menos de una hora, se responde con la copia
  const hit = cacheOrcid.get(id);
  if (hit && Date.now() - hit.t < UNA_HORA) return res.json(hit.datos);

  let r;
  try {
    r = await fetch(`https://pub.orcid.org/v3.0/${id}/record`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12000), // máximo 12 segundos de espera
    });
  } catch {
    // 502 = "el servidor del que dependo falló"
    throw new HttpError(502, "No se pudo conectar con ORCID. Intente de nuevo más tarde.");
  }
  if (r.status === 404) throw new HttpError(404, "ORCID no encontró ese iD");
  if (!r.ok) throw new HttpError(502, `ORCID respondió con error ${r.status}`); // r.ok = estado entre 200 y 299
  const datos = resumirRegistro(await r.json()); // r.json() convierte el texto JSON en objeto
  guardarEnCache(id, datos);
  res.json(datos);
}));

export default router;
