// Conexión a MySQL (configurada en server/.env)
import mysql from "mysql2/promise";

export const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "cvu_academico",
  dateStrings: true, // DATE llega como "2024-05-31", no como objeto Date
  waitForConnections: true,
  connectionLimit: 10,
});

// Ejecuta fn(conn) dentro de una transacción
export async function enTransaccion(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const r = await fn(conn);
    await conn.commit();
    return r;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
