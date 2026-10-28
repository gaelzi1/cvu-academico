// Misma validación que el servidor (server/orcid.js)
export function normalizarOrcid(v) {
  const m = String(v ?? "").match(/(\d{4}-\d{4}-\d{4}-\d{3}[\dXx])/);
  return m ? m[1].toUpperCase() : null;
}

export function orcidValido(id) {
  if (!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(id)) return false;
  const d = id.replace(/-/g, "");
  let total = 0;
  for (let i = 0; i < 15; i++) total = (total + Number(d[i])) * 2;
  const r = (12 - (total % 11)) % 11;
  return d[15] === (r === 10 ? "X" : String(r));
}