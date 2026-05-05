<script lang="ts">
  import { goto } from '$app/navigation';

  let tatamiNum = $state(1);

  function open(num: number) {
    goto(`/display/scoreboard/${num}`);
  }
</script>

<div class="min-h-screen bg-black flex items-center justify-center p-6">
  <div class="bg-slate-900 rounded-xl p-8 border border-slate-700 max-w-2xl">
    <h1 class="text-3xl font-bold text-white text-center mb-2">Marcador Publico</h1>
    <p class="text-slate-400 text-center mb-6">Selecciona el tatami a mostrar</p>

    <div class="grid grid-cols-4 gap-3 mb-6">
      {#each Array(8) as _, i}
        <button onclick={() => open(i + 1)}
          class="bg-yellow-400 hover:bg-yellow-500 text-black font-bold text-3xl py-6 rounded-lg transition">
          T{i + 1}
        </button>
      {/each}
    </div>

    <div class="text-center text-slate-500 text-xs">
      Tip: Pulsa F11 en el navegador para pantalla completa
    </div>
  </div>
</div>
