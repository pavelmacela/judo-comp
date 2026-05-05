<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitions = $state<any[]>([]);
  let categories = $state<any[]>([]);
  let allCompetitors = $state<any[]>([]);
  let allClubs = $state<any[]>([]);
  let registrations = $state<any[]>([]);
  let bracketMatches = $state<any[]>([]);
  let selectedCompId = $state('');
  let selectedCatId = $state('');
  let message = $state('');

  // Load modal
  let showLoadModal = $state(false);
  let loadFilters = $state({ sex: '', minWeight: 0, maxWeight: 999, search: '' });
  let selectedCompetitorIds = $state<Set<string>>(new Set());

  onMount(async () => {
    [competitions, allCompetitors, allClubs] = await Promise.all([
      api.get('/competitions'),
      api.get('/competitors'),
      api.get('/competitors/clubs/list'),
    ]);
    if (competitions.length > 0) {
      selectedCompId = competitions[0].id;
      await loadCategories();
    }
  });

  async function loadCategories() {
    if (!selectedCompId) return;
    categories = await api.get(`/categories?competitionId=${selectedCompId}`);
  }

  async function loadCategoryData() {
    if (!selectedCatId) {
      registrations = []; bracketMatches = []; return;
    }
    [registrations, bracketMatches] = await Promise.all([
      api.get(`/categories/${selectedCatId}/registrations`),
      api.get(`/brackets/matches?categoryId=${selectedCatId}`),
    ]);
  }

  async function generateBracket() {
    if (!selectedCatId) return;
    try {
      const r: any = await api.post('/brackets/generate', { categoryId: selectedCatId });
      message = `✓ Bracket generado: ${r.matchCount} combates (${r.system})`;
      await loadCategoryData();
      await loadCategories();
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  function openLoadModal() {
    if (!selectedCatId) {
      message = 'Selecciona primero una categoria';
      return;
    }
    const cat = categories.find(c => c.id === selectedCatId);
    if (cat) {
      loadFilters.sex = cat.sex === 'MIXED' ? '' : cat.sex;
      loadFilters.minWeight = cat.weightMinKg || 0;
      loadFilters.maxWeight = cat.weightMaxKg || 999;
    }
    selectedCompetitorIds = new Set();
    showLoadModal = true;
  }

  function getFilteredCompetitors() {
    return allCompetitors.filter(c => {
      if (loadFilters.sex && c.sex !== loadFilters.sex) return false;
      if (c.weightKg && (c.weightKg < loadFilters.minWeight || c.weightKg > loadFilters.maxWeight)) return false;
      if (loadFilters.search) {
        const q = loadFilters.search.toLowerCase();
        const match = `${c.lastName} ${c.firstName} ${c.licenseNumber || ''}`.toLowerCase().includes(q);
        if (!match) return false;
      }
      // Exclude already registered
      if (registrations.some(r => r.competitorId === c.id)) return false;
      return true;
    });
  }

  function toggleCompetitor(id: string) {
    if (selectedCompetitorIds.has(id)) selectedCompetitorIds.delete(id);
    else selectedCompetitorIds.add(id);
    selectedCompetitorIds = new Set(selectedCompetitorIds);
  }

  function selectAll() {
    const filtered = getFilteredCompetitors();
    selectedCompetitorIds = new Set(filtered.map(c => c.id));
  }

  function deselectAll() {
    selectedCompetitorIds = new Set();
  }

  async function loadSelected() {
    if (selectedCompetitorIds.size === 0) {
      message = 'Selecciona al menos un competidor';
      return;
    }
    let count = 0;
    let errors = 0;
    for (const cid of selectedCompetitorIds) {
      try {
        await api.post(`/categories/${selectedCatId}/register`, { competitorId: cid });
        count++;
      } catch { errors++; }
    }
    message = `✓ Cargados ${count} competidores${errors > 0 ? ` (${errors} errores)` : ''}`;
    showLoadModal = false;
    await loadCategoryData();
  }

  function getClubName(id: string | null) {
    if (!id) return '-';
    return allClubs.find(c => c.id === id)?.abbreviation || allClubs.find(c => c.id === id)?.name || '-';
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-6xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">🎲 Sorteo / Brackets</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded mb-4">{message}</div>
    {/if}

    <div class="flex gap-3 mb-6 flex-wrap items-center">
      <select bind:value={selectedCompId} onchange={loadCategories}
        class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700">
        {#each competitions as comp}<option value={comp.id}>{comp.name}</option>{/each}
      </select>
      <select bind:value={selectedCatId} onchange={loadCategoryData}
        class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700">
        <option value="">Selecciona categoria</option>
        {#each categories as cat}
          <option value={cat.id}>{cat.name} ({cat.status})</option>
        {/each}
      </select>

      {#if selectedCatId}
        <button onclick={openLoadModal} class="bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded font-semibold flex items-center gap-2">
          📥 Load Competidores
        </button>
        {#if categories.find(c => c.id === selectedCatId)?.status === 'pending'}
          <button onclick={generateBracket} class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-semibold">
            🎲 Generar Sorteo
          </button>
        {:else}
          <a href="/api/export/pdf/bracket-visual?categoryId={selectedCatId}" target="_blank"
            class="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded font-semibold">
            🎯 PDF Visual Bracket
          </a>
          <a href="/api/export/pdf/contest-sheet?categoryId={selectedCatId}" target="_blank"
            class="bg-purple-700 hover:bg-purple-800 text-white px-4 py-2 rounded font-semibold">
            📋 PDF Hojas Combate
          </a>
        {/if}
      {/if}
    </div>

    {#if selectedCatId}
      <!-- Inscritos en esta categoria -->
      <div class="bg-slate-800 rounded-lg border border-slate-700 mb-4">
        <div class="px-4 py-3 bg-slate-700 flex justify-between items-center">
          <h2 class="text-white font-bold">Inscritos ({registrations.length})</h2>
          {#if registrations.length > 0 && registrations.length < 2}
            <span class="text-yellow-400 text-sm">⚠ Necesitas al menos 2 competidores</span>
          {/if}
        </div>
        <div class="p-4">
          {#if registrations.length === 0}
            <p class="text-slate-500 text-center py-4">
              No hay competidores inscritos. Pulsa <span class="text-cyan-400 font-bold">"Load Competidores"</span> para cargarlos automaticamente.
            </p>
          {:else}
            <div class="grid grid-cols-2 md:grid-cols-3 gap-2">
              {#each registrations as reg, i}
                <div class="bg-slate-700 rounded px-3 py-2 text-sm">
                  <span class="text-yellow-400 font-bold mr-2">#{reg.seedNumber || i + 1}</span>
                  <span class="text-white">{reg.competitor?.lastName}, {reg.competitor?.firstName}</span>
                  <span class="text-slate-400 text-xs ml-2">{reg.competitor?.weightKg}kg</span>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      </div>

      <!-- Bracket -->
      {#if bracketMatches.length > 0}
        <div class="bg-slate-800 rounded-lg border border-slate-700">
          <div class="px-4 py-3 bg-slate-700 flex justify-between items-center">
            <h2 class="text-white font-bold">Bracket ({bracketMatches.length} combates)</h2>
            <span class="text-emerald-400 text-sm">✓ Sorteo realizado</span>
          </div>
          <div class="p-4 max-h-96 overflow-y-auto space-y-1">
            {#each bracketMatches.sort((a, b) => (a.bracketRound || 0) - (b.bracketRound || 0)) as m}
              <div class="bg-slate-700 rounded px-3 py-2 flex justify-between items-center text-sm">
                <span class="text-yellow-400 font-bold">R{m.bracketRound}-P{m.bracketPosition}</span>
                <span class="text-slate-300 text-xs">{m.bracketType}</span>
                <span class="text-white flex-1 text-center">
                  {allCompetitors.find(c => c.id === m.competitor1Id)?.lastName || 'TBD'}
                  <span class="text-slate-500 mx-2">vs</span>
                  {allCompetitors.find(c => c.id === m.competitor2Id)?.lastName || 'TBD'}
                </span>
                <span class="text-xs px-2 py-0.5 rounded {m.status === 'finished' ? 'bg-green-900 text-green-300' : m.status === 'bye' ? 'bg-slate-600 text-slate-300' : 'bg-slate-700 text-slate-400'}">{m.status}</span>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    {/if}
  </div>
</div>

<!-- Load Modal -->
{#if showLoadModal}
  <div class="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
    <div class="bg-slate-800 rounded-xl border border-slate-600 max-w-4xl w-full max-h-[90vh] flex flex-col">
      <div class="px-5 py-3 border-b border-slate-700 flex justify-between items-center">
        <h2 class="text-xl font-bold text-white">📥 Cargar Competidores a {categories.find(c => c.id === selectedCatId)?.name}</h2>
        <button onclick={() => showLoadModal = false} class="text-slate-400 hover:text-white text-xl">×</button>
      </div>

      <div class="px-5 py-3 border-b border-slate-700 bg-slate-900/40">
        <div class="grid grid-cols-4 gap-2 mb-3">
          <input bind:value={loadFilters.search} placeholder="Buscar por nombre..."
            class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          <select bind:value={loadFilters.sex} class="bg-slate-700 text-white px-3 py-2 rounded text-sm">
            <option value="">Todos los sexos</option>
            <option value="M">Masculino</option>
            <option value="F">Femenino</option>
          </select>
          <input type="number" bind:value={loadFilters.minWeight} placeholder="Min kg"
            class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          <input type="number" bind:value={loadFilters.maxWeight} placeholder="Max kg"
            class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
        </div>
        <div class="flex gap-2 items-center">
          <button onclick={selectAll} class="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs">Seleccionar todos ({getFilteredCompetitors().length})</button>
          <button onclick={deselectAll} class="bg-slate-700 hover:bg-slate-600 text-white px-3 py-1 rounded text-xs">Deseleccionar</button>
          <span class="text-cyan-400 text-sm ml-auto">{selectedCompetitorIds.size} seleccionados</span>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto p-3">
        <div class="grid grid-cols-2 gap-1">
          {#each getFilteredCompetitors() as comp}
            <label class="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 px-3 py-2 rounded cursor-pointer">
              <input type="checkbox" checked={selectedCompetitorIds.has(comp.id)}
                onchange={() => toggleCompetitor(comp.id)} />
              <span class="text-white text-sm flex-1">{comp.lastName}, {comp.firstName}</span>
              <span class="text-slate-400 text-xs">{comp.sex}</span>
              {#if comp.weightKg}
                <span class="text-yellow-400 text-xs">{comp.weightKg}kg</span>
              {/if}
              <span class="text-slate-500 text-xs">{getClubName(comp.clubId)}</span>
            </label>
          {/each}
        </div>
        {#if getFilteredCompetitors().length === 0}
          <p class="text-slate-500 text-center py-10">
            No hay competidores que coincidan con los filtros.
            {#if allCompetitors.length === 0}
              Importa primero desde <a href="/admin/import" class="text-cyan-400 underline">Importar CSV</a>.
            {/if}
          </p>
        {/if}
      </div>

      <div class="px-5 py-3 border-t border-slate-700 flex justify-end gap-2">
        <button onclick={() => showLoadModal = false} class="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded">Cancelar</button>
        <button onclick={loadSelected} disabled={selectedCompetitorIds.size === 0}
          class="bg-cyan-600 hover:bg-cyan-700 disabled:bg-slate-700 text-white px-6 py-2 rounded font-bold">
          📥 Cargar {selectedCompetitorIds.size} a la categoria
        </button>
      </div>
    </div>
  </div>
{/if}
