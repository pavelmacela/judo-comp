<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let competitions = $state<any[]>([]);
  let selectedCompId = $state('');
  let serverIp = $state<string>('localhost');

  onMount(async () => {
    competitions = await api.get('/competitions');
    if (competitions.length > 0) selectedCompId = competitions[0].id;
    serverIp = location.hostname;
  });

  // QR via Google Charts (no library needed)
  function getQrUrl(): string {
    const url = `http://${serverIp}/public/${selectedCompId}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(url)}`;
  }

  function getPublicUrl(): string {
    return `http://${serverIp}/public/${selectedCompId}`;
  }

  function printQr() {
    window.print();
  }
</script>

<div class="min-h-screen bg-slate-900 p-6 print:bg-white">
  <div class="max-w-4xl mx-auto">
    <div class="flex justify-between items-center mb-6 print:hidden">
      <h1 class="text-2xl font-bold text-white">QR Codigo - Resultados Publicos</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    <div class="bg-slate-800 rounded-lg p-6 border border-slate-700 mb-6 print:hidden">
      <select bind:value={selectedCompId} class="bg-slate-700 text-white px-4 py-2 rounded w-full mb-4">
        {#each competitions as comp}<option value={comp.id}>{comp.name}</option>{/each}
      </select>

      <div class="text-slate-400 text-sm mb-2">URL publica:</div>
      <div class="bg-slate-900 p-3 rounded text-blue-400 font-mono text-sm mb-4 break-all">
        {getPublicUrl()}
      </div>

      <button onclick={printQr} class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded font-bold">
        🖨 Imprimir QR
      </button>
    </div>

    <!-- Printable QR -->
    {#if selectedCompId}
      <div class="bg-white p-12 rounded-lg text-center print:p-0">
        <h2 class="text-3xl font-bold text-slate-800 mb-4">
          {competitions.find(c => c.id === selectedCompId)?.name || ''}
        </h2>
        <p class="text-slate-600 mb-6">Escanea para ver resultados en directo</p>
        <img src={getQrUrl()} alt="QR Code" class="mx-auto mb-6 border-4 border-slate-200 rounded" />
        <p class="text-xs text-slate-500 break-all">{getPublicUrl()}</p>
      </div>
    {/if}
  </div>
</div>

<style>
  @media print {
    @page { margin: 1cm; }
  }
</style>
