// Punto de entrada de la API: configuración, montaje de rutas y arranque.
// dotenv va primero para que los demás módulos lean server/.env al cargarse.
import "dotenv/config";
import express from "express";
import { manejarErrores } from "./http.js";
import { rutasSesion } from "./auth.js";
import investigadores from "./routes/investigadores.js";
import perfil from "./routes/perfil.js";
import orcid from "./routes/orcid.js";
import catalogos from "./routes/catalogos.js";
import usuarios from "./routes/usuarios.js";
import registros from "./routes/registros.js";

const app = express();

// Proxies de confianza: Express solo lee la IP real del cliente (X-Forwarded-For) si la petición
// viene de uno de ellos. Por defecto "loopback": el proxy de Vite en desarrollo o un nginx en el
// mismo servidor. Sin esto, todas las peticiones parecen venir de 127.0.0.1 y el límite de
// intentos de login bloquearía a todos a la vez. Configurable con TRUST_PROXY en server/.env.
const trustProxy = process.env.TRUST_PROXY ?? "loopback";
app.set("trust proxy", /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);

app.use(express.json());

app.use("/api", rutasSesion); // /login, /logout, /sesion, /cambiar-password
app.use("/api/investigadores", investigadores);
app.use("/api/perfil", perfil);
app.use("/api/orcid", orcid);
app.use("/api/catalogos", catalogos);
app.use("/api/usuarios", usuarios);
app.use("/api", registros); // /:tabla — al final, captura el resto de /api

app.use(manejarErrores);

const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`API CVU escuchando en http://localhost:${port}`));
