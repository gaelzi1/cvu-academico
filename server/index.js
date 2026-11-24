/* =====================================================================
   PUNTO DE ENTRADA DE LA API (el "servidor")
   ---------------------------------------------------------------------
   Este archivo es el primero que se ejecuta al correr `npm start` o
   `npm run dev` dentro de la carpeta server/.

   ¿Qué es una API?
     Es un programa que espera peticiones por la red (HTTP, el mismo
     protocolo que usa el navegador para abrir páginas) y responde con
     datos. Aquí los datos van en formato JSON, que es texto con la forma
     { "nombre": "Ana", "edad": 30 }.
     El sitio web (carpeta client/) le pide datos a esta API con
     direcciones que empiezan con /api, por ejemplo GET /api/investigadores.

   Tecnologías:
     - Node.js: permite ejecutar JavaScript fuera del navegador (en el servidor).
     - Express: librería de Node.js para crear APIs. Se le dice "cuando llegue
       una petición a tal dirección, ejecuta tal función".
     - dotenv: lee el archivo server/.env y copia sus valores a
       process.env (variables de entorno: configuración como contraseñas
       de la base de datos, que no se escriben dentro del código).

   Nota sobre `import ... from ...`:
     Es la forma de JavaScript moderno de traer código de otro archivo o
     librería. `import express from "express"` trae la librería Express;
     `import { manejarErrores } from "./http.js"` trae solo la función
     manejarErrores del archivo http.js de esta misma carpeta.
   ===================================================================== */

// dotenv va primero para que los demás módulos lean server/.env al cargarse.
import "dotenv/config";
import express from "express";
import { manejarErrores } from "./http.js";
import { rutasSesion } from "./auth.js";
import { DIR_FOTOS, PREFIJO_FOTOS } from "./fotos.js";
// Cada archivo de routes/ agrupa las direcciones (rutas) de un tema
import investigadores from "./routes/investigadores.js";
import perfil from "./routes/perfil.js";
import orcid from "./routes/orcid.js";
import catalogos from "./routes/catalogos.js";
import usuarios from "./routes/usuarios.js";
import registros from "./routes/registros.js";

// Crea la aplicación de Express: el objeto al que se le van agregando rutas y configuración
const app = express();

// Proxies de confianza: Express solo lee la IP real del cliente (X-Forwarded-For) si la petición
// viene de uno de ellos. Por defecto "loopback": el proxy de Vite en desarrollo o un nginx en el
// mismo servidor. Sin esto, todas las peticiones parecen venir de 127.0.0.1 y el límite de
// intentos de login bloquearía a todos a la vez. Configurable con TRUST_PROXY en server/.env.
// (Un "proxy" es un programa intermedio que recibe la petición del navegador y la reenvía aquí.)
// `??` significa: "si lo de la izquierda no existe, usa lo de la derecha".
const trustProxy = process.env.TRUST_PROXY ?? "loopback";
// /^\d+$/ es una expresión regular (un patrón de texto): "solo dígitos". Si TRUST_PROXY es un
// número se convierte a Number; si no, se deja como texto.
app.set("trust proxy", /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);

// app.use(...) agrega un "middleware": una función que se ejecuta en cada petición antes de
// llegar a la ruta. express.json() lee el cuerpo de la petición (texto JSON) y lo convierte
// en un objeto de JavaScript disponible como req.body.
app.use(express.json());

// Montaje de rutas: app.use("/prefijo", grupo) hace que todas las rutas del grupo cuelguen
// de ese prefijo. Ej.: la ruta "/:id" de investigadores.js queda como /api/investigadores/:id
// Fotos subidas de los investigadores (archivos de server/uploads/fotos, ver fotos.js).
// nosniff: el navegador no intenta adivinar el tipo de archivo.
app.use(PREFIJO_FOTOS, express.static(DIR_FOTOS, {
  maxAge: "30d", // cada subida tiene nombre nuevo, así que el navegador puede guardarlas en caché
  setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
}));
// Si la foto no existe se responde 404 aquí mismo (en vez de seguir a las demás rutas de /api)
app.use(PREFIJO_FOTOS, (_req, res) => res.status(404).json({ error: "Foto no encontrada" }));
app.use("/api", rutasSesion); // /login, /logout, /sesion, /cambiar-password
app.use("/api/investigadores", investigadores);
app.use("/api/perfil", perfil);
app.use("/api/orcid", orcid);
app.use("/api/catalogos", catalogos);
app.use("/api/usuarios", usuarios);
app.use("/api", registros); // /:tabla — al final, captura el resto de /api
// El orden importa: Express prueba las rutas de arriba hacia abajo y usa la primera que coincida.

// Manejador de errores: va al final para atrapar cualquier error de las rutas anteriores
app.use(manejarErrores);

// Puerto: número que identifica a este programa en la computadora (http://localhost:3001).
// `||` aquí significa "si PORT está vacío, usa 3001".
const port = Number(process.env.PORT || 3001);
// listen arranca el servidor; la función de flecha `() => ...` se ejecuta cuando ya está escuchando.
// Las comillas invertidas `...${variable}...` permiten meter variables dentro de un texto.
app.listen(port, () => console.log(`API CVU escuchando en http://localhost:${port}`));
