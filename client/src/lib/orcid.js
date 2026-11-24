// Validación del ORCID iD en el navegador: es la misma que hace el servidor (server/orcid.js).
// Se repite aquí para avisar del error al instante, sin esperar la respuesta del servidor.
// (El servidor vuelve a validar siempre: lo que llega del navegador nunca es de fiar.)

// Extrae el iD de un texto o URL ("https://orcid.org/0000-0002-1825-0097" -> "0000-0002-1825-0097")
export function normalizarOrcid(v) {
  const m = String(v ?? "").match(/(\d{4}-\d{4}-\d{4}-\d{3}[\dXx])/);
  return m ? m[1].toUpperCase() : null;
}

// Comprueba el dígito verificador (el último carácter se calcula a partir de los otros 15)
export function orcidValido(id) {
  if (!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(id)) return false;
  const d = id.replace(/-/g, "");
  let total = 0;
  for (let i = 0; i < 15; i++) total = (total + Number(d[i])) * 2;
  const r = (12 - (total % 11)) % 11;
  return d[15] === (r === 10 ? "X" : String(r));
}
