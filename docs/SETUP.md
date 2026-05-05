# Instalación y despliegue - JudoComp v1.0.0

## Requisitos

- **Node.js 22+** (https://nodejs.org)
- **pnpm 10+** (`npm install -g pnpm`)
- **Sistema operativo**: Windows 10/11, macOS 12+, Linux (Ubuntu 22+)
- **RAM**: mínimo 4GB (8GB recomendado para 8 tatamis)
- **Red**: switch Gigabit recomendado

## Instalación local

### 1. Clonar el repositorio

```bash
git clone https://github.com/<usuario>/judo-comp.git
cd judo-comp
```

### 2. Instalar dependencias

```bash
pnpm install
```

### 3. Generar migraciones de base de datos

```bash
cd apps/server
npx drizzle-kit generate
cd ../..
```

### 4. Arrancar el servidor

```bash
# Terminal 1 - Backend (puerto 3000)
cd apps/server
npx tsx src/main.ts

# Terminal 2 - Frontend (puerto 5173)
cd apps/web
npx vite dev --port 5173
```

### 5. Acceder

- Dashboard: http://localhost:5173
- Login: `admin / admin1234`

---

## Despliegue en LAN (competición real)

### Topología recomendada

```
              ┌────────────────────┐
              │  PC SERVIDOR       │ ← La máquina más potente
              │  (192.168.1.100)   │   Backend + Frontend + DB
              └─────────┬──────────┘
                        │
              ┌─────────┴──────────┐
              │  Switch Gigabit    │ ← NO usar Wi-Fi para tatamis
              │  (8-16 puertos)    │
              └─────────┬──────────┘
                        │
        ┌──────┬─────────┼─────────┬──────┐
        │      │         │         │      │
     [T1 op] [T2 op] [T3 op]  [T4 op]  [Mesa]
     Tablet  Tablet  Tablet   Tablet   Laptop
       │       │       │        │
     [TV 1] [TV 2]  [TV 3]   [TV 4]
     Marcador público con HDMI

     Wi-Fi opcional para:
     - Pesaje (USB scale + tablet)
     - Megafonía (display Next)
     - Coach Assist
     - QR público
```

### Pasos

1. **PC servidor**: instalar Node.js + clonar repo + instalar dependencias
2. **Configurar IP fija** del PC servidor (ej. `192.168.1.100`)
3. **Arrancar el servidor**:
   ```bash
   cd apps/server
   PORT=3000 HOST=0.0.0.0 npx tsx src/main.ts
   ```
4. **Build del frontend** (para producción):
   ```bash
   cd apps/web
   npx vite build
   # Servir el build con un servidor estático apuntando a /api → 192.168.1.100:3000
   ```
   O en desarrollo:
   ```bash
   cd apps/web
   npx vite dev --host 0.0.0.0 --port 5173
   ```
5. **Clientes**: abrir navegador en cualquier dispositivo de la LAN:
   - Operador tatami 1: `http://192.168.1.100:5173/tatami/1`
   - Marcador tatami 1: `http://192.168.1.100:5173/display/scoreboard/1`
   - Mesa central: `http://192.168.1.100:5173/`

### Firewall

Asegúrate de abrir los puertos:
- **3000** TCP (backend + WebSocket)
- **5173** TCP (frontend, solo si lo sirves separado)

```bash
# Windows
netsh advfirewall firewall add rule name="JudoComp" dir=in action=allow protocol=TCP localport=3000,5173

# Linux (ufw)
sudo ufw allow 3000/tcp
sudo ufw allow 5173/tcp
```

---

## Configuración inicial recomendada

Tras el primer arranque:

1. **Login** como `admin / admin1234`
2. **Cambiar contraseña** desde Settings (próximamente UI)
3. **Crear competición** desde "Eventos"
4. **Configurar tatamis** (1-8) al crear la competición
5. **Crear categorías** (auto-create con pesos oficiales españoles)
6. **Importar competidores** vía CSV o crear manualmente
7. **Inscribir** competidores a categorías
8. **Pesaje** (con báscula USB opcional)
9. **Generar brackets** desde Categorías
10. **Distribución IA** desde "Distribución" (con tiempos descanso)
11. **Asignar árbitros** (auto-distribución 3 por tatami)
12. **Generar acreditaciones**
13. **Iniciar competición** desde mesa central
14. **Abrir marcadores** (TV/proyector) y operadores (tablets)

---

## Hardware compatible

### Báscula USB (Web Serial API)
- Requiere Chrome 89+ o Edge 89+
- Conexión serial RS-232 → USB
- Velocidad por defecto: 9600 bps, 8N1
- Marcas testadas: cualquier báscula con salida serial estándar

### Lector códigos de barras
- Tipo "keyboard wedge" (la mayoría son así)
- Plug & play en USB
- El sistema detecta automáticamente al escanear (timing de teclas)

### Impresora térmica
- Cualquier impresora con drivers Windows/Mac/Linux
- Imprime via window.print() del navegador
- Recomendadas: Brother QL-820NWB (etiquetas), Epson TM-T20II (térmica recibos)

---

## Backups

### Manual
Settings → Backup → "Backup manual"

### Automático
Settings → Backup → configurar intervalo (5-60 min) → "Iniciar auto-backup"

### A USB
- Inserta cualquier USB en el PC servidor
- El sistema lo detecta en <30s
- Al hacer backup, copia automáticamente a `<USB>:/JudoComp-Backups/`

---

## Email (notificaciones a clubes)

1. Settings → Email/SMTP
2. Configurar:
   - **Gmail**: `smtp.gmail.com`, puerto `587`, secure `false`, usar [App Password](https://myaccount.google.com/apppasswords)
   - **Otro**: el de tu proveedor
3. "Enviar test" para verificar
4. Tras la competición: "Enviar resultados a clubes" envía email automáticamente a cada club con su tabla de medallas

> Nota: requiere instalar `nodemailer`. Si no está instalado, los emails se simulan en consola.
> ```bash
> pnpm --filter @judo-comp/server add nodemailer
> ```

---

## Sincronización con federación

1. Settings → Federación
2. **Descargar XML**: genera RFEJYDA o IJF compatible
3. **Subir a federación**: configura endpoint + API key

---

## Solución de problemas

### El servidor no arranca
- Verificar Node.js 22+: `node --version`
- Verificar pnpm: `pnpm --version`
- Borrar `node_modules` y reinstalar: `rm -rf node_modules && pnpm install`

### Migraciones fallan
```bash
cd apps/server
rm -rf src/db/migrations data/judo-comp.db
npx drizzle-kit generate
```

### El marcador no se actualiza
- Verificar conexión WebSocket en DevTools (F12 → Network → WS)
- Reiniciar el navegador (Ctrl+F5)
- Verificar firewall

### La báscula USB no conecta
- Solo funciona en Chrome/Edge sobre HTTPS o `localhost`
- Verificar drivers de la báscula
- Probar otro puerto USB

### Cambios no se reflejan
- En modo dev, Vite hace hot-reload automático
- Forzar refresh: Ctrl+Shift+R

---

## Producción

Para producción real recomendamos:
1. **HTTPS** con certificado (Let's Encrypt o autofirmado para LAN)
2. **Wrapper Tauri** para el operador del tatami (acceso completo a hardware)
3. **UPS** (sistema de alimentación ininterrumpida) en el PC servidor
4. **Switch Gigabit** dedicado, NO Wi-Fi para conexiones críticas
5. **Backup automático** activado desde inicio
6. **Auto-start** del servidor al arrancar el PC (systemd / Task Scheduler)

### Servicio Windows (Task Scheduler)
Crear tarea que ejecute al arrancar:
```
node "C:\judo-comp\apps\server\node_modules\tsx\dist\cli.mjs" "C:\judo-comp\apps\server\src\main.ts"
```

### Servicio Linux (systemd)
```ini
# /etc/systemd/system/judo-comp.service
[Unit]
Description=JudoComp Server
After=network.target

[Service]
WorkingDirectory=/home/judo/judo-comp/apps/server
ExecStart=/usr/bin/node --import tsx src/main.ts
Restart=always
User=judo

[Install]
WantedBy=multi-user.target
```
```bash
sudo systemctl enable judo-comp
sudo systemctl start judo-comp
```

---

## Soporte

GitHub Issues: https://github.com/<usuario>/judo-comp/issues
