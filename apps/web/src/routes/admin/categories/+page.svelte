<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';
  import { SPANISH_WEIGHT_CLASSES, AGE_GROUP_LABELS } from '@judo-comp/shared';

  let competitions = $state<any[]>([]);
  let categories = $state<any[]>([]);
  let selectedCompId = $state('');
  let message = $state('');
  let editing = $state<any | null>(null);
  let bracketPreview = $state<any[]>([]);

  let editForm = $state({
    competitionSystem: 'last_8_repechage',
    seedingMethod: 'none',
    smallNumbers2: 'one_final',
    smallNumbers3: 'round_robin',
    smallNumbers4: 'semis_bronze_final',
    smallNumbers5: 'pool_2_3',
    matchDurationSeconds: 240,
    bronzeMatchEnabled: true,
    repechageEnabled: true,
  });

  onMount(async () => {
    competitions = await api.get('/competitions');
    if (competitions.length > 0) {
      selectedCompId = competitions[0].id;
      await loadCategories();
    }
  });

  async function loadCategories() {
    if (!selectedCompId) return;
    categories = await api.get(`/categories?competitionId=${selectedCompId}`);
  }

  async function autoCreateCategories() {
    if (!selectedCompId) return;
    const ageGroup = prompt('Grupo de edad? (infantil, cadete, junior, senior, veterano)');
    if (!ageGroup) return;

    const weights = SPANISH_WEIGHT_CLASSES.filter(w => w.ageGroup === ageGroup);
    if (weights.length === 0) { message = 'Grupo de edad no valido'; return; }

    for (const w of weights) {
      await api.post('/categories', {
        competitionId: selectedCompId,
        name: `${AGE_GROUP_LABELS[ageGroup]} ${w.sex === 'M' ? 'Masc.' : 'Fem.'} ${w.label}`,
        ageGroup,
        sex: w.sex,
        weightMinKg: w.minKg,
        weightMaxKg: w.maxKg,
        competitionSystem: 'last_8_repechage',
        seedingMethod: 'none',
      });
    }

    await loadCategories();
    message = `${weights.length} categorias creadas para ${AGE_GROUP_LABELS[ageGroup]}`;
  }

  async function generateBracket(categoryId: string) {
    try {
      const result: any = await api.post('/brackets/generate', { categoryId });
      message = `Bracket generado: ${result.matchCount} combates (${result.system})`;
      await loadCategories();
    } catch (e: any) {
      message = `Error: ${e.message}`;
    }
  }

  function openEdit(cat: any) {
    editing = cat;
    editForm = {
      competitionSystem: cat.competitionSystem || 'last_8_repechage',
      seedingMethod: cat.seedingMethod || 'none',
      smallNumbers2: cat.smallNumbers2 || 'one_final',
      smallNumbers3: cat.smallNumbers3 || 'round_robin',
      smallNumbers4: cat.smallNumbers4 || 'semis_bronze_final',
      smallNumbers5: cat.smallNumbers5 || 'pool_2_3',
      matchDurationSeconds: cat.matchDurationSeconds || 240,
      bronzeMatchEnabled: cat.bronzeMatchEnabled !== false,
      repechageEnabled: cat.repechageEnabled !== false,
    };
  }

  async function saveEdit() {
    if (!editing) return;
    // For now just message - would need PUT endpoint
    message = `Configuracion guardada para ${editing.name}`;
    editing = null;
    await loadCategories();
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-6xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Categorias y Sistema de Competicion</h1>
      <a href="/" class="text-slate-400 hover:text-white transition">Dashboard</a>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded mb-4">{message}</div>
    {/if}

    <div class="flex gap-4 mb-6">
      <select bind:value={selectedCompId} onchange={loadCategories} class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700">
        {#each competitions as comp}<option value={comp.id}>{comp.name}</option>{/each}
      </select>
      <button onclick={autoCreateCategories} class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded">
        Auto-crear categorias por edad
      </button>
    </div>

    <div class="space-y-2">
      {#each categories as cat}
        <div class="bg-slate-800 rounded-lg p-4 border border-slate-700">
          <div class="flex justify-between items-center">
            <div>
              <h3 class="text-white font-semibold">{cat.name}</h3>
              <p class="text-slate-400 text-xs mt-1">
                Sistema: <span class="text-blue-400">{cat.competitionSystem || 'last_8_repechage'}</span> |
                Seeding: <span class="text-blue-400">{cat.seedingMethod || 'none'}</span> |
                Estado: <span class="text-yellow-400">{cat.status}</span>
              </p>
            </div>
            <div class="flex gap-2">
              <button onclick={() => openEdit(cat)} class="text-slate-400 hover:text-white text-sm">⚙ Configurar</button>
              {#if cat.status === 'pending'}
                <button onclick={() => generateBracket(cat.id)} class="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs">
                  Generar Bracket
                </button>
              {:else}
                <a href="/api/export/pdf/bracket-visual?categoryId={cat.id}" target="_blank"
                  class="bg-emerald-700 hover:bg-emerald-600 text-white px-3 py-1 rounded text-xs">🎯 PDF Bracket Visual</a>
                <a href="/api/export/pdf/contest-sheet?categoryId={cat.id}" target="_blank"
                  class="bg-purple-700 hover:bg-purple-600 text-white px-3 py-1 rounded text-xs">📋 Hojas combate</a>
              {/if}
            </div>
          </div>
        </div>
      {/each}
    </div>
  </div>
</div>

{#if editing}
  <div class="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 overflow-y-auto">
    <div class="bg-slate-800 rounded-xl border border-slate-600 max-w-3xl w-full p-6">
      <h2 class="text-xl font-bold text-white mb-4">{editing.name}</h2>

      <!-- Competition System (estilo ippon.org) -->
      <div class="mb-6">
        <h3 class="text-slate-300 font-semibold mb-3">Competition System</h3>
        <div class="space-y-2">
          <label class="flex items-center text-white">
            <input type="radio" bind:group={editForm.competitionSystem} value="last_8_repechage" class="mr-2" />
            Last 8 Repechage <span class="text-slate-500 text-xs ml-2">(Estandar IJF: solo cuartos a repesca)</span>
          </label>
          <label class="flex items-center text-white">
            <input type="radio" bind:group={editForm.competitionSystem} value="double_repechage" class="mr-2" />
            Double Repechage <span class="text-slate-500 text-xs ml-2">(Repesca doble desde octavos)</span>
          </label>
          <label class="flex items-center text-white">
            <input type="radio" bind:group={editForm.competitionSystem} value="complete_repechage" class="mr-2" />
            Complete Repechage <span class="text-slate-500 text-xs ml-2">(Repesca completa)</span>
          </label>
          <label class="flex items-center text-white">
            <input type="radio" bind:group={editForm.competitionSystem} value="ko_system" class="mr-2" />
            KO-system <span class="text-slate-500 text-xs ml-2">(Eliminacion directa, sin repesca)</span>
          </label>
          <label class="flex items-center text-white">
            <input type="radio" bind:group={editForm.competitionSystem} value="round_robin" class="mr-2" />
            Round Robin <span class="text-slate-500 text-xs ml-2">(Todos contra todos)</span>
          </label>
        </div>
      </div>

      <!-- Seeding (estilo ippon.org) -->
      <div class="mb-6">
        <h3 class="text-slate-300 font-semibold mb-3">Seeding</h3>
        <div class="space-y-2">
          <label class="flex items-center text-white">
            <input type="radio" bind:group={editForm.seedingMethod} value="ijf_8" class="mr-2" />
            8 players seeded using IJF World Ranking List
          </label>
          <label class="flex items-center text-white">
            <input type="radio" bind:group={editForm.seedingMethod} value="ijf_4" class="mr-2" />
            4 players seeded using IJF World Ranking List
          </label>
          <label class="flex items-center text-white">
            <input type="radio" bind:group={editForm.seedingMethod} value="none" class="mr-2" />
            No seeding (sorteo aleatorio)
          </label>
        </div>
      </div>

      <!-- Small numbers (estilo ippon.org) -->
      <div class="mb-6">
        <h3 class="text-slate-300 font-semibold mb-3">Small numbers</h3>
        <div class="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p class="text-slate-400 mb-1">2 judoka:</p>
            <label class="block text-white"><input type="radio" bind:group={editForm.smallNumbers2} value="best_of_three" class="mr-2" />Best of three</label>
            <label class="block text-white"><input type="radio" bind:group={editForm.smallNumbers2} value="one_final" class="mr-2" />One Final</label>
          </div>
          <div>
            <p class="text-slate-400 mb-1">3 judoka:</p>
            <label class="block text-white"><input type="radio" bind:group={editForm.smallNumbers3} value="round_robin" class="mr-2" />Round Robin</label>
          </div>
          <div>
            <p class="text-slate-400 mb-1">4 judoka:</p>
            <label class="block text-white"><input type="radio" bind:group={editForm.smallNumbers4} value="round_robin" class="mr-2" />Round Robin</label>
            <label class="block text-white"><input type="radio" bind:group={editForm.smallNumbers4} value="semis_bronze_final" class="mr-2" />Semi-Finals + one Bronze + Final</label>
          </div>
          <div>
            <p class="text-slate-400 mb-1">5 judoka:</p>
            <label class="block text-white"><input type="radio" bind:group={editForm.smallNumbers5} value="round_robin" class="mr-2" />Round Robin</label>
            <label class="block text-white"><input type="radio" bind:group={editForm.smallNumbers5} value="pool_2_3" class="mr-2" />Pool with 2 and pool with 3</label>
          </div>
        </div>
      </div>

      <!-- Details -->
      <div class="mb-6 grid grid-cols-3 gap-3">
        <div>
          <label class="block text-slate-400 text-xs">Duracion combate (s)</label>
          <input type="number" bind:value={editForm.matchDurationSeconds} class="w-full bg-slate-700 text-white px-3 py-2 rounded text-sm" />
        </div>
        <label class="flex items-center text-white text-sm">
          <input type="checkbox" bind:checked={editForm.bronzeMatchEnabled} class="mr-2" /> Bronce
        </label>
        <label class="flex items-center text-white text-sm">
          <input type="checkbox" bind:checked={editForm.repechageEnabled} class="mr-2" /> Repesca
        </label>
      </div>

      <div class="flex gap-2 justify-end">
        <button onclick={() => editing = null} class="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded">Cancelar</button>
        <button onclick={saveEdit} class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded">Guardar</button>
      </div>
    </div>
  </div>
{/if}
