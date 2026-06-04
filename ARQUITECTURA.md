# Arquitectura - Sistema de Gestión de Máquinas Expendedoras (VendoManager)

## Resumen Ejecutivo

Aplicación web progresiva (PWA) para la gestión centralizada de inventario, mantenimiento y monitoreo de máquinas expendedoras ubicadas en condominios y puntos estratégicos de bajo riesgo. Soporta conectividad IoT para telemetría en tiempo real y modo offline para técnicos en terreno.

---

## Stack Tecnológico

| Capa | Tecnología | Justificación |
|------|-----------|---------------|
| **Frontend** | React 18 + Vite + TypeScript | SPA moderna, rápida, tipada |
| **UI** | Tailwind CSS v4 + shadcn/ui | Diseño responsive, consistente, accesible |
| **PWA/Offline** | Workbox + Dexie.js (IndexedDB) | Cache de recursos y datos offline |
| **Estado** | Zustand | Ligero, simple, efectivo |
| **API Client** | Axios + interceptores offline queue | Cola de operaciones pendientes |
| **Backend** | Django 5 + Django REST Framework + Django Ninja | Admin panel, ORM, APIs rápidas |
| **Base de Datos** | PostgreSQL 16 | Relacional, robusto, con soporte JSON |
| **Cache/Colas** | Redis + Celery | Tareas asíncronas, caché de IoT |
| **Tiempo Real** | Django Channels + Redis | WebSockets para telemetría IoT |
| **IoT Gateway** | MQTT (Mosquitto) → Bridge a Django | Ingesta de telemetría de máquinas |
| **Auth** | Django AllAuth + JWT (SimpleJWT) | Autenticación segura para API y admin |

---

## Diagrama de Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                      CLIENTES                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                  │
│  │   Admin   │  │  Técnico  │  │  IoT     │                  │
│  │ (Browser) │  │ (Browser  │  │ (Máquina)│                  │
│  │           │  │  + PWA)   │  │          │                  │
│  └─────┬─────┘  └─────┬─────┘  └────┬─────┘                 │
│        │               │             │                       │
│        │               │           MQTT                      │
│        │               │             │                       │
│        └───────┬───────┘             │                       │
└────────────────┼─────────────────────┘                       │
                 │                  ┌──────────────────┐       │
                 │                  │  Mosquitto MQTT   │       │
                 │                  │      Broker       │       │
                 │                  └────────┬─────────┘       │
                 ▼                           ▼                 │
