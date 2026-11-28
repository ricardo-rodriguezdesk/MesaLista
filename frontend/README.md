# MesaLista — Frontend

Aplicación web (SPA) en React + Vite + TypeScript que consume la API de Laravel.

## Requisitos

- Node.js 20 o superior
- La API de MesaLista corriendo (ver `../backend`)

## Instalación

```bash
npm install
cp .env.example .env
npm run dev
```

La aplicación queda en `http://localhost:5173`.

## Variables de entorno

| Variable | Descripción |
|----------|-------------|
| `VITE_API_URL` | URL de la API de Laravel, por ejemplo `http://127.0.0.1:8000/api` |
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase (tiempo real) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Llave **pública** de Supabase. Nunca la llave secreta |
| `VITE_SUPABASE_REALTIME_CANAL` | Canal de avisos en tiempo real (`mesalista`) |

## Estructura

```
src/
├── auth/      Sesión (token de Sanctum), rutas protegidas por rol
├── layout/    Barra de navegación y componentes generales
├── lib/       Cliente de la API y tipos
└── pages/     Pantallas
```

## Scripts

- `npm run dev`: servidor de desarrollo
- `npm run build`: compilación para producción (carpeta `dist/`)
- `npm run lint`: revisión de código con oxlint
