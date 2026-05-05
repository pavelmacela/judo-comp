<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitions = $state<any[]>([]);
  let categories = $state<any[]>([]);
  let results = $state<any[]>([]);
  let clubRankings = $state<any[]>([]);
  let selectedCompId = $state('');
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
    [categories, results, clubRankings] = await Promise.all([
      api.get(`/categories?competitionId=${selectedCompId}`),
      api.get(`/results?competitionId=${selectedCompId}`),
      api.get(`/results/club-rankings?competitionId=${selectedCompId}`),
    ]);
  }

  async function generateResults(categoryId: string) {
    try {
      await api.post('/results/generate', { categoryId });
      message = 'Resultados generados';
      await loadData();
    } catch (e: any) {
      message = `Error: ${e.message}`;
    }
  }

  async function calculateClubRankings() {
    try {
      await api.post('/results/calculate-club-rankings', { competitionId: selectedCompId });
      message = 'Medallero actualizado';
      await loadData();
    } catch (e: any) {
      message = `Error: ${e.message}`;
    }
  }

  function getMedalEmoji(medal: string | null) {
    if (medal === 'gold') return '1ro';
    if (medal === 'silver') return '2do';
    if (medal === 'bronze') return '3ro';
    return '';
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-5xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Resultados</h1>
      <div class="flex gap-3">
        <a href="/" class="text-slate-400 hover:text-white transition">Dashboard</a>
        <button onclick={calculateClubRankings}
          class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition">
          Calcular Medallero
        </button>
      </div>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded mb-4">{message}</div>
    {/if}

    <select bind:value={selectedCompId} onchange={loadData}
      class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700 mb-6 focus:outline-none">
      {#each competitions as comp}
        <option value={comp.id}>{comp.name}</option>
      {/each}
    </select>

    <!-- Club Rankings -->
    {#if clubRankings.length > 0}
      <div class="bg-slate-800 rounded-lg border border-slate-700 mb-8 overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-700">
          <h2 class="text-white font-semibold">Medallero por Clubes</h2>
        </div>
        <table class="w-full text-sm">
          <thead>
            <tr class="text-slate-400 text-left">
              <th class="px-4 py-2">#</th>
              <th class="px-4 py-2">Club</th>
              <th class="px-4 py-2 text-center">Oro</th>
              <th class="px-4 py-2 text-center">Plata</th>
              <th class="px-4 py-2 text-center">Bronce</th>
              <th class="px-4 py-2 text-center">Puntos</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-700">
            {#each clubRankings as rank}
              <tr>
                <td class="px-4 py-2 text-white font-bold">{rank.rankPosition}</td>
                <td class="px-4 py-2 text-white">{rank.clubId}</td>
                <td class="px-4 py-2 text-center text-yellow-400 font-bold">{rank.goldCount}</td>
                <td class="px-4 py-2 text-center text-slate-300">{rank.silverCount}</td>
                <td class="px-4 py-2 text-center text-orange-400">{rank.bronzeCount}</td>
                <td class="px-4 py-2 text-center text-white">{rank.totalPoints}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}

    <!-- Category results -->
    <h2 class="text-lg font-semibold text-white mb-4">Resultados por Categoria</h2>
    <div class="space-y-3">
      {#each categories.filter(c => c.status === 'finished' || c.status === 'in_progress') as cat}
        <div class="bg-slate-800 rounded-lg p-4 border border-slate-700">
          <div class="flex justify-between items-center mb-2">
            <h3 class="text-white font-medium">{cat.name}</h3>
            {#if cat.status === 'finished'}
              <button onclick={() => generateResults(cat.id)} class="text-blue-400 text-sm hover:text-blue-300">
                Generar Podio
              </button>
            {/if}
          </div>
          {#each results.filter(r => r.categoryId === cat.id).sort((a, b) => a.placement - b.placement) as result}
            <div class="flex justify-between items-center py-1 text-sm">
              <span class="text-slate-300">{getMedalEmoji(result.medal)} - {result.competitorId}</span>
              <span class="text-slate-400">Posicion: {result.placement}</span>
            </div>
          {/each}
        </div>
      {/each}
    </div>
  </div>
</div>
