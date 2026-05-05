<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { api } from '$lib/utils/api';

  const compId = $derived($page.params.compId);

  let competition = $state<any>(null);
  let categories = $state<any[]>([]);
  let competitors = $state<any[]>([]);
  let clubs = $state<any[]>([]);
  let results = $state<any[]>([]);
  let clubRankings = $state<any[]>([]);
  let activeTab = $state<'nations' | 'competitors' | 'result' | 'medals' | 'statistics' | 'pdf'>('result');

  onMount(async () => {
    [competition, categories, competitors, clubs, results, clubRankings] = await Promise.all([
      api.get(`/competitions/${compId}`),
      api.get(`/categories?competitionId=${compId}`),
      api.get('/competitors'),
      api.get('/competitors/clubs/list'),
      api.get(`/results?competitionId=${compId}`),
      api.get(`/results/club-rankings?competitionId=${compId}`),
    ]);
  });

  function getCompetitorName(id: string) {
    const c = competitors.find(c => c.id === id);
    return c ? `${c.lastName}, ${c.firstName}` : '-';
  }

  function getClubName(id: string | null) {
    if (!id) return '-';
    const c = clubs.find(cl => cl.id === id);
    return c?.abbreviation || c?.name || '-';
  }

  function categoryResults(catId: string) {
    return results.filter(r => r.categoryId === catId).sort((a, b) => a.placement - b.placement);
  }

  function getMedalIcon(medal: string | null) {
    if (medal === 'gold') return '🥇';
    if (medal === 'silver') return '🥈';
    if (medal === 'bronze') return '🥉';
    return '';
  }

  function totalMedals() {
    return results.filter(r => r.medal).length;
  }
</script>

<svelte:head>
  <title>{competition?.name || 'Resultados'}</title>
</svelte:head>

