# Arquitectura - JudoComp v1.0.0

## Visión general

JudoComp es un **monorepo TypeScript** dividido en 4 paquetes con `pnpm workspaces` + `Turborepo`.

```
judo-comp/
├── apps/
│   ├── server/           # Backend Fastify + WebSocket + SQLite
│   └── web/              # Frontend SvelteKit + Tailwind
├── packages/
│   ├── shared/           # Tipos TypeScript, constantes IJF, validación Zod
│   └── db-schema/        # Schema Drizzle ORM (27 tablas)
└── docs/
```

## Topología de despliegue

### Modo LAN (recomendado para competiciones)

```
[PC Servidor central]                       
   ├── apps/server (Fastify, puerto 3000)
   ├── apps/web (build estático servido por Fastify)
   ├── SQLite WAL (data/judo-comp.db)
   └── Backups (data/backups/)

           ├──────────────── LAN switch ────────────────┤
           │           │           │           │          │
       [Tatami 1]   [Tatami 2]  [Tatami 3]  [Tatami 4] ... [Tatami 8]
       Operador    Operador    Operador    Operador      Operador
                                                              
       [Marcador 1] [Marcador 2] ... [Marcador 8]
       (TV/proyector fullscreen)
                                                              
       [Mesa central]    [Pesaje]      [Megafonía]      [Espectadores]
       admin             USB scale     "Next" display    QR público
```

Cada cliente accede vía navegador a `http://<ip-servidor>:3000`. **No requiere instalación.**

### Modo single-PC (para clubes pequeños)

Todo en un solo PC: el operador del tatami abre el marcador en una segunda pantalla.

## Capas

### 1. Capa de datos (SQLite + libsql)

- **27 tablas** definidas en `packages/db-schema/src/schema.ts`
- WAL mode activado para escrituras concurrentes seguras
- Foreign keys ON
- Migraciones gestionadas por `drizzle-kit`
- Backup = copiar el archivo `data/judo-comp.db` (atomicidad garantizada)

Tablas principales:
- `competitions`, `categories`, `clubs`, `competitors`, `competition_registrations`
- `tatamis`, `tatami_queue`, `matches`, `match_live_state`, `match_score_events`, `bracket_slots`, `pool_standings`
- `results`, `club_rankings`, `ranking_points`
- `users`, `user_sessions`, `audit_logs`, `competition_staff`
- `referees`, `referee_assignments`
- `accreditations`, `event_archives`, `backup_snapshots`
- `teams`, `team_members`, `team_matches`

### 2. Capa de servicio (Fastify)

Cada módulo en `apps/server/src/modules/` expone rutas REST en `/api/<module>`:

| Módulo | Prefix | Responsabilidad |
|--------|--------|-----------------|
| `auth` | `/api/auth` | Login, sesiones, tokens |
| `competition` | `/api/competitions` | CRUD competiciones |
| `competitors` | `/api/competitors` | CRUD competidores + clubes |
| `categories` | `/api/categories` | CRUD categorías + inscripciones |
| `brackets` | `/api/brackets` | Generación de cuadros (5 sistemas) |
| `scheduling` | `/api/tatamis` | Cola tatamis + smart distributor |
| `scoreboard` | (vía WS) | Estado live de combates |
| `results` | `/api/results` | Generación podios + medallero |
| `weighin` | `/api/weighin` | Pesaje con validación |
| `export` | `/api/export` | PDFs (HTML imprimible) |
| `analytics` | `/api/analytics` | Predicción + detección errores |
| `referees` | `/api/referees` | Árbitros + asignaciones |
| `accreditation` | `/api/accreditations` | Badges con QR |
| `ranking` | `/api/ranking` | Ranking nacional cross-tournament |
| `archive` | `/api/archives` | Save/load eventos JSON |
| `teams` | `/api/teams` | Equipos + bracket equipos |
| `backup` | `/api/backup` | Backups manuales y automáticos a USB |
| `notifications` | `/api/notifications` | SMTP + envío a clubes |
| `federation` | `/api/federation` | Export XML RFEJYDA/IJF |
| `audit` | `/api/audit` | Log de cambios |

### 3. Capa WebSocket (tiempo real)

Sub-sistema en `apps/server/src/ws/`:
- `hub.ts` — gestión conexiones, canales pub/sub, ring buffer (1000 eventos), heartbeat
- `handler.ts` — router de mensajes entrantes

**Canales:**
- `tatami:1` ... `tatami:8` — eventos por tatami
- `global` — eventos transversales
- `admin` — eventos administrativos

**Mensajes cliente → servidor:** `AUTH`, `SUBSCRIBE_TATAMI`, `SCORE_ACTION`, `TIMER_ACTION`, `FIGHT_ACTION`, `RESYNC_REQUEST`

