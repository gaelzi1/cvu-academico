import { inputCls } from "./ui";

/* Errores junto a cada campo de un formulario.
   Las guías de formularios recomiendan mostrar el error DEBAJO del campo que lo tiene
   (no un solo mensaje general arriba o abajo) y decir cómo corregirlo.

   - conError(id, error): atributos para el control (input, select, textarea): borde rojo
     y, para lectores de pantalla, aria-invalid + aria-describedby que apunta al mensaje.
       <input id="f_nombre" {...conError("f_nombre", errores.nombre)} />
   - <ErrorCampo id error />: el mensaje en rojo debajo del campo (nada si no hay error). */
export const conError = (id, error, clases = inputCls) => ({
  className: error ? `${clases} border-red-400 focus:border-red-500 focus:ring-red-200` : clases,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-error` : undefined,
});

export default function ErrorCampo({ id, error }) {
  if (!error) return null;
  return (
    <p id={`${id}-error`} className="flex items-center gap-1 text-sm text-red-700">
      <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm-.75-11.5a.75.75 0 011.5 0v4a.75.75 0 01-1.5 0v-4zM10 14.5a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
      </svg>
      {error}
    </p>
  );
}
