<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { api } from '$lib/utils/api';
  import { WsClient } from '$lib/utils/ws-client';

  let competitions = $state<any[]>([]);
  let tatamis = $state<any[]>([]);
  let categories = $state<any[]>([]);
  let queues = $state<Record<string, any[]>>({});
  let selectedCompId = $state('');
  let message = $state('');
  let draggedItem = $state<{ matchId: string; fromTatamiId: string } | null>(null);
  let wsClient: WsClient;

  onMount(async () => {
    competitions = await api.get('/competitions');
    if (competitions.length > 0) {
      selectedCompId = competitions[0].id;
      await loadData();
    }

    wsClient = new WsClient();
    wsClient.on('QUEUE_UPDATE', loadQueues);
    wsClient.on('FIGHT_END', loadQueues);
    wsClient.connect('central', null);
  });

  onDestroy(() => wsClient?.disconnect());

  async function loadData() {
    if (!selectedCompId) return;
    [tatamis, categories] = await Promise.all([
      api.get(`/competitions/${selectedCompId}/tatamis`),
      api.get(`/categories?competitionId=${selectedCompId}`),
    ]);
    await loadQueues();
  }

  async function loadQueues() {
    const newQueues: Record<string, any[]> = {};
    for (const t of tatamis) {
      try {
        const res: any = await api.get(`/tatamis/${t.id}/queue`);
        newQueues[t.id] = res.fights || [];
      } catch {
        newQueues[t.id] = [];
      }
    }
    queues = newQueues;
  }

  async function assignCategory(categoryId: string, tatamiId: string) {
    try {
      await api.post(`/tatamis/${tatamiId}/assign-category`, { categoryId });
      message = 'Categoria asignada';
      await loadQueues();
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  function onDragStart(e: DragEvent, matchId: string, tatamiId: string) {
    draggedItem = { matchId, fromTatamiId: tatamiId };
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', matchId);
    }
  }

  function onDragOver(e: DragEvent) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  }

  async function onDropOnTatami(e: DragEvent, targetTatamiId: string) {
    e.preventDefault();
    if (!draggedItem) return;

    const { matchId, fromTatamiId } = draggedItem;
    if (fromTatamiId === targetTatamiId) return;

    // Move match between tatamis: remove from source, add to target
    try {
      // We use the assign endpoint to move (it will reposition)
      await api.post(`/tatamis/${targetTatamiId}/assign`, { matchId });
      message = 'Combate movido entre tatamis';
      await loadQueues();
    } catch (e: any) { message = `Error: ${e.message}`; }
    draggedItem = null;
  }

  async function onDropOnPosition(e: DragEvent, tatamiId: string, targetIdx: number) {
    e.preventDefault();
    if (!draggedItem) return;

    const queue = queues[tatamiId];
    if (!queue) return;

    const fromIdx = queue.findIndex(f => f.matchId === draggedItem!.matchId);
    if (fromIdx === -1 || fromIdx === targetIdx) {
      draggedItem = null;
      return;
    }

    // Reorder within same tatami
    if (draggedItem.fromTatamiId === tatamiId) {
      const reordered = [...queue];
      const [removed] = reordered.splice(fromIdx, 1);
      reordered.splice(targetIdx, 0, removed);
      const matchIds = reordered.map(f => f.matchId);

      try {
        await api.put(`/tatamis/${tatamiId}/reorder`, { matchIds });
        message = 'Orden actualizado';
        await loadQueues();
      } catch (e: any) { message = `Error: ${e.message}`; }
    }
    draggedItem = null;
  }

  async function smartDistribute() {
    try {
      const r: any = await api.post('/tatamis/smart-distribute', {
        competitionId: selectedCompId, minRestSeconds: 600,
      });
      message = `IA distribuyo ${r.totalMatches} combates con ${r.conflictsFound} conflictos`;
      await loadQueues();
    } catch (e: any) { message = `Error: ${e.message}`; }
  }
</script>

