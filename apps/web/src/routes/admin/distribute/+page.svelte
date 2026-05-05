<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitions = $state<any[]>([]);
  let selectedCompId = $state('');
  let result = $state<any>(null);
  let loading = $state(false);
  let message = $state('');

  let config = $state({
    minRestMinutes: 10,
    avgMatchSeconds: 240,
    transitionSeconds: 30,
  });

  onMount(async () => {
    competitions = await api.get('/competitions');
    if (competitions.length > 0) selectedCompId = competitions[0].id;
  });

  async function distribute() {
    loading = true;
    message = '';
    try {
      result = await api.post('/tatamis/smart-distribute', {
        competitionId: selectedCompId,
        minRestSeconds: config.minRestMinutes * 60,
        avgMatchSeconds: config.avgMatchSeconds,
        transitionSeconds: config.transitionSeconds,
      });
      message = `✓ Distribucion completada: ${result.totalMatches} combates en ${result.tatamiCount} tatamis`;
    } catch (e: any) {
      message = `Error: ${e.message}`;
    }
    loading = false;
  }

  function fmtTime(s: number) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-5xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Distribucion Inteligente de Combates</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded mb-4">{message}</div>
    {/if}

    <!-- Explanation -->
    <div class="bg-emerald-900/30 border border-emerald-700 rounded-lg p-4 mb-6">
      <h2 class="text-emerald-300 font-bold mb-2">🧠 Algoritmo IA</h2>
      <ul class="text-emerald-200 text-sm space-y-1 list-disc list-inside">
        <li>Equilibra el numero de combates por tatami (mismo total +/- 1)</li>
        <li>Mantiene categorias juntas en el mismo tatami cuando es posible</li>
        <li>Garantiza tiempo de descanso minimo entre combates del mismo competidor</li>
        <li>Reordena automaticamente combates que violen el descanso minimo</li>
        <li>Calcula duracion estimada del torneo en cada tatami</li>
      </ul>
    </div>

    <!-- Config -->
    <div class="bg-slate-800 rounded-lg p-6 border border-slate-700 mb-4">
      <h2 class="text-white font-bold mb-4">Configuracion</h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <select bind:value={selectedCompId} class="w-full bg-slate-700 text-white px-3 py-2 rounded">
            {#each competitions as comp}<option value={comp.id}>{comp.name}</option>{/each}
          </select>
          <p class="text-slate-400 text-xs mt-1">Competicion</p>
        </div>
        <div>
          <input type="number" bind:value={config.minRestMinutes} min="1" max="60"
            class="w-full bg-slate-700 text-white px-3 py-2 rounded" />
          <p class="text-slate-400 text-xs mt-1">Descanso minimo (minutos) entre combates del mismo competidor</p>
        </div>
        <div>
          <input type="number" bind:value={config.avgMatchSeconds} min="60" max="600"
            class="w-full bg-slate-700 text-white px-3 py-2 rounded" />
          <p class="text-slate-400 text-xs mt-1">Duracion media combate (segundos)</p>
        </div>
      </div>

      <button onclick={distribute} disabled={loading || !selectedCompId}
        class="mt-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 text-white px-6 py-3 rounded font-bold">
        {loading ? 'Distribuyendo...' : '🧠 Distribuir Combates Automaticamente'}
      </button>
    </div>

    <!-- Results -->
    {#if result}
      <div class="bg-slate-800 rounded-lg p-6 border border-slate-700 mb-4">
        <h2 class="text-white font-bold mb-4">Resultado de la Distribucion</h2>

        <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div class="bg-slate-900 rounded p-3 border border-slate-700">
            <p class="text-slate-400 text-xs uppercase">Total combates</p>
            <p class="text-2xl font-bold text-white">{result.totalMatches}</p>
          </div>
          <div class="bg-slate-900 rounded p-3 border border-slate-700">
            <p class="text-slate-400 text-xs uppercase">Tatamis</p>
            <p class="text-2xl font-bold text-white">{result.tatamiCount}</p>
          </div>
          <div class="bg-slate-900 rounded p-3 border border-slate-700">
            <p class="text-slate-400 text-xs uppercase">Media por tatami</p>
            <p class="text-2xl font-bold text-blue-400">{result.averageMatchesPerTatami}</p>
          </div>
          <div class="bg-slate-900 rounded p-3 border {result.conflictsFound > 0 ? 'border-yellow-700' : 'border-green-700'}">
            <p class="text-slate-400 text-xs uppercase">Conflictos descanso</p>
            <p class="text-2xl font-bold {result.conflictsFound > 0 ? 'text-yellow-400' : 'text-green-400'}">{result.conflictsFound}</p>
          </div>
        </div>

        <h3 class="text-white font-semibold mb-2">Distribucion por Tatami:</h3>
        <div class="space-y-2">
          {#each result.stats as stat}
            <div class="bg-slate-900 rounded p-3 border border-slate-700 flex justify-between items-center">
              <div class="flex items-center gap-3">
                <div class="bg-yellow-400 text-black font-bold w-10 h-10 rounded flex items-center justify-center">{stat.tatamiNumber}</div>
                <div>
                  <p class="text-white font-semibold">Tatami {stat.tatamiNumber}</p>
                  <p class="text-slate-400 text-xs">{stat.matchCount} combates</p>
                </div>
              </div>
              <div class="text-right">
                <p class="text-blue-400 font-bold">{stat.estimatedDurationFormatted}</p>
                <p class="text-slate-400 text-xs">tiempo estimado</p>
              </div>
            </div>
          {/each}
        </div>

        <div class="mt-4 bg-blue-900/30 border border-blue-700 rounded p-3">
          <p class="text-blue-300 text-sm">
            <span class="font-bold">⏱ Duracion estimada del torneo completo:</span> {fmtTime(result.estimatedTournamentDuration)}
          </p>
          <p class="text-blue-200 text-xs mt-1">
            Este es el tiempo del tatami mas cargado. Los demas terminaran antes.
          </p>
        </div>
      </div>
    {/if}
  </div>
</div>
