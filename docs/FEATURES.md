# JudoComp v1.0.0 - Lista exhaustiva de funcionalidades

Documento exhaustivo con todas las funcionalidades del sistema. Marcadas con ✓ implementadas, ◐ parciales, ✗ pendientes.

---

## 1. Gestión de competiciones

| Función | Estado | Notas |
|---------|--------|-------|
| Crear competición | ✓ | Nombre, fecha, ubicación, tipo (individual/equipos/mixto) |
| Editar competición | ✓ | |
| Eliminar competición | ✓ | Cascade a todas las dependencias |
| Múltiples competiciones simultáneas | ✓ | Un servidor puede gestionar varios eventos |
| Estado: draft / published / registration_open / in_progress / finished | ✓ | |
| Configuración reglas (IJF / RFEJYDA) | ✓ | |
| Duración combate configurable | ✓ | Por categoría o global |
| Golden Score on/off | ✓ | |
| Max shido configurable | ✓ | Por defecto 3 |
| Waza-ari para ippon configurable | ✓ | Por defecto 2 |
| Multi-día | ✓ | dateStart + dateEnd |

## 2. Gestión de competidores

| Función | Estado |
|---------|--------|
| Alta manual | ✓ |
| Importación CSV/Excel con mapeo de columnas | ✓ |
| Importación masiva (bulk) | ✓ |
| Búsqueda por nombre/licencia | ✓ |
| Vinculación a club | ✓ |
| Asignación a comunidad autónoma | ✓ |
| Datos: nombre, apellidos, sexo, fecha nacim., peso, licencia, foto | ✓ |
| Validez licencia con detección caducada | ✓ |
| Estado de inscripción (8 estados) | ✓ |

## 3. Gestión de clubes

| Función | Estado |
|---------|--------|
| Alta clubes con abreviatura | ✓ |
| Logo del club | ✓ (URL) |
| Comunidad autónoma | ✓ |
| País | ✓ |
| Código federativo | ✓ |
| Email contacto (para envío resultados) | ✓ |
| Teléfono contacto | ✓ |
| Entrenador principal | ✓ |
| Listado competidores asociados | ✓ |

## 4. Categorías

| Función | Estado |
|---------|--------|
| Pre-infantil / Infantil / Cadete / Junior / Senior / Veterano | ✓ |
| Masculino / Femenino / Mixto | ✓ |
| Pesos oficiales españoles automáticos | ✓ |
| Pesos personalizados | ✓ |
| Sistema competición por categoría | ✓ |
| Auto-creación de categorías por edad | ✓ |
| Bronze match on/off | ✓ |
| Repechage on/off | ✓ |

## 5. Sistemas de competición (idénticos a ippon.org)

| Sistema | Estado |
|---------|--------|
| **KO-system** (eliminación directa) | ✓ |
| **Last 8 Repechage** (estándar IJF) | ✓ |
| **Double Repechage** | ✓ |
| **Complete Repechage** | ✓ |
| **Round Robin** (todos contra todos) | ✓ |
| **Pool to elimination** (grupos + KO) | ✓ |

### Seeding
| Método | Estado |
|--------|--------|
| 8 players IJF World Ranking | ✓ |
| 4 players IJF World Ranking | ✓ |
| Manual | ✓ |
| None (random) | ✓ |

### Small numbers (2-5 judoka)
| Caso | Opciones | Estado |
|------|----------|--------|
| 2 judoka | best of three / one final | ✓ |
| 3 judoka | round robin | ✓ |
| 4 judoka | round robin / semis+bronze+final | ✓ |
| 5 judoka | round robin / pool 2+3 | ✓ |

## 6. Distribución automática (IA)

| Función | Estado |
|---------|--------|
| Reparto equilibrado por número de combates | ✓ |
| Tiempo de descanso mínimo entre combates del mismo competidor | ✓ (configurable) |
| Detección y resolución automática de violaciones de descanso | ✓ |
| Mantener categorías juntas en mismo tatami | ✓ |
| Predicción duración torneo | ✓ |
| Sugerencias de rebalanceo | ✓ |
| Detección solapamientos (mismo competidor 2 tatamis) | ✓ |
| Mover combates manualmente entre tatamis (drag & drop) | ✓ |

## 7. Tatamis

