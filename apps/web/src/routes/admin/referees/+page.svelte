<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let referees = $state<any[]>([]);
  let assignments = $state<any[]>([]);
  let competitions = $state<any[]>([]);
  let tatamis = $state<any[]>([]);
  let selectedCompId = $state('');
  let message = $state('');
  let form = $state({ refereeNumber: '', firstName: '', lastName: '', country: 'ES', region: '', level: 'national' });
  let showForm = $state(false);

  onMount(async () => {
    competitions = await api.get('/competitions');
    if (competitions.length > 0) {
      selectedCompId = competitions[0].id;
      await loadData();
    }
  });

  async function loadData() {
    [referees, assignments, tatamis] = await Promise.all([
      api.get('/referees'),
      api.get(`/referees/assignments?competitionId=${selectedCompId}`),
      api.get(`/competitions/${selectedCompId}/tatamis`),
    ]);
  }

  async function createReferee() {
    try {
      await api.post('/referees', form);
      form = { refereeNumber: '', firstName: '', lastName: '', country: 'ES', region: '', level: 'national' };
      showForm = false;
      message = 'Arbitro registrado';
      await loadData();
    } catch (e: any) {
      message = `Error: ${e.message}`;
    }
  }

  async function assign(refId: string, tatamiId: string | null, role = 'side') {
    try {
      await api.post('/referees/assignments', { competitionId: selectedCompId, refereeId: refId, tatamiId, role });
      await loadData();
    } catch (e: any) {
      message = `Error: ${e.message}`;
    }
  }

  async function autoDistribute() {
    try {
      const res: any = await api.post('/referees/auto-distribute', { competitionId: selectedCompId });
      message = `${res.distributed} asignaciones generadas`;
      await loadData();
    } catch (e: any) {
      message = `Error: ${e.message}`;
    }
  }

  function getAssignmentForReferee(refId: string) {
    return assignments.find(a => a.refereeId === refId);
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-6xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Arbitros (Refereeing)</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    {#if message}
      <div class="bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded mb-4">{message}</div>
    {/if}

    <div class="flex gap-3 mb-4">
      <select bind:value={selectedCompId} onchange={loadData} class="bg-slate-800 text-white px-4 py-2 rounded border border-slate-700">
        {#each competitions as comp}<option value={comp.id}>{comp.name}</option>{/each}
      </select>
      <button onclick={() => showForm = !showForm} class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded">+ Nuevo Arbitro</button>
      <button onclick={autoDistribute} class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded">Auto-distribuir</button>
      <a href="/api/export/pdf/referees?competitionId={selectedCompId}" target="_blank"
        class="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded">📄 Lista PDF</a>
    </div>

    {#if showForm}
      <div class="bg-slate-800 rounded-lg p-4 border border-slate-700 mb-4">
        <div class="grid grid-cols-3 gap-3">
          <input bind:value={form.refereeNumber} placeholder="Numero" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          <input bind:value={form.firstName} placeholder="Nombre" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          <input bind:value={form.lastName} placeholder="Apellidos" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          <input bind:value={form.region} placeholder="Region/CCAA" class="bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          <select bind:value={form.level} class="bg-slate-700 text-white px-3 py-2 rounded text-sm">
            <option value="local">Local</option>
            <option value="regional">Regional</option>
            <option value="national">Nacional</option>
            <option value="continental">Continental</option>
            <option value="international">Internacional/IJF</option>
          </select>
          <button onclick={createReferee} class="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded">Guardar</button>
        </div>
      </div>
    {/if}

    <div class="bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
      <table class="w-full text-sm">
        <thead class="bg-slate-700 text-slate-300 text-left">
          <tr>
            <th class="px-3 py-2">Num.</th>
            <th class="px-3 py-2">Nombre</th>
            <th class="px-3 py-2">Region</th>
            <th class="px-3 py-2">Nivel</th>
            <th class="px-3 py-2">Asignacion</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-700">
          {#each referees as ref}
            {@const assign = getAssignmentForReferee(ref.id)}
            <tr>
              <td class="px-3 py-2 text-yellow-400 font-mono">{ref.refereeNumber}</td>
              <td class="px-3 py-2 text-white">{ref.lastName}, {ref.firstName}</td>
              <td class="px-3 py-2 text-slate-300">{ref.region || '-'}</td>
              <td class="px-3 py-2 text-slate-300">{ref.level || '-'}</td>
              <td class="px-3 py-2">
                <select onchange={(e) => {
                  const v = (e.target as HTMLSelectElement).value;
                  const [tatamiId, role] = v.split('|');
                  assign === undefined ? null : null;
                  if (v === 'none') {
                    if (assign) api.delete(`/referees/assignments/${assign.id}`).then(loadData);
                  } else {
                    void (async () => {
                      const a: any = await api.post('/referees/assignments', { competitionId: selectedCompId, refereeId: ref.id, tatamiId: tatamiId || null, role: role || 'side' });
                      await loadData();
                    })();
                  }
                }} class="bg-slate-700 text-white px-2 py-1 rounded text-xs">
                  <option value="none">Sin asignar</option>
                  {#each tatamis as t}
                    <option value="{t.id}|center" selected={assign?.tatamiId === t.id && assign?.role === 'center'}>Tatami {t.tatamiNumber} (Central)</option>
                    <option value="{t.id}|side" selected={assign?.tatamiId === t.id && assign?.role === 'side'}>Tatami {t.tatamiNumber} (Lateral)</option>
                  {/each}
                </select>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <!-- Distribution view by tatami -->
    <h2 class="text-white text-lg font-bold mt-8 mb-3">Distribucion por Tatami</h2>
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
      {#each tatamis as tatami}
        <div class="bg-slate-800 rounded-lg p-3 border border-slate-700">
          <h3 class="text-yellow-400 font-bold">Tatami {tatami.tatamiNumber}</h3>
          <ul class="mt-2 space-y-1">
            {#each assignments.filter(a => a.tatamiId === tatami.id) as a}
              <li class="text-sm text-slate-300">
                <span class="text-{a.role === 'center' ? 'red' : 'blue'}-400 font-bold">{a.role === 'center' ? '🟥' : '🟦'}</span>
                {a.referee?.lastName}, {a.referee?.firstName}
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </div>
</div>