<div class="min-h-screen bg-slate-900 p-4">
  <div class="max-w-[1600px] mx-auto">
    <div class="flex justify-between items-center mb-4">
      <h1 class="text-2xl font-bold text-white">Tatamis - Drag & Drop Editor</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-2 rounded mb-3 text-sm">{message}</div>
    {/if}

    <div class="flex gap-3 mb-4 items-center">
      <select bind:value={selectedCompId} onchange={loadData} class="bg-slate-800 text-white px-3 py-2 rounded border border-slate-700">
        {#each competitions as comp}<option value={comp.id}>{comp.name}</option>{/each}
      </select>
      <button onclick={smartDistribute} class="bg-cyan-700 hover:bg-cyan-600 text-white px-4 py-2 rounded text-sm">
        🧠 Distribuir IA
      </button>
      <span class="text-slate-400 text-xs">Arrastra combates entre tatamis o reordena dentro del mismo tatami</span>
    </div>

    <!-- Categorias para asignar -->
    <details class="mb-4">
      <summary class="bg-slate-800 px-4 py-2 rounded cursor-pointer text-white">Asignar categorias completas a tatami</summary>
      <div class="bg-slate-800 mt-2 rounded p-3">
        <table class="w-full text-sm">
          <tbody>
            {#each categories.filter(c => c.status === 'seeded' || c.status === 'in_progress') as cat}
              <tr class="border-b border-slate-700">
                <td class="px-3 py-2 text-white">{cat.name}</td>
                <td class="px-3 py-2">
                  <div class="flex gap-1">
                    {#each tatamis as t}
                      <button onclick={() => assignCategory(cat.id, t.id)} class="bg-slate-700 hover:bg-slate-600 text-white px-2 py-1 rounded text-xs">T{t.tatamiNumber}</button>
                    {/each}
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </details>

    <!-- Drag & Drop interface -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      {#each tatamis as tatami}
        <div class="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden"
          ondragover={onDragOver}
          ondrop={(e) => onDropOnTatami(e, tatami.id)}>

          <div class="bg-blue-700 px-3 py-2 flex justify-between items-center">
            <div class="flex items-center gap-2">
              <span class="bg-yellow-400 text-black font-bold w-8 h-8 rounded flex items-center justify-center">{tatami.tatamiNumber}</span>
              <span class="text-white font-semibold">Tatami {tatami.tatamiNumber}</span>
            </div>
            <span class="text-blue-200 text-xs">{queues[tatami.id]?.length || 0}</span>
          </div>

          <div class="p-2 max-h-[600px] overflow-y-auto space-y-1">
            {#each queues[tatami.id] || [] as fight, idx}
              <div draggable={fight.status === 'pending'}
                ondragstart={(e) => onDragStart(e, fight.matchId, tatami.id)}
                ondragover={onDragOver}
                ondrop={(e) => onDropOnPosition(e, tatami.id, idx)}
                class="bg-slate-700 rounded p-2 text-xs cursor-move {fight.status === 'active' ? 'ring-2 ring-yellow-400' : ''} {fight.status === 'completed' ? 'opacity-50' : ''} hover:bg-slate-600"
              >
                <div class="flex justify-between items-center mb-1">
                  <span class="text-yellow-400 font-bold">#{fight.orderIndex}</span>
                  <span class="text-slate-400 text-xs">{fight.categoryName}</span>
                </div>
                <div class="text-white">{fight.white?.name || '?'}</div>
                <div class="text-blue-300 text-[10px]">vs</div>
                <div class="text-white">{fight.blue?.name || '?'}</div>
                {#if fight.status === 'active'}
                  <div class="mt-1 bg-yellow-500 text-black text-center py-0.5 rounded text-[10px] font-bold">EN COMBATE</div>
                {:else if fight.status === 'completed'}
                  <div class="mt-1 bg-green-700 text-white text-center py-0.5 rounded text-[10px]">✓ Finalizado</div>
                {/if}
              </div>
            {/each}

            {#if (queues[tatami.id] || []).length === 0}
              <div class="text-slate-500 text-center py-6 text-xs italic">
                Arrastra combates aqui
              </div>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  </div>
</div>
