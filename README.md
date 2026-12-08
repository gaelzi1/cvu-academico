# CVU Académico

Aplicación web para registrar y publicar el **Currículum Vitae Único (CVU)** de los investigadores del
Centro de Investigación en Tecnología Educativa (CITE): proyectos, congresos, tesis dirigidas, docencia,
evaluaciones, divulgación, premios, etc. Además muestra las publicaciones de cada investigador
obtenidas automáticamente de su perfil de **ORCID**.

Tiene dos partes:

| Parte | Dirección | Quién la usa | Qué permite |
|---|---|---|---|
| **Sitio público** | `/`, `/perfil/:id` y `/perfil/:id/:seccion` | Cualquier visitante | Ver el directorio de investigadores y el perfil completo de cada uno. Solo lectura. |
| **Administración** | `/admin/investigadores/:id/:seccion`, `/admin/cuentas`, `/admin/contrasena` | Personas con cuenta (correo y contraseña) | **Admin**: crear, editar y eliminar investigadores, sus registros y las cuentas. **Investigador**: editar solo su propio CVU. |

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

> **¿Ya tenía la base creada con una versión anterior?** Agregue la tabla de cuentas con:
> `mysql -u root -p cvu_academico < database/migraciones/001_usuarios.sql`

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

### 4.4 Crear el primer administrador

Las cuentas viven en la tabla `usuario`. El primer admin se crea desde la terminal:

```bash
npm --prefix server run crear-admin -- su.correo@uaq.mx
```

El comando muestra una **contraseña temporal**; al entrar a `/admin` se le pedirá cambiarla. También sirve para
recuperar el acceso si un admin olvida su contraseña (la restablece). Puede pasar la contraseña como segundo
argumento en lugar de generarla, pero quedará en el historial de la terminal.

### 4.5 Arrancar

```bash
npm run dev
```

Esto levanta la API (puerto 3001, etiqueta `api` en azul) y la interfaz (puerto 5173, etiqueta `web` en verde)
en la misma terminal. Si la API muestra un error y se detiene, revise la [sección 14](#14-solución-de-problemas).

### 4.6 Usar la aplicación

1. Abra **http://localhost:5173** → verá el directorio público (vacío la primera vez).
2. Abra **http://localhost:5173/admin** (el sitio público no tiene botón de inicio de sesión: a los investigadores
   se les comparte esta dirección) → escriba el correo y la contraseña temporal del paso 4.4, y elija una contraseña propia.
3. Como no hay investigadores, la administración le pedirá crear el primero (el ORCID iD es obligatorio).
4. Elija una sección en el menú lateral y agregue registros con el formulario.
5. Presione **Ver perfil público** para ver cómo queda la página que verán los visitantes.
6. Para que un investigador edite su propio CVU: **Cuentas → Nueva cuenta**, perfil *Investigador*, elija al
   investigador y entréguele la contraseña temporal que aparece (solo se muestra una vez).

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
| `SESSION_SECRET` | **Sí** | — | Clave para firmar la cookie de sesión. **Mínimo 32 caracteres**, aleatoria |
| `NODE_ENV` | No | — | Póngalo en `production` al publicar con HTTPS (marca la cookie como `Secure`) |
| `TRUST_PROXY` | No | `loopback` | Proxies de confianza para conocer la IP real del cliente (la usa el límite de intentos de login). `loopback` sirve para el proxy de Vite o un Nginx en el mismo equipo; si el proxy está en otro equipo, ponga su IP/subred o el número de saltos (p. ej. `1`) |

Si falta `SESSION_SECRET` (o tiene menos de 32 caracteres), **el servidor no arranca**
a propósito, para no quedar publicado sin protección.

---

## 6. Comandos disponibles

| Dónde | Comando | Qué hace |
|---|---|---|
| raíz | `npm run install:all` | Instala dependencias de `server/` y `client/` |
| raíz | `npm run dev` | Arranca API e interfaz a la vez |
| `server/` | `npm run dev` | Arranca solo la API y la reinicia al guardar cambios (`node --watch`) |
| `server/` | `npm start` | Arranca solo la API, sin reinicio automático |
| `server/` | `npm run crear-admin -- correo` | Crea un administrador (o restablece su contraseña) con contraseña temporal |
| `client/` | `npm run dev` | Arranca solo la interfaz (Vite) |
| `client/` | `npm run build` | Genera la versión optimizada en `client/dist/` |
| `client/` | `npm run preview` | Sirve `client/dist/` para probar la versión compilada |

Desde la raíz también puede usar `npm --prefix server run dev` o `npm --prefix client run dev`.

