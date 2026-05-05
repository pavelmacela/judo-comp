<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let logs = $state<any[]>([]);
  let filterTable = $state('');
  let filterAction = $state('');

  onMount(async () => {
    logs = await api.get('/audit?limit=500');
  });

  async function refresh() {
    let q = '/audit?limit=500';
    if (filterTable) q += `&tableName=${filterTable}`;
    logs = await api.get(q);
  }

  function getFiltered() {
    if (filterAction) return logs.filter(l => l.action === filterAction);
    return logs;
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-6xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Auditoria - Registro de Cambios</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    <div class="flex gap-3 mb-4">
      <select bind:value={filterTable} onchange={refresh} class="bg-slate-800 text-white px-3 py-2 rounded border border-slate-700 text-sm">
        <option value="">Todas las tablas</option>
        <option value="competitions">Competiciones</option>
        <option value="categories">Categorias</option>
        <option value="competitors">Competidores</option>
        <option value="matches">Combates</option>
        <option value="results">Resultados</option>
      </select>
      <select bind:value={filterAction} class="bg-slate-800 text-white px-3 py-2 rounded border border-slate-700 text-sm">
        <option value="">Todas las acciones</option>
        <option value="create">Crear</option>
        <option value="update">Actualizar</option>
        <option value="delete">Eliminar</option>
        <option value="score_change">Cambio puntuacion</option>
        <option value="undo">Deshacer</option>
      </select>
      <button onclick={refresh} class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm">Refrescar</button>
      <span class="text-slate-400 text-sm self-center">{getFiltered().length} entradas</span>
    </div>

    <div class="bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
      <table class="w-full text-xs">
        <thead class="bg-slate-700 text-slate-300 text-left">
          <tr>
            <th class="px-3 py-2">Timestamp</th>
            <th class="px-3 py-2">Usuario</th>
            <th class="px-3 py-2">Accion</th>
            <th class="px-3 py-2">Tabla</th>
            <th class="px-3 py-2">Registro</th>
            <th class="px-3 py-2">Cambios</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-700">
          {#each getFiltered() as log}
            <tr class="hover:bg-slate-700">
              <td class="px-3 py-2 text-slate-400 font-mono text-[10px]">{log.createdAt}</td>
              <td class="px-3 py-2 text-blue-400">{log.user?.displayName || log.userId || '-'}</td>
              <td class="px-3 py-2">
                <span class="px-2 py-0.5 rounded text-xs {log.action === 'create' ? 'bg-green-900 text-green-300' : log.action === 'delete' ? 'bg-red-900 text-red-300' : log.action === 'update' ? 'bg-yellow-900 text-yellow-300' : 'bg-slate-700 text-slate-300'}">
                  {log.action}
                </span>
              </td>
              <td class="px-3 py-2 text-slate-300">{log.tableName}</td>
              <td class="px-3 py-2 text-slate-400 font-mono text-[10px]">{log.recordId?.slice(0, 12)}...</td>
              <td class="px-3 py-2 text-slate-300 max-w-md truncate">
                {log.newValues || log.oldValues || '-'}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
      {#if logs.length === 0}
        <div class="p-10 text-center text-slate-500">Sin entradas de auditoria todavia</div>
      {/if}
    </div>
  </div>
</div>
