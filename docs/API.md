# API Reference - JudoComp v1.0.0

Base URL: `http://<servidor>:3000/api`
WebSocket: `ws://<servidor>:3000/ws`

---

## Autenticación

### `POST /auth/login`
Login con usuario/contraseña.

```json
// Request
{ "username": "admin", "password": "admin1234" }

// Response
{
  "token": "29ba4e1a...",
  "user": { "id": "...", "username": "admin", "displayName": "Administrador", "role": "admin" }
}
```

### `POST /auth/verify`
Verifica token de sesión.

### `POST /auth/logout`
Cierra sesión y elimina token.

### `GET /auth/users`
Lista de usuarios.

### `POST /auth/users`
Crea usuario (requiere rol admin).

---

## Competiciones

### `GET /competitions`
Lista todas.

### `GET /competitions/:id`
Detalle.

### `POST /competitions`
Crea. Campos: `name`, `dateStart`, `dateEnd?`, `locationCity?`, `competitionType` (`individual`/`team`/`mixed`), `matchDurationSeconds`, `goldenScoreEnabled`, etc.

### `PUT /competitions/:id`
Actualiza.

### `DELETE /competitions/:id`
Elimina (cascade).

### `POST /competitions/:id/tatamis`
Crea N tatamis. Body: `{ "count": 4 }` (1-8).

### `GET /competitions/:id/tatamis`
Lista tatamis del evento.

---

## Competidores

### `GET /competitors[?search=&clubId=]`
Lista con filtros.

### `GET /competitors/:id`
Detalle.

### `POST /competitors`
Crea uno. Campos: `firstName`, `lastName`, `sex`, `weightKg?`, `clubId?`, `licenseNumber?`, etc.

### `POST /competitors/bulk`
Importación masiva. Body: array de competidores.

### `DELETE /competitors/:id`
Elimina.

### `GET /competitors/clubs/list`
Lista clubes.

### `POST /competitors/clubs`
Crea club. Campos: `name`, `abbreviation?`, `region?`, `country?`, etc.

---

## Categorías

### `GET /categories[?competitionId=]`
Lista.

### `POST /categories`
Crea. Campos clave: `name`, `ageGroup`, `sex`, `weightMinKg?`, `weightMaxKg?`, `competitionSystem` (5 sistemas), `seedingMethod` (4 opciones), `smallNumbers2`, `smallNumbers3`, `smallNumbers4`, `smallNumbers5`, `isTeamCompetition`, `teamWeightSlots?`.

### `GET /categories/:id/registrations`
Inscritos en una categoría.

### `POST /categories/:id/register`
Inscribe competidor. Body: `{ "competitorId": "...", "seedNumber?": 1 }`.

---

## Brackets

### `POST /brackets/generate`
Genera cuadro. Body: `{ "categoryId": "..." }`. Detecta automáticamente:
- Sistema (KO / Last 8 Repechage / Double / Complete / Round Robin)
- Seeding (8/4/none)
- Small numbers (2-5 judoka)

### `GET /brackets/matches?categoryId=...`
Lista combates de la categoría.

### `GET /brackets/slots?categoryId=...`
Estructura de bracket.

---

## Tatamis y scheduling

### `GET /tatamis[?competitionId=]`
Lista.

### `GET /tatamis/:id/queue`
Cola de combates.

### `POST /tatamis/:id/assign`
Asigna combate. Body: `{ "matchId": "...", "position?": 3 }`.

### `POST /tatamis/:id/assign-category`
Asigna categoría completa. Body: `{ "categoryId": "..." }`.

### `PUT /tatamis/:id/reorder`
Reordena cola. Body: `{ "matchIds": ["id1", "id2", ...] }`.

### `POST /tatamis/smart-distribute`
**Distribución IA**. Body:
```json
{
  "competitionId": "...",
  "minRestSeconds": 600,        // Descanso mínimo entre combates mismo competidor
  "avgMatchSeconds": 240,
  "transitionSeconds": 30
}
```
Returns: stats por tatami, conflictos detectados, duración estimada.

---

## Resultados

### `GET /results[?competitionId=&categoryId=]`

### `POST /results/generate`
Body: `{ "categoryId": "..." }`. Genera podio (oro/plata/bronce x2).

### `GET /results/club-rankings?competitionId=...`

### `POST /results/calculate-club-rankings`
Body: `{ "competitionId": "..." }`. Calcula medallero.

---

## Pesaje

### `GET /weighin?competitionId=[&categoryId=]`

### `POST /weighin/check`
Body: `{ "registrationId": "...", "weighInKg": 65.4, "passed": true }`. Devuelve `warning` si fuera de límites de categoría.

### `POST /weighin/no-show`
Body: `{ "registrationId": "..." }`.

---

## Árbitros

### `GET /referees`
### `POST /referees`
Body: `{ "refereeNumber": "ES-001", "firstName": "...", "lastName": "...", "country": "ES", "level": "national" }`.

### `DELETE /referees/:id`

### `GET /referees/assignments?competitionId=...`

### `POST /referees/assignments`
Body: `{ "competitionId": "...", "refereeId": "...", "tatamiId": "...", "role": "center"|"side" }`.

### `POST /referees/auto-distribute`
Body: `{ "competitionId": "..." }`. Asigna automáticamente 3 árbitros por tatami.

---

## Acreditaciones

### `GET /accreditations?competitionId=...`

### `POST /accreditations/generate-all`
Body: `{ "competitionId": "..." }`. Genera badges para todos competidores y árbitros.

### `GET /accreditations/print/:id`
HTML imprimible (badge con QR).

---

## Equipos

