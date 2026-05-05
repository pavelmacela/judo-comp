<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { WsClient } from '$lib/utils/ws-client';
  import { api } from '$lib/utils/api';
  import type { QueuedFight } from '@judo-comp/shared';

  let wsClient: WsClient;
  let tatamis = $state<{ id: string; tatamiNumber: number; queue: QueuedFight[]; current: QueuedFight | null }[]>([]);
  let connected = $state(false);

  async function loadTatamis() {
    const allTatamis: any[] = await api.get('/tatamis');
    tatamis = await Promise.all(
      allTatamis.sort((a, b) => a.tatamiNumber - b.tatamiNumber).map(async (t) => {
        const queue: any = await api.get(`/tatamis/${t.id}/queue`);
        const fights = (queue.fights || []) as QueuedFight[];
        const current = fights.find(f => f.status === 'active') || null;
        return { id: t.id, tatamiNumber: t.tatamiNumber, queue: fights, current };
      })
    );
  }

  function getProgress(fights: QueuedFight[]): number {
    if (fights.length === 0) return 0;
    const completed = fights.filter(f => f.status === 'completed').length;
    return (completed / fights.length) * 100;
  }

  onMount(async () => {
    await loadTatamis();

    wsClient = new WsClient();
    wsClient.on('AUTH_OK', () => { connected = true; });
    wsClient.on('QUEUE_UPDATE', loadTatamis);
    wsClient.on('FIGHT_END', loadTatamis);
    wsClient.on('FIGHT_START', loadTatamis);
    wsClient.connect('display', null);

    const interval = setInterval(loadTatamis, 5000);
    return () => clearInterval(interval);
  });

  onDestroy(() => wsClient?.disconnect());
</script>

<svelte:head>
  <title>Fight Order Board</title>
</svelte:head>

<div class="min-h-screen bg-black p-6">
  <h1 class="text-white text-3xl font-bold mb-6 text-center">FIGHT ORDER BOARD</h1>

  <div class="space-y-4 max-w-6xl mx-auto">
    {#each tatamis as tatami}
      <div class="bg-slate-900 rounded-xl p-4 border border-slate-700">
        <div class="flex items-center gap-4">
          <!-- Tatami number badge -->
          <div class="bg-yellow-400 text-black font-bold text-4xl w-16 h-16 rounded flex items-center justify-center">
            {tatami.tatamiNumber}
          </div>

          <!-- Progress bar -->
          <div class="flex-1">
            <div class="flex justify-between text-sm text-slate-400 mb-1">
              <span>{tatami.queue.filter(f => f.status === 'completed').length} / {tatami.queue.length} combates</span>
              {#if tatami.current}
                <span class="text-white font-semibold">{tatami.current.categoryName}</span>
              {/if}
            </div>
            <div class="bg-slate-800 rounded-full h-8 overflow-hidden relative border border-slate-700">
              <div class="bg-gradient-to-r from-blue-600 to-blue-400 h-full transition-all duration-500"
                style="width: {getProgress(tatami.queue)}%">
              </div>
              {#if tatami.current}
                <div class="absolute inset-0 flex items-center justify-center text-white text-sm font-semibold">
                  {tatami.current.white?.name || ''} vs {tatami.current.blue?.name || ''}
                </div>
              {/if}
            </div>
          </div>
        </div>

        <!-- Next fights preview -->
        {#if tatami.queue.filter(f => f.status === 'pending').length > 0}
          <div class="mt-3 grid grid-cols-3 gap-2 text-xs">
            {#each tatami.queue.filter(f => f.status === 'pending').slice(0, 3) as next, i}
              <div class="bg-slate-800 rounded px-2 py-1">
                <span class="text-slate-500">Next {i + 1}:</span>
                <span class="text-slate-300 ml-1">{next.white?.name || '?'} vs {next.blue?.name || '?'}</span>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/each}
  </div>

  {#if !connected}
    <div class="absolute top-4 right-4 bg-red-600 text-white px-3 py-1 rounded text-sm animate-pulse">DESCONECTADO</div>
  {/if}
</div>
