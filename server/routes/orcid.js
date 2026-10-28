// /api/orcid/:id — resumen del registro público de ORCID (API v3.0), con caché de una hora
import { Router } from "express";
import { HttpError, ah } from "../http.js";
import { normalizarOrcid, orcidValido, resumirRegistro } from "../orcid.js";

const cacheOrcid = new Map(); // id -> { t, datos }
const UNA_HORA = 60 * 60 * 1000;

const router = Router();

router.get("/:id", ah(async (req, res) => {
  const id = normalizarOrcid(req.params.id);
  if (!id || !orcidValido(id)) throw new HttpError(400, "ORCID iD inválido");
  const hit = cacheOrcid.get(id);
  if (hit && Date.now() - hit.t < UNA_HORA) return res.json(hit.datos);

  let r;
  try {
    r = await fetch(`https://pub.orcid.org/v3.0/${id}/record`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new HttpError(502, "No se pudo conectar con ORCID. Intente de nuevo más tarde.");
  }
  if (r.status === 404) throw new HttpError(404, "ORCID no encontró ese iD");
  if (!r.ok) throw new HttpError(502, `ORCID respondió con error ${r.status}`);
  const datos = resumirRegistro(await r.json());
  cacheOrcid.set(id, { t: Date.now(), datos });
  res.json(datos);
}));

export default router;
