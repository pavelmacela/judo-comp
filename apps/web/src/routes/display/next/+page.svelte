<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { WsClient } from '$lib/utils/ws-client';
  import { api } from '$lib/utils/api';
  import type { QueuedFight } from '@judo-comp/shared';

  let wsClient: WsClient;
  let tatamis = $state<{ id: string; tatamiNumber: number; current: QueuedFight | null; next: QueuedFight | null }[]>([]);

  async function loadData() {
    const allTatamis: any[] = await api.get('/tatamis');
    tatamis = await Promise.all(
      allTatamis.sort((a, b) => a.tatamiNumber - b.tatamiNumber).map(async (t) => {
        const queue: any = await api.get(`/tatamis/${t.id}/queue`);
        const fights = (queue.fights || []) as QueuedFight[];
        const current = fights.find(f => f.status === 'active') || null;
        const next = fights.filter(f => f.status === 'pending')[0] || null;
        return { id: t.id, tatamiNumber: t.tatamiNumber, current, next };
      })
    );
  }

  onMount(async () => {
    await loadData();
    wsClient = new WsClient();
    wsClient.on('QUEUE_UPDATE', loadData);
    wsClient.on('FIGHT_END', loadData);
    wsClient.on('FIGHT_START', loadData);
    wsClient.connect('display', null);

    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  });

  onDestroy(() => wsClient?.disconnect());
</script>

<svelte:head>
  <title>Proximos Combates</title>
</svelte:head>

<div class="min-h-screen bg-black p-6">
  <h1 class="text-white text-4xl font-bold mb-8 text-center">PROXIMOS COMBATES</h1>

  <div class="space-y-4 max-w-7xl mx-auto">
    {#each tatamis as tatami}
      <div class="bg-slate-900 rounded-xl p-5 border border-slate-700 flex items-center gap-6">
        <!-- Tatami number triangle -->
        <div class="bg-red-700 text-white font-bold text-5xl w-20 h-20 flex items-center justify-center"
          style="clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 50% 50%); border-radius: 8px;">
          <span class="-mt-3">{tatami.tatamiNumber}</span>
        </div>

        <!-- White (current) -->
        <div class="flex-1 bg-white rounded-lg p-4">
          <div class="text-gray-500 text-xs uppercase">{tatami.current ? 'AHORA' : ''}</div>
          <div class="text-black font-bold text-xl truncate">
            {tatami.current?.white?.name || tatami.next?.white?.name || '---'}
          </div>
          <div class="text-gray-600 text-sm">
            {tatami.current?.white?.club || tatami.next?.white?.club || ''}
          </div>
        </div>

        <!-- Blue (current) -->
        <div class="flex-1 bg-blue-600 rounded-lg p-4">
          <div class="text-blue-200 text-xs uppercase">{tatami.current ? 'AHORA' : ''}</div>
          <div class="text-white font-bold text-xl truncate">
            {tatami.current?.blue?.name || tatami.next?.blue?.name || '---'}
          </div>
          <div class="text-blue-200 text-sm">
            {tatami.current?.blue?.club || tatami.next?.blue?.club || ''}
          </div>
        </div>

        <!-- Next label -->
        <div class="text-yellow-400 font-bold text-2xl">NEXT</div>
      </div>
    {/each}
  </div>
</div>