┌─────────────────────────────────────────────────────┐        │
│              NGINX (Reverse Proxy)                   │        │
│        /api/* → Django  /ws/* → Django Channels     │        │
└─────────────────────┬───────────────────────────────┘        │
                      │                                        │
┌─────────────────────▼───────────────────────────────────┐   │
│                 DJANGO APPLICATION                        │   │
│                                                           │   │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐   │   │
│  │  Django REST │  │  Django Ninja│  │  Django Channels│   │   │
│  │  Framework   │  │  (API v2)    │  │  (WebSockets)   │   │   │
│  └──────┬───────┘  └──────┬───────┘  └───────┬────────┘   │   │
│         │                 │                   │            │   │
│  ┌──────▼─────────────────▼───────────────────▼────────┐   │   │
│  │               Service Layer (use_cases)               │   │   │
│  └──────────────────────┬───────────────────────────────┘   │   │
│                         │                                    │   │
│  ┌──────────────────────▼───────────────────────────────┐   │   │
│  │           Django ORM / Models                          │   │   │
│  └──────────────────────┬───────────────────────────────┘   │   │
│                         │                                    │   │
│  ┌──────────────────────▼───────────────────────────────┐   │   │
│  │           Celery Workers (tareas async)               │   │   │
│  │  (Procesar IoT, alertas, notificaciones, reportes)    │   │   │
│  └──────────────────────┬───────────────────────────────┘   │   │
└─────────────────────────┼───────────────────────────────────┘   │
                          │                                       │
┌─────────────────────────▼─────────────────────────────────┐     │
│              PostgreSQL 16                                  │     │
│  ┌────────┐ ┌────────┐ ┌───────┐ ┌────────┐ ┌─────────┐   │     │
│  │Datos   │ │Invent. │ │Mantto. │ │ IoT    │ │Usuarios │   │     │
│  │Maestros│ │Stock   │ │Historial│ │Telemet.│ │Roles    │   │     │
│  └────────┘ └────────┘ └───────┘ └────────┘ └─────────┘   │     │
└────────────────────────────────────────────────────────────┘     │
                                                                    │
┌──────────────────────────────────────┐                           │
│           Redis Stack                │                           │
│  ┌────────┐ ┌────────┐ ┌────────┐   │                           │
│  │ Cache   │ │Celery  │ │Channels│   │                           │
│  │ API     │ │Broker  │ │Pub/Sub │   │                           │
│  └────────┘ └────────┘ └────────┘   │                           │
└──────────────────────────────────────┘                           │
```

---

## Modelo de Datos

### 1. Condominio
```
Condominio {
  id: UUID (PK)
  nombre: string (100)
  rut: string (20) [unique]
  direccion: text
  comuna: string (50)
  ciudad: string (50)
  contacto_nombre: string (100)
  contacto_telefono: string (20)
  contacto_email: EmailField
  notas: text [nullable]
  activo: boolean [default=true]
  created_at, updated_at: datetime
}
```

### 2. Ubicacion
```
Ubicacion {
  id: UUID (PK)
  condominio: FK -> Condominio
  nombre: string (100)  // "Sótano edificio A", "Terraza piscina"
  piso: string (20) [nullable]
  area: string (50) [nullable]  // "Lobby", "Gimnasio", "Salón de eventos"
  nivel_riesgo: enum [bajo, medio] [default=bajo]
  instrucciones_acceso: text [nullable]
  tiene_camaras: boolean [default=false]
  activo: boolean [default=true]
  notas: text [nullable]
  created_at, updated_at: datetime
}
```

### 3. Maquina
```
Maquina {
  id: UUID (PK)
  tipo: enum [vending_snacks, vending_bebidas, coffee, combo, especial]
  modelo: string (100)
  numero_serie: string (50) [unique]
  ubicacion: FK -> Ubicacion
  estado: enum [activa, en_mantenimiento, fuera_de_servicio, pendiente_instalacion]
  fecha_instalacion: date
  ultimo_mantenimiento: datetime [nullable]
  capacidad_total: integer  // número de slots
  // IoT
  iot_habilitado: boolean [default=false]
  iot_identificador: string (50) [unique, nullable]
  iot_ultimo_ping: datetime [nullable]
  iot_firmware: string (50) [nullable]
  // Monitoreo
  stock_actual: integer [default=0]
  temperatura_min: decimal(4,1) [nullable]
  temperatura_max: decimal(4,1) [nullable]
  activo: boolean [default=true]
  created_at, updated_at: datetime
}
```

### 4. Producto
```
Producto {
  id: UUID (PK)
  nombre: string (150)
  descripcion: text [nullable]
  categoria: enum [snacks, bebidas, cafés, sandwiches, saludable, otros]
  precio_venta: Decimal(10,2)
  costo: Decimal(10,2) [nullable]
  codigo_barras: string (50) [unique, nullable]
  sku: string (50) [unique]
  imagen: ImageField [nullable]
  activo: boolean [default=true]
  created_at, updated_at: datetime
}
```

### 5. SlotMaquina (Inventario por máquina)
```
SlotMaquina {
  id: UUID (PK)
  maquina: FK -> Maquina
  producto: FK -> Producto [nullable]
  numero_slot: integer
  capacidad: integer  // cuántos caben
  cantidad_actual: integer [default=0]
  posicion_fila: integer [nullable]  // para UI de grilla
  posicion_columna: integer [nullable]
  
  UniqueConstraint: (maquina, numero_slot)
  activo: boolean [default=true]
  created_at, updated_at: datetime
}
```

### 6. RegistroInventario (Auditoría)
```
RegistroInventario {
  id: UUID (PK)
  maquina: FK -> Maquina
  producto: FK -> Producto [nullable]
  slot: FK -> SlotMaquina [nullable]
  tipo_cambio: enum [venta, reabastecimiento, retiro, ajuste, averia]
  cantidad_anterior: integer
  cantidad_nueva: integer
  diferencia: integer
  usuario: FK -> User [nullable]  // null si es IoT
  fuente: enum [manual, iot]
  timestamp: datetime
  notas: text [nullable]
}
```

### 7. Mantenimiento
```
Mantenimiento {
  id: UUID (PK)
  maquina: FK -> Maquina
  tipo: enum [preventivo, correctivo, emergencia]
  estado: enum [programado, en_progreso, completado, cancelado]
  titulo: string (200)
  descripcion: text
  notas_resolucion: text [nullable]
  // Fechas
  fecha_programada: datetime
  fecha_inicio: datetime [nullable]
  fecha_completado: datetime [nullable]
  // Asignación
  asignado_a: FK -> User [nullable]
  completado_por: FK -> User [nullable]
  // Costos
  costo_repuestos: Decimal(10,2) [nullable, default=0]
  costo_mano_obra: Decimal(10,2) [nullable, default=0]
  // Resultado
  resultado: enum [exitoso, parcial, fallido] [nullable]
  // Alertas
  alerta_generada: boolean [default=false]
  created_at, updated_at: datetime
}
```

### 8. DatoIoT (Telemetría)
```
DatoIoT {
  id: UUID (PK)
  maquina: FK -> Maquina
  // Sensores
  temperatura: Decimal(4,1) [nullable]
  humedad: Decimal(4,1) [nullable]
  puerta_abierta: boolean [nullable]
  vibracion: Decimal(5,2) [nullable]
  voltaje: Decimal(5,2) [nullable]
  // Estado
  codigos_error: JSONField [default=[]]
  stock_slots: JSONField [nullable]  // snapshot de stock
  // Metadatos
  firmware_version: string (20) [nullable]
  señal_wifi: integer [nullable]  // dBm
  bateria_respaldo: integer [nullable]  // porcentaje
  // Timestamp
  recibido_en: datetime
  procesado: boolean [default=false]
}
```

### 9. Alerta
```
Alerta {
  id: UUID (PK)
  maquina: FK -> Maquina
  tipo: enum [
    stock_bajo, stock_critico, temperatura_alta,
    puerta_abierta, error_iot, mantenimiento_atrasado,
    maquina_desconectada, vandalismo_sospecha
  ]
  severidad: enum [info, warning, critical]
  titulo: string (200)
  descripcion: text
  leida: boolean [default=false]
  resuelta: boolean [default=false]
  resuelta_por: FK -> User [nullable]
  resuelta_en: datetime [nullable]
  created_at: datetime
}
```

### 10. Usuario (Custom User extendido)
```
User (AbstractUser extendido) {
  // Campos Django estándar + adicionales
  rol: enum [admin, tecnico]
  telefono: string (20) [nullable]
  condominios_asignados: M2M -> Condominio [nullable]
  notificaciones_activadas: boolean [default=true]
  ultimo_acceso_app: datetime [nullable]
}
```

---

## API Endpoints (Django Ninja + DRF)

### Autenticación
```
POST   /api/v1/auth/login/          # Login (JWT)
POST   /api/v1/auth/refresh/        # Refresh token
POST   /api/v1/auth/logout/         # Logout
GET    /api/v1/auth/me/             # Perfil actual
```

### Catálogos
```
GET    /api/v1/condominios/         # Listar condominios
POST   /api/v1/condominios/         # Crear condominio
GET    /api/v1/condominios/{id}/    # Detalle condominio
PUT    /api/v1/condominios/{id}/    # Actualizar
DELETE /api/v1/condominios/{id}/    # Eliminar (soft delete)

GET    /api/v1/ubicaciones/         # Listar ubicaciones (filtro por condominio)
POST   /api/v1/ubicaciones/         # Crear ubicación
GET    /api/v1/ubicaciones/{id}/    # Detalle
```

### Máquinas
```
GET    /api/v1/maquinas/               # Listar (filtros: estado, ubicacion, condominio)
POST   /api/v1/maquinas/               # Crear
GET    /api/v1/maquinas/{id}/          # Detalle completo (con slots, stock)
PUT    /api/v1/maquinas/{id}/          # Actualizar
PATCH  /api/v1/maquinas/{id}/estado/   # Cambiar estado
GET    /api/v1/maquinas/{id}/dashboard # Dashboard de una máquina
```

### Inventario
```
GET    /api/v1/maquinas/{id}/slots/           # Slots de máquina
PUT    /api/v1/maquinas/{id}/slots/{slot}/     # Asignar producto a slot
POST   /api/v1/maquinas/{id}/reabastecer/     # Reabastecer (con lotes de productos)
GET    /api/v1/maquinas/{id}/historial-stock/  # Historial de inventario

GET    /api/v1/productos/                     # CRUD productos
POST   /api/v1/productos/
GET    /api/v1/productos/{id}/
```

### Mantenimiento
```
GET    /api/v1/mantenimientos/                    # Listar (filtros: estado, maquina, asignado_a)
POST   /api/v1/mantenimientos/                    # Crear orden
GET    /api/v1/mantenimientos/{id}/               # Detalle
PUT    /api/v1/mantenimientos/{id}/               # Actualizar
PATCH  /api/v1/mantenimientos/{id}/iniciar/       # Iniciar mantenimiento
PATCH  /api/v1/mantenimientos/{id}/completar/     # Completar con resultado
GET    /api/v1/mantenimientos/proximos/           # Próximos mantenimientos programados
```

### IoT
```
GET    /api/v1/iot/maquinas/{id}/telemetria/       # Última telemetría
GET    /api/v1/iot/maquinas/{id}/historico/        # Histórico (con series de tiempo)
POST   /api/v1/iot/datos/                          # Endpoint para máquinas IoT (puede ser MQTT)
```

### Alertas
```
GET    /api/v1/alertas/                     # Listar (filtros: leida, tipo, severidad)
PATCH  /api/v1/alertas/{id}/marcar-leida/   # Marcar como leída
PATCH  /api/v1/alertas/{id}/resolver/       # Resolver alerta
GET    /api/v1/alertas/activas/             # Alertas activas no resueltas
```

### Dashboard / Reportes (Django Ninja)
```
GET    /api/v2/dashboard/resumen/              # KPIs globales
GET    /api/v2/dashboard/por-condominio/{id}/  # KPIs por condominio
GET    /api/v2/dashboard/alertas-recientes/    # Alertas últimos 7 días
GET    /api/v2/reportes/inventario/            # Reporte inventario (CSV/PDF)
GET    /api/v2/reportes/mantenimientos/        # Reporte mantenimientos
```

---

## Arquitectura Offline (PWA)

### Estrategia
```
┌─────────────────────────────────────────────────────┐
│                    NAVEGADOR                          │
│                                                        │
│  ┌───────────────────┐     ┌──────────────────┐       │
│  │   React App       │     │  Service Worker   │       │
│  │   (Principal)     │◄────│  Workbox          │       │
│  └────────┬──────────┘     │  - Cache First    │       │
│           │                │  - Network First   │       │
│           ▼                │  - Stale While     │       │
│  ┌───────────────────┐     │    Revalidate      │       │
│  │   Dexie.js         │     └──────────────────┘       │
│  │   (IndexedDB)      │                                  │
│  │   - Productos      │                                  │
│  │   - Máquinas       │     ┌──────────────────┐       │
│  │   - Manttos.       │     │  Background Sync  │       │
│  │   - Operaciones    │     │  (Chrome >= 71)   │       │
│  │     Pendientes     │     │  - Reintento auto  │       │
│  └───────────────────┘     │  - Cola FIFO       │       │
│                             └──────────────────┘       │
└─────────────────────────────────────────────────────┘
```

### Flujo Offline:
1. **Lectura:** Service Worker cachea GET requests (stale-while-revalidate)
2. **Escritura offline:** Operaciones POST/PUT/PATCH se guardan en IndexedDB
3. **Sincronización:** Background Sync reenvía operaciones al reconectar
4. **Conflicto:** Server-authoritative (el servidor es la fuente de verdad)
5. **UX:** Indicador visual de "modo offline" + cola de pendientes

### Datos críticos sincronizados localmente:
- Catálogo de productos (cache-first, actualización diaria)
- Condominios y ubicaciones asignadas al técnico
- Órdenes de mantenimiento activas del técnico
- Máquinas asignadas al técnico

---

## Arquitectura IoT

### Flujo de Telemetría (MQTT → Django)
```
Máquina IoT          Mosquitto           Celery              Django Channels
  │                    │                    │                     │
  │── MQTT Publish ──►│                    │                     │
  │   topic: vendo/   │                    │                     │
  │   {maquina_id}/   │                    │                     │
  │   telemetry       │                    │                     │
  │                    │── Bridge HTTP ──► │                     │
  │                    │   (o MQTT sub)    │                     │
  │                    │                    │── Procesar ──────► │
  │                    │                    │   datos             │
  │                    │                    │   Actualizar stock  │
  │                    │                    │   Evaluar alertas   │
  │                    │                    │   Generar eventos ──► Broadcast
  │                    │                    │                     │    │
  │                    │                    │                     │◄───┘
  │                    │                    │                     │
  │                    │                    │                     │── WebSocket ──► Frontend
```

### Umbrales de Alerta IoT:
- **Stock bajo:** < 25% capacidad → alerta info
- **Stock crítico:** < 10% → alerta warning
- **Temperatura alta:** > umbral del producto → alerta critical
- **Puerta abierta:** > 5 minutos → alerta warning
- **Máquina desconectada:** sin ping > 2 horas → alerta critical
- **Vibración excesiva:** posible vandalismo → alerta warning

---

## Estructura del Proyecto

```
vendomanager/
├── backend/
│   ├── config/                     # Configuración Django
│   │   ├── settings/
│   │   │   ├── __init__.py
│   │   │   ├── base.py
│   │   │   ├── development.py
│   │   │   └── production.py
│   │   ├── urls.py
│   │   ├── wsgi.py
│   │   └── asgi.py
│   ├── apps/
│   │   ├── accounts/               # Usuarios, roles, auth
│   │   ├── condominios/            # Condominios y ubicaciones
│   │   ├── maquinas/               # Máquinas (cuasi-CRUD)
│   │   ├── productos/              # Catálogo de productos
│   │   ├── inventario/             # Slots, stock, movimientos
│   │   ├── mantenimiento/          # Órdenes de mantenimiento
│   │   ├── iot/                    # Telemetría, MQTT bridge
│   │   ├── alertas/                # Alertas y notificaciones
│   │   └── dashboard/              # Reportes, KPIs, dashboard
│   ├── common/                     # Utilidades compartidas
│   │   ├── mixins.py
│   │   ├── permissions.py
│   │   ├── enums.py
│   │   └── pagination.py
│   ├── requirements/
│   │   ├── base.txt
│   │   ├── development.txt
│   │   └── production.txt
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── manage.py
│
├── frontend/
│   ├── src/
│   │   ├── app/                    # Configuración de rutas, providers
│   │   ├── features/               # Módulos por funcionalidad
│   │   │   ├── auth/
│   │   │   ├── condominios/
│   │   │   ├── maquinas/
│   │   │   ├── productos/
│   │   │   ├── inventario/
│   │   │   ├── mantenimiento/
│   │   │   ├── dashboard/
│   │   │   └── alertas/
│   │   ├── components/             # Componentes compartidos (shadcn/ui)
│   │   ├── hooks/                  # Custom hooks
│   │   ├── lib/                    # Utilidades (api client, formatos)
│   │   ├── stores/                 # Zustand stores
│   │   ├── types/                  # TypeScript types
│   │   └── service-worker/         # Workbox service worker
│   ├── public/
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   └── package.json
│
├── iot-bridge/                     # Bridge MQTT → Django (opcional)
│   ├── bridge.py
│   └── requirements.txt
│
├── docker-compose.yml              # PostgreSQL + Redis + Mosquitto
├── Makefile
└── README.md
```

---

## Flujos Principales

### 1. Registro de Reabastecimiento (Offline-capable)
```
Técnico abre app → Cachea catálogo → Escanea/Navega máquina
  → Ve slots y stock actual
  → Ingresa cantidades reabastecidas
    ┌─ Online: POST /reabastecer → Actualiza DB → Confirma
    └─ Offline: Guarda en IndexedDB → Muestra "Pendiente"
      → Al reconectar: Background Sync → POST → Actualiza
```

### 2. Mantenimiento Preventivo
```
Admin programa mantenimiento → POST /mantenimientos
  → Asigna a técnico → Notificación (WebSocket/email)
  → Técnico recibe alerta → Abre app → Ve detalle
  → Inicia tarea → Llega a máquina → Realiza trabajo
  → Completa con fotos/notas → PATCH /completar
  → Admin recibe notificación de completado
```

### 3. Alerta IoT (Tiempo Real)
```
Máquina reporta temperatura alta → MQTT → Django procesa
  → Crea alerta critical → WebSocket broadcast
  → Dashboard admin muestra alerta en rojo
  → Notificación push al técnico asignado
  → Técnico agenda visita → Alerta se marca "en atención"
  → Se resuelve cuando temperatura normaliza o técnico confirma
```

---

## Consideraciones de Seguridad

1. **Autenticación:** JWT con refresh tokens, expiración corta (15 min access, 7 días refresh)
2. **Autorización:** Permisos basados en roles (admin puede todo, técnico solo lo asignado)
3. **IoT:** API Key por máquina + rate limiting + validación de payload
4. **HTTPS:** Obligatorio en producción, certificados SSL/TLS
5. **Base de Datos:** Parametrized queries (ORM), cifrado en reposo
6. **Rate Limiting:** Django REST Framework throttling por endpoint
7. **CORS:** Solo orígenes permitidos
8. **Auditoría:** Todos los cambios de inventario tienen trazabilidad

---

## Roadmap Sugerido

### Fase 1 - MVP (4-6 semanas)
- [ ] Setup del proyecto (Django + React + Docker)
- [ ] Modelos de datos y migraciones
- [ ] CRUD básico: Condominios, Ubicaciones, Máquinas, Productos
- [ ] Autenticación y roles (Admin, Técnico)
- [ ] Gestión de inventario (asignar productos a slots, reabastecer)
- [ ] Dashboard básico con KPIs

### Fase 2 - Mantenimiento (2-3 semanas)
- [ ] Órdenes de mantenimiento (CRUD + flujo completo)
- [ ] Calendario de mantenimientos preventivos
- [ ] Historial de mantenimiento por máquina

### Fase 3 - Offline + PWA (2-3 semanas)
- [ ] Service Worker con Workbox
- [ ] Sincronización offline con IndexedDB
- [ ] Background Sync para operaciones pendientes
- [ ] Indicadores de conectividad

### Fase 4 - IoT (3-4 semanas)
- [ ] Integración MQTT (Mosquitto)
- [ ] Procesamiento de telemetría con Celery
- [ ] Alertas automáticas con umbrales configurables
- [ ] WebSockets para tiempo real
- [ ] Dashboard de telemetría (gráficos en tiempo real)

### Fase 5 - Mejoras (continuo)
- [ ] Reportes exportables (CSV, PDF)
- [ ] Notificaciones push
- [ ] Dashboard analítico avanzado
- [ ] App móvil (React Native) si se necesita más adelante
