# CVU Académico

Aplicación web para registrar y publicar el **Currículum Vitae Único (CVU)** de los investigadores del
Centro de Investigación en Tecnología Educativa (CITE): proyectos, congresos, tesis dirigidas, docencia,
evaluaciones, divulgación, premios, etc. Además muestra las publicaciones de cada investigador
obtenidas automáticamente de su perfil de **ORCID**.

Tiene dos partes:

| Parte | Dirección | Quién la usa | Qué permite |
|---|---|---|---|
| **Sitio público** | `/` y `/perfil/:id` | Cualquier visitante | Ver el directorio de investigadores y el perfil completo de cada uno. Solo lectura. |
| **Administración** | `/admin` | Quien tenga la contraseña | Crear, editar y eliminar investigadores y todos sus registros. |

---

## Índice

1. [Conceptos básicos](#1-conceptos-básicos)
2. [Cómo está construida](#2-cómo-está-construida)
3. [Requisitos](#3-requisitos)
4. [Instalación paso a paso](#4-instalación-paso-a-paso)
5. [Variables de entorno](#5-variables-de-entorno-serverenv)
6. [Comandos disponibles](#6-comandos-disponibles)
7. [Estructura de carpetas](#7-estructura-de-carpetas)
8. [Recorrido de una acción, de principio a fin](#8-recorrido-de-una-acción-de-principio-a-fin)
9. [Base de datos](#9-base-de-datos)
10. [API: referencia de endpoints](#10-api-referencia-de-endpoints)
11. [Autenticación y seguridad](#11-autenticación-y-seguridad)
12. [Integración con ORCID](#12-integración-con-orcid)
13. [Guías prácticas](#13-guías-prácticas)
14. [Solución de problemas](#14-solución-de-problemas)
15. [Limitaciones y pendientes](#15-limitaciones-y-pendientes)

---

## 1. Conceptos básicos

Antes de leer el código conviene conocer estos términos, que aparecen en todo el proyecto:

| Término | Significado |
|---|---|
| **Investigador** | Persona dueña de un CVU. Todo lo demás le pertenece a un investigador. |
| **Sección** | Un tipo de actividad del CVU (p. ej. *Docencia*, *Tesis dirigidas*). Cada sección es una **tabla** en la base de datos. |
| **Registro** | Una fila de una sección (p. ej. "Asignatura: Programación I, en la UAQ"). |
| **Hoja / página** | Cada opción del menú lateral. Normalmente una hoja = una sección; en *Divulgación* hay una hoja por categoría, pero todas usan la misma tabla. |
| **Catálogo** | Tabla de valores reutilizables: instituciones, países y los tipos de divulgación. |
| **ORCID iD** | Identificador internacional de investigadores con formato `0000-0000-0000-0000`. Es obligatorio y se usa para traer sus publicaciones. |
| **SNII** | Sistema Nacional de Investigadoras e Investigadores. Cada investigador puede tener un nivel (Candidato/a, Nivel I, II, III, Emérito/a). |
| **SECIHTI** | Secretaría de Ciencia, Humanidades, Tecnología e Innovación (aparece en evaluaciones y premios). |
| **Obligatorias / opcionales** | El menú separa las secciones que todo CVU debe tener de las opcionales. En el perfil público las opcionales vacías se ocultan. |

---

## 2. Cómo está construida

```
   Navegador
       │
       ▼
┌──────────────────────────┐      peticiones /api/...       ┌──────────────────────────┐        ┌─────────┐
│  client/  (puerto 5173)  │ ─────────────────────────────▶ │  server/  (puerto 3001)  │ ─────▶ │  MySQL  │
│  React + Tailwind        │ ◀───────────── JSON ────────── │  Node.js + Express       │ ◀───── │         │
│  servido por Vite        │                                │  API REST                │        └─────────┘
└──────────────────────────┘                                └────────────┬─────────────┘
                                                                         │ consulta pública
                                                                         ▼
                                                                ┌──────────────────┐
                                                                │  pub.orcid.org   │
                                                                └──────────────────┘
```

- **Cliente (`client/`)**: la interfaz que ve el usuario. Está hecha con **React** (componentes en archivos
  `.jsx`) y **Tailwind CSS v4** (los estilos se escriben como clases, p. ej. `rounded-lg bg-white`).
  **Vite** es el servidor de desarrollo: compila al vuelo y recarga la página al guardar cambios.
- **Servidor (`server/`)**: una **API REST** con **Express**. Recibe peticiones HTTP, valida los datos,
  consulta MySQL con **mysql2** y responde en JSON. No genera HTML.
- **Base de datos**: **MySQL 8**. El esquema completo está en `database/cvu_academico.sql`.
- **ORCID**: el servidor consulta la API pública de ORCID para validar el iD y traer las publicaciones.

**¿Cómo se comunican?** En desarrollo, Vite reenvía todo lo que empiece con `/api` al puerto 3001
(ver `client/vite.config.js`). Así el navegador cree que cliente y API son el mismo sitio, lo que permite
usar la cookie de sesión sin configuración extra de CORS.

**¿Cómo decide qué pantalla mostrar?** No hay un router: `client/src/main.jsx` mira la URL una sola vez.
Si empieza con `/admin` monta la administración; en cualquier otro caso, el sitio público.

---

## 3. Requisitos

- **Node.js 18 o superior** (incluye `npm`). Verifique con `node -v`.
- **MySQL 8.0 o superior** en ejecución, con un usuario que pueda crear bases de datos.
- Conexión a internet para validar ORCID iDs y mostrar publicaciones (si no hay, la app funciona pero sin esa parte).

---

## 4. Instalación paso a paso

### 4.1 Crear la base de datos

Desde la carpeta del proyecto:

```bash
mysql -u root -p < database/cvu_academico.sql
```

Esto crea la base `cvu_academico`, todas las tablas y los catálogos iniciales (categorías y tipos de divulgación).

### 4.2 Configurar el servidor

Copie la plantilla de configuración:

```bash
# Linux / macOS / Git Bash
cp server/.env.example server/.env

# Windows (PowerShell)
Copy-Item server/.env.example server/.env
```

Abra `server/.env` y complete los valores (ver [sección 5](#5-variables-de-entorno-serverenv)).
Para `SESSION_SECRET` genere una clave aleatoria con:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> ⚠️ `server/.env` contiene contraseñas y **no se sube a git** (está en `.gitignore`).
> `server/.env.example` **sí se sube**: déjelo siempre con los valores vacíos.

### 4.3 Instalar dependencias

El proyecto tiene tres `package.json` (raíz, `server/` y `client/`). Instálelos todos con:

```bash
npm install          # dependencias de la raíz (concurrently)
npm run install:all  # dependencias de server/ y client/
```

### 4.4 Arrancar

```bash
npm run dev
```

Esto levanta la API (puerto 3001, etiqueta `api` en azul) y la interfaz (puerto 5173, etiqueta `web` en verde)
en la misma terminal. Si la API muestra un error y se detiene, revise la [sección 14](#14-solución-de-problemas).

### 4.5 Usar la aplicación

1. Abra **http://localhost:5173** → verá el directorio público (vacío la primera vez).
2. Presione **Iniciar sesión** en el banner → escriba la contraseña de `ADMIN_PASSWORD`.
3. Como no hay investigadores, la administración le pedirá crear el primero (el ORCID iD es obligatorio).
4. Elija una sección en el menú lateral y agregue registros con el formulario.
5. Presione **Ver perfil público** para ver cómo queda la página que verán los visitantes.

---

## 5. Variables de entorno (`server/.env`)

| Variable | Obligatoria | Valor por defecto | Para qué sirve |
|---|---|---|---|
| `DB_HOST` | No | `localhost` | Servidor de MySQL |
| `DB_PORT` | No | `3306` | Puerto de MySQL |
| `DB_USER` | No | `root` | Usuario de MySQL |
| `DB_PASSWORD` | No | *(vacío)* | Contraseña de MySQL |
| `DB_NAME` | No | `cvu_academico` | Nombre de la base de datos |
| `PORT` | No | `3001` | Puerto de la API. Si lo cambia, actualice también `client/vite.config.js` |
| `ADMIN_PASSWORD` | **Sí** | — | Contraseña para entrar a `/admin` |
| `SESSION_SECRET` | **Sí** | — | Clave para firmar la cookie de sesión. **Mínimo 32 caracteres**, aleatoria |
| `NODE_ENV` | No | — | Póngalo en `production` al publicar con HTTPS (marca la cookie como `Secure`) |

Si falta `ADMIN_PASSWORD` o `SESSION_SECRET` (o este tiene menos de 32 caracteres), **el servidor no arranca**
a propósito, para no quedar publicado sin protección.

---

## 6. Comandos disponibles

| Dónde | Comando | Qué hace |
|---|---|---|
| raíz | `npm run install:all` | Instala dependencias de `server/` y `client/` |
| raíz | `npm run dev` | Arranca API e interfaz a la vez |
| `server/` | `npm run dev` | Arranca solo la API y la reinicia al guardar cambios (`node --watch`) |
| `server/` | `npm start` | Arranca solo la API, sin reinicio automático |
| `client/` | `npm run dev` | Arranca solo la interfaz (Vite) |
| `client/` | `npm run build` | Genera la versión optimizada en `client/dist/` |
| `client/` | `npm run preview` | Sirve `client/dist/` para probar la versión compilada |

Desde la raíz también puede usar `npm --prefix server run dev` o `npm --prefix client run dev`.

---

## 7. Estructura de carpetas

```
cvu-academico/
├── database/
│   └── cvu_academico.sql        Esquema completo de MySQL y catálogos iniciales
├── server/                      API (Node.js + Express)
│   ├── index.js                 Punto de entrada: crea la app, monta las rutas y arranca
│   ├── db.js                    Conexión a MySQL (pool) y función enTransaccion()
│   ├── http.js                  HttpError, validación de ids y URLs, manejador final de errores
│   ├── auth.js                  Login/logout, cookie de sesión y middleware requiereAdmin
│   ├── consultas.js             SQL compartido entre rutas
│   ├── tables.js                Lista blanca de tablas y columnas que la API puede tocar
│   ├── orcid.js                 Validación del ORCID iD y resumen del registro de ORCID
│   ├── routes/
│   │   ├── investigadores.js    /api/investigadores  (CRUD de investigadores)
│   │   ├── perfil.js            /api/perfil/:id      (investigador + todas sus secciones)
│   │   ├── orcid.js             /api/orcid/:id       (publicaciones desde ORCID, con caché)
│   │   ├── catalogos.js         /api/catalogos/...   (categorías y tipos de divulgación)
│   │   └── registros.js         /api/:tabla          (CRUD genérico de cualquier sección)
│   ├── .env.example             Plantilla de configuración (sin valores reales)
│   └── .env                     Configuración real (no se sube a git)
├── client/                      Interfaz (Vite + React + Tailwind)
│   ├── index.html               Página base; React se monta en <div id="root">
│   ├── vite.config.js           Plugins y proxy /api → localhost:3001
│   ├── public/logos/cite.png    Logo del CITE
│   └── src/
│       ├── main.jsx             Elige qué app montar según la URL
│       ├── index.css            Importa Tailwind y define la paleta de colores
│       ├── admin/               Todo lo de /admin
│       │   ├── AdminApp.jsx         Verifica la sesión: muestra Login o Administracion
│       │   ├── Login.jsx            Formulario de contraseña
│       │   ├── Administracion.jsx   Panel principal: estado, carga de datos y acciones
│       │   ├── FichaInvestigador.jsx  Tarjeta con datos del investigador y sus botones
│       │   ├── FormInvestigador.jsx   Alta/edición de investigador
│       │   ├── Formulario.jsx         Alta/edición de un registro de cualquier sección
│       │   └── TablaRegistros.jsx     Tabla con los registros de la sección elegida
│       ├── publico/             Todo lo del sitio público
│       │   ├── PublicoApp.jsx       Elige Directorio o PerfilInvestigador según la URL
│       │   ├── Directorio.jsx       Lista de investigadores con buscador
│       │   ├── PerfilInvestigador.jsx  Perfil completo con menú de secciones
│       │   ├── Registros.jsx        Lista de registros de una sección (solo lectura)
│       │   ├── OrcidPanel.jsx       Publicaciones traídas de ORCID
│       │   └── estilos.js           Tipografía serif de títulos
│       ├── components/          Piezas usadas por ambas partes
│       │   ├── Banner.jsx           Encabezado con logo, menú institucional y botón de sesión
│       │   ├── MenuLateral.jsx      Menú de secciones (con grupos desplegables)
│       │   ├── Icono.jsx            Iconos SVG por nombre: <Icono n="editar" />
│       │   ├── Aviso.jsx            Mensaje temporal "Registro agregado", etc.
│       │   ├── Etiqueta.jsx         Etiqueta de campo con marca "(opcional)"
│       │   └── ui.js                Clases compartidas: botones, campos, tarjetas
│       ├── data/                Configuración (no es código de pantalla)
│       │   ├── secciones.js         Campos del formulario de cada sección
│       │   ├── menu.js              Orden y agrupación del menú lateral
│       │   └── paises.js            Lista de países para los selectores
│       └── lib/                 Utilidades sin interfaz
│           ├── api.js               Todas las llamadas a la API en un solo lugar
│           ├── orcid.js             Validación del ORCID iD (igual que en el servidor)
│           └── url.js               urlSegura(): solo acepta http(s)
└── package.json                 Scripts para instalar y arrancar todo junto
```

### Qué archivo tocar según lo que quiera cambiar

| Quiero… | Archivo |
|---|---|
| Cambiar los campos de un formulario de sección | `client/src/data/secciones.js` (y la tabla en el SQL + `server/tables.js` si es una columna nueva) |
| Cambiar el orden o los nombres del menú lateral | `client/src/data/menu.js` |
| Cambiar los enlaces del banner | `client/src/components/Banner.jsx` (lista `MENU` al inicio) |
| Cambiar colores de la marca | `client/src/index.css` |
| Cambiar el estilo de botones o campos en toda la app | `client/src/components/ui.js` |
| Cambiar cómo se ve el perfil público | `client/src/publico/PerfilInvestigador.jsx` |
| Cambiar validaciones de investigador | `server/routes/investigadores.js` |
| Cambiar la duración de la sesión o el límite de intentos | `server/auth.js` (`DURACION`, `VENTANA`) |

---

## 8. Recorrido de una acción, de principio a fin

Ejemplo: el administrador agrega un registro de **Docencia** ("Programación I" en la "UAQ").

1. **Formulario** — `admin/Formulario.jsx` dibuja los campos que dice `data/secciones.js` para `docencia`
   (programa educativo, asignatura, institución). Al presionar *Agregar registro* valida que los obligatorios
   estén llenos y llama a `onSave(valores)`.
2. **Panel** — `admin/Administracion.jsx` recibe esos valores en `guardarRegistro` y llama a
   `api.crear("docencia", idInvestigador, valores)`.
3. **Cliente HTTP** — `lib/api.js` envía `POST /api/docencia` con el cuerpo
   `{ "investigador": 1, "valores": { "programa_educativo": "...", "asignatura": "Programación I", "id_institucion": "UAQ" } }`.
   El navegador adjunta automáticamente la cookie de sesión.
4. **Proxy** — Vite reenvía la petición a `http://localhost:3001/api/docencia`.
5. **Ruteo** — `server/index.js` la pasa al router de `routes/registros.js`, que tiene `POST /:tabla`.
6. **Seguridad** — el middleware `requiereAdmin` (`auth.js`) verifica la firma de la cookie. Sin sesión válida
   responde `401` y el proceso termina aquí.
7. **Lista blanca** — `getDef` busca `docencia` en `tables.js`. Si la tabla no está declarada responde `404`;
   así nadie puede escribir en tablas arbitrarias.
8. **Limpieza** — `valoresFila` (`consultas.js`) toma solo las columnas declaradas, quita espacios, convierte
   vacíos en `NULL`, valida URLs y transforma el nombre `"UAQ"` en su `id_institucion` (creándola si no existe).
9. **Guardado** — todo ocurre dentro de `enTransaccion` (`db.js`): si algo falla, se deshace por completo.
10. **Respuesta** — `201 Created` con `{ "id": 42 }`.
11. **Actualización de pantalla** — el panel recarga los datos con `GET /api/perfil/1`, la tabla muestra el nuevo
    registro, el contador del menú sube y aparece el aviso *"Registro agregado"*.

Si algo falla en cualquier paso, el servidor responde `{ "error": "mensaje legible" }` y el formulario lo muestra en rojo.

---

## 9. Base de datos

El esquema está en `database/cvu_academico.sql`. Tiene tres grupos de tablas:

**Tablas base**

| Tabla | Contenido |
|---|---|
| `investigador` | Datos personales: nombre, apellidos, correo (único), ORCID (único), teléfono, SNII, semblanza, foto, institución |
| `institucion` | Catálogo de instituciones (nombre único) |
| `pais` | Catálogo de países (nombre único) |

**Secciones del CVU** — cada una tiene `id_investigador` y se borra sola si se borra el investigador (`ON DELETE CASCADE`):

| Tabla | Sección |
|---|---|
| `proyecto_investigacion` | Proyectos de investigación |
| `participacion_congreso` | Participación en congresos |
| `tesis_dirigida` | Tesis dirigidas |
| `docencia` | Docencia |
| `participacion_red` | Participación en redes |
| `programa_educativo_diseno` | Diseño/actualización de programas educativos |
| `coordinacion` | Coordinaciones |
| `evaluacion_jurado` | Evaluación: participación en jurado |
| `evaluacion_secihti` | Evaluación: programas/proyectos SECIHTI |
| `dictaminacion_publicacion` | Evaluación: dictaminación de publicaciones |
| `dictaminacion_especializada` | Evaluación: dictaminación especializada |
| `distincion_premio` | Distinciones y premios |
| `divulgacion` | Divulgación (todas las categorías) |

**Catálogo de divulgación**

| Tabla | Contenido |
|---|---|
| `cat_categoria_divulgacion` | Las 4 categorías: Medios escritos; Audiovisuales, radiofónicos y digitales; Museografía…; Eventos de comunicación |
| `cat_tipo_divulgacion` | Tipos dentro de cada categoría (p. ej. *Podcast*, *Blog*). `divulgacion.id_tipo` apunta aquí |

### Cómo se manejan los catálogos

- En los formularios, **institución y país se eligen o escriben como texto**. El servidor busca ese nombre
  en el catálogo; si no existe lo crea, y guarda el `id`. Al leer, hace `JOIN` y devuelve otra vez el nombre.
  Así la interfaz nunca trabaja con ids de catálogo.
- Los **tipos de divulgación no se crean solos**: deben existir en `cat_tipo_divulgacion`. La interfaz los
  obtiene de `GET /api/catalogos/divulgacion`.
- En el menú, *Divulgación* tiene una página por categoría, pero todas leen la tabla `divulgacion`: la función
  `filasDe` (`data/menu.js`) filtra por el campo `_cat` que devuelve la API.

---

## 10. API: referencia de endpoints

Todas las rutas empiezan con `/api` y responden JSON. Las marcadas con 🔒 requieren sesión de administrador.

### Sesión

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| `POST` | `/api/login` | `{ "password": "..." }` | `204` y cookie `cvu_sesion`. `401` si es incorrecta, `429` si se bloqueó |
| `POST` | `/api/logout` | — | `204` y borra la cookie |
| `GET` | `/api/sesion` | — | `{ "admin": true \| false }` |

### Investigadores

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| `GET` | `/api/investigadores` | — | Lista de investigadores con `nombre_completo` e `institucion` (nombre) |
| `POST` 🔒 | `/api/investigadores` | Datos del investigador (ver abajo) | `201 { "id": n }` |
| `PUT` 🔒 | `/api/investigadores/:id` | Datos del investigador | `204`, o `404` si no existe |
| `DELETE` 🔒 | `/api/investigadores/:id` | — | `204`. **Borra también todos sus registros** |

Datos del investigador: `nombre`, `apellido_paterno`, `correo` y `orcid` son obligatorios; `apellido_materno`,
`telefono`, `institucion` (texto), `foto_url` (http/https), `snii` y `breve_semblanza` son opcionales.

### Consulta pública

| Método | Ruta | Respuesta |
|---|---|---|
| `GET` | `/api/perfil/:id` | `{ "investigador": {...}, "secciones": { "docencia": [...], ... } }` — todo el CVU en una sola llamada |
| `GET` | `/api/orcid/:orcid` | Resumen de ORCID: nombre, biografía, empleos, educación y `obras` (publicaciones) |
| `GET` | `/api/catalogos/divulgacion` | `{ "Medios escritos": ["Blog", ...], ... }` |

### Registros de secciones (genérico)

`:tabla` es cualquier nombre declarado en `server/tables.js` (p. ej. `docencia`).

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| `GET` | `/api/:tabla?investigador=1` | — | Registros de esa sección |
| `POST` 🔒 | `/api/:tabla` | `{ "investigador": 1, "valores": { columna: valor } }` | `201 { "id": n }` |
| `PUT` 🔒 | `/api/:tabla/:id` | `{ "investigador": 1, "valores": { ... } }` | `204`, o `404` si no existe |
| `DELETE` 🔒 | `/api/:tabla/:id?investigador=1` | — | `204`, o `404` si no existe |

El `id_investigador` se exige también al editar y borrar: un registro solo se modifica si pertenece a ese investigador.

### Errores

Todos los errores tienen la forma `{ "error": "mensaje para mostrar al usuario" }`:

| Código | Cuándo |
|---|---|
| `400` | Datos inválidos: falta un campo, id no numérico, URL no http(s), ORCID inválido, duplicado (correo u ORCID ya registrado) |
| `401` | No hay sesión o expiró, o contraseña incorrecta |
| `404` | Tabla, investigador o registro inexistente |
| `429` | Demasiados intentos de login |
| `502` | ORCID no respondió |
| `500` | Error inesperado (se registra en la consola del servidor) |

---

## 11. Autenticación y seguridad

- **Quién puede hacer qué**: leer (`GET`) es público; crear, editar y eliminar requieren sesión.
  Hay **una sola contraseña de administrador** compartida (`ADMIN_PASSWORD`); no hay usuarios individuales.
- **Cómo funciona la sesión**: al entrar, el servidor crea una cookie `cvu_sesion` con la fecha de expiración
  y una firma HMAC-SHA256 hecha con `SESSION_SECRET`. En cada petición protegida vuelve a calcular la firma;
  si alguien altera la cookie, la firma no coincide y se rechaza. Dura **8 horas**.
- **Cookie protegida**: `HttpOnly` (JavaScript no puede leerla), `SameSite=Strict` (otros sitios no pueden
  usarla) y `Secure` en producción (solo viaja por HTTPS).
- **Fuerza bruta**: tras **5 contraseñas incorrectas desde la misma IP**, el login se bloquea **15 minutos**
  (incluso con la contraseña correcta). El contador vive en memoria y se reinicia al reiniciar el servidor.
- **Inyección SQL**: los valores siempre van como parámetros (`?`). Los nombres de tabla y columna solo pueden
  venir de la lista blanca `tables.js`.
- **XSS por URLs**: `foto_url` y `evidencia_url` solo aceptan `http://` o `https://`, tanto al guardar (servidor)
  como al mostrar (cliente, `lib/url.js`). Así se evita guardar enlaces `javascript:...`.
- **Sesión expirada en pantalla**: si una petición devuelve `401`, `lib/api.js` avisa a `AdminApp.jsx` y este
  vuelve a mostrar el login.

---

## 12. Integración con ORCID

- **Validación**: el ORCID iD se valida en el cliente y en el servidor con su dígito verificador
  (norma ISO 7064 MOD 11-2). Se puede pegar el iD o la URL completa (`https://orcid.org/0000-...`).
- **Existencia**: al guardar un investigador, el servidor consulta ORCID. Si responde que el iD no existe,
  rechaza el guardado; si ORCID no responde (sin internet), **permite guardar** igualmente.
- **Publicaciones**: en el perfil público, la página *Producción académica* llama a `GET /api/orcid/:id`.
  El servidor descarga el registro público y lo resume (`server/orcid.js`): título, tipo, año, revista y DOI.
  Las respuestas se guardan en **caché una hora** en memoria para no consultar ORCID en cada visita.
- Solo se ve lo que el investigador tenga **público** en su perfil de ORCID.

---

## 13. Guías prácticas

### Agregar una sección nueva al CVU

Ejemplo: una sección **"Estancias de investigación"**.

1. **Base de datos** — cree la tabla (en su MySQL y en `database/cvu_academico.sql` para futuras instalaciones):
   ```sql
   CREATE TABLE estancia (
     id_estancia     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
     id_investigador INT UNSIGNED NOT NULL,
     institucion_destino VARCHAR(200) NOT NULL,
     anio            YEAR NOT NULL,
     descripcion     TEXT NULL,
     CONSTRAINT fk_est_inv FOREIGN KEY (id_investigador)
       REFERENCES investigador(id_investigador) ON DELETE CASCADE
   ) ENGINE=InnoDB;
   ```
2. **Servidor** — declárela en `server/tables.js` para que la API pueda usarla:
   ```js
   estancia: { pk: "id_estancia", cols: ["institucion_destino", "anio", "descripcion"] },
   ```
3. **Formulario** — agregue sus campos en `client/src/data/secciones.js`.
   Cada campo es `[columna, etiqueta, tipo, opciones, opcional]`:
   ```js
   { k: "estancia", t: "Estancias de investigación", f: [
     ["institucion_destino", "Institución de destino", "text"],
     ["anio", "Año", "year"],
     ["descripcion", "Descripción", "area", null, true],
   ]},
   ```
   Tipos disponibles: `text`, `area` (texto largo), `year`, `date`, `sel` (lista; las opciones van en el 4.º lugar),
   `inst` (institución), `pais`, y `cat`/`tipo` (solo para divulgación).
4. **Menú** — agréguela en `client/src/data/menu.js`, en `obligatorios` u `opcionales`:
   ```js
   { id: "estancias", t: "Estancias de investigación", tabla: "estancia" },
   ```
5. **Perfil público** — indique qué campo es el título de cada registro en `TITULO`
   (`client/src/publico/Registros.jsx`):
   ```js
   estancia: "institucion_destino",
   ```
6. Reinicie la API. La sección ya aparece en la administración y en el perfil público, con alta, edición y baja.

### Agregar tipos a una categoría de divulgación

```sql
-- Vea el id de cada categoría
SELECT * FROM cat_categoria_divulgacion;
-- Agregue el tipo
INSERT INTO cat_tipo_divulgacion (id_categoria, nombre) VALUES (4, 'Feria de ciencias');
```
Recargue la página de administración para que aparezca en el formulario.

### Cambiar los colores

Edite la paleta en `client/src/index.css`:

| Variable | Uso | Clase de Tailwind |
|---|---|---|
| `--color-brand` | Turquesa institucional (banner, acentos) | `bg-brand`, `text-brand` |
| `--color-brand-strong` | Turquesa oscuro para botones con texto blanco | `bg-brand-strong` |
| `--color-brand-strong-hover` | Hover de esos botones | `hover:bg-brand-strong-hover` |
| `--color-marco` | Bordes del sitio público | `border-marco` |

Para que el texto blanco sea legible, los colores de fondo de botones deben tener un contraste de al menos 4.5:1.

---

## 14. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| La API se detiene con *"Configure ADMIN_PASSWORD y SESSION_SECRET (32+ caracteres)"* | Falta una de las dos variables o `SESSION_SECRET` es muy corta | Complete `server/.env` (sección 4.2) |
| La página dice *"No se pudo conectar con la API"* | La API no está corriendo o no puede conectarse a MySQL | Revise la terminal: debe decir *"API CVU escuchando en http://localhost:3001"* |
| Error `ER_ACCESS_DENIED_ERROR` en la terminal | Usuario o contraseña de MySQL incorrectos | Corrija `DB_USER` / `DB_PASSWORD` en `server/.env` |
| Error `ER_BAD_DB_ERROR` | La base de datos no existe | Ejecute el paso 4.1 |
| Error `Unknown column ...` | Su base de datos es de una versión anterior del esquema | Compare su tabla con `database/cvu_academico.sql` y agregue las columnas que falten |
| `EADDRINUSE` | El puerto 3001 o 5173 ya está en uso (otra instancia abierta) | Cierre la otra terminal o cambie `PORT` |
| *"Demasiados intentos. Espere 15 minutos."* | 5 contraseñas incorrectas seguidas | Espere, o reinicie la API (el contador está en memoria) |
| *"Ese ORCID iD no existe en orcid.org"* | El iD tiene formato válido pero no está registrado | Verifique el iD en https://orcid.org |
| La sección *Eventos de comunicación* no deja guardar | No tiene tipos en el catálogo | Vea "Agregar tipos a una categoría de divulgación" |
| Cambié el `.env` y no se nota | La API solo lee `.env` al arrancar | Reinicie `npm run dev` |

---

## 15. Limitaciones y pendientes

- **Eventos de comunicación** no tiene tipos cargados: la lista original del documento repetía la de
  *Audiovisuales*. Hay que confirmar los tipos correctos y cargarlos (ver guía en la sección 13).
- **Tipos de divulgación con el mismo nombre en dos categorías**: el servidor busca el tipo solo por nombre y
  toma el primero, así que podría asignar la categoría equivocada. Hoy no ocurre porque los nombres no se repiten.
- **Una sola contraseña de administrador**: no hay usuarios individuales ni registro de quién hizo cada cambio.
  Si cada investigador debe editar solo su propio CVU, hace falta un sistema de usuarios.
- **Instituciones escritas a mano**: "UNAM" y "Unam" se guardan como instituciones distintas.
- **Publicación en producción**: la API no sirve los archivos de `client/dist/`. Para publicar hace falta un
  servidor web (p. ej. Nginx) que sirva `client/dist/`, reenvíe `/api` a la API y devuelva `index.html` en
  cualquier otra ruta (para que funcionen `/admin` y `/perfil/:id`).
- **Sin pruebas automatizadas** ni linter configurado.
   