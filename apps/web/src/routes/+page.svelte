<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitions = $state<any[]>([]);
  let serverStatus = $state<any>(null);
  let prediction = $state<any>(null);
  let overlaps = $state<any[]>([]);
  let dataIssues = $state<any[]>([]);
  let selectedCompId = $state('');
  let competitorsCount = $state(0);
  let categoriesCount = $state(0);
  let clubsCount = $state(0);
  let tatamisCount = $state(0);

  onMount(async () => {
    [competitions, serverStatus] = await Promise.all([
      api.get('/competitions'),
      api.get('/health'),
    ]);

    if (competitions.length > 0) {
      selectedCompId = competitions[0].id;
      await loadAnalytics();
    }

    try {
      const [comps, clubs]: [any[], any[]] = await Promise.all([
        api.get('/competitors'),
        api.get('/competitors/clubs/list'),
      ]);
      competitorsCount = comps.length;
      clubsCount = clubs.length;

      if (selectedCompId) {
        const cats: any[] = await api.get(`/categories?competitionId=${selectedCompId}`);
        categoriesCount = cats.length;
        const tatamis: any[] = await api.get(`/competitions/${selectedCompId}/tatamis`);
        tatamisCount = tatamis.length;
      }
    } catch {}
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
    } catch {}
  }
</script>

