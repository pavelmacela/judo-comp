<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/stores';
  import { WsClient } from '$lib/utils/ws-client';
  import { PrecisionTimer, formatTime } from '$lib/utils/timer';
  import type { MatchLiveState, QueuedFight, FighterColor } from '@judo-comp/shared';

  const tatamiId = $derived(Number($page.params.id));

  let wsClient: WsClient;
  let mainTimer: PrecisionTimer;

  let state = $state<MatchLiveState | null>(null);
  let timerDisplay = $state('4:00');
  let queue = $state<QueuedFight[]>([]);
  let currentFight = $state<QueuedFight | null>(null);
  let connected = $state(false);
  let fightActive = $state(false);

  function sendScore(action: string, color: FighterColor) {
    if (!currentFight) return;
    wsClient.send({
      type: 'SCORE_ACTION',
      payload: {
        fightId: currentFight.fightId,
        action,
        color,
        timerAtMs: mainTimer.getCurrentMs(),
      },
    } as any);
  }

  function sendTimer(action: string) {
    if (!currentFight) return;
    wsClient.send({
      type: 'TIMER_ACTION',
      payload: { fightId: currentFight.fightId, action },
    } as any);
  }

  function sendFight(action: string) {
    const fightId = currentFight?.fightId || queue[0]?.fightId;
    if (!fightId) return;
    wsClient.send({
      type: 'FIGHT_ACTION',
      payload: { fightId, action },
    } as any);
    if (action === 'START') fightActive = true;
    if (action === 'END') fightActive = false;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (!fightActive && e.code !== 'Enter') return;

    switch (e.code) {
      case 'Space': e.preventDefault(); sendTimer(mainTimer.isRunning ? 'STOP' : 'START'); break;
      case 'Numpad7': sendScore('IPPON', 'white'); break;
      case 'Numpad8': sendScore('IPPON', 'blue'); break;
      case 'Numpad1': sendScore('WAZAARI', 'white'); break;
      case 'Numpad2': sendScore('WAZAARI', 'blue'); break;
      case 'Numpad4': sendScore('SHIDO', 'white'); break;
      case 'Numpad5': sendScore('SHIDO', 'blue'); break;
      case 'F1': e.preventDefault(); sendScore('OSAEKOMI_START', 'white'); break;
      case 'F2': e.preventDefault(); sendScore('OSAEKOMI_START', 'blue'); break;
      case 'Numpad0': sendScore('OSAEKOMI_STOP', state?.osaekomiCompetitor || 'white'); break;
      case 'NumpadAdd': sendScore('MEDICAL_START', 'white'); break;
      case 'F5': e.preventDefault(); sendTimer('GOLDEN_SCORE'); break;
      case 'Escape': sendScore('UNDO', 'white'); break;
      case 'Enter': if (!fightActive) sendFight('START'); break;
    }
  }

  onMount(() => {
    wsClient = new WsClient();

    mainTimer = new PrecisionTimer(
      (ms) => { timerDisplay = formatTime(ms); },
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
      if (currentFight) fightActive = true;
    });

    wsClient.on('QUEUE_UPDATE', (env) => {
      queue = (env.payload as any).fights || [];
    });

    wsClient.on('FIGHT_START', (env) => {
      const payload = env.payload as any;
      currentFight = { fightId: payload.fightId, matchId: payload.fightId, orderIndex: 0, categoryName: payload.categoryName, categoryId: payload.categoryId, round: payload.round, white: payload.white, blue: payload.blue, status: 'active' };
      fightActive = true;
      mainTimer.start(payload.durationMs, 'down');
    });

    wsClient.on('SCORE_UPDATE', (env) => {
      state = (env.payload as any).state;
    });

    wsClient.on('FIGHT_END', () => {
      mainTimer.stop();
      fightActive = false;
      state = null;
      currentFight = null;
      timerDisplay = '4:00';
    });

    wsClient.connect('operator', tatamiId);
    window.addEventListener('keydown', handleKeydown);
  });

  onDestroy(() => {
    mainTimer?.destroy();
    wsClient?.disconnect();
    if (typeof window !== 'undefined') window.removeEventListener('keydown', handleKeydown);
  });
</script>

<svelte:head>
  <title>Operador Tatami {tatamiId}</title>
</svelte:head>