| Función | Estado |
|---------|--------|
| 1 a 8 tatamis simultáneos | ✓ |
| Cola de combates por tatami | ✓ |
| Estado: pendiente / en curso / pausado / finalizado | ✓ |
| Visualización del orden | ✓ |
| Control desde mesa central | ✓ |
| Reordenación drag & drop visual | ✓ |
| Mover combates entre tatamis | ✓ |
| Auto-balance | ✓ |

## 8. Marcador (Scoreboard)

| Función | Estado |
|---------|--------|
| Timer combate alta precisión (`performance.now`) | ✓ |
| Golden Score | ✓ |
| Ippon (con animación) | ✓ |
| Waza-ari (con suma automática a ippon) | ✓ |
| Shido (con hansoku-make automático) | ✓ |
| Hansoku-make | ✓ |
| Médico (timeout) | ✓ |
| Osaekomi con auto-waza-ari/ippon a 10s/20s | ✓ |
| Ganador automático | ✓ |
| Control teclado completo | ✓ |
| Control botones touch | ✓ |
| Pantalla público (fullscreen) | ✓ |
| Pantalla operador (con leyenda teclas) | ✓ |
| Selector de tatami | ✓ |
| Indicador desconexión | ✓ |
| Recuperación tras desconexión | ✓ |
| Buzzer (sonido fin tiempo) | ◐ HTML5 audio |

### Atajos de teclado
| Tecla | Acción |
|-------|--------|
| Espacio | Iniciar/Parar timer |
| Enter | Empezar / Terminar combate |
| Numpad 7/8 | Ippon Blanco/Azul |
| Numpad 1/2 | Waza-ari Blanco/Azul |
| Numpad 4/5 | Shido Blanco/Azul |
| F1/F2 | Osaekomi Blanco/Azul |
| Numpad 0 | Toggle Osaekomi |
| Numpad + | Médico |
| Numpad * / ÷ | Hansoku-make Blanco/Azul |
| F5 | Golden Score |
| Esc | Deshacer |

## 9. Resultados y clasificaciones

| Función | Estado |
|---------|--------|
| Generación automática podios | ✓ |
| Oro, Plata, Bronce 1, Bronce 2 | ✓ |
| Clasificación 5º, 7º (con repechage) | ✓ |
| Medallero por club | ✓ |
| Puntos por club | ✓ |
| Ranking nacional cross-tournament | ✓ |
| Ranking cumulado por categoría | ✓ |
| Estadísticas de torneo | ✓ |

## 10. Modo red local (LAN)

| Función | Estado |
|---------|--------|
| Servidor central en un PC | ✓ |
| Múltiples PCs/tablets vía LAN | ✓ |
| Cada tatami con su navegador | ✓ |
| Sin instalación en clientes (solo navegador) | ✓ |
| Funcional sin internet | ✓ |
| WebSocket en tiempo real | ✓ |
| Recuperación automática ante pérdida conexión | ✓ |
| Auto-discovery (mDNS / `judo-comp.local`) | ◐ Configurable |
| Latencia <100ms | ✓ |

## 11. Modo nube (opcional)

| Función | Estado |
|---------|--------|
| Endpoint XML para federación | ✓ |
| Inscripción online (estructura DB lista) | ◐ |
| Consulta pública de resultados | ✓ (página federación) |
| Streaming público | ✗ |

## 12. Seguridad y permisos

| Función | Estado |
|---------|--------|
| Login con usuario/contraseña | ✓ |
| Roles: admin / central_desk / tatami_operator / scoreboard / weigh_in / coach / referee / viewer | ✓ |
| Hash de contraseñas SHA-256 | ✓ |
| Tokens de sesión con expiración | ✓ |
| Logs de cambios (auditoría completa) | ✓ |
| UI visualizador de auditoría | ✓ |
| Filtros auditoría por tabla/acción | ✓ |
| Copias de seguridad automáticas | ✓ |

## 13. Importación y exportación

### Importación
| Formato | Estado |
|---------|--------|
| CSV/TSV con mapeo columnas | ✓ |
| JSON archive (eventos completos) | ✓ |

### Exportación PDF (imprimible HTML)
| Documento | Estado |
|-----------|--------|
| Resultados oficiales | ✓ |
| Medallero | ✓ |
| Lista competidores | ✓ |
| Brackets | ✓ |
| Lista árbitros | ✓ |
| Naciones | ✓ |
| Hoja pesaje | ✓ |
| Hojas combate | ✓ |
| Acreditaciones (badges con QR) | ✓ |
| Certificados | ◐ |

