<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/stores';
  import { WsClient } from '$lib/utils/ws-client';
  import { PrecisionTimer, formatTime, formatOsaekomi } from '$lib/utils/timer';
  import type { MatchLiveState, QueuedFight } from '@judo-comp/shared';

  const tatamiId = $derived(Number($page.params.id));

  let wsClient: WsClient;
  let mainTimer: PrecisionTimer;
  let osaekomiTimer: PrecisionTimer;

  let state = $state<MatchLiveState | null>(null);
  let timerDisplay = $state('4:00');
  let osaekomiDisplay = $state('0');
  let queue = $state<QueuedFight[]>([]);
  let currentFight = $state<QueuedFight | null>(null);
  let connected = $state(false);

  onMount(() => {
    wsClient = new WsClient();

    mainTimer = new PrecisionTimer(
      (ms) => { timerDisplay = formatTime(ms); },
      () => { /* timer expired - handled by server */ }
    );

    osaekomiTimer = new PrecisionTimer(
      (ms) => { osaekomiDisplay = formatOsaekomi(ms); },
      () => {}
    );

    wsClient.on('AUTH_OK', () => {
      connected = true;
      wsClient.subscribeTatami(tatamiId);
    });

    wsClient.on('QUEUE_SNAPSHOT', (env) => {
      const payload = env.payload as any;
      queue = payload.fights || [];
      currentFight = payload.currentFight;
    });

    wsClient.on('QUEUE_UPDATE', (env) => {
      const payload = env.payload as any;
      queue = payload.fights || [];
    });

    wsClient.on('FIGHT_START', (env) => {
      const payload = env.payload as any;
      currentFight = {
        fightId: payload.fightId,
        matchId: payload.fightId,
        orderIndex: 0,
        categoryName: payload.categoryName,
        categoryId: payload.categoryId,
        round: payload.round,
        white: payload.white,
        blue: payload.blue,
        status: 'active',
      };
      mainTimer.start(payload.durationMs, 'down');
    });

    wsClient.on('SCORE_UPDATE', (env) => {
      const payload = env.payload as any;
      state = payload.state;

      if (state) {
        if (state.clockRunning && state.clockStartedAt) {
          const elapsed = Date.now() - state.clockStartedAt;
          const durationMs = 240000;
          const remaining = durationMs - state.elapsedMs - elapsed;
          if (!mainTimer.isRunning) {
            mainTimer.start(Math.max(0, remaining), state.period === 'golden_score' ? 'up' : 'down');
          }
        }

        if (state.osaekomiActive && state.osaekomiStartedAt) {
          if (!osaekomiTimer.isRunning) {
            const elapsed = Date.now() - state.osaekomiStartedAt;
            osaekomiTimer.start(elapsed, 'up');
          }
        } else {
          osaekomiTimer.stop();
          osaekomiDisplay = '0';
        }
      }
    });

    wsClient.on('TIMER_UPDATE', (env) => {
      const payload = env.payload as any;
      if (payload.running) {
        const durationMs = 240000;
        const remaining = durationMs - payload.elapsedMs;
        mainTimer.start(Math.max(0, remaining), payload.period === 'golden_score' ? 'up' : 'down');
      } else {
        mainTimer.stop();
      }
    });

    wsClient.on('FIGHT_END', (env) => {
      mainTimer.stop();
      osaekomiTimer.stop();
      const payload = env.payload as any;
      state = payload.finalState;
      setTimeout(() => {
        state = null;
        currentFight = null;
        timerDisplay = '4:00';
      }, 10000);
    });

    wsClient.connect('display', tatamiId);
  });

  onDestroy(() => {
    mainTimer?.destroy();
    osaekomiTimer?.destroy();
    wsClient?.disconnect();
  });
</script>

<svelte:head>
  <title>Tatami {tatamiId} - Marcador</title>
</svelte:head>