---

## 7. Estructura de carpetas

```
cvu-academico/
├── database/
│   ├── cvu_academico.sql        Esquema completo de MySQL y catálogos iniciales
│   └── migraciones/             Cambios para bases creadas con versiones anteriores
├── server/                      API (Node.js + Express)
│   ├── index.js                 Punto de entrada: crea la app, monta las rutas y arranca
│   ├── db.js                    Conexión a MySQL (pool) y función enTransaccion()
│   ├── http.js                  HttpError, validación de ids y URLs, manejador final de errores
│   ├── auth.js                  Login, contraseñas (scrypt), cookie de sesión y permisos por perfil
│   ├── crear-admin.js           Script: crea o restablece un administrador desde la terminal
│   ├── consultas.js             SQL compartido entre rutas
│   ├── tables.js                Lista blanca de tablas y columnas que la API puede tocar
│   ├── orcid.js                 Validación del ORCID iD y resumen del registro de ORCID
│   ├── routes/
│   │   ├── investigadores.js    /api/investigadores  (CRUD de investigadores)
│   │   ├── perfil.js            /api/perfil/:id      (investigador + todas sus secciones)
│   │   ├── orcid.js             /api/orcid/:id       (publicaciones desde ORCID, con caché)
│   │   ├── catalogos.js         /api/catalogos/...   (categorías y tipos de divulgación)
│   │   ├── usuarios.js          /api/usuarios        (cuentas de acceso, solo admin)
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
│       │   ├── Login.jsx            Formulario de correo y contraseña
│       │   ├── CambiarPassword.jsx  Cambio de contraseña (obligatorio con contraseña temporal)
│       │   ├── Usuarios.jsx         Gestión de cuentas (solo admin)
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
│       │   └── OrcidPanel.jsx       Publicaciones traídas de ORCID
│       ├── components/          Piezas usadas por ambas partes
│       │   ├── Banner.jsx           Encabezado: logo (enlace al directorio) y franja turquesa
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
| Cambiar el encabezado (logo y franja turquesa) | `client/src/components/Banner.jsx` |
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
6. **Seguridad** — el middleware `requiereSesion` (`auth.js`) verifica la firma de la cookie y carga al usuario.
   Sin sesión válida responde `401`. Después `verificarPermiso` comprueba que el usuario sea admin o el dueño de
   ese CVU; si no, responde `403`.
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

Todas las rutas empiezan con `/api` y responden JSON. Las marcadas con 🔒 requieren sesión (admin, o el investigador
dueño de ese CVU); las marcadas con 👑 solo un administrador.

### Sesión

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| `POST` | `/api/login` | `{ "correo": "...", "password": "..." }` | `{ "usuario": {...} }` y cookie `cvu_sesion`. `401` si es incorrecta, `429` si se bloqueó |
| `POST` | `/api/logout` | — | `204` y borra la cookie |
| `GET` | `/api/sesion` | — | `{ "usuario": { id, correo, rol, id_investigador, debe_cambiar } }` o `{ "usuario": null }` |
| `POST` | `/api/cambiar-password` | `{ "actual": "...", "nueva": "..." }` | `{ "usuario": {...} }`. Cierra las demás sesiones de esa cuenta |

### Investigadores

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| `GET` | `/api/investigadores` | — | Lista de investigadores con `nombre_completo` e `institucion` (nombre) |
| `POST` 👑 | `/api/investigadores` | Datos del investigador (ver abajo); con `crear_cuenta: true` crea también su cuenta | `201 { "id": n, "cuenta": null | { "correo", "password" } }` |
| `PUT` 🔒 | `/api/investigadores/:id` | Datos del investigador | `204`, o `404` si no existe |
| `DELETE` 👑 | `/api/investigadores/:id` | — | `204`. **Borra también todos sus registros** y su foto |
| `PUT` 🔒 | `/api/investigadores/:id/foto` | La imagen (JPG, PNG o WebP, máx. 2 MB) con su `Content-Type` | `200 { "foto_url": "/api/fotos/…" }` |
| `DELETE` 🔒 | `/api/investigadores/:id/foto` | — | `204` |
| `GET` | `/api/fotos/:archivo` | — | La imagen subida |

Datos del investigador: `nombre`, `apellido_paterno`, `correo`, `orcid` e `institucion` (texto) son obligatorios; `apellido_materno`,
`telefono`, `snii` y `breve_semblanza` son opcionales. La foto se sube aparte
(`PUT /api/investigadores/:id/foto`): el navegador la reduce a 600 px en JPEG (sin datos EXIF) y el servidor
la guarda en `server/uploads/fotos/` (no se sube a git: **respalde esa carpeta junto con la base de datos**).

### Cuentas (solo admin)

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| `GET` 👑 | `/api/usuarios` | — | Lista de cuentas (sin contraseñas) |
| `POST` 👑 | `/api/usuarios` | `{ correo, rol, id_investigador }` | `201 { "id": n, "password": "temporal" }` |
| `PUT` 👑 | `/api/usuarios/:id` | `{ correo, rol, id_investigador, activo }` | `204` |
| `POST` 👑 | `/api/usuarios/:id/restablecer` | — | `{ "password": "temporal" }` |
| `DELETE` 👑 | `/api/usuarios/:id` | — | `204`. No borra el CVU del investigador |

`rol` es `admin` o `investigador`; este último exige `id_investigador` (una cuenta por investigador).
Un admin no puede degradarse, desactivarse ni borrarse a sí mismo, y siempre debe quedar un admin activo.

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
| `401` | No hay sesión o expiró, o correo/contraseña incorrectos |
| `403` | Hay sesión pero sin permiso: investigador modificando otro CVU, ruta solo para admin, o contraseña temporal sin cambiar |
| `404` | Tabla, investigador o registro inexistente |
| `429` | Demasiados intentos de login |
| `502` | ORCID no respondió |
| `500` | Error inesperado (se registra en la consola del servidor) |

---

## 11. Autenticación y seguridad

- **Quién puede hacer qué**: leer (`GET`) es público; crear, editar y eliminar requieren sesión. Cada persona
  entra con su **correo y contraseña** (tabla `usuario`) y tiene un perfil:
  - **admin**: todo, incluidas las cuentas.
  - **investigador**: solo edita su propio CVU (datos y registros); no crea ni borra investigadores.

  El servidor lo verifica en cada petición (`requiereSesion`, `requiereAdmin`, `verificarPermiso`); ocultar
  botones en la interfaz es solo comodidad.
- **Contraseñas**: se guardan con **scrypt** y sal aleatoria, nunca en texto plano. Las cuentas nuevas reciben una
  contraseña temporal y no pueden hacer cambios (`403`) hasta elegir una propia (mínimo 8 caracteres).
- **Cómo funciona la sesión**: al entrar, el servidor crea una cookie `cvu_sesion` con el id de la cuenta, su
  versión de sesión, la fecha de expiración y una firma HMAC-SHA256 hecha con `SESSION_SECRET`. En cada petición
  vuelve a calcular la firma y carga la cuenta de la BD; si alguien altera la cookie, la firma no coincide y se
  rechaza. Dura **8 horas**. Cambiar o restablecer la contraseña sube la versión y **cierra las otras sesiones**;
  desactivar la cuenta corta su acceso de inmediato.
- **Cookie protegida**: `HttpOnly` (JavaScript no puede leerla), `SameSite=Strict` (otros sitios no pueden
  usarla) y `Secure` en producción (solo viaja por HTTPS).
- **Fuerza bruta**: el mensaje de error es el mismo si el correo no existe o la contraseña es incorrecta (no revela
  qué correos tienen cuenta). Tras **5 intentos fallidos desde la misma IP**, el login se bloquea **15 minutos**
  (incluso con la contraseña correcta). El contador vive en memoria y se reinicia al reiniciar el servidor.
- **Inyección SQL**: los valores siempre van como parámetros (`?`). Los nombres de tabla y columna solo pueden
  venir de la lista blanca `tables.js`.
- **Fotos subidas**: el servidor reconoce el formato por los primeros bytes del archivo (no por la extensión ni
  por lo que diga el navegador) y solo acepta JPG, PNG y WebP; se sirven con `X-Content-Type-Options: nosniff`.
- **XSS por URLs**: `evidencia_url` solo acepta `http://` o `https://`, tanto al guardar (servidor)
  como al mostrar (cliente, `lib/url.js`). Así se evita guardar enlaces `javascript:...`.
