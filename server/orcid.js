// Utilidades de ORCID: validación del iD y resumen del registro público (API v3.0)

// Extrae el iD de un texto o URL ("https://orcid.org/0000-0002-1825-0097" -> "0000-0002-1825-0097")
export function normalizarOrcid(v) {
  const m = String(v ?? "").match(/(\d{4}-\d{4}-\d{4}-\d{3}[\dXx])/);
  return m ? m[1].toUpperCase() : null;
}

// Dígito verificador ISO 7064 MOD 11-2
export function orcidValido(id) {
  if (!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(id)) return false;
  const d = id.replace(/-/g, "");
  let total = 0;
  for (let i = 0; i < 15; i++) total = (total + Number(d[i])) * 2;
  const r = (12 - (total % 11)) % 11;
  return d[15] === (r === 10 ? "X" : String(r));
}

const v = (x) => x?.value ?? null;
const fecha = (f) => [v(f?.year), v(f?.month), v(f?.day)].filter(Boolean).join("-") || null;

function resumirAfiliaciones(bloque, clave) {
  return (bloque?.["affiliation-group"] ?? [])
    .flatMap((g) => g.summaries ?? [])
    .map((s) => s[clave])
    .filter(Boolean)
    .map((a) => ({
      organizacion: a.organization?.name ?? null,
      departamento: a["department-name"] ?? null,
      cargo: a["role-title"] ?? null,
      inicio: fecha(a["start-date"]),
      fin: fecha(a["end-date"]),
    }));
}

// Convierte la respuesta de /record en un objeto pequeño para la interfaz
export function resumirRegistro(r) {
  const p = r.person ?? {};
  const act = r["activities-summary"] ?? {};
  const nombre = [v(p.name?.["given-names"]), v(p.name?.["family-name"])].filter(Boolean).join(" ") || null;

  const obras = (act.works?.group ?? [])
    .map((g) => {
      const w = g["work-summary"]?.[0];
      if (!w) return null;
      const ids = g["external-ids"]?.["external-id"] ?? w["external-ids"]?.["external-id"] ?? [];
      const doi = ids.find((e) => e["external-id-type"] === "doi")?.["external-id-value"] ?? null;
      const url = doi ? `https://doi.org/${doi}` : v(w.url) ?? null;
      return {
        titulo: v(w.title?.title),
        tipo: w.type ?? null,
        anio: v(w["publication-date"]?.year),
        revista: v(w["journal-title"]),
        doi,
        url,
      };
    })
    .filter((o) => o?.titulo)
    .sort((a, b) => Number(b.anio ?? 0) - Number(a.anio ?? 0));

  return {
    orcid: r["orcid-identifier"]?.path ?? null,
    nombre,
    otrosNombres: (p["other-names"]?.["other-name"] ?? []).map((o) => o.content).filter(Boolean),
    biografia: p.biography?.content ?? null,
    palabrasClave: (p.keywords?.keyword ?? []).map((k) => k.content).filter(Boolean),
    empleos: resumirAfiliaciones(act.employments, "employment-summary"),
    educacion: resumirAfiliaciones(act.educations, "education-summary"),
    obras,
  };
}