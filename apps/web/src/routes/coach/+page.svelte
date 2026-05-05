<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { api } from '$lib/utils/api';
  import { WsClient } from '$lib/utils/ws-client';

  let wsClient: WsClient;
  let clubs = $state<any[]>([]);
  let competitors = $state<any[]>([]);
  let allMatches = $state<any[]>([]);
  let selectedClubId = $state('all');
  let selectedRegion = $state<string>('');

  async function loadData() {
    [clubs, competitors] = await Promise.all([
      api.get('/competitors/clubs/list'),
      api.get('/competitors'),
    ]);

    // Get all upcoming matches across all tatamis
    const tatamis: any[] = await api.get('/tatamis');
    const allFightsArrays = await Promise.all(
      tatamis.map(t => api.get(`/tatamis/${t.id}/queue`).then((r: any) => r.fights || []).catch(() => []))
    );
    allMatches = allFightsArrays.flat();
  }

  function getClubMatches() {
    if (selectedClubId === 'all') return allMatches.filter(m => m.status === 'pending' || m.status === 'active');

    const clubCompetitors = competitors.filter(c => c.clubId === selectedClubId);
    const clubCompIds = new Set(clubCompetitors.map(c => c.id));

    return allMatches.filter(m =>
      (m.status === 'pending' || m.status === 'active') &&
      (clubCompIds.has(m.white?.competitorId) || clubCompIds.has(m.blue?.competitorId))
    );
  }

  function isClubFighter(competitorId: string | undefined): boolean {
    if (!competitorId || selectedClubId === 'all') return false;
    return competitors.some(c => c.id === competitorId && c.clubId === selectedClubId);
  }

  onMount(async () => {
    await loadData();
    wsClient = new WsClient();
    wsClient.on('QUEUE_UPDATE', loadData);
    wsClient.on('FIGHT_END', loadData);
    wsClient.on('FIGHT_START', loadData);
    wsClient.connect('display', null);

    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  });

  onDestroy(() => wsClient?.disconnect());
</script>

<svelte:head>
  <title>Coach Assist - Asistente de Entrenadores</title>
</svelte:head>

<div class="min-h-screen bg-emerald-900 p-4">
  <div class="bg-emerald-800 rounded p-3 mb-4 flex items-center gap-3">
    <h1 class="text-white text-2xl font-bold">Coach Assist</h1>
    <select bind:value={selectedClubId} class="bg-white text-emerald-900 px-3 py-1 rounded font-bold">
      <option value="all">All</option>
      {#each clubs as club}
        <option value={club.id}>{club.abbreviation || club.name}</option>
      {/each}
    </select>
    <span class="text-emerald-200 ml-auto text-sm">{getClubMatches().length} combates</span>
  </div>

  <div class="bg-slate-900 rounded-lg overflow-hidden">
    <table class="w-full text-sm">
      <thead class="bg-emerald-700">
        <tr class="text-white text-left">
          <th class="px-3 py-2">Tatami</th>
          <th class="px-3 py-2">Categoria</th>
          <th class="px-3 py-2">Ronda</th>
          <th class="px-3 py-2">Blanco</th>
          <th class="px-3 py-2 text-center">vs</th>
          <th class="px-3 py-2">Azul</th>
          <th class="px-3 py-2">#</th>
        </tr>
      </thead>
      <tbody>
        {#each getClubMatches() as match, i}
          <tr class="border-b border-slate-800 {i % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800'} hover:bg-emerald-900">
            <td class="px-3 py-2">
              <span class="bg-yellow-400 text-black font-bold px-2 py-1 rounded text-xs">T{match.tatamiId || '?'}</span>
            </td>
            <td class="px-3 py-2 text-emerald-300">{match.categoryName}</td>
            <td class="px-3 py-2 text-slate-400">{match.round}</td>
            <td class="px-3 py-2 {isClubFighter(match.white?.competitorId) ? 'text-yellow-400 font-bold' : 'text-white'}">
              {match.white?.club || '-'} - {match.white?.name || 'TBD'}
            </td>
            <td class="px-3 py-2 text-center text-slate-500">vs</td>
            <td class="px-3 py-2 {isClubFighter(match.blue?.competitorId) ? 'text-yellow-400 font-bold' : 'text-white'}">
              {match.blue?.club || '-'} - {match.blue?.name || 'TBD'}
            </td>
            <td class="px-3 py-2 text-slate-500">{match.orderIndex}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    {#if getClubMatches().length === 0}
      <div class="p-10 text-center text-slate-500">No hay combates pendientes para este filtro</div>
    {/if}
  </div>
</div>