- **Sesión expirada en pantalla**: si una petición devuelve `401`, `lib/api.js` avisa a `AdminApp.jsx` y este
  vuelve a mostrar el login.

---

## 12. Integración con ORCID

- **Validación**: el ORCID iD se valida en el cliente y en el servidor con su dígito verificador
  (norma ISO 7064 MOD 11-2). Se puede pegar el iD o la URL completa (`https://orcid.org/0000-...`).
- **Existencia**: al guardar un investigador, el servidor consulta ORCID. Si responde que el iD no existe,
  rechaza el guardado; si ORCID no responde (sin internet), **permite guardar** igualmente.
- **Publicaciones**: al abrir un perfil público, `PerfilInvestigador.jsx` llama a `GET /api/orcid/:id`.
  El servidor descarga el registro público y lo resume (`server/orcid.js`): título, tipo, año, revista y DOI.
  Las respuestas se guardan en **caché una hora** en memoria para no consultar ORCID en cada visita.
- **Conteo en el menú**: como la consulta se hace al abrir el perfil, *Producción académica* muestra en el menú
  lateral cuántas obras hay, igual que las demás secciones. Mientras ORCID responde, si falla o si no hay ORCID iD,
  se muestra sin número. Las obras ya consultadas se pasan a `OrcidPanel.jsx`, así que no se vuelve a pedir.