### `GET /teams[?competitionId=&categoryId=]`
### `POST /teams`
Body: `{ "competitionId": "...", "categoryId?": "...", "name": "...", "clubId?": "...", "region?": "...", "coachName?": "..." }`.

### `DELETE /teams/:id`

### `POST /teams/:teamId/members`
Body: `{ "competitorId": "...", "weightSlot": "M-73", "position": 1, "isReserve?": false }`.

### `DELETE /teams/members/:id`

### `POST /teams/generate-bracket`
Body: `{ "categoryId": "..." }`. Genera bracket equipos + combates individuales por slot.

### `GET /teams/matches?categoryId=...`

### `POST /teams/matches/:teamMatchId/update`
Body: `{ "team1Wins": 3, "team2Wins": 2 }`.

---

## Backups

### `GET /backup`
Lista snapshots.

### `POST /backup/manual`
Body: `{ "competitionId?": "..." }`.

### `GET /backup/usb-status`
Detecta USBs conectados.

### `POST /backup/copy-to-usb`
Backup + copia a todos USBs detectados.

### `POST /backup/auto-start`
Body: `{ "intervalMinutes": 5, "copyToUSB": true }`.

### `POST /backup/auto-stop`

---

## Notificaciones

### `GET /notifications/config`
### `POST /notifications/config`
Body: `{ "host", "port", "secure", "user", "pass", "from" }`.

### `POST /notifications/test`
Body: `{ "to": "email@..." }`.

### `POST /notifications/send-results`
Body: `{ "competitionId": "..." }`. Envía email a cada club con sus resultados.

---

## Federación

### `GET /federation/export-xml?competitionId=&format=rfejyda|ijf`
Descarga XML.

### `POST /federation/upload`
Body: `{ "competitionId", "endpoint", "apiKey?", "format?" }`. Sube XML a federación.

---

## Auditoría

### `GET /audit?competitionId=&tableName=&limit=200`
Últimos cambios con usuario y diff.

### `GET /audit/:id`
Detalle entrada.

---

## Analytics

### `GET /analytics/predict-duration?competitionId=...`
Predicción de duración basada en datos en vivo.

### `GET /analytics/overlaps?competitionId=...`
Solapamientos (mismo competidor en 2 tatamis).

### `GET /analytics/suggest-rebalance?competitionId=...`
Sugerencias de reasignación de tatamis.

### `GET /analytics/data-quality?competitionId=...`
Errores de datos (licencias caducadas, datos faltantes).

---

## Export PDFs

Todas devuelven HTML imprimible (window.print → PDF):

- `GET /export/pdf/results?competitionId=...`
- `GET /export/pdf/medals?competitionId=...`
- `GET /export/pdf/competitors?competitionId=...`
- `GET /export/pdf/brackets?competitionId=...`
- `GET /export/pdf/referees?competitionId=...`
- `GET /export/pdf/nations?competitionId=...`
- `GET /export/pdf/contest-sheet?categoryId=...`
- `GET /export/pdf/weighin?competitionId=&categoryId=...`

---

## Archives (eventos completos)

### `GET /archives`
Lista archivos guardados.

### `POST /archives/export`
Body: `{ "competitionId": "...", "archiveName?": "..." }`. Genera JSON con todo.

### `GET /archives/download/:id`
Descarga JSON.

### `POST /archives/import`
Body: `{ "content": "<json>" }`. Importa evento completo.

### `DELETE /archives/:id`

---

## Health

### `GET /health`
```json
{ "status": "ok", "timestamp": "...", "clients": 5, "version": "1.0.0" }
```

---

## WebSocket

### Conexión
```javascript
const ws = new WebSocket('ws://servidor:3000/ws');
ws.send(JSON.stringify({ type: 'AUTH', payload: { role: 'operator', tatamiId: 1, token: '...' } }));
```

### Mensajes cliente → servidor

| Tipo | Payload | Uso |
|------|---------|-----|
| `AUTH` | `{ role, tatamiId, token }` | Autenticación inicial |
| `SUBSCRIBE_TATAMI` | `{ tatamiId }` | Suscribir a canal |
| `SCORE_ACTION` | `{ fightId, action, color, timerAtMs }` | Acción de puntuación |
| `TIMER_ACTION` | `{ fightId, action, adjustMs? }` | Control timer |
| `FIGHT_ACTION` | `{ fightId, action }` | Estado combate (CALL/START/END/CANCEL) |
| `RESYNC_REQUEST` | `{ lastServerSeq, tatamiId }` | Resincronización tras desconexión |

### Mensajes servidor → cliente

| Tipo | Cuándo |
|------|--------|
| `AUTH_OK` | Tras AUTH exitoso |
| `QUEUE_SNAPSHOT` | Tras SUBSCRIBE_TATAMI |
| `QUEUE_UPDATE` | Cola cambia |
| `FIGHT_START` | Combate empieza |
| `FIGHT_END` | Combate termina |
| `SCORE_UPDATE` | Cualquier cambio puntuación |
| `TIMER_UPDATE` | Timer cambia estado |
| `RESYNC_RESPONSE` | Tras RESYNC_REQUEST |

### Acciones SCORE_ACTION
`IPPON`, `WAZAARI`, `SHIDO`, `HANSOKU_MAKE`, `OSAEKOMI_START`, `OSAEKOMI_STOP`, `MEDICAL_START`, `MEDICAL_END`, `UNDO`

### Acciones TIMER_ACTION
`START`, `STOP`, `GOLDEN_SCORE`, `ADJUST`

### Acciones FIGHT_ACTION
`CALL`, `START`, `END`, `CANCEL`

### Color
`white` (competidor 1) o `blue` (competidor 2)
