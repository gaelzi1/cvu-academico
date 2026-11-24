/* Etiqueta de campo: texto legible, y "opcional" con menos peso para no competir con el nombre.
   Props:
   - htmlFor: id del campo al que pertenece (al hacer clic en la etiqueta se selecciona el campo)
   - texto:   lo que dice la etiqueta
   - opcional: true para agregar "(opcional)"
   Uso: <Etiqueta htmlFor="correo" texto="Correo" opcional /> */
export default function Etiqueta({ htmlFor, texto, opcional }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700">
      {texto}
      {/* `cond && <X />`: dibuja X solo si cond es verdadera */}
      {opcional && <span className="ml-1 font-normal text-slate-400">(opcional)</span>}
    </label>
  );
}
