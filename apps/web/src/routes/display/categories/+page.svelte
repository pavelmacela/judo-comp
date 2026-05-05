<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { api } from '$lib/utils/api';
  import { WsClient } from '$lib/utils/ws-client';

  let wsClient: WsClient;
  let tatamis = $state<{ tatamiNumber: number; categories: { name: string; matches: any[] }[] }[]>([]);

  async function loadData() {
    const allTatamis: any[] = await api.get('/tatamis');
    tatamis = await Promise.all(
      allTatamis.sort((a, b) => a.tatamiNumber - b.tatamiNumber).map(async (t) => {
        const queue: any = await api.get(`/tatamis/${t.id}/queue`);
        const fights = (queue.fights || []) as any[];

        // Group by category
        const byCategory = new Map<string, any[]>();
        for (const f of fights) {
          if (!byCategory.has(f.categoryName)) byCategory.set(f.categoryName, []);
          byCategory.get(f.categoryName)!.push(f);
        }

        return {
          tatamiNumber: t.tatamiNumber,
          categories: [...byCategory.entries()].map(([name, matches]) => ({ name, matches })),
        };
      })
    );
  }

  onMount(async () => {
    await loadData();
    wsClient = new WsClient();
    wsClient.on('QUEUE_UPDATE', loadData);
    wsClient.connect('display', null);

    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  });

  onDestroy(() => wsClient?.disconnect());

  function getStatusClass(status: string) {
    if (status === 'completed') return 'bg-green-700';
    if (status === 'active') return 'bg-yellow-500 text-black';
    return 'bg-slate-700';
  }
</script>

<svelte:head>
  <title>Categorias por Tatami</title>
</svelte:head>

<div class="min-h-screen bg-black p-4">
  <h1 class="text-white text-2xl font-bold mb-4 text-center">CATEGORIAS POR TATAMI</h1>

  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
    {#each tatamis as tatami}
      <div class="bg-slate-900 rounded-lg border border-slate-700 overflow-hidden">
        <div class="bg-blue-700 text-white text-center py-2 font-bold text-xl">
          Tatami {tatami.tatamiNumber}
        </div>
        <div class="p-2 space-y-2">
          {#each tatami.categories as cat}
            <div class="bg-blue-900 rounded">
              <div class="bg-yellow-400 text-black px-2 py-1 text-xs font-bold uppercase">
                {cat.name}
              </div>
              {#each cat.matches.slice(0, 5) as match}
                <div class="px-2 py-1 text-xs text-white border-b border-blue-800 flex justify-between {match.status === 'completed' ? 'opacity-50' : ''}">
                  <span>
                    {match.white?.club || '-'} vs {match.blue?.club || '-'}
                  </span>
                  <span class="text-xs px-1 rounded {getStatusClass(match.status)}">
                    {match.status === 'completed' ? '✓' : match.status === 'active' ? '▶' : '·'}
                  </span>
                </div>
              {/each}
            </div>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</div>