<div class="min-h-screen bg-white">
  <!-- Header -->
  <header class="bg-red-700 text-white">
    <div class="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold">{competition?.name || 'Cargando...'}</h1>
        <p class="text-red-200 text-sm">{competition?.dateStart} - {competition?.locationCity || ''}</p>
      </div>
      <div class="text-right">
        <p class="text-xs text-red-200">RFEJYDA - Real Federacion Española de Judo y D.A.</p>
      </div>
    </div>
  </header>

  <!-- Tabs -->
  <nav class="bg-slate-100 border-b border-slate-300">
    <div class="max-w-6xl mx-auto px-4 flex gap-1">
      <button onclick={() => activeTab = 'nations'} class="px-4 py-3 text-sm {activeTab === 'nations' ? 'bg-white text-red-700 font-bold border-b-2 border-red-700' : 'text-slate-700 hover:text-red-700'}">
        Naciones
      </button>
      <button onclick={() => activeTab = 'competitors'} class="px-4 py-3 text-sm {activeTab === 'competitors' ? 'bg-white text-red-700 font-bold border-b-2 border-red-700' : 'text-slate-700 hover:text-red-700'}">
        Competidores
      </button>
      <button onclick={() => activeTab = 'result'} class="px-4 py-3 text-sm {activeTab === 'result' ? 'bg-white text-red-700 font-bold border-b-2 border-red-700' : 'text-slate-700 hover:text-red-700'}">
        Resultados
      </button>
      <button onclick={() => activeTab = 'medals'} class="px-4 py-3 text-sm {activeTab === 'medals' ? 'bg-white text-red-700 font-bold border-b-2 border-red-700' : 'text-slate-700 hover:text-red-700'}">
        Medallas
      </button>
      <button onclick={() => activeTab = 'statistics'} class="px-4 py-3 text-sm {activeTab === 'statistics' ? 'bg-white text-red-700 font-bold border-b-2 border-red-700' : 'text-slate-700 hover:text-red-700'}">
        Estadisticas
      </button>
      <button onclick={() => activeTab = 'pdf'} class="px-4 py-3 text-sm {activeTab === 'pdf' ? 'bg-white text-red-700 font-bold border-b-2 border-red-700' : 'text-slate-700 hover:text-red-700'}">
        PDF
      </button>
    </div>
  </nav>

  <main class="max-w-6xl mx-auto px-4 py-6">
    {#if activeTab === 'result'}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h2 class="text-lg font-bold text-red-700 mb-2">Masculino</h2>
          {#each categories.filter(c => c.sex === 'M') as cat}
            <details class="border border-slate-200 rounded mb-2">
              <summary class="bg-slate-100 px-3 py-2 cursor-pointer font-semibold text-slate-700 text-sm flex justify-between">
                <span>{cat.name}</span>
                <span class="text-slate-500">{categoryResults(cat.id).length} resultados</span>
              </summary>
              <div class="p-2 text-xs">
                {#each categoryResults(cat.id) as r}
                  <div class="flex justify-between py-1 border-b border-slate-100">
                    <span class="font-bold">{getMedalIcon(r.medal)} {r.placement}</span>
                    <span>{getCompetitorName(r.competitorId)}</span>
                  </div>
                {/each}
              </div>
            </details>
          {/each}
        </div>
        <div>
          <h2 class="text-lg font-bold text-red-700 mb-2">Femenino</h2>
          {#each categories.filter(c => c.sex === 'F') as cat}
            <details class="border border-slate-200 rounded mb-2">
              <summary class="bg-slate-100 px-3 py-2 cursor-pointer font-semibold text-slate-700 text-sm flex justify-between">
                <span>{cat.name}</span>
                <span class="text-slate-500">{categoryResults(cat.id).length} resultados</span>
              </summary>
              <div class="p-2 text-xs">
                {#each categoryResults(cat.id) as r}
                  <div class="flex justify-between py-1 border-b border-slate-100">
                    <span class="font-bold">{getMedalIcon(r.medal)} {r.placement}</span>
                    <span>{getCompetitorName(r.competitorId)}</span>
                  </div>
                {/each}
              </div>
            </details>
          {/each}
        </div>
      </div>
    {:else if activeTab === 'medals'}
      <h2 class="text-xl font-bold text-red-700 mb-4">Medallero por Clubes</h2>
      <table class="w-full border-collapse text-sm">
        <thead class="bg-red-700 text-white">
          <tr>
            <th class="px-3 py-2 text-left">#</th>
            <th class="px-3 py-2 text-left">Club</th>
            <th class="px-3 py-2 text-center">🥇</th>
            <th class="px-3 py-2 text-center">🥈</th>
            <th class="px-3 py-2 text-center">🥉</th>
            <th class="px-3 py-2 text-center">Total</th>
          </tr>
        </thead>
        <tbody>
          {#each clubRankings as rank, i}
            <tr class={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
              <td class="px-3 py-2 font-bold">{rank.rankPosition}</td>
              <td class="px-3 py-2">{getClubName(rank.clubId)}</td>
              <td class="px-3 py-2 text-center font-bold text-yellow-600">{rank.goldCount}</td>
              <td class="px-3 py-2 text-center text-slate-500">{rank.silverCount}</td>
              <td class="px-3 py-2 text-center text-orange-600">{rank.bronzeCount}</td>
              <td class="px-3 py-2 text-center font-bold">{rank.goldCount + rank.silverCount + rank.bronzeCount}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {:else if activeTab === 'competitors'}
      <h2 class="text-xl font-bold text-red-700 mb-4">Competidores ({competitors.length})</h2>
      <table class="w-full border-collapse text-sm">
        <thead class="bg-red-700 text-white">
          <tr><th class="px-3 py-2 text-left">Nombre</th><th class="px-3 py-2">Sexo</th><th class="px-3 py-2">Club</th><th class="px-3 py-2">Pais</th></tr>
        </thead>
        <tbody>
          {#each competitors as c, i}
            <tr class={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
              <td class="px-3 py-2">{c.lastName}, {c.firstName}</td>
              <td class="px-3 py-2 text-center">{c.sex}</td>
              <td class="px-3 py-2">{getClubName(c.clubId)}</td>
              <td class="px-3 py-2 text-center">{c.country}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {:else if activeTab === 'statistics'}
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="bg-red-50 border border-red-200 rounded p-4">
          <p class="text-xs text-red-700 uppercase">Categorias</p>
          <p class="text-3xl font-bold text-red-700">{categories.length}</p>
        </div>
        <div class="bg-red-50 border border-red-200 rounded p-4">
          <p class="text-xs text-red-700 uppercase">Competidores</p>
          <p class="text-3xl font-bold text-red-700">{competitors.length}</p>
        </div>
        <div class="bg-red-50 border border-red-200 rounded p-4">
          <p class="text-xs text-red-700 uppercase">Clubes</p>
          <p class="text-3xl font-bold text-red-700">{clubs.length}</p>
        </div>
        <div class="bg-red-50 border border-red-200 rounded p-4">
          <p class="text-xs text-red-700 uppercase">Medallas</p>
          <p class="text-3xl font-bold text-red-700">{totalMedals()}</p>
        </div>
      </div>
    {:else if activeTab === 'nations'}
      <h2 class="text-xl font-bold text-red-700 mb-4">Naciones</h2>
      <ul class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
        {#each [...new Set(competitors.map(c => c.country))] as country}
          <li class="border border-slate-200 rounded px-3 py-2">{country} - {competitors.filter(c => c.country === country).length}</li>
        {/each}
      </ul>
    {:else if activeTab === 'pdf'}
      <h2 class="text-xl font-bold text-red-700 mb-4">Documentos PDF</h2>
      <ul class="space-y-2">
        <li><a href="/api/export/pdf/results?competitionId={compId}" class="text-red-700 hover:underline">📄 Resultados oficiales</a></li>
        <li><a href="/api/export/pdf/medals?competitionId={compId}" class="text-red-700 hover:underline">📄 Medallero</a></li>
        <li><a href="/api/export/pdf/competitors?competitionId={compId}" class="text-red-700 hover:underline">📄 Lista de competidores</a></li>
        <li><a href="/api/export/pdf/brackets?competitionId={compId}" class="text-red-700 hover:underline">📄 Brackets</a></li>
      </ul>
    {/if}
  </main>

  <footer class="bg-slate-100 mt-10 py-4 text-center text-xs text-slate-500">
    Generado por JudoComp - Sistema de Competiciones
  </footer>
</div>
