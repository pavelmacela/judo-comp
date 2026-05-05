<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  const STANDARD_SLOTS: Record<string, string[]> = {
    mixed_5: ['M-73', 'F-57', 'M-90', 'F-70', 'M+90'],
    mixed_6: ['F-57', 'M-73', 'F-70', 'M-90', 'F+70', 'M+90'],
    male_5: ['M-60', 'M-66', 'M-73', 'M-81', 'M-90'],
    male_7: ['M-60', 'M-66', 'M-73', 'M-81', 'M-90', 'M-100', 'M+100'],
    female_5: ['F-48', 'F-52', 'F-57', 'F-63', 'F-70'],
    female_7: ['F-48', 'F-52', 'F-57', 'F-63', 'F-70', 'F-78', 'F+78'],
  };

  let competitions = $state<any[]>([]);
  let categories = $state<any[]>([]);
  let teams = $state<any[]>([]);
  let competitors = $state<any[]>([]);
  let clubs = $state<any[]>([]);
  let selectedCompId = $state('');
  let selectedCatId = $state('');
  let teamForm = $state({ name: '', abbreviation: '', clubId: '', region: '', coachName: '' });
  let memberModal = $state<{ team: any; slot: string } | null>(null);
  let message = $state('');
  let slotConfig = $state<keyof typeof STANDARD_SLOTS>('mixed_6');

  onMount(async () => {
    [competitions, competitors, clubs] = await Promise.all([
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
    const all: any[] = await api.get(`/categories?competitionId=${selectedCompId}`);
    categories = all.filter(c => c.isTeamCompetition);
    if (categories.length > 0 && !selectedCatId) selectedCatId = categories[0].id;
    await loadTeams();
  }

  async function loadTeams() {
    if (!selectedCatId) { teams = []; return; }
    teams = await api.get(`/teams?categoryId=${selectedCatId}`);
  }

  async function createTeam() {
    if (!teamForm.name) return;
    try {
      await api.post('/teams', { ...teamForm, competitionId: selectedCompId, categoryId: selectedCatId, clubId: teamForm.clubId || null });
      teamForm = { name: '', abbreviation: '', clubId: '', region: '', coachName: '' };
      message = 'Equipo creado';
      await loadTeams();
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  async function createTeamCategory() {
    const name = prompt('Nombre de la categoria por equipos (ej: "Equipos Senior Mixto"):');
    if (!name) return;
    try {
      await api.post('/categories', {
        competitionId: selectedCompId,
        name,
        ageGroup: 'senior',
        sex: 'MIXED',
        competitionSystem: 'ko_system',
        isTeamCompetition: true,
        teamWeightSlots: JSON.stringify(STANDARD_SLOTS[slotConfig]),
      });
      message = `Categoria por equipos creada con slots: ${STANDARD_SLOTS[slotConfig].join(', ')}`;
      await loadCategories();
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  async function addMember(competitorId: string) {
    if (!memberModal) return;
    const position = (memberModal.team.members?.filter((m: any) => m.weightSlot === memberModal!.slot).length || 0) + 1;
    try {
      await api.post(`/teams/${memberModal.team.id}/members`, {
        competitorId, weightSlot: memberModal.slot, position, isReserve: position > 1,
      });
      memberModal = null;
      await loadTeams();
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  async function removeMember(memberId: string) {
    await api.delete(`/teams/members/${memberId}`);
    await loadTeams();
  }

  async function generateBracket() {
    if (!selectedCatId) return;
    try {
      const r: any = await api.post('/teams/generate-bracket', { categoryId: selectedCatId });
      message = `${r.teamMatchCount} encuentros por equipos generados con slots: ${r.slots.join(', ')}`;
    } catch (e: any) { message = `Error: ${e.message}`; }
  }

  function getCurrentSlots(): string[] {
    const cat = categories.find(c => c.id === selectedCatId);
    if (cat?.teamWeightSlots) {
      try { return JSON.parse(cat.teamWeightSlots); } catch {}
    }
    return STANDARD_SLOTS[slotConfig];
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-6xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Competiciones por Equipos</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded mb-4">{message}</div>
    {/if}

    <div class="flex gap-3 flex-wrap mb-6">
      <select bind:value={selectedCompId} onchange={loadCategories} class="bg-slate-800 text-white px-3 py-2 rounded border border-slate-700">
        {#each competitions as comp}<option value={comp.id}>{comp.name}</option>{/each}
      </select>
      <select bind:value={selectedCatId} onchange={loadTeams} class="bg-slate-800 text-white px-3 py-2 rounded border border-slate-700">
        <option value="">Seleccionar categoria</option>
        {#each categories as cat}<option value={cat.id}>{cat.name}</option>{/each}
      </select>
      <select bind:value={slotConfig} class="bg-slate-800 text-white px-3 py-2 rounded border border-slate-700">
        <option value="mixed_5">Mixto 5 (M-73,F-57,M-90,F-70,M+90)</option>
        <option value="mixed_6">Mixto 6 (F-57,M-73,F-70,M-90,F+70,M+90)</option>
        <option value="male_5">Masculino 5</option>
        <option value="male_7">Masculino 7</option>
        <option value="female_5">Femenino 5</option>
        <option value="female_7">Femenino 7</option>
      </select>
      <button onclick={createTeamCategory} class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded">+ Categoria Equipos</button>
      {#if selectedCatId}
        <button onclick={generateBracket} class="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded">Generar Bracket Equipos</button>
      {/if}
    </div>

    {#if selectedCatId}
      <!-- Crear equipo -->
      <div class="bg-slate-800 rounded-lg p-4 border border-slate-700 mb-4">
        <h2 class="text-white font-bold mb-3">Crear nuevo equipo</h2>
        <div class="grid grid-cols-5 gap-3">
          <input bind:value={teamForm.name} placeholder="Nombre" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          <input bind:value={teamForm.abbreviation} placeholder="Abrev. (3 letras)" maxlength="5" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          <select bind:value={teamForm.clubId} class="bg-slate-700 text-white px-3 py-2 rounded text-sm">
            <option value="">Sin club</option>
            {#each clubs as club}<option value={club.id}>{club.name}</option>{/each}
          </select>
          <input bind:value={teamForm.region} placeholder="Region/CCAA" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          <button onclick={createTeam} class="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded">Crear</button>
        </div>
      </div>

      <!-- Equipos -->
      <div class="space-y-3">
        {#each teams as team}
          <div class="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
            <div class="bg-blue-700 px-4 py-2 flex justify-between items-center">
              <div>
                <span class="text-white font-bold text-lg">{team.name}</span>
                {#if team.abbreviation}<span class="text-blue-200 ml-2">[{team.abbreviation}]</span>{/if}
                {#if team.club}<span class="text-blue-200 text-sm ml-3">{team.club.name}</span>{/if}
              </div>
              <span class="text-blue-200 text-xs">{team.members?.length || 0} miembros</span>
            </div>

            <div class="p-3">
              <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-2">
                {#each getCurrentSlots() as slot}
                  {@const slotMembers = team.members?.filter((m: any) => m.weightSlot === slot) || []}
                  <div class="bg-slate-700 rounded p-2">
                    <div class="text-yellow-400 text-xs font-bold uppercase">{slot}</div>
                    {#each slotMembers as member}
                      <div class="text-white text-xs flex justify-between items-center mt-1 {member.isReserve ? 'text-slate-400' : ''}">
                        <span class="truncate">{member.competitor?.lastName}</span>
                        <button onclick={() => removeMember(member.id)} class="text-red-400 hover:text-red-300 ml-1">×</button>
                      </div>
                    {/each}
                    <button onclick={() => memberModal = { team, slot }}
                      class="block w-full mt-1 bg-blue-600 hover:bg-blue-700 text-white text-xs py-1 rounded">
                      + Asignar
                    </button>
                  </div>
                {/each}
              </div>
            </div>
          </div>
        {/each}
      </div>

      {#if teams.length === 0}
        <div class="text-slate-500 text-center py-10 bg-slate-800 rounded border border-slate-700">
          No hay equipos para esta categoria. Crea uno arriba.
        </div>
      {/if}
    {:else if categories.length === 0}
      <div class="text-slate-500 text-center py-10 bg-slate-800 rounded border border-slate-700">
        No hay categorias por equipos. Pulsa "+ Categoria Equipos" para crear una.
      </div>
    {/if}
  </div>
</div>

<!-- Modal asignar miembro -->
{#if memberModal}
  <div class="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
    <div class="bg-slate-800 rounded-xl p-6 max-w-2xl w-full border border-slate-600">
      <h2 class="text-xl font-bold text-white mb-2">{memberModal.team.name}</h2>
      <p class="text-slate-400 text-sm mb-4">Asignar a slot: <span class="text-yellow-400 font-bold">{memberModal.slot}</span></p>

      <div class="bg-slate-900 rounded max-h-96 overflow-y-auto">
        {#each competitors as comp}
          <button onclick={() => addMember(comp.id)}
            class="w-full text-left px-3 py-2 hover:bg-slate-700 border-b border-slate-700 text-sm">
            <span class="text-white">{comp.lastName}, {comp.firstName}</span>
            <span class="text-slate-400 ml-2">{comp.sex}</span>
            {#if comp.weightKg}<span class="text-slate-400 ml-2">{comp.weightKg}kg</span>{/if}
          </button>
        {/each}
      </div>

      <button onclick={() => memberModal = null} class="mt-4 bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded">
        Cancelar
      </button>
    </div>
  </div>
{/if}
