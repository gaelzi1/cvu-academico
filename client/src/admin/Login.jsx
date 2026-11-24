import { useState } from "react";
import { inputCls, btnPrimary } from "../components/ui";
import { Ojo } from "../components/CampoPassword";

/* ---------- Inicio de sesión de la administración ---------- */
// onLogin(correo, password): lo pasa AdminApp; si falla, lanza el error que se muestra aquí
export default function Login({ onLogin }) {
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [ver, setVer] = useState(false); // contraseña visible
  const [mayusculas, setMayusculas] = useState(false); // Bloq Mayús activado
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  // Al enviar el formulario (botón Entrar o tecla Enter)
  const entrar = async (e) => {
    e.preventDefault(); // evita que el navegador envíe el formulario y recargue la página
    setEnviando(true);
    try {
      await onLogin(correo, password);
    } catch (err) {
      // Si entra bien, este componente desaparece; solo se reactiva el botón si hubo error
      setError(err.message);
      setPassword("");
      setEnviando(false);
    }
  };

  // Aviso de Bloq Mayús: la contraseña distingue mayúsculas
  const revisarMayus = (e) => setMayusculas(e.getModifierState?.("CapsLock") ?? false);

  // <form onSubmit>: se ejecuta `entrar` al enviar. noValidate desactiva los mensajes de
  // validación propios del navegador (los mensajes de error los muestra este componente).
  return (
    <form onSubmit={entrar} noValidate
      className="mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
      <div className="h-1.5 bg-brand" />
      <div className="p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-slate-900">Iniciar sesión</h1>
          <p className="mt-1 text-sm text-slate-500">Administración del CVU Académico</p>
        </div>

        {/* autoComplete ayuda al navegador a ofrecer el correo y la contraseña guardados.
            aria-invalid avisa a los lectores de pantalla que el campo tiene un error. */}
        <label htmlFor="correo" className="mb-1 block text-sm font-medium text-slate-700">Correo</label>
        <input id="correo" name="correo" type="email" autoComplete="username" autoFocus required value={correo}
          aria-invalid={Boolean(error)} className={`${inputCls} mb-4 ${error ? "border-red-400" : ""}`}
          onChange={(e) => { setError(""); setCorreo(e.target.value); }} />

        <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">Contraseña</label>
        {/* type="password" muestra puntos; con `ver` activo se cambia a "text" para leerla */}
        <div className="relative">
          <input id="password" name="password" type={ver ? "text" : "password"} autoComplete="current-password"
            required value={password} aria-invalid={Boolean(error)} aria-describedby="login-ayuda"
            className={`${inputCls} pr-11 ${error ? "border-red-400" : ""}`}
            onChange={(e) => { setError(""); setPassword(e.target.value); }}
            onKeyDown={revisarMayus} onKeyUp={revisarMayus} />
          <button type="button" onClick={() => setVer(!ver)}
            aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 hover:text-slate-600">
            <Ojo tachado={ver} />
          </button>
        </div>

        <div id="login-ayuda" aria-live="polite" className="min-h-6 pt-1.5 text-sm">
          {error ? (
            <p className="text-red-700">{error}</p>
          ) : mayusculas ? (
            <p className="text-amber-700">Bloq Mayús está activado</p>
          ) : null}
        </div>

        {/* disabled: el botón no responde mientras se envía o si falta el correo o la contraseña */}
        <button type="submit" disabled={enviando || !correo.trim() || !password} className={`mt-2 w-full font-medium ${btnPrimary}`}>
          {enviando ? "Verificando…" : "Entrar"}
        </button>
      </div>
    </form>
  );
}
