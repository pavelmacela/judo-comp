<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitions = $state<any[]>([]);
  let serverStatus = $state<any>(null);
  let prediction = $state<any>(null);
  let overlaps = $state<any[]>([]);
  let dataIssues = $state<any[]>([]);
  let selectedCompId = $state('');

  onMount(async () => {
    [competitions, serverStatus] = await Promise.all([
      api.get('/competitions'),
      api.get('/health'),
    ]);

    if (competitions.length > 0) {
      selectedCompId = competitions[0].id;
      await loadAnalytics();
    }
  });

  async function loadAnalytics() {
    if (!selectedCompId) return;
    try {
      const [pred, ov, dq]: [any, any, any] = await Promise.all([
        api.get(`/analytics/predict-duration?competitionId=${selectedCompId}`).catch(() => null),
        api.get(`/analytics/overlaps?competitionId=${selectedCompId}`).catch(() => ({ overlaps: [] })),
        api.get(`/analytics/data-quality?competitionId=${selectedCompId}`).catch(() => ({ issues: [] })),
      ]);
      prediction = pred;
      overlaps = ov?.overlaps || [];
      dataIssues = dq?.issues || [];
    } catch (e) { console.error(e); }
  }
</script>

<div class="min-h-screen bg-slate-900">
  <!-- Top navigation - estilo ippon.org (Home, Events, Registration, Draw, Weigh-in, Refereeing, Contests, Reports) -->
  <header class="bg-slate-800 border-b border-slate-700">
    <div class="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <h1 class="text-xl font-bold text-white">JudoComp</h1>
        <span class="text-xs text-slate-500">v{serverStatus?.version || ''}</span>
      </div>
      <nav class="flex gap-1 text-sm">
        <a href="/" class="px-3 py-2 text-white hover:bg-slate-700 rounded">🏠 Home</a>
        <a href="/admin/competition" class="px-3 py-2 text-slate-300 hover:bg-slate-700 hover:text-white rounded">Eventos</a>
        <a href="/admin/competitors" class="px-3 py-2 text-slate-300 hover:bg-slate-700 hover:text-white rounded">Inscripcion</a>
        <a href="/admin/draw" class="px-3 py-2 text-slate-300 hover:bg-slate-700 hover:text-white rounded">Sorteo</a>
        <a href="/admin/weighin" class="px-3 py-2 text-slate-300 hover:bg-slate-700 hover:text-white rounded">Pesaje</a>
        <a href="/admin/referees" class="px-3 py-2 text-slate-300 hover:bg-slate-700 hover:text-white rounded">Arbitros</a>
        <a href="/admin/distribute" class="px-3 py-2 text-slate-300 hover:bg-slate-700 hover:text-white rounded">Distribucion</a>
        <a href="/admin/teams" class="px-3 py-2 text-slate-300 hover:bg-slate-700 hover:text-white rounded">Equipos</a>
        <a href="/admin/reports" class="px-3 py-2 text-slate-300 hover:bg-slate-700 hover:text-white rounded">Reports</a>
      </nav>
      {#if serverStatus}
        <div class="flex items-center gap-2 text-xs">
          <span class="w-2 h-2 rounded-full bg-green-500"></span>
          <span class="text-slate-400">{serverStatus.clients} clientes</span>
        </div>
      {/if}
    </div>
  </header>

  <main class="max-w-7xl mx-auto px-6 py-6">
    <!-- App launcher -->
    <h2 class="text-white text-lg font-bold mb-3">Aplicaciones (estilo ippon.org)</h2>
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
      <a href="/admin/competition" class="bg-blue-600 hover:bg-blue-700 rounded-lg p-4 text-white border border-blue-500">
        <div class="text-3xl">⚙</div><div class="font-bold mt-1">Administracion</div>
      </a>
      <a href="/display/fight-order" target="_blank" class="bg-slate-800 hover:bg-slate-700 rounded-lg p-4 text-white border border-slate-600">
        <div class="text-3xl">📊</div><div class="font-bold mt-1">Fight Order Board</div>
      </a>
      <a href="/display/next" target="_blank" class="bg-red-700 hover:bg-red-800 rounded-lg p-4 text-white border border-red-600">
        <div class="text-3xl">📢</div><div class="font-bold mt-1">Next (Megafonia)</div>
      </a>
      <a href="/coach" target="_blank" class="bg-emerald-700 hover:bg-emerald-800 rounded-lg p-4 text-white border border-emerald-600">
        <div class="text-3xl">🥋</div><div class="font-bold mt-1">Coach Assist</div>
      </a>
      <a href="/display/categories" target="_blank" class="bg-yellow-700 hover:bg-yellow-800 rounded-lg p-4 text-white border border-yellow-600">
        <div class="text-3xl">📋</div><div class="font-bold mt-1">Categorias Tatami</div>
      </a>
      {#if selectedCompId}
        <a href="/public/{selectedCompId}" target="_blank" class="bg-purple-700 hover:bg-purple-800 rounded-lg p-4 text-white border border-purple-600">
          <div class="text-3xl">🏆</div><div class="font-bold mt-1">Pagina Federacion</div>
        </a>
      {/if}
      <a href="/admin/qr" class="bg-pink-700 hover:bg-pink-800 rounded-lg p-4 text-white border border-pink-600">
        <div class="text-3xl">📱</div><div class="font-bold mt-1">QR Publico</div>
      </a>
      <a href="/admin/import" class="bg-orange-700 hover:bg-orange-800 rounded-lg p-4 text-white border border-orange-600">
        <div class="text-3xl">📥</div><div class="font-bold mt-1">Importar CSV</div>
      </a>
    </div>

    <!-- Modulos avanzados -->
    <h2 class="text-white text-lg font-bold mb-3">Modulos Avanzados</h2>
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
      <a href="/admin/distribute" class="bg-cyan-700 hover:bg-cyan-800 rounded-lg p-4 text-white border border-cyan-600">
        <div class="text-3xl">🧠</div><div class="font-bold mt-1">Distribucion IA</div>
        <div class="text-cyan-200 text-xs">Tatamis con descansos</div>
      </a>
      <a href="/admin/referees" class="bg-rose-700 hover:bg-rose-800 rounded-lg p-4 text-white border border-rose-600">
        <div class="text-3xl">🟥🟦</div><div class="font-bold mt-1">Arbitros</div>
        <div class="text-rose-200 text-xs">Registro y asignacion</div>
      </a>
      <a href="/admin/accreditation" class="bg-indigo-700 hover:bg-indigo-800 rounded-lg p-4 text-white border border-indigo-600">
        <div class="text-3xl">🪪</div><div class="font-bold mt-1">Acreditaciones</div>
        <div class="text-indigo-200 text-xs">Badges con QR</div>
      </a>
      <a href="/admin/reports" class="bg-amber-700 hover:bg-amber-800 rounded-lg p-4 text-white border border-amber-600">
        <div class="text-3xl">📑</div><div class="font-bold mt-1">Reports</div>
        <div class="text-amber-200 text-xs">PDFs y exportaciones</div>
      </a>
      <a href="/admin/teams" class="bg-purple-700 hover:bg-purple-800 rounded-lg p-4 text-white border border-purple-600">
        <div class="text-3xl">🥋👥</div><div class="font-bold mt-1">Equipos</div>
        <div class="text-purple-200 text-xs">Competiciones por equipos</div>
      </a>
      <a href="/admin/schedule" class="bg-teal-700 hover:bg-teal-800 rounded-lg p-4 text-white border border-teal-600">
        <div class="text-3xl">🎯</div><div class="font-bold mt-1">Drag & Drop</div>
        <div class="text-teal-200 text-xs">Reordenar combates</div>
      </a>
    </div>

    <!-- Tatamis -->
    <h2 class="text-white text-lg font-bold mb-3">Tatamis (1-8)</h2>
    <div class="grid grid-cols-4 md:grid-cols-8 gap-2 mb-8">
      {#each Array(8) as _, i}
        <div class="bg-slate-800 rounded p-2 border border-slate-700 text-center">
          <div class="text-yellow-400 font-bold text-2xl">T{i + 1}</div>
          <div class="flex flex-col gap-1 mt-1">
            <a href="/tatami/{i + 1}" target="_blank" class="text-blue-400 text-xs hover:underline">Operador</a>
            <a href="/display/scoreboard/{i + 1}" target="_blank" class="text-green-400 text-xs hover:underline">Marcador</a>
          </div>
        </div>
      {/each}
    </div>

    <!-- Stats -->
    {#if prediction}
      <h2 class="text-white text-lg font-bold mb-3">Estadisticas en vivo</h2>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div class="bg-slate-800 rounded p-3 border border-slate-700">
          <p class="text-slate-400 text-xs uppercase">Combates terminados</p>
          <p class="text-2xl font-bold text-green-400">{prediction.finishedCount}</p>
        </div>
        <div class="bg-slate-800 rounded p-3 border border-slate-700">
          <p class="text-slate-400 text-xs uppercase">Pendientes</p>
          <p class="text-2xl font-bold text-yellow-400">{prediction.pendingCount}</p>
        </div>
        <div class="bg-slate-800 rounded p-3 border border-slate-700">
          <p class="text-slate-400 text-xs uppercase">Media duracion</p>
          <p class="text-2xl font-bold text-white">{prediction.avgDurationFormatted}</p>
        </div>
        <div class="bg-slate-800 rounded p-3 border border-blue-700">
          <p class="text-blue-400 text-xs uppercase">Tiempo restante</p>
          <p class="text-2xl font-bold text-blue-400">{prediction.estimatedRemainingFormatted}</p>
        </div>
      </div>
    {/if}

    <!-- Alerts -->
    {#if overlaps.length > 0 || dataIssues.length > 0}
      <h2 class="text-white text-lg font-bold mb-3">⚠ Alertas</h2>
      <div class="space-y-2 mb-6">
        {#each overlaps as ov}
          <div class="bg-red-900/40 border border-red-700 rounded p-3">
            <p class="text-red-300 font-semibold">Solapamiento: {ov.competitor?.lastName}, {ov.competitor?.firstName}</p>
          </div>
        {/each}
        {#each dataIssues.slice(0, 5) as issue}
          <div class="bg-yellow-900/30 border border-yellow-700 rounded p-3">
            <p class="text-yellow-300 text-sm">{issue.message}</p>
          </div>
        {/each}
      </div>
    {/if}

    <!-- Competitions -->
    <div class="bg-slate-800 rounded border border-slate-700">
      <div class="px-6 py-3 border-b border-slate-700 flex justify-between items-center">
        <h2 class="text-white font-semibold">Competiciones</h2>
        <a href="/admin/competition" class="text-blue-400 text-sm">+ Nueva</a>
      </div>
      <div class="divide-y divide-slate-700">
        {#each competitions as comp}
          <div class="px-6 py-3 flex items-center justify-between">
            <div>
              <h3 class="text-white">{comp.name}</h3>
              <p class="text-slate-400 text-xs">{comp.dateStart} - {comp.locationCity || '-'}</p>
            </div>
            <div class="flex gap-2 items-center">
              <span class="px-2 py-1 text-xs rounded bg-slate-700 text-slate-300">{comp.status}</span>
              <a href="/public/{comp.id}" target="_blank" class="text-purple-400 text-xs">Publica</a>
            </div>
          </div>
        {:else}
          <div class="px-6 py-8 text-center text-slate-500">
            No hay competiciones. <a href="/admin/competition" class="text-blue-400">Crear primera</a>
          </div>
        {/each}
      </div>
    </div>
  </main>
</div>