**Mensajes servidor → cliente:** `AUTH_OK`, `QUEUE_SNAPSHOT`, `QUEUE_UPDATE`, `FIGHT_START`, `FIGHT_END`, `SCORE_UPDATE`, `TIMER_UPDATE`, `RESYNC_RESPONSE`

### 4. Capa de presentación (SvelteKit)

`apps/web/src/routes/`:

```
routes/
├── +page.svelte              # Dashboard / launcher
├── login/                    # Login
├── admin/
│   ├── competition/          # CRUD eventos
│   ├── competitors/          # Inscripción
│   ├── categories/           # Configuración categorías
│   ├── draw/                 # Sorteo / brackets
│   ├── weighin/              # Pesaje
│   ├── schedule/             # Drag & drop tatamis
│   ├── distribute/           # Distribución IA
│   ├── results/              # Resultados
│   ├── reports/              # PDFs
│   ├── referees/             # Árbitros
│   ├── accreditation/        # Acreditaciones
│   ├── teams/                # Equipos
│   ├── audit/                # Auditoría
│   ├── settings/             # Email + Backup + Federación
│   ├── import/               # Importación CSV
│   └── qr/                   # QR público
├── tatami/[id]/              # Operador (con teclado)
├── display/
│   ├── scoreboard/[id]/      # Marcador público fullscreen
│   ├── fight-order/          # Progreso 8 tatamis
│   ├── next/                 # Próximos combates
│   └── categories/           # Grid categorías
├── coach/                    # Coach assist
└── public/[compId]/          # Web federación
```

## Tecnologías clave

### Backend
- **Node.js 22+** — runtime
- **Fastify 5** — HTTP server (3x más rápido que Express)
- **@fastify/websocket** — WebSocket nativo
- **Drizzle ORM** — TypeScript-first, type-safe
- **@libsql/client** — SQLite con prebuilt binaries (vs better-sqlite3 que requiere compilación)
- **Zod** — validación schemas
- **nanoid** — IDs únicos
- **nodemailer** (lazy) — emails

### Frontend
- **SvelteKit 2 + Svelte 5** — runes (`$state`, `$derived`, `$effect`)
- **Tailwind CSS 4** — utility-first
- **WebSocket nativo** — cliente con reconexión exponencial
- **performance.now() + RAF** — timer alta precisión

### Build
- **pnpm 10** — workspaces
- **Turborepo 2** — pipeline de build
- **TypeScript 5.6** — strict mode
- **Vite 5** — dev server frontend

## Resiliencia

### Recuperación ante fallos

1. **WAL mode SQLite** — escrituras durables, recuperación atómica
2. **Backups automáticos cada N min** + a USB cuando se inserta
3. **Buffer de eventos cliente** — mantiene acciones offline en localStorage
4. **Ring buffer servidor (1000 eventos por canal)** — replay al reconectar
5. **Timer client-side** — sigue corriendo aunque caiga el servidor
6. **Heartbeat WebSocket cada 2s** — detección rápida de desconexiones
7. **Reconnect exponencial** — desde 100ms hasta 5s con jitter

### Garantías

- Combates no se pierden ante crash del servidor (WAL recovery)
- Marcador no se interrumpe ante caída de red (cliente sigue funcionando)
- Sincronización automática al reconectar
- Audit log permite trazar cualquier cambio

## Seguridad

- Login con SHA-256 + sesiones con tokens en `user_sessions`
- Tokens caducan a 24h
- Roles aplicados a nivel de aplicación (8 niveles)
- Audit log completo de cambios
- CORS configurado en backend
- HTTPS recomendado para producción

## Escalabilidad

Diseñado para:
- 1-8 tatamis simultáneos
- 500-1500 competidores por evento
- 20-50 clientes WebSocket simultáneos
- 100 mensajes/segundo agregados

Probado en hardware modesto (i5 + 8GB RAM gestiona 8 tatamis sin problema).

## Dependencias críticas

| Paquete | Versión | Por qué |
|---------|---------|---------|
| `fastify` | ^5.0 | Web server |
| `@fastify/websocket` | ^11.0 | WS nativo |
| `drizzle-orm` | ^0.36 | ORM type-safe |
| `@libsql/client` | ^0.14 | SQLite con prebuilt |
| `nanoid` | ^5.0 | IDs URL-safe |
| `zod` | ^3.23 | Validación |
| `svelte` | ^5.0 | UI con runes |
| `@sveltejs/kit` | ^2.10 | Framework SvelteKit |
| `tailwindcss` | ^4.0 | Utility CSS |
| `vite` | ^5.4 | Dev server |
