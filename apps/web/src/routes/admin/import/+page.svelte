<script lang="ts">
  import { api } from '$lib/utils/api';

  let csvText = $state('');
  let mapping = $state({ firstName: 0, lastName: 1, sex: 2, weightKg: 3, clubName: 4, licenseNumber: 5 });
  let preview = $state<any[]>([]);
  let result = $state<any>(null);
  let loading = $state(false);
  let separator = $state<','|';'|'\t'>(';');

  function parseCSV() {
    const lines = csvText.split(/\r?\n/).filter(l => l.trim());
    const data = lines.map(line => line.split(separator));
    preview = data.slice(0, 10);
    return data;
  }

  async function importCompetitors() {
    const lines = csvText.split(/\r?\n/).filter(l => l.trim());
    if (lines.length === 0) return;

    const skipHeader = confirm('La primera fila son cabeceras?');
    const data = lines.slice(skipHeader ? 1 : 0).map(line => line.split(separator));

    const competitors = data.map(row => ({
      firstName: row[mapping.firstName]?.trim() || '',
      lastName: row[mapping.lastName]?.trim() || '',
      sex: (row[mapping.sex]?.trim().toUpperCase() === 'F' || row[mapping.sex]?.trim().toUpperCase() === 'M')
        ? row[mapping.sex].trim().toUpperCase() : 'M',
      weightKg: parseFloat(row[mapping.weightKg]) || null,
      licenseNumber: row[mapping.licenseNumber]?.trim() || null,
      country: 'ES',
    }));

    loading = true;
    try {
      result = await api.post('/competitors/bulk', competitors);
    } catch (e: any) {
      result = { error: e.message };
    }
    loading = false;
  }

  function loadFile(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      csvText = reader.result as string;
      parseCSV();
    };
    reader.readAsText(file);
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-5xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Importar Competidores (CSV/Excel)</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    <div class="bg-slate-800 rounded-lg border border-slate-700 p-6 mb-4">
      <h2 class="text-white font-semibold mb-3">1. Cargar fichero CSV</h2>
      <input type="file" accept=".csv,.txt,.tsv" onchange={loadFile}
        class="text-slate-300 mb-3 block" />

      <p class="text-slate-400 text-xs mb-2">O pega el CSV aqui:</p>
      <textarea bind:value={csvText} oninput={parseCSV} rows="6"
        class="w-full bg-slate-900 text-white p-3 rounded border border-slate-700 font-mono text-xs"
        placeholder="Apellidos;Nombre;Sexo;Peso;Club;Licencia"></textarea>

      <div class="flex gap-3 mt-3">
        <label class="text-slate-300 text-sm">Separador:</label>
        <select bind:value={separator} class="bg-slate-700 text-white px-2 py-1 rounded text-sm">
          <option value=";">; (punto y coma)</option>
          <option value=",">, (coma)</option>
          <option value="\t">Tab</option>
        </select>
      </div>
    </div>

    {#if preview.length > 0}
      <div class="bg-slate-800 rounded-lg border border-slate-700 p-6 mb-4">
        <h2 class="text-white font-semibold mb-3">2. Mapeo de columnas</h2>
        <div class="grid grid-cols-3 gap-3 mb-4">
          <div>
            <label class="block text-slate-400 text-xs">Apellidos</label>
            <input type="number" bind:value={mapping.lastName} class="w-full bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          </div>
          <div>
            <label class="block text-slate-400 text-xs">Nombre</label>
            <input type="number" bind:value={mapping.firstName} class="w-full bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          </div>
          <div>
            <label class="block text-slate-400 text-xs">Sexo (M/F)</label>
            <input type="number" bind:value={mapping.sex} class="w-full bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          </div>
          <div>
            <label class="block text-slate-400 text-xs">Peso (kg)</label>
            <input type="number" bind:value={mapping.weightKg} class="w-full bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          </div>
          <div>
            <label class="block text-slate-400 text-xs">Licencia</label>
            <input type="number" bind:value={mapping.licenseNumber} class="w-full bg-slate-700 text-white px-3 py-2 rounded text-sm" />
          </div>
        </div>

        <h3 class="text-slate-300 text-sm mb-2">Vista previa:</h3>
        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <tbody>
              {#each preview as row, i}
                <tr class="border-b border-slate-700 {i === 0 ? 'bg-slate-700' : ''}">
                  {#each row as cell, j}
                    <td class="px-2 py-1 text-slate-300">{cell}</td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>

      <button onclick={importCompetitors} disabled={loading}
        class="bg-green-600 hover:bg-green-700 disabled:bg-slate-700 text-white px-6 py-3 rounded font-bold mb-4">
        {loading ? 'Importando...' : 'Importar Competidores'}
      </button>
    {/if}

    {#if result}
      <div class="bg-slate-800 rounded-lg p-4 border {result.error ? 'border-red-700' : 'border-green-700'}">
        {#if result.error}
          <p class="text-red-400">Error: {result.error}</p>
        {:else}
          <p class="text-green-400 font-bold">✓ Importados: {result.imported}</p>
          {#if result.errorCount > 0}
            <p class="text-yellow-400">⚠ Errores: {result.errorCount}</p>
          {/if}
        {/if}
      </div>
    {/if}
  </div>
</div>