- **Tipos de obra**: ORCID los manda como `journal-article`, `book-chapter`, etc. `OrcidPanel.jsx` los traduce
  con la lista `TIPOS` ("Artículo", "Capítulo de libro"…); los que no estén en la lista se muestran con espacios.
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
| La API se detiene con *"Configure SESSION_SECRET (32+ caracteres)"* | Falta la variable o es muy corta | Complete `server/.env` (sección 4.2) |
| Error `ER_NO_SUCH_TABLE ... usuario` | La base es anterior a las cuentas de usuario | Ejecute `database/migraciones/001_usuarios.sql` |
| Nadie puede entrar / se olvidó la contraseña del admin | No hay admin o perdió su contraseña | `npm --prefix server run crear-admin -- correo` (sección 4.4) |
| *"Solo puede modificar su propio CVU"* | La cuenta es de perfil investigador | Es lo esperado; un admin puede editar cualquier CVU |
| La página dice *"No se pudo conectar con la API"* | La API no está corriendo o no puede conectarse a MySQL | Revise la terminal: debe decir *"API CVU escuchando en http://localhost:3001"* |
| Error `ER_ACCESS_DENIED_ERROR` en la terminal | Usuario o contraseña de MySQL incorrectos | Corrija `DB_USER` / `DB_PASSWORD` en `server/.env` |
| Error `ER_BAD_DB_ERROR` | La base de datos no existe | Ejecute el paso 4.1 |
| Error `Unknown column ...` | Su base de datos es de una versión anterior del esquema | Compare su tabla con `database/cvu_academico.sql` y agregue las columnas que falten |
| `EADDRINUSE` | El puerto 3001 o 5173 ya está en uso (otra instancia abierta) | Cierre la otra terminal o cambie `PORT` |
| *"Demasiados intentos. Espere 15 minutos."* | 5 intentos fallidos seguidos | Espere, o reinicie la API (el contador está en memoria) |
| *"Ese ORCID iD no existe en orcid.org"* | El iD tiene formato válido pero no está registrado | Verifique el iD en https://orcid.org |
| La sección *Eventos de comunicación* no deja guardar | No tiene tipos en el catálogo | Vea "Agregar tipos a una categoría de divulgación" |
| Cambié el `.env` y no se nota | La API solo lee `.env` al arrancar | Reinicie `npm run dev` |

---

## 15. Limitaciones y pendientes

- **Eventos de comunicación** no tiene tipos cargados: la lista original del documento repetía la de
  *Audiovisuales*. Hay que confirmar los tipos correctos y cargarlos (ver guía en la sección 13).
- **Sin bitácora de cambios**: ya hay cuentas individuales, pero no se registra quién hizo cada cambio ni cuándo.
- **Sin recuperación de contraseña por correo**: si alguien la olvida, un admin la restablece desde *Cuentas*.
- **Instituciones escritas a mano**: el servidor normaliza el texto (ignora mayúsculas, acentos, puntuación y
  espacios repetidos), así que "Consejo Nacional de Humanidades, Ciencias y Tecnologías" y
  ": CONSEJO NACIONAL DE HUMANIDADES CIENCIAS Y TECNOLOGIAS" se tratan como la misma. Pero no puede detectar
  siglas ("UAQ" frente a "Universidad Autónoma de Querétaro") ni errores de dedo; para eso haría falta un
  selector con autocompletado en el formulario.
- **Publicación en producción**: la API no sirve los archivos de `client/dist/`. Para publicar hace falta un
  servidor web (p. ej. Nginx) que sirva `client/dist/`, reenvíe `/api` a la API y devuelva `index.html` en
  cualquier otra ruta (para que funcionen `/admin` y `/perfil/:id`).
- **Sin pruebas automatizadas** ni linter configurado.
   