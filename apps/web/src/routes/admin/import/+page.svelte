<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/utils/api';

  let csvText = $state('');
  let mapping = $state({ firstName: 0, lastName: 1, sex: 2, weightKg: 3, clubName: 4, licenseNumber: 5 });
  let preview = $state<any[]>([]);
  let result = $state<any>(null);
  let loading = $state(false);
  let separator = $state<','|';'|'\t'>(';');

  // Server-side files (red local)
  let serverFiles = $state<any[]>([]);
  let scanning = $state(false);

  onMount(scanServer);

  async function scanServer() {
    scanning = true;
    try {
      const r: any = await api.get('/competitors/files/scan');
      serverFiles = r.files || [];
    } catch {}
    scanning = false;
  }

  async function loadFromServer(filePath: string) {
    try {
      const r: any = await api.post('/competitors/files/read', { filePath });
      const content = r.content;
      if (content.includes('var_nat_') && content.includes('var_loaded')) {
        csvText = ejuToCsv(content);
        separator = ';';
      } else {
        csvText = content;
      }
      parseCSV();
    } catch (e: any) {
      result = { error: e.message };
    }
  }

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
      const content = reader.result as string;
      // Detect EJU/ippon format (var_loaded=, var_nat_X=, var_fam_X=, etc)
      if (content.includes('var_nat_') && content.includes('var_fam_') && content.includes('var_loaded')) {
        csvText = ejuToCsv(content);
        separator = ';';
      } else {
        csvText = content;
      }
      parseCSV();
    };
    reader.readAsText(file);
  }

  function ejuToCsv(eju: string): string {
    // Parse var_nat_X, var_fam_X, var_giv_X, var_sex_X tuples
    const rows: string[] = ['Apellidos;Nombre;Sexo;Pais'];
    const re = /var_nat_(\d+)=([^&]+).*?var_fam_\1=([^&]+).*?var_giv_\1=([^&]+).*?var_sex_\1=([^&]+)/gs;
    const matches = [...eju.matchAll(re)];
    for (const m of matches) {
      const [, , nat, fam, giv, sex] = m;
      const sexCode = sex.trim().toLowerCase() === 'w' ? 'F' : 'M';
      rows.push(`${fam.trim()};${giv.trim()};${sexCode};${nat.trim()}`);
    }
    return rows.join('\n');
  }
</script>

<div class="min-h-screen bg-slate-900 p-6">
  <div class="max-w-5xl mx-auto">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-2xl font-bold text-white">Importar Competidores (CSV/Excel)</h1>
      <a href="/" class="text-slate-400 hover:text-white">Dashboard</a>
    </div>

    <!-- Files on server (red local) -->
    <div class="bg-emerald-900/30 border border-emerald-700 rounded-lg p-4 mb-4">
      <div class="flex justify-between items-center mb-2">
        <h2 class="text-emerald-300 font-bold">📡 Archivos en el PC servidor (red local)</h2>
        <button onclick={scanServer} class="text-emerald-400 hover:text-emerald-300 text-sm">
          {scanning ? '...' : '🔄 Actualizar'}
        </button>
      </div>
      <p class="text-emerald-200 text-xs mb-3">
        Escanea automaticamente: <code class="bg-emerald-800 px-1 rounded">data/imports/</code>,
        <code class="bg-emerald-800 px-1 rounded">C:/EJU scoreboard2022/</code>,
        <code class="bg-emerald-800 px-1 rounded">C:/xampp/htdocs/ippon.org/data/</code>
      </p>
      {#if serverFiles.length === 0}
        <p class="text-slate-500 text-sm">No hay archivos. Coloca tu CSV/TXT en <code class="bg-slate-700 px-1 rounded">data/imports/</code> del servidor.</p>
      {:else}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
          {#each serverFiles as file}
            <button onclick={() => loadFromServer(file.path)}
              class="bg-emerald-800 hover:bg-emerald-700 rounded p-2 text-left text-sm">
              <div class="text-white font-medium">{file.name}</div>
              <div class="text-emerald-300 text-xs">{Math.round(file.size / 1024)}KB · {file.path.replace(/\\/g, '/')}</div>
            </button>
          {/each}
        </div>
      {/if}
    </div>

    <div class="bg-slate-800 rounded-lg border border-slate-700 p-6 mb-4">
      <h2 class="text-white font-semibold mb-3">📤 O carga manualmente desde tu PC</h2>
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
