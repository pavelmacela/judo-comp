<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { api } from '$lib/utils/api';
  import { USBScale, BarcodeScanner } from '$lib/utils/hardware';

  let competitions = $state<any[]>([]);
  let registrations = $state<any[]>([]);
  let categories = $state<any[]>([]);
  let selectedCompId = $state('');
  let filterCategory = $state('');
  let filterStatus = $state<string>('all');
  let weighInModal = $state<any | null>(null);
  let weightInput = $state<number>(0);
  let message = $state('');

  // Hardware
  let scale = $state<USBScale | null>(null);
  let scanner = $state<BarcodeScanner | null>(null);
  let scaleConnected = $state(false);
  let scannerActive = $state(false);
  let lastScannedCode = $state('');

  onMount(async () => {
    competitions = await api.get('/competitions');
    if (competitions.length > 0) {
      selectedCompId = competitions[0].id;
      await loadData();
    }
  });

  async function loadData() {
    if (!selectedCompId) return;
    [registrations, categories] = await Promise.all([
      api.get(`/weighin?competitionId=${selectedCompId}`),
      api.get(`/categories?competitionId=${selectedCompId}`),
    ]);
  }

  function getFiltered() {
    let list = registrations;
    if (filterCategory) list = list.filter(r => r.categoryId === filterCategory);
    if (filterStatus !== 'all') list = list.filter(r => r.registrationStatus === filterStatus);
    return list;
  }

  function openWeighIn(reg: any) {
    weighInModal = reg;
    weightInput = reg.competitor?.weightKg || 0;
  }

  async function submitWeighIn(passed: boolean) {
    if (!weighInModal) return;

    const result: any = await api.post('/weighin/check', {
      registrationId: weighInModal.id,
      weighInKg: weightInput,
      passed,
    });

    if (result.warning) {
      message = `⚠ ${result.warning}`;
    } else {
      message = passed ? '✓ Pesaje OK' : '✗ Pesaje fallido';
    }

    weighInModal = null;
    await loadData();
  }

  async function connectScale() {
    try {
      scale = new USBScale();
      await scale.connect(9600);
      scaleConnected = true;
      message = '✓ Bascula USB conectada';
      // Auto-fill weight when scale changes
      $effect(() => {
        if (scale && scale.weight && weighInModal) weightInput = scale.weight;
      });
    } catch (e: any) { message = `Error bascula: ${e.message}`; }
  }

  function startScanner() {
    if (!scanner) {
      scanner = new BarcodeScanner();
      scanner.onScan(async (code) => {
        lastScannedCode = code;
        // Find competitor by license number or accreditation
        try {
          const result: any = await api.get(`/competitors?search=${encodeURIComponent(code)}`);
          if (result.length > 0) {
            const comp = result[0];
            const reg = registrations.find(r => r.competitorId === comp.id);
            if (reg) {
              openWeighIn(reg);
              message = `🔍 Escaneado: ${comp.lastName}, ${comp.firstName}`;
            } else {
              message = `Competidor encontrado pero no inscrito`;
            }
          } else {
            message = `Codigo no encontrado: ${code}`;
          }
        } catch (e: any) { message = `Error: ${e.message}`; }
      });
    }
    scanner.start();
    scannerActive = true;
    message = '✓ Lector de codigos activo - escanea licencia o acreditacion';
  }

  function stopScanner() {
    scanner?.stop();
    scannerActive = false;
  }

  function statusColor(status: string) {
    if (status === 'weighed_in') return 'bg-green-700 text-white';
    if (status === 'weight_failed') return 'bg-red-700 text-white';
    if (status === 'no_show') return 'bg-slate-700 text-slate-300';
    return 'bg-yellow-600 text-white';
  }

  function getCategoryLabel(id: string) {
    return categories.find(c => c.id === id)?.name || id;
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-6xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Pesaje (Weigh-in)</h1>
      <a href="/" class="text-slate-400 hover:text-white transition">Dashboard</a>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded mb-4">{message}</div>
    {/if}

    <!-- Hardware status -->
    <div class="flex gap-3 mb-4 items-center bg-slate-800 rounded-lg p-3 border border-slate-700">
      <span class="text-slate-300 text-sm">Hardware:</span>
      <button onclick={connectScale} disabled={scaleConnected}
        class="bg-cyan-700 hover:bg-cyan-600 disabled:bg-slate-700 text-white px-3 py-1 rounded text-sm">
        {scaleConnected ? '✓ Bascula USB conectada' : '⚖ Conectar Bascula USB'}
      </button>
      {#if scaleConnected && scale?.weight}
        <span class="text-cyan-400 font-mono">→ {scale.weight}kg</span>
      {/if}
      <button onclick={() => scannerActive ? stopScanner() : startScanner()}
        class="bg-purple-700 hover:bg-purple-600 text-white px-3 py-1 rounded text-sm">
        {scannerActive ? '✓ Lector activo' : '🔍 Activar Lector Codigo'}
      </button>
      {#if lastScannedCode}
        <span class="text-purple-400 font-mono text-xs">Ultimo: {lastScannedCode}</span>
      {/if}
    </div>

    <div class="flex gap-3 mb-4 flex-wrap">
      <select bind:value={selectedCompId} onchange={loadData} class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700">
        {#each competitions as comp}<option value={comp.id}>{comp.name}</option>{/each}
      </select>
      <select bind:value={filterCategory} class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700">
        <option value="">Todas las categorias</option>
        {#each categories as cat}<option value={cat.id}>{cat.name}</option>{/each}
      </select>
      <select bind:value={filterStatus} class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700">
        <option value="all">Todos</option>
        <option value="registered">Pendientes</option>
        <option value="weighed_in">Pesaje OK</option>
        <option value="weight_failed">Fallidos</option>
        <option value="no_show">No presentado</option>
      </select>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-4 gap-4 mb-4">
      <div class="bg-slate-800 rounded p-3 border border-slate-700">
        <p class="text-xs text-slate-400">Total</p>
        <p class="text-2xl font-bold text-white">{registrations.length}</p>
      </div>
      <div class="bg-slate-800 rounded p-3 border border-green-700">
        <p class="text-xs text-green-400">Pesados OK</p>
        <p class="text-2xl font-bold text-green-400">{registrations.filter(r => r.registrationStatus === 'weighed_in').length}</p>
      </div>
      <div class="bg-slate-800 rounded p-3 border border-red-700">
        <p class="text-xs text-red-400">Fallidos</p>
        <p class="text-2xl font-bold text-red-400">{registrations.filter(r => r.registrationStatus === 'weight_failed').length}</p>
      </div>
      <div class="bg-slate-800 rounded p-3 border border-yellow-600">
        <p class="text-xs text-yellow-400">Pendientes</p>
        <p class="text-2xl font-bold text-yellow-400">{registrations.filter(r => r.registrationStatus === 'registered').length}</p>
      </div>
    </div>

    <!-- Table -->
    <div class="bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
      <table class="w-full text-sm">
        <thead class="bg-slate-700 text-slate-300 text-left">
          <tr>
            <th class="px-3 py-2">Estado</th>
            <th class="px-3 py-2">Competidor</th>
            <th class="px-3 py-2">Club</th>
            <th class="px-3 py-2">Categoria</th>
            <th class="px-3 py-2">Peso categoria</th>
            <th class="px-3 py-2">Peso real</th>
            <th class="px-3 py-2">Accion</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-700">
          {#each getFiltered() as reg}
            <tr>
              <td class="px-3 py-2">
                <span class="px-2 py-1 text-xs rounded {statusColor(reg.registrationStatus)}">
                  {reg.registrationStatus}
                </span>
              </td>
              <td class="px-3 py-2 text-white">{reg.competitor?.lastName}, {reg.competitor?.firstName}</td>
              <td class="px-3 py-2 text-slate-300">{reg.club?.abbreviation || '-'}</td>
              <td class="px-3 py-2 text-slate-300">{getCategoryLabel(reg.categoryId)}</td>
              <td class="px-3 py-2 text-slate-400 text-xs">
                {reg.category?.weightMinKg ? '+' + reg.category.weightMinKg : ''}
                {reg.category?.weightMaxKg ? '-' + reg.category.weightMaxKg : '+'}
              </td>
              <td class="px-3 py-2 text-white font-bold">{reg.weighInKg ? reg.weighInKg + 'kg' : '-'}</td>
              <td class="px-3 py-2">
                <button onclick={() => openWeighIn(reg)} class="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs">
                  Pesar
                </button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>

{#if weighInModal}
  <div class="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
    <div class="bg-slate-800 rounded-xl p-6 max-w-md w-full border border-slate-600">
      <h2 class="text-xl font-bold text-white mb-2">{weighInModal.competitor?.lastName}, {weighInModal.competitor?.firstName}</h2>
      <p class="text-slate-400 text-sm mb-4">{getCategoryLabel(weighInModal.categoryId)}</p>

      <div class="mb-4">
        <label class="block text-slate-300 text-sm mb-2">Peso real (kg)</label>
        <input type="number" step="0.01" bind:value={weightInput} autofocus
          class="w-full bg-slate-700 text-white text-3xl font-bold text-center px-4 py-3 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" />
      </div>

      <div class="grid grid-cols-3 gap-3">
        <button onclick={() => submitWeighIn(true)} class="bg-green-600 hover:bg-green-700 text-white py-3 rounded font-bold">
          ✓ OK
        </button>
        <button onclick={() => submitWeighIn(false)} class="bg-red-600 hover:bg-red-700 text-white py-3 rounded font-bold">
          ✗ Fallido
        </button>
        <button onclick={() => weighInModal = null} class="bg-slate-700 hover:bg-slate-600 text-white py-3 rounded">
          Cancelar
        </button>
      </div>
    </div>
  </div>
{/if}
