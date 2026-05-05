<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitors = $state<any[]>([]);
  let clubs = $state<any[]>([]);
  let showForm = $state(false);
  let search = $state('');
  let form = $state({ firstName: '', lastName: '', sex: 'M', country: 'ES', weightKg: null as number | null, clubId: '', region: '', licenseNumber: '' });
  let message = $state('');

  onMount(async () => {
    [competitors, clubs] = await Promise.all([
      api.get('/competitors'),
      api.get('/competitors/clubs/list'),
    ]);
  });

  async function searchCompetitors() {
    if (search) {
      competitors = await api.get(`/competitors?search=${encodeURIComponent(search)}`);
    } else {
      competitors = await api.get('/competitors');
    }
  }

  async function createCompetitor() {
    try {
      await api.post('/competitors', {
        ...form,
        weightKg: form.weightKg || null,
        clubId: form.clubId || null,
        region: form.region || null,
        licenseNumber: form.licenseNumber || null,
      });
      competitors = await api.get('/competitors');
      showForm = false;
      message = `Competidor "${form.lastName}, ${form.firstName}" creado`;
      form = { firstName: '', lastName: '', sex: 'M', country: 'ES', weightKg: null, clubId: '', region: '', licenseNumber: '' };
    } catch (e: any) {
      message = `Error: ${e.message}`;
    }
  }

  async function deleteCompetitor(id: string) {
    if (!confirm('Eliminar competidor?')) return;
    await api.delete(`/competitors/${id}`);
    competitors = competitors.filter(c => c.id !== id);
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-5xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Competidores ({competitors.length})</h1>
      <div class="flex gap-3">
        <a href="/" class="text-slate-400 hover:text-white transition">Dashboard</a>
        <button onclick={() => showForm = !showForm}
          class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition">
          {showForm ? 'Cancelar' : 'Nuevo Competidor'}
        </button>
      </div>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded mb-4">{message}</div>
    {/if}

    <!-- Search -->
    <div class="flex gap-2 mb-4">
      <input bind:value={search} onkeydown={(e) => e.key === 'Enter' && searchCompetitors()}
        class="flex-1 bg-slate-800 text-white px-4 py-2 rounded border border-slate-700 focus:border-blue-500 focus:outline-none"
        placeholder="Buscar por nombre o licencia..." />
      <button onclick={searchCompetitors} class="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded transition">Buscar</button>
    </div>

    {#if showForm}
      <div class="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
        <h2 class="text-lg font-semibold text-white mb-4">Nuevo Competidor</h2>
        <div class="grid grid-cols-3 gap-4">
          <div>
            <label class="block text-slate-400 text-sm mb-1">Nombre</label>
            <input bind:value={form.firstName} class="w-full bg-slate-700 text-white px-3 py-2 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" />
          </div>
          <div>
            <label class="block text-slate-400 text-sm mb-1">Apellidos</label>
            <input bind:value={form.lastName} class="w-full bg-slate-700 text-white px-3 py-2 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" />
          </div>
          <div>
            <label class="block text-slate-400 text-sm mb-1">Sexo</label>
            <select bind:value={form.sex} class="w-full bg-slate-700 text-white px-3 py-2 rounded border border-slate-600 focus:border-blue-500 focus:outline-none">
              <option value="M">Masculino</option>
              <option value="F">Femenino</option>
            </select>
          </div>
          <div>
            <label class="block text-slate-400 text-sm mb-1">Peso (kg)</label>
            <input type="number" step="0.1" bind:value={form.weightKg} class="w-full bg-slate-700 text-white px-3 py-2 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" />
          </div>
          <div>
            <label class="block text-slate-400 text-sm mb-1">Club</label>
            <select bind:value={form.clubId} class="w-full bg-slate-700 text-white px-3 py-2 rounded border border-slate-600 focus:border-blue-500 focus:outline-none">
              <option value="">Sin club</option>
              {#each clubs as club}
                <option value={club.id}>{club.name}</option>
              {/each}
            </select>
          </div>
          <div>
            <label class="block text-slate-400 text-sm mb-1">Licencia</label>
            <input bind:value={form.licenseNumber} class="w-full bg-slate-700 text-white px-3 py-2 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" />
          </div>
        </div>
        <button onclick={createCompetitor}
          class="mt-4 bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded font-semibold transition">
          Crear
        </button>
      </div>
    {/if}

    <!-- Competitor list -->
    <div class="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-slate-750">
          <tr class="text-slate-400 text-left">
            <th class="px-4 py-3">Nombre</th>
            <th class="px-4 py-3">Sexo</th>
            <th class="px-4 py-3">Peso</th>
            <th class="px-4 py-3">Club</th>
            <th class="px-4 py-3">Licencia</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-700">
          {#each competitors as comp}
            <tr class="hover:bg-slate-750">
              <td class="px-4 py-3 text-white font-medium">{comp.lastName}, {comp.firstName}</td>
              <td class="px-4 py-3 text-slate-300">{comp.sex}</td>
              <td class="px-4 py-3 text-slate-300">{comp.weightKg ? `${comp.weightKg}kg` : '-'}</td>
              <td class="px-4 py-3 text-slate-300">{clubs.find(c => c.id === comp.clubId)?.name || '-'}</td>
              <td class="px-4 py-3 text-slate-400">{comp.licenseNumber || '-'}</td>
              <td class="px-4 py-3">
                <button onclick={() => deleteCompetitor(comp.id)} class="text-red-400 hover:text-red-300 text-xs">Eliminar</button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>
