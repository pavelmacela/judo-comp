<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitions = $state<any[]>([]);
  let showForm = $state(false);
  let form = $state({ name: '', dateStart: '', locationCity: '', locationCountry: 'ES', matchDurationSeconds: 240 });
  let tatamiCount = $state(4);
  let message = $state('');

  onMount(async () => {
    competitions = await api.get('/competitions');
  });

  async function createCompetition() {
    try {
      const comp: any = await api.post('/competitions', form);
      await api.post(`/competitions/${comp.id}/tatamis`, { count: tatamiCount });
      competitions = await api.get('/competitions');
      showForm = false;
      message = `Competicion "${form.name}" creada con ${tatamiCount} tatamis`;
      form = { name: '', dateStart: '', locationCity: '', locationCountry: 'ES', matchDurationSeconds: 240 };
    } catch (e: any) {
      message = `Error: ${e.message}`;
    }
  }

  async function deleteCompetition(id: string) {
    if (!confirm('Eliminar esta competicion?')) return;
    await api.delete(`/competitions/${id}`);
    competitions = competitions.filter(c => c.id !== id);
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-4xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Competiciones</h1>
      <div class="flex gap-3">
        <a href="/" class="text-slate-400 hover:text-white transition">Dashboard</a>
        <button onclick={() => showForm = !showForm}
          class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition">
          {showForm ? 'Cancelar' : 'Nueva Competicion'}
        </button>
      </div>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded mb-4">
        {message}
      </div>
    {/if}

    {#if showForm}
      <div class="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
        <h2 class="text-lg font-semibold text-white mb-4">Nueva Competicion</h2>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-slate-400 text-sm mb-1">Nombre</label>
            <input bind:value={form.name} class="w-full bg-slate-700 text-white px-3 py-2 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" placeholder="Campeonato de Judo 2026" />
          </div>
          <div>
            <label class="block text-slate-400 text-sm mb-1">Fecha</label>
            <input type="date" bind:value={form.dateStart} class="w-full bg-slate-700 text-white px-3 py-2 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" />
          </div>
          <div>
            <label class="block text-slate-400 text-sm mb-1">Ciudad</label>
            <input bind:value={form.locationCity} class="w-full bg-slate-700 text-white px-3 py-2 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" placeholder="Madrid" />
          </div>
          <div>
            <label class="block text-slate-400 text-sm mb-1">Numero de Tatamis (1-8)</label>
            <input type="number" bind:value={tatamiCount} min="1" max="8" class="w-full bg-slate-700 text-white px-3 py-2 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" />
          </div>
          <div>
            <label class="block text-slate-400 text-sm mb-1">Duracion combate (segundos)</label>
            <input type="number" bind:value={form.matchDurationSeconds} class="w-full bg-slate-700 text-white px-3 py-2 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" />
          </div>
        </div>
        <button onclick={createCompetition}
          class="mt-4 bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded font-semibold transition">
          Crear Competicion
        </button>
      </div>
    {/if}

    <div class="space-y-3">
      {#each competitions as comp}
        <div class="bg-slate-800 rounded-lg p-4 border border-slate-700 flex justify-between items-center">
          <div>
            <h3 class="text-white font-semibold">{comp.name}</h3>
            <p class="text-slate-400 text-sm">{comp.dateStart} - {comp.locationCity || 'Sin ubicacion'} | {comp.matchDurationSeconds}s combate</p>
          </div>
          <div class="flex gap-2">
            <span class="px-2 py-1 text-xs rounded {comp.status === 'in_progress' ? 'bg-green-900 text-green-300' : 'bg-slate-700 text-slate-300'}">
              {comp.status}
            </span>
            <button onclick={() => deleteCompetition(comp.id)} class="text-red-400 hover:text-red-300 text-sm">Eliminar</button>
          </div>
        </div>
      {/each}
    </div>
  </div>
</div>
