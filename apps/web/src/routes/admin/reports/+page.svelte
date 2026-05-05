<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitions = $state<any[]>([]);
  let categories = $state<any[]>([]);
  let selectedCompId = $state('');

  onMount(async () => {
    competitions = await api.get('/competitions');
    if (competitions.length > 0) {
      selectedCompId = competitions[0].id;
      await loadCategories();
    }
  });

  async function loadCategories() {
    if (!selectedCompId) return;
    categories = await api.get(`/categories?competitionId=${selectedCompId}`);
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-5xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Reports - Documentacion Imprimible</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    <select bind:value={selectedCompId} onchange={loadCategories}
      class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700 mb-6">
      {#each competitions as comp}<option value={comp.id}>{comp.name}</option>{/each}
    </select>

    <!-- Documentacion por categoria -->
    <h2 class="text-white text-lg font-bold mb-3">Documentos generales</h2>
    <div class="grid grid-cols-2 md:grid-cols-3 gap-3 mb-8">
      <a href="/api/export/pdf/results?competitionId={selectedCompId}" target="_blank"
        class="bg-slate-800 hover:bg-slate-700 rounded-lg p-4 border border-slate-700 text-white">
        <div class="text-3xl mb-2">📄</div>
        <div class="font-bold">Resultados Oficiales</div>
        <div class="text-slate-400 text-xs">Podios por categoria</div>
      </a>
      <a href="/api/export/pdf/medals?competitionId={selectedCompId}" target="_blank"
        class="bg-slate-800 hover:bg-slate-700 rounded-lg p-4 border border-slate-700 text-white">
        <div class="text-3xl mb-2">🏆</div>
        <div class="font-bold">Medallero por Clubes</div>
        <div class="text-slate-400 text-xs">Tabla de medallas</div>
      </a>
      <a href="/api/export/pdf/competitors?competitionId={selectedCompId}" target="_blank"
        class="bg-slate-800 hover:bg-slate-700 rounded-lg p-4 border border-slate-700 text-white">
        <div class="text-3xl mb-2">👥</div>
        <div class="font-bold">Lista Competidores</div>
        <div class="text-slate-400 text-xs">Listado completo</div>
      </a>
      <a href="/api/export/pdf/brackets?competitionId={selectedCompId}" target="_blank"
        class="bg-slate-800 hover:bg-slate-700 rounded-lg p-4 border border-slate-700 text-white">
        <div class="text-3xl mb-2">🎯</div>
        <div class="font-bold">Brackets</div>
        <div class="text-slate-400 text-xs">Cuadros de combates</div>
      </a>
      <a href="/api/export/pdf/referees?competitionId={selectedCompId}" target="_blank"
        class="bg-slate-800 hover:bg-slate-700 rounded-lg p-4 border border-slate-700 text-white">
        <div class="text-3xl mb-2">🟥🟦</div>
        <div class="font-bold">Lista Arbitros</div>
        <div class="text-slate-400 text-xs">Asignaciones por tatami</div>
      </a>
      <a href="/api/export/pdf/nations?competitionId={selectedCompId}" target="_blank"
        class="bg-slate-800 hover:bg-slate-700 rounded-lg p-4 border border-slate-700 text-white">
        <div class="text-3xl mb-2">🌍</div>
        <div class="font-bold">Naciones</div>
        <div class="text-slate-400 text-xs">Resumen paises</div>
      </a>
    </div>

    <!-- Por categoria -->
    <h2 class="text-white text-lg font-bold mb-3">Documentos por categoria</h2>
    <div class="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-slate-700 text-slate-300 text-left">
          <tr>
            <th class="px-3 py-2">Categoria</th>
            <th class="px-3 py-2">Estado</th>
            <th class="px-3 py-2 text-center">Pesaje</th>
            <th class="px-3 py-2 text-center">Combates</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-700">
          {#each categories as cat}
            <tr>
              <td class="px-3 py-2 text-white">{cat.name}</td>
              <td class="px-3 py-2 text-slate-300 text-xs">{cat.status}</td>
              <td class="px-3 py-2 text-center">
                <a href="/api/export/pdf/weighin?competitionId={selectedCompId}&categoryId={cat.id}" target="_blank"
                  class="bg-cyan-700 hover:bg-cyan-600 text-white px-3 py-1 rounded text-xs">Pesaje PDF</a>
              </td>
              <td class="px-3 py-2 text-center">
                <div class="flex gap-1 justify-center">
                  <a href="/api/export/pdf/bracket-visual?categoryId={cat.id}" target="_blank"
                    class="bg-emerald-700 hover:bg-emerald-600 text-white px-3 py-1 rounded text-xs">🎯 Bracket Visual</a>
                  <a href="/api/export/pdf/contest-sheet?categoryId={cat.id}" target="_blank"
                    class="bg-purple-700 hover:bg-purple-600 text-white px-3 py-1 rounded text-xs">Hojas combate</a>
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>