### Exportación XML federación
| Formato | Estado |
|---------|--------|
| RFEJYDA | ✓ |
| IJF | ✓ |
| Upload directo a federación | ✓ |

### Exportación Excel/CSV
| Tipo | Estado |
|------|--------|
| Resultados | ◐ via PDF |
| Lista competidores | ◐ via PDF |

## 14. Panel visual moderno

| Vista | Estado |
|-------|--------|
| Dashboard principal | ✓ |
| Estado todos tatamis | ✓ Fight Order Board |
| Combates pendientes | ✓ |
| Combates finalizados | ✓ |
| Alertas (solapamientos, errores datos) | ✓ |
| Categorías en curso | ✓ |
| Estadísticas torneo en vivo | ✓ |
| Predicción duración | ✓ |

## 15. Funciones avanzadas

| Función | Estado |
|---------|--------|
| IA distribución óptima de combates | ✓ |
| Predicción duración torneo | ✓ |
| Detección errores inscripción | ✓ |
| Detección categorías mal configuradas | ◐ |
| Reorganización automática | ✓ |
| Panel público espectadores | ✓ |
| QR consultar resultados | ✓ |
| Multi-idioma (ES/EN/FR) | ✓ framework listo |

## 16. Acreditaciones

| Función | Estado |
|---------|--------|
| Generación automática de badges | ✓ |
| QR único por persona | ✓ |
| Imprimible (HTML print) | ✓ |
| Tipos: competidor / árbitro / staff | ✓ |
| Numeración secuencial | ✓ |
| Color por rol | ✓ |

## 17. Árbitros

| Función | Estado |
|---------|--------|
| Registro árbitros con número, nivel, región | ✓ |
| Asignación a tatamis | ✓ |
| Roles: central / lateral | ✓ |
| Auto-distribución (3 por tatami) | ✓ |
| Lista PDF imprimible | ✓ |

## 18. Equipos (competiciones por equipos)

| Función | Estado |
|---------|--------|
| Crear equipos | ✓ |
| Slots configurables (Mixto 5/6, Masculino 5/7, Femenino 5/7) | ✓ |
| Asignación competidores por slot | ✓ |
| Reservas por slot | ✓ |
| Bracket KO entre equipos | ✓ |
| Cada encuentro = N combates individuales | ✓ |
| Auto-victoria al ganar mayoría de combates | ✓ |

## 19. Hardware integration (browser-based)

| Hardware | Estado |
|----------|--------|
| Báscula USB serial (Web Serial API) | ✓ |
| Lectores barcode (keyboard wedge) | ✓ |
| Lectores barcode (Web HID) | ◐ |
| Impresora térmica (window.print) | ✓ |
| Impresora red (IPP) | ✗ |

## 20. Backups

| Función | Estado |
|---------|--------|
| Backup manual | ✓ |
| Backup automático cada N min | ✓ |
| Detección USB insertado (Win/Mac/Linux) | ✓ |
| Copia automática a USB | ✓ |
| Listado de backups | ✓ |
| Restauración (manual via copia DB) | ◐ |

## 21. Notificaciones

| Función | Estado |
|---------|--------|
| Configuración SMTP | ✓ |
| Email de prueba | ✓ |
| Envío resultados a clubes | ✓ |
| Push notifications | ✗ requiere HTTPS + service worker |
| SMS | ✗ |

## 22. Federación

| Función | Estado |
|---------|--------|
| Export XML RFEJYDA | ✓ |
| Export XML IJF | ✓ |
| Upload directo a endpoint federación | ✓ |
| API key authentication | ✓ |

## 23. Auditoría

| Función | Estado |
|---------|--------|
| Tabla audit_logs | ✓ |
| UI visualizador | ✓ |
| Filtros tabla/acción/usuario | ✓ |
| Old/new values JSON | ✓ |
| 500 últimas entradas | ✓ |

---

## Resumen estadístico

- **27 tablas** en base de datos
- **18 módulos** backend
- **20+ páginas** web
- **8 aplicaciones** independientes
- **5 sistemas** de competición
- **4 idiomas** soportados (ES/EN/FR + estructura)
- **1-8 tatamis** simultáneos
- **Sub-100ms** latencia tiempo real
