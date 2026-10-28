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
import registros from "./routes/registros.js";

const app = express();
app.use(express.json());

app.use("/api", rutasSesion); // /login, /logout, /sesion
app.use("/api/investigadores", investigadores);
app.use("/api/perfil", perfil);
app.use("/api/orcid", orcid);
app.use("/api/catalogos", catalogos);
app.use("/api", registros); // /:tabla — al final, captura el resto de /api

app.use(manejarErrores);

const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`API CVU escuchando en http://localhost:${port}`));
