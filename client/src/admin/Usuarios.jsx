import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { inputCls, btnPrimary, btnOutline, btnGhostFila, btnDangerFila, tarjeta } from "../components/ui";
import Icono from "../components/Icono";

/* =====================================================================
   GESTIÓN DE CUENTAS (/admin/cuentas, solo administradores)
   ---------------------------------------------------------------------
   Tabla con todas las cuentas de acceso y sus acciones: crear, editar,
   restablecer contraseña, activar/desactivar y eliminar. Contiene tres
   componentes: FormUsuario, PasswordGenerada y Usuarios (el principal).
   ===================================================================== */

// Texto que se muestra para cada valor de `rol`
const PERFILES = { admin: "Administrador", investigador: "Investigador" };

/* ---------- Formulario de cuenta (alta o edición) ---------- */
// inicial: cuenta a editar (null = cuenta nueva)
// ocupados: Set con los id de investigadores que ya tienen cuenta
// (un Set es una colección sin repetidos; .has(x) dice si x está dentro)
function FormUsuario({ inicial, investigadores, ocupados, onSave, onCancel }) {
  const [v, setV] = useState({
    correo: inicial?.correo ?? "",
    rol: inicial?.rol ?? "investigador",
    id_investigador: inicial?.id_investigador ? String(inicial.id_investigador) : "",
  });
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Solo investigadores sin cuenta (más el de esta cuenta, si se está editando)
  const disponibles = investigadores.filter((i) => !ocupados.has(i.id) || i.id === inicial?.id_investigador);

  const cambiar = (k, valor) => {
    setError("");
    setV((prev) => {
      const nuevo = { ...prev, [k]: valor };
      // Al elegir investigador en una cuenta nueva, propone su correo
      if (k === "id_investigador" && !inicial && !prev.correo)
        nuevo.correo = investigadores.find((i) => String(i.id) === valor)?.correo ?? "";
      return nuevo;
    });
  };

  const guardar = async (e) => {
    e.preventDefault();
    if (!v.correo.trim()) return setError("Escriba el correo");
    if (v.rol === "investigador" && !v.id_investigador) return setError("Elija el investigador de esta cuenta");
    setGuardando(true);
    try {
      await onSave({
        correo: v.correo.trim(),
        rol: v.rol,
        id_investigador: v.rol === "investigador" ? Number(v.id_investigador) : null,
        activo: inicial ? inicial.activo : true,
      });
    } catch (err) {
      setError(err.message);
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={guardar} noValidate className={`${tarjeta} mb-6 p-5`}>
      <h3 className="mb-4 text-lg font-semibold text-slate-900">{inicial ? "Editar cuenta" : "Nueva cuenta"}</h3>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="u-rol" className="mb-1 block text-sm font-medium text-slate-700">Perfil</label>
          <select id="u-rol" className={inputCls} value={v.rol} onChange={(e) => cambiar("rol", e.target.value)}>
            <option value="investigador">Investigador (solo su CVU)</option>
            <option value="admin">Administrador (todo)</option>
          </select>
        </div>
        {v.rol === "investigador" && (
          <div>
            <label htmlFor="u-inv" className="mb-1 block text-sm font-medium text-slate-700">Investigador</label>
            <select id="u-inv" className={inputCls} value={v.id_investigador}
              onChange={(e) => cambiar("id_investigador", e.target.value)}>
              <option value="">— Elija —</option>
              {disponibles.map((i) => <option key={i.id} value={i.id}>{i.nombre_completo}</option>)}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="u-correo" className="mb-1 block text-sm font-medium text-slate-700">Correo para entrar</label>
          <input id="u-correo" type="email" className={inputCls} value={v.correo}
            onChange={(e) => cambiar("correo", e.target.value)} />
        </div>
      </div>
      {!inicial && (
        <p className="mt-3 text-sm text-slate-500">
          Se generará una contraseña temporal; la persona deberá cambiarla al entrar por primera vez.
        </p>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={btnOutline}>Cancelar</button>
        <button type="submit" disabled={guardando} className={btnPrimary}>
          {guardando ? "Guardando…" : inicial ? "Guardar cambios" : "Crear cuenta"}
        </button>
      </div>
    </form>
  );
}

/* ---------- Contraseña temporal recién generada (se muestra una sola vez) ---------- */
export function PasswordGenerada({ correo, password, onCerrar }) {
  const [copiado, setCopiado] = useState(false);
  // navigator.clipboard = el portapapeles del sistema (como Ctrl+C)
  const copiar = () => navigator.clipboard?.writeText(password).then(() => setCopiado(true));
  return (
    <div role="status" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-5">
      <p className="text-sm text-amber-900">
        Contraseña temporal para <strong>{correo}</strong>. Entréguesela a la persona:{" "}
        <strong>no se volverá a mostrar</strong>.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <code className="rounded-lg border border-amber-300 bg-white px-3 py-2 font-mono text-lg tracking-wider text-slate-900">
          {password}
        </code>
        <button onClick={copiar} className={btnOutline}>{copiado ? "Copiada" : "Copiar"}</button>
        <button onClick={onCerrar} className={btnOutline}>Listo</button>
      </div>
    </div>
  );
}

/* ---------- Gestión de cuentas (solo administradores) ----------
   Props: investigadores (para ligar cuentas), idUsuarioActual (para no permitir acciones
   sobre la propia cuenta), onAviso(texto) (mensaje de confirmación), onVolver (regresar al CVU) */
export default function Usuarios({ investigadores, idUsuarioActual, onAviso, onVolver }) {
  const [usuarios, setUsuarios] = useState(null); // null = cargando
  const [error, setError] = useState("");
  const [form, setForm] = useState(null); // null | "nuevo" | cuenta que se edita
  const [generada, setGenerada] = useState(null); // { correo, password }

  const cargar = useCallback(async () => {
    try {
      setUsuarios(await api.usuarios());
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  // Investigadores que ya tienen cuenta (no se ofrecen al crear otra)
  const ocupados = new Set((usuarios ?? []).map((u) => u.id_investigador).filter(Boolean));

  // Al crear, el servidor responde la contraseña temporal: se muestra una sola vez
  const guardar = async (datos) => {
    if (form === "nuevo") {
      const { password } = await api.crearUsuario(datos);
      setGenerada({ correo: datos.correo, password });
      onAviso("Cuenta creada");
    } else {
      await api.actualizarUsuario(form.id, datos);
      onAviso("Cuenta actualizada");
    }
    setForm(null);
    await cargar();
  };

  // Acciones de fila: muestran el error arriba si el servidor las rechaza
  // accion(fn) "envuelve" fn: le agrega el manejo de errores y la recarga de la lista,
  // para no repetir ese código en restablecer, alternarActivo y eliminar
  const accion = (fn) => async (u) => {
    setError("");
    try {
      await fn(u);
      await cargar();
    } catch (e) {
      setError(e.message);
    }
  };

  const restablecer = accion(async (u) => {
    if (!window.confirm(`¿Generar una contraseña temporal nueva para ${u.correo}? La actual dejará de funcionar.`)) return;
    const { password } = await api.restablecerUsuario(u.id);
    setGenerada({ correo: u.correo, password });
  });

  const alternarActivo = accion(async (u) => {
    if (u.activo && !window.confirm(`¿Desactivar la cuenta de ${u.correo}? No podrá entrar hasta que se reactive.`)) return;
    await api.actualizarUsuario(u.id, { ...u, activo: !u.activo });
    onAviso(u.activo ? "Cuenta desactivada" : "Cuenta activada");
  });

  const eliminar = accion(async (u) => {
    if (!window.confirm(`¿Eliminar la cuenta de ${u.correo}? El CVU del investigador no se borra.`)) return;
    await api.eliminarUsuario(u.id);
    onAviso("Cuenta eliminada");
  });

  // Texto del estado de una cuenta y sus botones: los usan la tabla (escritorio) y las tarjetas (celular)
  const Estado = ({ u }) =>
    !u.activo ? "Desactivada" : u.debe_cambiar ? (
      <span className="text-amber-700">Pendiente de primer ingreso</span>
    ) : "Activa";
  const Acciones = ({ u, yo }) => (
    <>
      <button onClick={() => { setGenerada(null); setForm(u); }} className={btnGhostFila}>
        <Icono n="editar" /> Editar
      </button>
      {!yo && <button onClick={() => restablecer(u)} className={btnGhostFila}>Restablecer contraseña</button>}
      {!yo && (
        <button onClick={() => alternarActivo(u)} className={btnGhostFila}>
          {u.activo ? "Desactivar" : "Activar"}
        </button>
      )}
      {!yo && <button onClick={() => eliminar(u)} className={btnDangerFila}><Icono n="borrar" /> Eliminar</button>}
    </>
  );

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <button onClick={onVolver} className="mb-1 text-sm text-slate-500 hover:text-slate-700 hover:underline">
            ← Volver a los CVU
          </button>
          <h2 className="text-xl font-semibold text-slate-900">Cuentas de acceso</h2>
        </div>
        {!form && (
          <button onClick={() => { setGenerada(null); setForm("nuevo"); }} className={btnPrimary}>
            <Icono n="mas" /> Nueva cuenta
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
      )}
      {generada && <PasswordGenerada {...generada} onCerrar={() => setGenerada(null)} />}
      {form && (
        <FormUsuario key={form === "nuevo" ? "nuevo" : form.id} inicial={form === "nuevo" ? null : form}
          investigadores={investigadores} ocupados={ocupados} onSave={guardar} onCancel={() => setForm(null)} />
      )}

      <div className={`${tarjeta} overflow-x-auto`}>
        {!usuarios ? (
          <div className="h-28 animate-pulse" aria-label="Cargando" />
        ) : (
          <>
          {/* En celular cada cuenta es una tarjeta (sm:hidden); desde 640 px se usa la tabla */}
          <ul className="divide-y divide-slate-100 sm:hidden">
            {usuarios.map((u) => {
              const yo = u.id === idUsuarioActual;
              return (
                <li key={u.id} className={`px-4 py-3 text-sm ${u.activo ? "" : "text-slate-400"}`}>
                  <p className="break-all font-medium">{u.correo}{yo && <span className="ml-2 text-xs text-slate-500">(usted)</span>}</p>
                  <p className="mt-0.5 text-slate-500">
                    {PERFILES[u.rol]}{u.investigador ? ` · ${u.investigador}` : ""}
                  </p>
                  <p className="mt-0.5"><Estado u={u} /></p>
                  <div className="-ml-2.5 mt-2 flex flex-wrap gap-1">
                    <Acciones u={u} yo={yo} />
                  </div>
                </li>
              );
            })}
          </ul>
          <table className="hidden w-full text-left text-sm sm:table">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Correo</th>
                <th className="px-4 py-3">Perfil</th>
                <th className="px-4 py-3">Investigador</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {usuarios.map((u) => {
                const yo = u.id === idUsuarioActual; // la cuenta propia no se puede desactivar ni borrar
                return (
                  <tr key={u.id} className={u.activo ? "" : "text-slate-400"}>
                    <td className="px-4 py-3 font-medium">{u.correo}{yo && <span className="ml-2 text-xs text-slate-500">(usted)</span>}</td>
                    <td className="px-4 py-3">{PERFILES[u.rol]}</td>
                    <td className="px-4 py-3">{u.investigador ?? "—"}</td>
                    <td className="px-4 py-3"><Estado u={u} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1 whitespace-nowrap">
                        <Acciones u={u} yo={yo} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </>
        )}
      </div>
    </section>
  );
}
