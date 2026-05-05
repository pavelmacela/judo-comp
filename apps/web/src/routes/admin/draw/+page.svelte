<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitions = $state<any[]>([]);
  let categories = $state<any[]>([]);
  let bracketMatches = $state<any[]>([]);
  let selectedCompId = $state('');
  let selectedCatId = $state('');

  onMount(async () => {
    competitions = await api.get('/competitions');
    if (competitions.length > 0) {
      selectedCompId = competitions[0].id;
      await loadCategories();
    }
  });

  async function loadCategories() {
    categories = await api.get(`/categories?competitionId=${selectedCompId}`);
  }

  async function loadBracket() {
    if (!selectedCatId) return;
    bracketMatches = await api.get(`/brackets/matches?categoryId=${selectedCatId}`);
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-6xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Sorteo / Brackets</h1>
      <a href="/" class="text-slate-400 hover:text-white transition">Dashboard</a>
    </div>

    <div class="flex gap-4 mb-6">
      <select bind:value={selectedCompId} onchange={loadCategories}
        class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700 focus:outline-none">
        {#each competitions as comp}
          <option value={comp.id}>{comp.name}</option>
        {/each}
      </select>
      <select bind:value={selectedCatId} onchange={loadBracket}
        class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700 focus:outline-none">
        <option value="">Seleccionar categoria</option>
        {#each categories as cat}
          <option value={cat.id}>{cat.name} ({cat.status})</option>
        {/each}
      </select>
    </div>

    {#if bracketMatches.length > 0}
      <div class="bg-slate-800 rounded-lg border border-slate-700 p-4">
        <h2 class="text-white font-semibold mb-4">Combates ({bracketMatches.length})</h2>
        <div class="space-y-2 max-h-96 overflow-y-auto">
          {#each bracketMatches.sort((a, b) => (a.bracketRound || 0) - (b.bracketRound || 0)) as match}
            <div class="flex justify-between items-center bg-slate-700 rounded px-4 py-2 text-sm">
              <span class="text-slate-400">R{match.bracketRound} P{match.bracketPosition}</span>
              <span class="text-white">
                {match.competitor1Id ? match.competitor1Id.slice(0, 8) : 'TBD'}
                <span class="text-slate-500 mx-2">vs</span>
                {match.competitor2Id ? match.competitor2Id.slice(0, 8) : 'TBD'}
              </span>
              <span class="px-2 py-1 text-xs rounded {match.status === 'finished' ? 'bg-green-900 text-green-300' : match.status === 'bye' ? 'bg-slate-600 text-slate-300' : 'bg-slate-700 text-slate-400'}">
                {match.status}
              </span>
            </div>
          {/each}
        </div>
      </div>
    {:else if selectedCatId}
      <p class="text-slate-500 text-center py-10">No hay bracket para esta categoria. Generalo desde la pagina de Categorias.</p>
    {/if}
  </div>
</div>
