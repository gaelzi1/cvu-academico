# CVU Académico

Aplicación web (React + Tailwind) con API (Node.js + Express) conectada a MySQL.

```
cvu-academico/
├── database/cvu_academico.sql   Esquema MySQL y catálogos iniciales
├── server/                      API REST (Express + mysql2)
└── client/                      Interfaz (Vite + React + Tailwind v4)
```

## Requisitos
- Node.js 18 o superior
- MySQL 8.0 o superior

## Puesta en marcha

1. Crear la base de datos:
   ```bash
   mysql -u root -p < database/cvu_academico.sql
   ```
2. Configurar la conexión:
   ```bash
   cp server/.env.example server/.env
   # editar server/.env con usuario y contraseña de MySQL,
   # la contraseña de administración (ADMIN_PASSWORD) y SESSION_SECRET
   ```
   El servidor no arranca si faltan `ADMIN_PASSWORD` o `SESSION_SECRET`.
3. Instalar dependencias y arrancar (API en :3001, interfaz en :5173):
   ```bash
   npm install
   npm run install:all
   npm run dev
   ```
4. Abrir http://localhost:5173 e iniciar sesión con `ADMIN_PASSWORD`. La primera vez la app pide crear un investigador. El perfil público está en http://localhost:5173/perfil y no requiere sesión.

Para ejecutar por separado: `npm --prefix server run dev` y `npm --prefix client run dev`.

## Cómo funciona

- `server/tables.js` es la lista blanca de tablas y columnas. Para agregar una sección nueva: crear la tabla en el SQL, declararla en `tables.js` y agregarla en `client/src/secciones.js`.
- Instituciones y países se escriben como texto en el formulario; el servidor los crea en el catálogo si no existen y guarda el id.
- Categorías y tipos de Divulgación se leen de la BD (`/api/catalogos/divulgacion`).
- Endpoints: `GET/POST /api/:tabla`, `DELETE /api/:tabla/:id`, `GET/POST/PUT /api/investigadores`, `POST /api/login`, `POST /api/logout`, `GET /api/sesion`.

## Pendiente
La categoría "Eventos de comunicación" no tiene tipos cargados (la lista original repetía la de Audiovisuales). Mientras no se agreguen, no se pueden registrar eventos en esa categoría:

```sql
INSERT INTO cat_tipo_divulgacion (id_categoria, nombre) VALUES (4, 'Nombre del tipo');
```

## Seguridad
- Las consultas (`GET`) son públicas. Crear, editar y eliminar requieren iniciar sesión con `ADMIN_PASSWORD`; la sesión es una cookie `HttpOnly` firmada con `SESSION_SECRET` que dura 8 horas. Tras 5 intentos fallidos desde una IP, el login se bloquea 15 minutos.
- En producción use HTTPS y `NODE_ENV=production` para que la cookie se marque como `Secure`.
- Las URLs de foto y evidencia solo aceptan `http://` o `https://`.
