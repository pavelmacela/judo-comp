<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitions = $state<any[]>([]);
  let accreditations = $state<any[]>([]);
  let selectedCompId = $state('');
  let filter = $state('all');
  let message = $state('');

  onMount(async () => {
    competitions = await api.get('/competitions');
    if (competitions.length > 0) {
      selectedCompId = competitions[0].id;
      await loadData();
    }
  });

  async function loadData() {
    if (!selectedCompId) return;
    accreditations = await api.get(`/accreditations?competitionId=${selectedCompId}`);
  }

  async function generateAll() {
    try {
      const res: any = await api.post('/accreditations/generate-all', { competitionId: selectedCompId });
      message = `${res.generated} acreditaciones generadas`;
      await loadData();
    } catch (e: any) {
      message = `Error: ${e.message}`;
    }
  }

  function getFiltered() {
    if (filter === 'all') return accreditations;
    return accreditations.filter(a => a.personType === filter);
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-6xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Acreditaciones</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded mb-4">{message}</div>
    {/if}

    <div class="flex gap-3 mb-4">
      <select bind:value={selectedCompId} onchange={loadData}
        class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700">
        {#each competitions as comp}<option value={comp.id}>{comp.name}</option>{/each}
      </select>
      <select bind:value={filter} class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700">
        <option value="all">Todos ({accreditations.length})</option>
        <option value="competitor">Competidores ({accreditations.filter(a => a.personType === 'competitor').length})</option>
        <option value="referee">Arbitros ({accreditations.filter(a => a.personType === 'referee').length})</option>
      </select>
      <button onclick={generateAll}
        class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded">
        Generar todas
      </button>
    </div>

    <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
      {#each getFiltered() as acc}
        <div class="bg-slate-800 rounded-lg p-3 border border-slate-700 {acc.personType === 'referee' ? 'border-l-4 border-l-red-600' : 'border-l-4 border-l-blue-600'}">
          <p class="text-slate-400 text-xs uppercase">{acc.personType}</p>
          <p class="text-yellow-400 font-mono font-bold">{acc.badgeNumber}</p>
          <p class="text-white text-sm font-medium mt-1">{acc.person?.lastName}, {acc.person?.firstName}</p>
          <a href="/api/accreditations/print/{acc.id}" target="_blank"
            class="block mt-2 bg-slate-700 hover:bg-slate-600 text-white text-xs text-center py-1 rounded">
            🖨 Imprimir
          </a>
        </div>
      {/each}
    </div>

    {#if accreditations.length === 0}
      <p class="text-slate-500 text-center py-10">No hay acreditaciones generadas. Pulsa "Generar todas" para crear una para cada competidor y arbitro.</p>
    {/if}
  </div>
</div>
