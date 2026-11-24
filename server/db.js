/* =====================================================================
   CONEXIÓN A LA BASE DE DATOS (MySQL)
   ---------------------------------------------------------------------
   MySQL es el programa que guarda los datos en tablas (como hojas de
   cálculo con filas y columnas). Para hablar con él se usa el lenguaje
   SQL, por ejemplo: SELECT * FROM investigador  (= "dame todas las filas
   de la tabla investigador").

   mysql2 es la librería de Node.js que se conecta a MySQL. Se usa su
   versión "promise", que permite escribir `await` (ver abajo).

   Los datos de conexión (servidor, usuario, contraseña) se leen de
   server/.env a través de process.env.
   ===================================================================== */
import mysql from "mysql2/promise";

// Un "pool" (grupo) de conexiones: en vez de abrir y cerrar una conexión en cada petición,
// se mantienen hasta 10 abiertas y se reutilizan. Es más rápido.
// `export` permite que otros archivos hagan `import { pool } from "./db.js"`.
export const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost", // computadora donde corre MySQL
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "cvu_academico", // nombre de la base de datos
  dateStrings: true, // DATE llega como "2024-05-31", no como objeto Date
  waitForConnections: true, // si las 10 están ocupadas, espera en vez de fallar
  connectionLimit: 10,
});

// Ejecuta fn(conn) dentro de una transacción.
//
// ¿Qué es una transacción? Un grupo de cambios que se aplican "todos o ninguno".
// Ejemplo: crear un investigador y su cuenta de usuario. Si lo segundo falla, no queremos
// que quede el investigador a medias: rollback deshace todo lo hecho dentro de la transacción.
//
// `async` / `await`: hablar con la base de datos tarda (milisegundos), así que esas
// funciones devuelven una "promesa" (un resultado que llegará después). `await` espera a que
// llegue antes de seguir con la siguiente línea. Solo se puede usar dentro de funciones `async`.
//
// Uso: await enTransaccion(async (conn) => { await conn.query(...); await conn.query(...); })
export async function enTransaccion(fn) {
  const conn = await pool.getConnection(); // toma una conexión del pool
  // try / catch / finally: manejo de errores.
  //   try     -> intenta hacer esto
  //   catch   -> si algo lanzó un error, se ejecuta esto (e = el error)
  //   finally -> se ejecuta siempre, haya error o no
  try {
    await conn.beginTransaction();
    const r = await fn(conn); // ejecuta el trabajo que nos pasaron
    await conn.commit(); // todo salió bien: guarda los cambios definitivamente
    return r;
  } catch (e) {
    await conn.rollback(); // algo falló: deshace los cambios
    throw e; // y vuelve a lanzar el error para que lo maneje quien llamó
  } finally {
    conn.release(); // devuelve la conexión al pool para que otra petición la use
  }
}
