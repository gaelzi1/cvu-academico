import { useCallback, useEffect, useMemo, useState } from "react";
import { api, onSesionExpirada } from "./api";
import { SECCIONES } from "./secciones";
import { HOJAS, filasDe } from "./menu";
import MenuLateral from "./MenuLateral";
import { Formulario, Tabla, FormInvestigador, Ficha, Login, inputCls } from "./components";

// Pide la contraseña antes de mostrar la administración
export default function App() {
  const [admin, setAdmin] = useState(null); // null = verificando
  const [error, setError] = useState("");

  useEffect(() => {
    onSesionExpirada(() => setAdmin(false));
    api.sesion().then((r) => setAdmin(r.admin)).catch((e) => setError(`No se pudo conectar con la API: ${e.message}`));
  }, []);

  if (error) return <p className="p-6 text-red-700">{error}</p>;
  if (admin === null) return <p className="p-6 text-slate-500">Cargando…</p>;
  if (!admin)
    return (
      <div className="min-h-screen bg-slate-100 px-4 text-slate-900">
        <Login onLogin={async (password) => { await api.login(password); setAdmin(true); }} />
      </div>
    );
  return <Administracion onLogout={() => api.logout().finally(() => setAdmin(false))} />;
}

function Administracion({ onLogout }) {
  const [investigadores, setInvestigadores] = useState(null); // null = cargando
  const [idInv, setIdInv] = useState(null);
  const [catalogo, setCatalogo] = useState(null);
  const [actual, setActual] = useState("proyectos"); // id de la página del menú
  const [datos, setDatos] = useState({}); // { tabla: filas[] } del investigador elegido
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [modo, setModo] = useState(null); // null | "nuevo" | "editar"

  const hoja = HOJAS.find((h) => h.id === actual);
  const seccion = useMemo(() => {
    const base = SECCIONES.find((s) => s.k === hoja.tabla);
    return {
      ...base,
      t: hoja.padre ? `${hoja.padre}: ${hoja.t}` : hoja.t,
      f: hoja.cat ? base.f.filter(([k]) => k !== "_cat") : base.f, // la categoría ya viene fija
    };
  }, [hoja]);
  const filas = filasDe(hoja, datos);

  const cargarInvestigadores = useCallback(async (seleccionar) => {
    const lista = await api.investigadores();
    setInvestigadores(lista);
    setIdInv((prev) => seleccionar ?? prev ?? lista[0]?.id ?? null);
  }, []);

  // Carga inicial: investigadores y catálogo de divulgación desde la BD
  useEffect(() => {
    Promise.all([cargarInvestigadores(), api.catalogoDivulgacion().then(setCatalogo)]).catch((e) =>
      setError(`No se pudo conectar con la API: ${e.message}`)
    );
  }, [cargarInvestigadores]);

  // Carga todas las tablas del investigador (también sirve para los contadores del menú)
  const cargarDatos = useCallback(async () => {
    if (!idInv) return;
    setCargando(true);
    try {
      const r = await api.perfil(idInv);
      setDatos(r.secciones);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, [idInv]);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  const agregar = async (valores) => {
    await api.crear(hoja.tabla, idInv, valores);
    await cargarDatos();
  };

  const eliminar = async (id) => {
    if (!window.confirm("¿Eliminar este registro?")) return;
    try {
      await api.eliminar(hoja.tabla, idInv, id);
      await cargarDatos();
    } catch (e) {
      setError(e.message);
    }
  };

  const guardarInvestigador = async (datos) => {
    if (modo === "editar") {
      await api.actualizarInvestigador(idInv, datos);
      await cargarInvestigadores(idInv);
    } else {
      const { id } = await api.crearInvestigador(datos);
      await cargarInvestigadores(id);
    }
    setModo(null);
  };

  const sinInvestigadores = investigadores && investigadores.length === 0;
  const invActual = investigadores?.find((i) => i.id === idInv);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-marco bg-white px-4 py-3">
        <h1 className="text-lg font-medium">CVU Académico</h1>
        {investigadores?.length > 0 && (
          <div className="flex items-center gap-2">
            <select className={`${inputCls} w-64`} value={idInv ?? ""} onChange={(e) => setIdInv(Number(e.target.value))}>
              {investigadores.map((i) => <option key={i.id} value={i.id}>{i.nombre_completo}</option>)}
            </select>
            <a href={`/perfil/${idInv}`} target="_blank" rel="noreferrer"
              className="rounded-lg border border-brand px-3 py-2 text-sm text-brand hover:bg-brand-hover">
              Ver perfil
            </a>
            <button onClick={() => setModo("editar")}
              className="rounded-lg border border-brand px-3 py-2 text-sm text-brand hover:bg-brand-hover">
              Editar
            </button>
            <button onClick={() => setModo("nuevo")}
              className="rounded-lg border border-brand px-3 py-2 text-sm text-brand hover:bg-brand-hover">
              Nuevo
            </button>
          </div>
        )}
        <button onClick={onLogout} className="text-sm text-slate-500 hover:underline">
          Cerrar sesión
        </button>
      </header>

      <div className="mx-auto max-w-6xl p-4">
        {error && (
          <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
        )}

        {(sinInvestigadores || modo) && (
          <FormInvestigador
            key={modo === "editar" ? `e${idInv}` : "nuevo"}
            inicial={modo === "editar" ? invActual : null}
            onSave={guardarInvestigador}
            onCancel={sinInvestigadores ? null : () => setModo(null)}
          />
        )}

        {invActual && !modo && <Ficha inv={invActual} />}

        {idInv && catalogo && (
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="shrink-0 self-start md:w-72">
              <MenuLateral activo={actual} onSelect={setActual} contar={(h) => filasDe(h, datos).length} ocultarPendientes />
            </div>

            <main className="min-w-0 flex-1">
              <Formulario key={`${actual}-${idInv}`} seccion={seccion} catalogo={catalogo} cat={hoja.cat} onAdd={agregar} />
              <Tabla seccion={seccion} filas={filas} cargando={cargando} onDelete={eliminar} />
            </main>
          </div>
        )}
      </div>
    </div>
  );
}