# VendoManager 🏪

Sistema de gestión integral para máquinas expendedoras en condominios y ubicaciones estratégicas.

## Stack

- **Backend:** Django 4.2 + DRF + Django Ninja + PostgreSQL + Redis + Celery
- **Frontend:** React 18 + Vite + TypeScript + Tailwind CSS + shadcn/ui
- **IoT:** MQTT (Mosquitto) + WebSockets (Django Channels)
- **Offline:** PWA + Workbox + IndexedDB (Dexie.js)
- **Infra:** Docker + Railway + GitHub Actions (CI/CD)

## Estructura

```
vendomanager/
├── backend/          # Django API
│   ├── apps/
│   │   ├── accounts/      # Usuarios y autenticación
│   │   ├── condominios/   # Condominios y ubicaciones
│   │   ├── maquinas/      # Máquinas expendedoras
│   │   ├── productos/     # Catálogo de productos
│   │   ├── inventario/    # Slots, stock y movimientos
│   │   ├── mantenimiento/ # Órdenes de mantenimiento
│   │   ├── iot/           # Telemetría IoT + MQTT
│   │   ├── alertas/       # Alertas y notificaciones
│   │   └── dashboard/     # KPIs y reportes
│   └── common/            # Utilidades compartidas
├── frontend/         # React SPA + PWA
│   ├── nginx.conf    # Config Nginx para producción
│   └── Dockerfile    # Multi-stage build
├── .github/workflows/deploy.yml  # CI/CD
├── docker-compose.yml
├── railway.json
└── .env.example
```

## Inicio rápido (desarrollo)

### Con Docker

```bash
make docker-up     # Iniciar servicios
make seed          # Migraciones + datos de prueba
```

Frontend: http://localhost:5173 · API: http://localhost:8000/api/v1/ · Admin: http://localhost:8000/admin/

### Sin Docker

```bash
# Requisitos: Python 3.12+, Node 20+, PostgreSQL 16+, Redis

cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements/development.txt
python manage.py migrate && python manage.py seed_data
python manage.py runserver &
cd ../frontend && npm install && npm run dev
```

## 🚀 Deploy a Railway

### 1. Pre-requisitos

- Cuenta en [Railway](https://railway.app)
- Proyecto conectado a GitHub
- `RAILWAY_TOKEN` configurado en GitHub Secrets

### 2. Estructura en Railway

Crear **4 servicios** en el proyecto Railway + 2 plugins:

| Servicio | Root Directory | Start Command |
|----------|---------------|---------------|
| `vendomanager-backend` | `./backend` | *(default)* `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT` |
| `vendomanager-celery` | `./backend` | `celery -A config worker -l INFO` |
| `vendomanager-celery-beat` | `./backend` | `celery -A config beat -l INFO` |
| `vendomanager-frontend` | `./frontend` | *(default)* `nginx -g 'daemon off;'` |

> **Importante:** Los 3 servicios backend (`backend`, `celery`, `celery-beat`) usan el **mismo Dockerfile** (`./backend/Dockerfile`). La diferencia está en el **Start Command** que se configura en Railway Dashboard → Service Settings → Deploy. El entrypoint (`entrypoint.sh`) ejecuta migraciones/seed/collectstatic y luego el `CMD` del Dockerfile — para Celery esto no es necesario ya que no corre Gunicorn.

Agregar plugins:
- **PostgreSQL** — Railway provee `DATABASE_URL` automáticamente
- **Redis** — Railway provee `REDIS_URL` automáticamente

### 3. Variables de Entorno

Configurar en Railway (Settings → Variables → Shared para compartir entre servicios):

```
DJANGO_SETTINGS_MODULE=config.settings.production
SECRET_KEY=<python -c "import secrets; print(secrets.token_urlsafe(50))">
ALLOWED_HOSTS=.railway.app,localhost
CORS_ALLOWED_ORIGINS=https://<frontend>.railway.app
DJANGO_SUPERUSER_USERNAME=admin
DJANGO_SUPERUSER_PASSWORD=<contraseña-segura>
```

Railway inyecta automáticamente `DATABASE_URL`, `REDIS_URL` y `PORT`.

### 4. Deploy automático (GitHub Actions)

El archivo `.github/workflows/deploy.yml` ejecuta:

1. ✅ **Lint** — flake8 backend + tsc frontend
2. ✅ **Build** — `npm run build` frontend
3. ✅ **Tests** — pytest con PostgreSQL + Redis
4. 🚀 **Deploy** — Railway CLI (`railway up --service <name>`) en push a `main`/`master`

### 5. Deploy manual

```bash
# Instalar Railway CLI
npm install -g @railway/cli

# Login
railway login

# Deploy servicios (desde la raíz del proyecto)
railway up --service vendomanager-backend --detach
railway up --service vendomanager-celery --detach
railway up --service vendomanager-celery-beat --detach
railway up --service vendomanager-frontend --detach

# Ejecutar migraciones (el entrypoint.sh lo hace automático al iniciar backend)
railway run --service vendomanager-backend "python manage.py migrate --noinput"
railway run --service vendomanager-backend "python manage.py collectstatic --noinput --clear"
```

## Credenciales Demo (dev)

| Usuario | Contraseña | Rol |
|---------|-----------|-----|
| admin | admin123 | Administrador |
| tecnico1 | tecnico123 | Técnico |

## API

| Versión | Framework | Documentación |
|---------|-----------|---------------|
| v1 | DRF | Endpoints CRUD tradicionales |
| v2 | Django Ninja | `/api/v2/docs/` (Swagger) |

## Fases del Proyecto

- ✅ **Fase 1** - MVP: CRUD completo + inventario + dashboard
- ✅ **Fase 2** - Mantenimiento: Órdenes + calendario + timeline + piezas
- ✅ **Fase 3** - Offline/PWA: Service Worker + IndexedDB + sincronización
- ✅ **Fase 4** - IoT: MQTT + telemetría + alertas tiempo real + Celery Beat
- 🚀 **Deploy** — Railway + CI/CD + Docker producción
- ⏳ **Fase 5** - Mejoras: tests, reportes, notificaciones push
