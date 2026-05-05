<script lang="ts">
  // Layout estilo EJU Scoreboard 2022 - hoja imprimible para pegar al teclado del operador
  // Solo visualización, las teclas reales están definidas en /tatami/[id]/+page.svelte

  function printPage() { window.print(); }
</script>

<svelte:head>
  <title>Teclado Marcador - JudoComp</title>
</svelte:head>

<div class="min-h-screen bg-slate-100 p-6 print:p-0 print:bg-white">
  <div class="max-w-6xl mx-auto print:max-w-none">
    <div class="flex justify-between items-center mb-4 print:hidden">
      <h1 class="text-2xl font-bold text-slate-800">⌨ Teclado del Marcador</h1>
      <div class="flex gap-2">
        <a href="/" class="text-slate-600 hover:text-slate-900">Dashboard</a>
        <button onclick={printPage} class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded">🖨 Imprimir</button>
      </div>
    </div>

    <div class="bg-white p-6 rounded-lg shadow print:shadow-none">
      <h2 class="text-xl font-bold text-center mb-1">JudoComp - Layout Operador Tatami</h2>
      <p class="text-center text-slate-500 text-sm mb-6">Hoja para pegar al teclado del operador (estilo EJU Scoreboard)</p>

      <!-- Teclado visual -->
      <div class="font-mono space-y-1.5 mb-6">
        <!-- Fila numeros -->
        <div class="flex gap-1 justify-center">
          <div class="w-16 h-12 bg-red-600 text-white rounded flex items-center justify-center text-sm font-bold">Esc<br><span class="text-xs">Undo</span></div>
          {#each [1,2,3,4,5,6,7,8,9,0] as n}
            <div class="w-12 h-12 bg-slate-200 text-slate-700 rounded flex flex-col items-center justify-center text-xs">
              <span class="font-bold">{n}</span>
            </div>
          {/each}
          <div class="w-12 h-12 bg-green-500 text-white rounded flex items-center justify-center text-xs font-bold">F11<br>+1s</div>
          <div class="w-12 h-12 bg-green-500 text-white rounded flex items-center justify-center text-xs font-bold">F12<br>-1s</div>
        </div>

        <!-- Fila Q W E R T Y -->
        <div class="flex gap-1 justify-center">
          <div class="w-16 h-12 bg-slate-200 rounded flex items-center justify-center text-xs">Tab</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">Q</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">W</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">E</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">R</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">T</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">Y</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">U</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">I</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">O</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">P</div>
          <div class="w-12 h-12 bg-purple-600 text-white rounded text-xs flex items-center justify-center font-bold">Mode</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">]</div>
        </div>

        <!-- Fila A S D F G H J K L -->
        <div class="flex gap-1 justify-center">
          <div class="w-20 h-12 bg-slate-200 rounded flex items-center justify-center text-xs">Caps</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">A</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">S</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">D</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">F</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">G</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">H</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">J</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">K</div>
          <div class="w-12 h-12 bg-slate-200 rounded text-xs flex items-center justify-center">L</div>
          <div class="w-20 h-12 bg-green-600 text-white rounded text-xs flex items-center justify-center font-bold">Enter<br>↩</div>
        </div>

        <!-- Espaciador -->
        <div class="h-3"></div>

        <!-- Numpad area: scoring keys -->
        <div class="border-2 border-dashed border-slate-300 rounded-lg p-3">
          <h3 class="text-center text-slate-600 text-sm font-bold mb-2 uppercase">Numpad - Acciones de Puntuacion</h3>
          <div class="flex gap-1 justify-center mb-1">
            <div class="w-16 h-16 bg-green-600 text-white rounded flex flex-col items-center justify-center text-xs font-bold">7<br><span class="text-base">IPPON</span><br>BLANCO</div>
            <div class="w-16 h-16 bg-green-600 text-white rounded flex flex-col items-center justify-center text-xs font-bold">8<br><span class="text-base">IPPON</span><br>AZUL</div>
            <div class="w-16 h-16 bg-slate-200 rounded text-xs flex items-center justify-center">9</div>
            <div class="w-16 h-16 bg-yellow-500 text-white rounded flex flex-col items-center justify-center text-xs font-bold">/<br>HANSOKU<br>BLANCO</div>
          </div>
          <div class="flex gap-1 justify-center mb-1">
            <div class="w-16 h-16 bg-emerald-600 text-white rounded flex flex-col items-center justify-center text-xs font-bold">4<br>SHIDO<br>BLANCO</div>
            <div class="w-16 h-16 bg-emerald-600 text-white rounded flex flex-col items-center justify-center text-xs font-bold">5<br>SHIDO<br>AZUL</div>
            <div class="w-16 h-16 bg-slate-200 rounded text-xs flex items-center justify-center">6</div>
            <div class="w-16 h-16 bg-yellow-500 text-white rounded flex flex-col items-center justify-center text-xs font-bold">*<br>HANSOKU<br>AZUL</div>
          </div>
          <div class="flex gap-1 justify-center mb-1">
            <div class="w-16 h-16 bg-blue-100 border-2 border-blue-500 text-blue-900 rounded flex flex-col items-center justify-center text-xs font-bold">1<br>WAZA-ARI<br>BLANCO</div>
            <div class="w-16 h-16 bg-blue-100 border-2 border-blue-500 text-blue-900 rounded flex flex-col items-center justify-center text-xs font-bold">2<br>WAZA-ARI<br>AZUL</div>
            <div class="w-16 h-16 bg-slate-200 rounded text-xs flex items-center justify-center">3</div>
            <div class="w-16 h-16 bg-slate-200 rounded text-xs flex items-center justify-center">-</div>
          </div>
          <div class="flex gap-1 justify-center">
            <div class="w-32 h-16 bg-orange-600 text-white rounded flex flex-col items-center justify-center text-xs font-bold">0<br>OSAEKOMI<br>Toggle</div>
            <div class="w-16 h-16 bg-slate-200 rounded text-xs flex items-center justify-center">.</div>
            <div class="w-16 h-16 bg-red-700 text-white rounded flex flex-col items-center justify-center text-xs font-bold">+<br>MEDICO</div>
          </div>
        </div>

        <!-- Function keys -->
        <div class="mt-3 border-2 border-dashed border-slate-300 rounded-lg p-3">
          <h3 class="text-center text-slate-600 text-sm font-bold mb-2 uppercase">Teclas Funcion</h3>
          <div class="flex gap-2 justify-center">
            <div class="w-20 h-14 bg-orange-500 text-white rounded flex flex-col items-center justify-center text-xs font-bold">F1<br>OSAEKOMI<br>BLANCO</div>
            <div class="w-20 h-14 bg-orange-500 text-white rounded flex flex-col items-center justify-center text-xs font-bold">F2<br>OSAEKOMI<br>AZUL</div>
            <div class="w-20 h-14 bg-purple-600 text-white rounded flex flex-col items-center justify-center text-xs font-bold">F5<br>GOLDEN<br>SCORE</div>
          </div>
        </div>

        <!-- Spacebar -->
        <div class="mt-3">
          <div class="w-full h-14 bg-green-500 text-white rounded flex items-center justify-center font-bold text-xl">
            ESPACIO = TIMER (Iniciar / Parar)
          </div>
        </div>

        <!-- Special keys -->
        <div class="mt-3 grid grid-cols-3 gap-2">
          <div class="bg-red-600 text-white rounded p-3 text-center">
            <div class="text-xs">Esc</div>
            <div class="font-bold">DESHACER</div>
          </div>
          <div class="bg-green-600 text-white rounded p-3 text-center">
            <div class="text-xs">Enter</div>
            <div class="font-bold">EMPEZAR / FIN</div>
          </div>
          <div class="bg-blue-600 text-white rounded p-3 text-center">
            <div class="text-xs">F11/F12</div>
            <div class="font-bold">+1s / -1s</div>
          </div>
        </div>
      </div>

      <!-- Leyenda colores -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 text-xs">
        <div class="flex items-center gap-2"><div class="w-4 h-4 bg-green-600 rounded"></div> Ippon (gana inmediato)</div>
        <div class="flex items-center gap-2"><div class="w-4 h-4 bg-emerald-600 rounded"></div> Shido (3 = pierde)</div>
        <div class="flex items-center gap-2"><div class="w-4 h-4 bg-blue-100 border border-blue-500 rounded"></div> Waza-ari (2 = ippon)</div>
        <div class="flex items-center gap-2"><div class="w-4 h-4 bg-orange-500 rounded"></div> Osaekomi (10s/20s)</div>
        <div class="flex items-center gap-2"><div class="w-4 h-4 bg-yellow-500 rounded"></div> Hansoku-make</div>
        <div class="flex items-center gap-2"><div class="w-4 h-4 bg-purple-600 rounded"></div> Golden Score</div>
        <div class="flex items-center gap-2"><div class="w-4 h-4 bg-red-700 rounded"></div> Medico</div>
        <div class="flex items-center gap-2"><div class="w-4 h-4 bg-red-600 rounded"></div> Deshacer</div>
      </div>

      <p class="text-center text-slate-400 text-xs mt-6">JudoComp v1.0.0 - Layout compatible con EJU Scoreboard</p>
    </div>
  </div>
</div>

<style>
  @media print {
    @page { size: A4 landscape; margin: 8mm; }
  }
</style>