<div class="min-h-screen bg-slate-900 p-4">
  <div class="max-w-5xl mx-auto">
    <!-- Header -->
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Operador - Tatami {tatamiId}</h1>
      <div class="flex items-center gap-3">
        <span class="w-2 h-2 rounded-full {connected ? 'bg-green-500' : 'bg-red-500'}"></span>
        <span class="text-sm {connected ? 'text-green-400' : 'text-red-400'}">
          {connected ? 'Conectado' : 'Desconectado'}
        </span>
        <a href="/display/scoreboard/{tatamiId}" target="_blank" class="text-blue-400 text-sm hover:underline">
          Abrir marcador publico
        </a>
      </div>
    </div>

    <!-- Timer Display -->
    <div class="bg-slate-800 rounded-xl p-8 mb-6 text-center border border-slate-700">
      <div class="scoreboard-timer text-7xl font-bold {state?.period === 'golden_score' ? 'text-yellow-400' : 'text-white'}">
        {timerDisplay}
      </div>
      {#if state?.period === 'golden_score'}
        <div class="text-yellow-400 text-lg mt-2 font-semibold">GOLDEN SCORE</div>
      {/if}
      {#if currentFight}
        <div class="text-slate-400 mt-2">{currentFight.categoryName} - {currentFight.round}</div>
      {/if}
    </div>

    <!-- Score Display -->
    <div class="grid grid-cols-2 gap-4 mb-6">
      <!-- White -->
      <div class="bg-white rounded-xl p-6">
        <div class="text-black text-xl font-bold truncate mb-4">
          {currentFight?.white?.name || 'BLANCO'}
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div class="text-center">
            <div class="text-gray-500 text-xs uppercase">Waza-ari</div>
            <div class="text-black text-4xl font-bold">{state?.c1Wazaari || 0}</div>
          </div>
          <div class="text-center">
            <div class="text-gray-500 text-xs uppercase">Shido</div>
            <div class="text-yellow-600 text-4xl font-bold">{state?.c1Shido || 0}</div>
          </div>
        </div>
      </div>

      <!-- Blue -->
      <div class="bg-blue-600 rounded-xl p-6">
        <div class="text-white text-xl font-bold truncate mb-4">
          {currentFight?.blue?.name || 'AZUL'}
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div class="text-center">
            <div class="text-blue-200 text-xs uppercase">Waza-ari</div>
            <div class="text-white text-4xl font-bold">{state?.c2Wazaari || 0}</div>
          </div>
          <div class="text-center">
            <div class="text-blue-200 text-xs uppercase">Shido</div>
            <div class="text-yellow-400 text-4xl font-bold">{state?.c2Shido || 0}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Control Buttons -->
    <div class="grid grid-cols-2 gap-4 mb-6">
      <!-- White Controls -->
      <div class="space-y-2">
        <button onclick={() => sendScore('IPPON', 'white')}
          class="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-bold text-lg transition">
          IPPON [7]
        </button>
        <button onclick={() => sendScore('WAZAARI', 'white')}
          class="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-lg font-semibold transition">
          WAZA-ARI [1]
        </button>
        <button onclick={() => sendScore('SHIDO', 'white')}
          class="w-full bg-yellow-600 hover:bg-yellow-700 text-white py-3 rounded-lg font-semibold transition">
          SHIDO [4]
        </button>
        <button onclick={() => sendScore('OSAEKOMI_START', 'white')}
          class="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg font-semibold transition">
          OSAEKOMI [F1]
        </button>
      </div>

      <!-- Blue Controls -->
      <div class="space-y-2">
        <button onclick={() => sendScore('IPPON', 'blue')}
          class="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-bold text-lg transition">
          IPPON [8]
        </button>
        <button onclick={() => sendScore('WAZAARI', 'blue')}
          class="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-lg font-semibold transition">
          WAZA-ARI [2]
        </button>
        <button onclick={() => sendScore('SHIDO', 'blue')}
          class="w-full bg-yellow-600 hover:bg-yellow-700 text-white py-3 rounded-lg font-semibold transition">
          SHIDO [5]
        </button>
        <button onclick={() => sendScore('OSAEKOMI_START', 'blue')}
          class="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg font-semibold transition">
          OSAEKOMI [F2]
        </button>
      </div>
    </div>

    <!-- Timer & Fight Controls -->
    <div class="grid grid-cols-3 gap-4 mb-6">
      <button onclick={() => sendTimer(mainTimer.isRunning ? 'STOP' : 'START')}
        class="bg-slate-700 hover:bg-slate-600 text-white py-4 rounded-lg font-bold text-lg transition">
        {mainTimer?.isRunning ? 'PARAR' : 'INICIAR'} [ESPACIO]
      </button>
      <button onclick={() => sendFight(fightActive ? 'END' : 'START')}
        class="{fightActive ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'} text-white py-4 rounded-lg font-bold text-lg transition">
        {fightActive ? 'FIN COMBATE' : 'EMPEZAR'} [ENTER]
      </button>
      <button onclick={() => sendTimer('GOLDEN_SCORE')}
        class="bg-yellow-600 hover:bg-yellow-700 text-white py-4 rounded-lg font-bold text-lg transition">
        GOLDEN SCORE [F5]
      </button>
    </div>

    <!-- Osaekomi stop + Undo -->
    <div class="grid grid-cols-2 gap-4 mb-6">
      <button onclick={() => sendScore('OSAEKOMI_STOP', state?.osaekomiCompetitor || 'white')}
        class="bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-semibold transition">
        PARAR OSAEKOMI [0]
      </button>
      <button onclick={() => sendScore('UNDO', 'white')}
        class="bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-semibold transition">
        DESHACER [ESC]
      </button>
    </div>

    <!-- Queue -->
    <div class="bg-slate-800 rounded-xl border border-slate-700 p-4">
      <h3 class="text-white font-semibold mb-3">Cola de combates</h3>
      {#if queue.length === 0}
        <p class="text-slate-500">No hay combates asignados a este tatami</p>
      {:else}
        <div class="space-y-2">
          {#each queue.filter(f => f.status !== 'completed') as fight, i}
            <div class="flex justify-between items-center bg-slate-700 rounded px-4 py-2">
              <span class="text-slate-400 text-sm">#{fight.orderIndex}</span>
              <span class="text-white">{fight.white?.name || '?'} vs {fight.blue?.name || '?'}</span>
              <span class="text-slate-400 text-sm">{fight.categoryName}</span>
            </div>
          {/each}
        </div>
      {/if}
    </div>

    <!-- Keyboard shortcuts reference - LEYENDA COMPLETA -->
    <details class="mt-6 bg-slate-800 rounded-lg border border-slate-700">
      <summary class="px-4 py-3 cursor-pointer text-white font-bold flex justify-between items-center">
        <span>⌨ Atajos de teclado del operador</span>
        <span class="text-slate-400 text-xs">Click para expandir</span>
      </summary>
      <div class="p-4 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
        <div>
          <h3 class="text-yellow-400 font-bold mb-2">Timer y Combate</h3>
          <table class="w-full text-slate-300">
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Espacio</kbd></td><td>Iniciar/Parar timer</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Enter</kbd></td><td>Empezar / Terminar combate</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">F5</kbd></td><td>Golden Score</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Esc</kbd></td><td>Deshacer ultima accion</td></tr>
          </table>
        </div>

        <div>
          <h3 class="text-white font-bold mb-2">⚪ Blanco (izquierda)</h3>
          <table class="w-full text-slate-300">
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Numpad 7</kbd></td><td class="text-green-400 font-bold">IPPON Blanco</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Numpad 1</kbd></td><td class="text-emerald-400">Waza-ari Blanco</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Numpad 4</kbd></td><td class="text-yellow-400">Shido Blanco</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">F1</kbd></td><td class="text-orange-400">Osaekomi Blanco</td></tr>
          </table>
        </div>

        <div>
          <h3 class="text-blue-400 font-bold mb-2">🟦 Azul (derecha)</h3>
          <table class="w-full text-slate-300">
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Numpad 8</kbd></td><td class="text-green-400 font-bold">IPPON Azul</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Numpad 2</kbd></td><td class="text-emerald-400">Waza-ari Azul</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Numpad 5</kbd></td><td class="text-yellow-400">Shido Azul</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">F2</kbd></td><td class="text-orange-400">Osaekomi Azul</td></tr>
          </table>
        </div>

        <div>
          <h3 class="text-orange-400 font-bold mb-2">Osaekomi y especiales</h3>
          <table class="w-full text-slate-300">
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Numpad 0</kbd></td><td>Parar/Toggle Osaekomi</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Numpad +</kbd></td><td>Tiempo medico</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Numpad *</kbd></td><td>Hansoku-make Blanco</td></tr>
            <tr><td class="py-1"><kbd class="bg-slate-700 px-2 py-0.5 rounded font-mono">Numpad /</kbd></td><td>Hansoku-make Azul</td></tr>
          </table>
        </div>
      </div>

      <div class="border-t border-slate-700 p-4 bg-slate-900">
        <h3 class="text-white font-bold mb-2">Cambiar de tatami</h3>
        <div class="flex flex-wrap gap-2">
          {#each Array(8) as _, i}
            <a href="/tatami/{i + 1}" class="bg-slate-700 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm">T{i + 1}</a>
          {/each}
          <a href="/display/scoreboard/{tatamiId}" target="_blank" class="ml-3 bg-green-700 hover:bg-green-600 text-white px-3 py-1 rounded text-sm">Abrir marcador publico</a>
        </div>
      </div>
    </details>
  </div>
</div>
