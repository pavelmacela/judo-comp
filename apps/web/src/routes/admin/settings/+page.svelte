<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitions = $state<any[]>([]);
  let selectedCompId = $state('');
  let smtpConfig = $state({ host: 'smtp.gmail.com', port: 587, secure: false, user: '', pass: '', from: '' });
  let smtpConfigured = $state(false);
  let testEmail = $state('');
  let usbDrives = $state<string[]>([]);
  let backupAutoEnabled = $state(false);
  let backupInterval = $state(5);
  let federationEndpoint = $state('');
  let federationApiKey = $state('');
  let backupsList = $state<any[]>([]);
  let message = $state('');

  onMount(async () => {
    competitions = await api.get('/competitions');
    if (competitions.length > 0) selectedCompId = competitions[0].id;
    await Promise.all([loadSmtpStatus(), checkUSB(), loadBackups()]);
  });

  async function loadSmtpStatus() {
    const r: any = await api.get('/notifications/config');
    smtpConfigured = r.configured;
    if (smtpConfigured) {
      smtpConfig.host = r.host;
      smtpConfig.port = r.port;
      smtpConfig.from = r.from;
    }
  }

  async function saveSmtp() {
    try {
      await api.post('/notifications/config', smtpConfig);
      message = '✓ SMTP configurado';
      smtpConfigured = true;
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  async function sendTest() {
    try {
      await api.post('/notifications/test', { to: testEmail });
      message = '✓ Email de prueba enviado';
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  async function sendResults() {
    try {
      const r: any = await api.post('/notifications/send-results', { competitionId: selectedCompId });
      message = `✓ Enviados: ${r.sent} | Fallidos: ${r.failed}`;
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  async function checkUSB() {
    try {
      const r: any = await api.get('/backup/usb-status');
      usbDrives = r.drives || [];
    } catch {}
  }

  async function loadBackups() {
    backupsList = await api.get('/backup');
  }

  async function manualBackup() {
    try {
      const r: any = await api.post('/backup/manual', { competitionId: selectedCompId });
      message = `✓ Backup creado: ${r.filename} (${Math.round(r.size / 1024)}KB)`;
      await loadBackups();
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  async function copyToUSB() {
    try {
      const r: any = await api.post('/backup/copy-to-usb', {});
      message = `✓ Copiado a ${r.copiedTo.length} dispositivo(s) USB`;
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  async function startAutoBackup() {
    try {
      await api.post('/backup/auto-start', { intervalMinutes: backupInterval, copyToUSB: true });
      backupAutoEnabled = true;
      message = `✓ Backup automatico cada ${backupInterval} min`;
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  async function stopAutoBackup() {
    await api.post('/backup/auto-stop', {});
    backupAutoEnabled = false;
    message = '✓ Backup automatico detenido';
  }

  async function uploadFederation() {
    try {
      const r: any = await api.post('/federation/upload', {
        competitionId: selectedCompId, endpoint: federationEndpoint, apiKey: federationApiKey,
      });
      message = `✓ Subido (${r.xmlSize} bytes)`;
    } catch (e: any) { message = `Error: ${e.message}`; }
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-5xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Configuracion del Sistema</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded mb-4">{message}</div>
    {/if}

    <select bind:value={selectedCompId} class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700 mb-6">
      {#each competitions as comp}<option value={comp.id}>{comp.name}</option>{/each}
    </select>

    <!-- Email/SMTP -->
    <div class="bg-slate-800 rounded-lg p-6 border border-slate-700 mb-4">
      <h2 class="text-white text-lg font-bold mb-3">📧 Notificaciones por Email (SMTP)</h2>
      <p class="text-slate-400 text-sm mb-3">
        Envia automaticamente los resultados a cada club al terminar la competicion.
        Estado: <span class={smtpConfigured ? 'text-green-400' : 'text-yellow-400'}>{smtpConfigured ? 'Configurado' : 'No configurado'}</span>
      </p>
      <div class="grid grid-cols-2 gap-3 mb-3">
        <input bind:value={smtpConfig.host} placeholder="Servidor SMTP" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
        <input type="number" bind:value={smtpConfig.port} placeholder="Puerto" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
        <input bind:value={smtpConfig.user} placeholder="Usuario" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
        <input type="password" bind:value={smtpConfig.pass} placeholder="Contraseña" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
        <input bind:value={smtpConfig.from} placeholder='From: "Federacion <noreply@fed.es>"' class="bg-slate-700 text-white px-3 py-2 rounded text-sm col-span-2" />
      </div>
      <div class="flex gap-2">
        <button onclick={saveSmtp} class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm">Guardar config</button>
        <input bind:value={testEmail} placeholder="email@destino.com" class="bg-slate-700 text-white px-3 py-1 rounded text-sm flex-1" />
        <button onclick={sendTest} class="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded text-sm">Enviar test</button>
        <button onclick={sendResults} class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm">Enviar resultados a clubes</button>
      </div>
    </div>

    <!-- Backups -->
    <div class="bg-slate-800 rounded-lg p-6 border border-slate-700 mb-4">
      <h2 class="text-white text-lg font-bold mb-3">💾 Backups</h2>
      <p class="text-slate-400 text-sm mb-3">
        USB detectados: <span class="text-green-400">{usbDrives.length}</span>
        {#if usbDrives.length > 0}<span class="text-slate-500"> ({usbDrives.join(', ')})</span>{/if}
      </p>
      <div class="flex gap-2 mb-4 items-center">
        <button onclick={manualBackup} class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm">Backup manual</button>
        <button onclick={copyToUSB} disabled={usbDrives.length === 0}
          class="bg-cyan-600 hover:bg-cyan-700 disabled:bg-slate-700 text-white px-4 py-2 rounded text-sm">📥 Copiar a USB</button>
        <button onclick={checkUSB} class="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded text-sm">Refrescar USB</button>
      </div>

      <div class="border-t border-slate-700 pt-3">
        <p class="text-slate-300 text-sm mb-2">Backup automatico:</p>
        <div class="flex gap-2 items-center">
          <input type="number" bind:value={backupInterval} min="1" max="60"
            class="bg-slate-700 text-white px-3 py-1 rounded text-sm w-20" />
          <span class="text-slate-400 text-sm">minutos</span>
          {#if backupAutoEnabled}
            <button onclick={stopAutoBackup} class="bg-red-700 hover:bg-red-800 text-white px-4 py-2 rounded text-sm">Detener auto</button>
          {:else}
            <button onclick={startAutoBackup} class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm">Iniciar auto-backup</button>
          {/if}
          <span class="text-xs text-slate-500">{backupsList.length} backups guardados</span>
        </div>
      </div>
    </div>

    <!-- Federation -->
    <div class="bg-slate-800 rounded-lg p-6 border border-slate-700 mb-4">
      <h2 class="text-white text-lg font-bold mb-3">🏛 Sincronizacion Federacion</h2>
      <p class="text-slate-400 text-sm mb-3">Envia resultados oficiales a la federacion en formato XML (RFEJYDA / IJF)</p>
      <div class="flex gap-2 mb-3 items-center">
        <a href="/api/federation/export-xml?competitionId={selectedCompId}&format=rfejyda" target="_blank"
          class="bg-red-700 hover:bg-red-800 text-white px-4 py-2 rounded text-sm">📥 Descargar XML RFEJYDA</a>
        <a href="/api/federation/export-xml?competitionId={selectedCompId}&format=ijf" target="_blank"
          class="bg-orange-700 hover:bg-orange-800 text-white px-4 py-2 rounded text-sm">📥 Descargar XML IJF</a>
      </div>
      <div class="grid grid-cols-2 gap-3 mb-3">
        <input bind:value={federationEndpoint} placeholder="Endpoint federacion (https://...)" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
        <input bind:value={federationApiKey} placeholder="API Key" type="password" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
      </div>
      <button onclick={uploadFederation} disabled={!federationEndpoint}
        class="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 text-white px-4 py-2 rounded text-sm">📤 Subir a Federacion</button>
    </div>
  </div>
</div>