<div class="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
  <!-- Header rojo profesional estilo federacion -->
  <header class="bg-gradient-to-r from-red-700 to-red-800 shadow-lg">
    <div class="max-w-[1600px] mx-auto px-6 py-3 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div class="bg-white/10 backdrop-blur p-2 rounded-lg">
          <span class="text-3xl">🥋</span>
        </div>
        <div>
          <h1 class="text-2xl font-bold text-white tracking-tight">JudoComp</h1>
          <p class="text-red-200 text-xs">Sistema de Gestión de Competiciones · v{serverStatus?.version || '1.0.0'}</p>
        </div>
      </div>

      <nav class="hidden lg:flex gap-1 text-sm">
        <a href="/" class="px-3 py-2 text-white bg-red-900/40 rounded-lg font-semibold flex items-center gap-1.5">
          🏠 Home
        </a>
        <a href="/admin/competition" class="px-3 py-2 text-red-100 hover:bg-red-900/40 hover:text-white rounded-lg flex items-center gap-1.5">
          🌍 Eventos
        </a>
        <a href="/admin/competitors" class="px-3 py-2 text-red-100 hover:bg-red-900/40 hover:text-white rounded-lg flex items-center gap-1.5">
          📝 Inscripción
        </a>
        <a href="/admin/draw" class="px-3 py-2 text-red-100 hover:bg-red-900/40 hover:text-white rounded-lg flex items-center gap-1.5">
          🎲 Sorteo
        </a>
        <a href="/admin/weighin" class="px-3 py-2 text-red-100 hover:bg-red-900/40 hover:text-white rounded-lg flex items-center gap-1.5">
          ⚖ Pesaje
        </a>
        <a href="/admin/referees" class="px-3 py-2 text-red-100 hover:bg-red-900/40 hover:text-white rounded-lg flex items-center gap-1.5">
          🟥🟦 Árbitros
        </a>
        <a href="/admin/schedule" class="px-3 py-2 text-red-100 hover:bg-red-900/40 hover:text-white rounded-lg flex items-center gap-1.5">
          🥋 Combates
        </a>
        <a href="/admin/reports" class="px-3 py-2 text-red-100 hover:bg-red-900/40 hover:text-white rounded-lg flex items-center gap-1.5">
          📑 Reports
        </a>
      </nav>

      {#if serverStatus}
        <div class="flex items-center gap-3 text-xs text-red-100">
          <div class="flex items-center gap-1.5 bg-green-600/30 backdrop-blur px-3 py-1.5 rounded-full border border-green-400/30">
            <span class="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
            <span class="font-semibold">{serverStatus.clients} conectados</span>
          </div>
        </div>
      {/if}
    </div>
  </header>

  <div class="max-w-[1600px] mx-auto flex gap-6 p-6">
    <!-- Sidebar dorado estilo ippon -->
    <aside class="w-64 shrink-0 hidden lg:block">
      <div class="bg-gradient-to-b from-amber-500 to-amber-600 rounded-xl shadow-lg overflow-hidden sticky top-6">
        <div class="bg-amber-700 px-4 py-3">
          <p class="text-white font-bold text-sm uppercase tracking-wide">Acciones rápidas</p>
        </div>
        <div class="p-3 space-y-1">
          <a href="/admin/competition" class="block px-3 py-2 text-white hover:bg-amber-700/40 rounded text-sm font-medium">+ Nueva Competición</a>
          <a href="/admin/import" class="block px-3 py-2 text-white hover:bg-amber-700/40 rounded text-sm font-medium">📥 Importar CSV/EJU</a>
          <a href="/admin/categories" class="block px-3 py-2 text-white hover:bg-amber-700/40 rounded text-sm font-medium">📋 Auto-crear categorías</a>
          <a href="/admin/distribute" class="block px-3 py-2 text-white hover:bg-amber-700/40 rounded text-sm font-medium">🧠 Distribución IA</a>
          <a href="/admin/keyboard" class="block px-3 py-2 text-white hover:bg-amber-700/40 rounded text-sm font-medium">⌨ Teclado imprimible</a>
          <a href="/admin/qr" class="block px-3 py-2 text-white hover:bg-amber-700/40 rounded text-sm font-medium">📱 QR Público</a>
          <a href="/admin/settings" class="block px-3 py-2 text-white hover:bg-amber-700/40 rounded text-sm font-medium">⚙ Configuración</a>
        </div>
        <div class="bg-amber-700 px-4 py-2 text-center">
          <a href="/login" class="text-white text-xs hover:underline">🔐 Login / Logout</a>
        </div>
      </div>

      <!-- Stats rápidas -->
      <div class="bg-white rounded-xl shadow-md mt-4 p-4">
        <p class="text-slate-500 text-xs uppercase font-bold mb-3">Resumen</p>
        <div class="grid grid-cols-2 gap-2">
          <div class="bg-blue-50 border border-blue-200 rounded p-2 text-center">
            <div class="text-2xl font-bold text-blue-700">{competitions.length}</div>
            <div class="text-blue-600 text-[10px] uppercase">Eventos</div>
          </div>
          <div class="bg-emerald-50 border border-emerald-200 rounded p-2 text-center">
            <div class="text-2xl font-bold text-emerald-700">{competitorsCount}</div>
            <div class="text-emerald-600 text-[10px] uppercase">Comp.</div>
          </div>
          <div class="bg-purple-50 border border-purple-200 rounded p-2 text-center">
            <div class="text-2xl font-bold text-purple-700">{categoriesCount}</div>
            <div class="text-purple-600 text-[10px] uppercase">Categ.</div>
          </div>
          <div class="bg-amber-50 border border-amber-200 rounded p-2 text-center">
            <div class="text-2xl font-bold text-amber-700">{tatamisCount}</div>
            <div class="text-amber-600 text-[10px] uppercase">Tatamis</div>
          </div>
        </div>
      </div>
    </aside>

    <!-- Main content -->
    <main class="flex-1 min-w-0">
      <!-- Hero card -->
      <div class="bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 rounded-xl shadow-xl text-white p-6 mb-6 overflow-hidden relative">
        <div class="absolute top-0 right-0 opacity-10 text-[200px] leading-none -mt-8 -mr-4">🥋</div>
        <div class="relative z-10">
          <p class="text-blue-300 text-sm uppercase tracking-wider font-semibold">Panel principal</p>
          <h2 class="text-3xl font-bold mt-1">Gestión de Competiciones</h2>
          <p class="text-slate-300 mt-2 max-w-xl">Plataforma profesional para federaciones, clubes y organizadores. Igual y supera a ippon.org con arquitectura moderna.</p>

          <div class="flex flex-wrap gap-2 mt-4">
            <a href="/admin/competition" class="bg-white text-slate-900 hover:bg-slate-100 px-4 py-2 rounded-lg font-semibold text-sm shadow">
              + Nueva Competición
            </a>
            <a href="/admin/competitors" class="bg-white/10 backdrop-blur hover:bg-white/20 text-white px-4 py-2 rounded-lg font-semibold text-sm border border-white/20">
              👥 Ver competidores
            </a>
            {#if selectedCompId}
              <a href="/public/{selectedCompId}" target="_blank" class="bg-white/10 backdrop-blur hover:bg-white/20 text-white px-4 py-2 rounded-lg font-semibold text-sm border border-white/20">
                🌐 Web pública
              </a>
            {/if}
          </div>
        </div>
      </div>

      <!-- 8 Apps grid (estilo ippon.org launcher) -->
      <h2 class="text-slate-700 text-lg font-bold mb-3 flex items-center gap-2">
        <span class="bg-red-600 text-white text-xs px-2 py-0.5 rounded-full">8 APPS</span>
        Aplicaciones del sistema
      </h2>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <a href="/admin/competition" class="group bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-4 border-l-4 border-blue-600">
          <div class="text-3xl mb-2">⚙</div>
          <h3 class="font-bold text-slate-800">Administración</h3>
          <p class="text-slate-500 text-xs mt-1">Panel principal del evento</p>
        </a>
        <a href="/display/fight-order" target="_blank" class="group bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-4 border-l-4 border-slate-600">
          <div class="text-3xl mb-2">📊</div>
          <h3 class="font-bold text-slate-800">Fight Order</h3>
          <p class="text-slate-500 text-xs mt-1">Progreso de tatamis</p>
        </a>
        <a href="/display/next" target="_blank" class="group bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-4 border-l-4 border-red-600">
          <div class="text-3xl mb-2">📢</div>
          <h3 class="font-bold text-slate-800">Megafonía</h3>
          <p class="text-slate-500 text-xs mt-1">Próximos combates</p>
        </a>
        <a href="/coach" target="_blank" class="group bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-4 border-l-4 border-emerald-600">
          <div class="text-3xl mb-2">🥋</div>
          <h3 class="font-bold text-slate-800">Coach Assist</h3>
          <p class="text-slate-500 text-xs mt-1">Filtros por club</p>
        </a>
        <a href="/display/categories" target="_blank" class="group bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-4 border-l-4 border-amber-600">
          <div class="text-3xl mb-2">📋</div>
          <h3 class="font-bold text-slate-800">Categorías Tatami</h3>
          <p class="text-slate-500 text-xs mt-1">Vista general</p>
        </a>
        {#if selectedCompId}
          <a href="/public/{selectedCompId}" target="_blank" class="group bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-4 border-l-4 border-purple-600">
            <div class="text-3xl mb-2">🏆</div>
            <h3 class="font-bold text-slate-800">Web Federación</h3>
            <p class="text-slate-500 text-xs mt-1">Resultados públicos</p>
          </a>
        {/if}
        <a href="/admin/qr" class="group bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-4 border-l-4 border-pink-600">
          <div class="text-3xl mb-2">📱</div>
          <h3 class="font-bold text-slate-800">QR Público</h3>
          <p class="text-slate-500 text-xs mt-1">Para espectadores</p>
        </a>
        <a href="/admin/import" class="group bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-4 border-l-4 border-orange-600">
          <div class="text-3xl mb-2">📥</div>
          <h3 class="font-bold text-slate-800">Importar</h3>
          <p class="text-slate-500 text-xs mt-1">CSV / EJU / ippon</p>
        </a>
      </div>

      <!-- Tatamis (1-8) -->
      <h2 class="text-slate-700 text-lg font-bold mb-3 flex items-center gap-2">
        🥋 Tatamis (Operador & Marcador)
      </h2>
      <div class="grid grid-cols-4 md:grid-cols-8 gap-2 mb-6">
        {#each Array(8) as _, i}
          <div class="bg-white rounded-lg shadow border border-slate-200 p-3 text-center">
            <div class="bg-gradient-to-br from-yellow-400 to-yellow-500 text-black font-bold text-xl rounded-md py-2 mb-2">T{i + 1}</div>
            <a href="/tatami/{i + 1}" target="_blank" class="block text-blue-600 hover:text-blue-800 text-xs font-medium border-b border-slate-200 py-1">Operador</a>
            <a href="/display/scoreboard/{i + 1}" target="_blank" class="block text-emerald-600 hover:text-emerald-800 text-xs font-medium py-1">Marcador</a>
          </div>
        {/each}
      </div>

      <!-- Stats vivo + Alertas -->
      {#if prediction}
        <h2 class="text-slate-700 text-lg font-bold mb-3 flex items-center gap-2">📈 Estadísticas en vivo</h2>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div class="bg-white rounded-lg shadow p-4 border-t-4 border-green-500">
            <p class="text-slate-500 text-xs uppercase">Terminados</p>
            <p class="text-3xl font-bold text-green-600">{prediction.finishedCount}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4 border-t-4 border-yellow-500">
            <p class="text-slate-500 text-xs uppercase">Pendientes</p>
            <p class="text-3xl font-bold text-yellow-600">{prediction.pendingCount}</p>
          </div>
          <div class="bg-white rounded-lg shadow p-4 border-t-4 border-blue-500">
            <p class="text-slate-500 text-xs uppercase">Media</p>
            <p class="text-3xl font-bold text-blue-600">{prediction.avgDurationFormatted}</p>
          </div>
          <div class="bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg shadow p-4 text-white">
            <p class="text-blue-200 text-xs uppercase">Tiempo restante</p>
            <p class="text-3xl font-bold">{prediction.estimatedRemainingFormatted}</p>
          </div>
        </div>
      {/if}

      {#if overlaps.length > 0 || dataIssues.length > 0}
        <h2 class="text-slate-700 text-lg font-bold mb-3 flex items-center gap-2">⚠ Alertas</h2>
        <div class="space-y-2 mb-6">
          {#each overlaps as ov}
            <div class="bg-red-50 border-l-4 border-red-500 rounded-r-lg p-3 shadow-sm">
              <p class="text-red-800 font-semibold text-sm">Solapamiento: {ov.competitor?.lastName}, {ov.competitor?.firstName}</p>
            </div>
          {/each}
          {#each dataIssues.slice(0, 5) as issue}
            <div class="bg-yellow-50 border-l-4 border-yellow-500 rounded-r-lg p-3 shadow-sm">
              <p class="text-yellow-800 text-sm">{issue.message}</p>
            </div>
          {/each}
        </div>
      {/if}

      <!-- Lista de competiciones -->
      <div class="bg-white rounded-xl shadow-md overflow-hidden">
        <div class="bg-slate-100 px-6 py-3 border-b flex justify-between items-center">
          <h2 class="text-slate-800 font-bold flex items-center gap-2">📅 Mis Competiciones</h2>
          <a href="/admin/competition" class="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium">+ Nueva</a>
        </div>
        <div class="divide-y divide-slate-100">
          {#each competitions as comp}
            <div class="px-6 py-3 hover:bg-slate-50 flex items-center justify-between transition">
              <div>
                <h3 class="text-slate-800 font-semibold">{comp.name}</h3>
                <p class="text-slate-500 text-xs">📅 {comp.dateStart} · 📍 {comp.locationCity || '-'}</p>
              </div>
              <div class="flex gap-2 items-center">
                <span class="px-2.5 py-1 text-xs rounded-full {comp.status === 'in_progress' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'} font-medium">
                  {comp.status}
                </span>
                <a href="/public/{comp.id}" target="_blank" class="text-purple-600 hover:text-purple-800 text-xs font-medium">→ Pública</a>
              </div>
            </div>
          {:else}
            <div class="px-6 py-12 text-center text-slate-400">
              <div class="text-5xl mb-3">📋</div>
              <p>No hay competiciones todavía</p>
              <a href="/admin/competition" class="text-blue-600 hover:text-blue-800 text-sm font-medium mt-2 inline-block">+ Crear la primera</a>
            </div>
          {/each}
        </div>
      </div>
    </main>
  </div>

  <footer class="text-center text-slate-400 text-xs py-6">
    JudoComp v1.0.0 · Sistema profesional de gestión de competiciones de judo
  </footer>
</div>