<div class="h-screen w-screen bg-black flex flex-col overflow-hidden select-none cursor-none">
  <!-- Header: Category and Round -->
  <div class="bg-slate-900 px-8 py-3 flex justify-between items-center border-b border-slate-800">
    <span class="text-slate-400 text-xl font-medium">Tatami {tatamiId}</span>
    {#if currentFight}
      <span class="text-white text-xl font-semibold">{currentFight.categoryName}</span>
      <span class="text-slate-400 text-xl">{currentFight.round}</span>
    {:else}
      <span class="text-slate-500 text-xl">Esperando combate...</span>
      <span></span>
    {/if}
  </div>

  <!-- Main Scoreboard -->
  <div class="flex-1 flex flex-col">
    <!-- Timer -->
    <div class="flex justify-center items-center py-6">
      <div class="scoreboard-timer text-8xl font-bold {state?.period === 'golden_score' ? 'text-yellow-400' : 'text-white'}">
        {timerDisplay}
      </div>
      {#if state?.period === 'golden_score'}
        <span class="ml-4 text-yellow-400 text-2xl font-bold animate-pulse">GOLDEN SCORE</span>
      {/if}
    </div>

    <!-- Fighters -->
    <div class="flex-1 grid grid-cols-2 gap-1 px-4">
      <!-- White (Competitor 1) -->
      <div class="bg-white rounded-lg p-6 flex flex-col justify-between">
        <div>
          <div class="text-black text-4xl font-bold truncate">
            {currentFight?.white?.name || 'BLANCO'}
          </div>
          <div class="text-gray-600 text-2xl mt-1">
            {currentFight?.white?.club || ''}
          </div>
        </div>

        <div class="flex items-end justify-between mt-4">
          <!-- Waza-ari -->
          <div class="text-center">
            <div class="text-gray-500 text-sm uppercase">Waza-ari</div>
            <div class="text-black text-6xl font-bold">{state?.c1Wazaari || 0}</div>
          </div>

          <!-- Ippon indicator -->
          {#if state?.c1Ippon}
            <div class="bg-green-500 text-white px-6 py-3 rounded-lg text-3xl font-bold animate-pulse">
              IPPON
            </div>
          {/if}

          <!-- Shido -->
          <div class="flex gap-2">
            {#each Array(3) as _, i}
              <div class="w-8 h-8 rounded {i < (state?.c1Shido || 0) ? 'bg-yellow-400' : 'bg-gray-200'}"></div>
            {/each}
          </div>
        </div>
      </div>

      <!-- Blue (Competitor 2) -->
      <div class="bg-blue-600 rounded-lg p-6 flex flex-col justify-between">
        <div>
          <div class="text-white text-4xl font-bold truncate">
            {currentFight?.blue?.name || 'AZUL'}
          </div>
          <div class="text-blue-200 text-2xl mt-1">
            {currentFight?.blue?.club || ''}
          </div>
        </div>

        <div class="flex items-end justify-between mt-4">
          <!-- Waza-ari -->
          <div class="text-center">
            <div class="text-blue-200 text-sm uppercase">Waza-ari</div>
            <div class="text-white text-6xl font-bold">{state?.c2Wazaari || 0}</div>
          </div>

          <!-- Ippon indicator -->
          {#if state?.c2Ippon}
            <div class="bg-green-500 text-white px-6 py-3 rounded-lg text-3xl font-bold animate-pulse">
              IPPON
            </div>
          {/if}

          <!-- Shido -->
          <div class="flex gap-2">
            {#each Array(3) as _, i}
              <div class="w-8 h-8 rounded {i < (state?.c2Shido || 0) ? 'bg-yellow-400' : 'bg-blue-800'}"></div>
            {/each}
          </div>
        </div>
      </div>
    </div>

    <!-- Osaekomi bar -->
    {#if state?.osaekomiActive}
      <div class="bg-orange-500 mx-4 my-2 rounded-lg p-4 flex justify-between items-center animate-pulse">
        <span class="text-white text-2xl font-bold">OSAEKOMI</span>
        <span class="text-white text-2xl font-bold">{state.osaekomiCompetitor === 'white' ? 'BLANCO' : 'AZUL'}</span>
        <span class="scoreboard-timer text-white text-4xl font-bold">{osaekomiDisplay}s</span>
      </div>
    {/if}

    <!-- Next fights queue -->
    <div class="bg-slate-900 px-8 py-3 border-t border-slate-800">
      <div class="flex gap-8 items-center">
        <span class="text-slate-500 text-sm uppercase">Siguiente:</span>
        {#each queue.filter(f => f.status === 'pending').slice(0, 3) as fight}
          <div class="text-slate-400 text-sm">
            <span class="text-slate-300">{fight.white?.name || '?'}</span>
            <span class="text-slate-600 mx-1">vs</span>
            <span class="text-slate-300">{fight.blue?.name || '?'}</span>
            <span class="text-slate-500 ml-1">({fight.categoryName})</span>
          </div>
        {/each}
      </div>
    </div>
  </div>

  <!-- Connection indicator -->
  {#if !connected}
    <div class="absolute top-4 right-4 bg-red-600 text-white px-3 py-1 rounded text-sm animate-pulse">
      DESCONECTADO
    </div>
  {/if}

  <!-- Hidden settings menu (move mouse to top-left to show) -->
  <div class="absolute top-0 left-0 group">
    <div class="w-8 h-8 opacity-30 hover:opacity-100 transition cursor-pointer">⚙</div>
    <div class="hidden group-hover:block absolute top-8 left-0 bg-slate-800 border border-slate-600 rounded p-3 min-w-[200px]">
      <p class="text-white text-sm font-bold mb-2">Cambiar tatami:</p>
      <div class="grid grid-cols-4 gap-1 mb-3">
        {#each Array(8) as _, i}
          <a href="/display/scoreboard/{i + 1}" class="bg-yellow-400 hover:bg-yellow-500 text-black font-bold text-center py-1 rounded text-xs">T{i + 1}</a>
        {/each}
      </div>
      <div class="border-t border-slate-700 pt-2 space-y-1">
        <a href="/display/fight-order" class="block text-blue-400 text-xs hover:underline">📊 Fight Order Board</a>
        <a href="/display/next" class="block text-blue-400 text-xs hover:underline">📢 Next (Megafonia)</a>
        <a href="/display/categories" class="block text-blue-400 text-xs hover:underline">📋 Categorias</a>
        <a href="/" class="block text-blue-400 text-xs hover:underline">🏠 Dashboard</a>
      </div>
    </div>
  </div>
</div>
