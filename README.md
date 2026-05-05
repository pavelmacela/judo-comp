# JudoComp v1.0.0

Sistema profesional de gestión de competiciones de judo. Diseñado para igualar y superar a [ippon.org](http://www.ippon.org/draw/) con arquitectura web moderna.

> Funciona en red local sin internet, soporta hasta 8 tatamis simultáneos, marcador en tiempo real con latencia <100ms, brackets oficiales IJF (KO / Last 8 Repechage / Double Repechage / Complete Repechage / Round Robin), competiciones individuales y por equipos, integraciones de hardware (báscula USB, lector de códigos), exportación oficial RFEJYDA/IJF, backups automáticos a USB, notificaciones por email a clubes, auditoría completa.

---

## Stack tecnológico

| Componente | Tecnología |
|------------|-----------|
| **Backend** | Node.js 22 + Fastify 5 + WebSocket |
| **Frontend** | SvelteKit 2 + Svelte 5 + Tailwind CSS 4 |
| **Base de datos** | SQLite (libsql) con WAL mode |
| **ORM** | Drizzle ORM |
| **Tiempo real** | WebSocket nativo con resync por buffer |
| **Hardware** | Web Serial API + barcode keyboard |
| **PDF** | HTML imprimible (sin dependencia binaria) |
| **Build** | pnpm workspaces + Turborepo |

---

## Inicio rápido

```bash
# 1. Requisitos: Node.js 22+ y pnpm 10+
node --version    # v22 o v24
pnpm --version    # v10+

# 2. Instalar dependencias
pnpm install

# 3. Generar y aplicar migraciones de DB
cd apps/server
npx drizzle-kit generate
cd ../..

# 4. Arrancar (dos terminales)
# Terminal 1: backend (puerto 3000)
cd apps/server && npx tsx src/main.ts

# Terminal 2: frontend (puerto 5173)
cd apps/web && npx vite dev --port 5173
```

Abrir `http://localhost:5173`. Login por defecto: **admin / admin1234**

Para uso en LAN: el servidor se anuncia en `http://<ip-servidor>:3000`. Otros equipos conectan vía navegador a esa URL.

---

## Documentación

| Documento | Descripción |
|-----------|-------------|
| [FEATURES.md](docs/FEATURES.md) | Lista exhaustiva de todas las funcionalidades |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Arquitectura del sistema, base de datos, módulos |
| [API.md](docs/API.md) | Referencia completa de endpoints REST + WebSocket |
| [SETUP.md](docs/SETUP.md) | Instalación detallada paso a paso, despliegue LAN |

---

## Aplicaciones disponibles

JudoComp incluye **8 aplicaciones independientes** accesibles desde un solo servidor:

| App | URL | Descripción |
|-----|-----|-------------|
| **Administración** | `/` | Panel principal con launcher |
| **Operador Tatami** | `/tatami/[1-8]` | Control marcador con teclado |
| **Marcador Público** | `/display/scoreboard/[1-8]` | Pantalla pública fullscreen TV/proyector |
| **Fight Order Board** | `/display/fight-order` | Progreso 8 tatamis con barras |
| **Next (Megafonía)** | `/display/next` | Próximos combates por tatami |
| **Coach Assist** | `/coach` | Vista filtrada por club |
| **Categorías Tatami** | `/display/categories` | Grid categorías por tatami |
| **Web Federación** | `/public/[id]` | Naciones, Resultados, Medallas, Estadísticas, PDFs |

---

## Funcionalidades principales

### Sistemas de competición (igual que ippon.org)
- KO-system, Last 8 Repechage, Double Repechage, Complete Repechage, Round Robin
- Seeding 8 / 4 / ninguno (IJF World Ranking)
- Small numbers (2-5 judoka): best of three, one final, round robin, semis+bronze, pool 2+3
- Competiciones por equipos (mixto, masculino, femenino, 5 o 7 slots)

### Tiempo real
- WebSocket nativo con reconexión automática
- Timer de combate con `performance.now()` (sin drift)
- Buffer de eventos en cliente para operación offline
- Resync automático al reconectar
- mDNS para auto-discovery en LAN

### Hardware (browser-based, sin instalación)
- Báscula USB serial via Web Serial API
- Lector códigos de barras (keyboard wedge)
- Impresora térmica via window.print

### Exportaciones
- PDF: actas, brackets, medallero, listas de pesaje, hojas de combate, certificados, naciones
- XML: RFEJYDA, IJF (compatible federación oficial)
- JSON: archivado completo de eventos
- CSV: importación masiva de competidores

### Profesional
- Backups automáticos a USB cada N minutos
- Detección automática de USB insertados
- Notificaciones por email a clubes con resultados
- Auditoría completa de cambios
- Login por roles (admin / mesa / tatami / pesaje / coach / referee / viewer)

### Diferenciación frente a ippon.org
- Distribución IA con tiempos de descanso entre combates
- Predicción duración torneo en vivo
- Detección automática de solapamientos (mismo competidor en 2 tatamis)
- Detección de errores de inscripción (licencias caducadas, datos faltantes)
- QR público imprimible para espectadores
- Drag & drop visual para reordenar combates
- Multi-idioma (ES / EN / FR)

---

## Estructura del repositorio

```
judo-comp/
├── apps/
│   ├── server/              Backend Fastify
│   └── web/                 Frontend SvelteKit
├── packages/
│   ├── shared/              Tipos, constantes, validación Zod
│   └── db-schema/           Schema Drizzle ORM (27 tablas)
├── docs/                    Documentación
├── package.json
└── README.md
```

---

## Estado del proyecto

| Versión | Estado | Notas |
|---------|--------|-------|
| **v1.0.0** | Producción | Todas las funciones core, hardware, federación, backups |

---

## Licencia

MIT - Pavel — Uso libre para federaciones, clubes y organizadores.
