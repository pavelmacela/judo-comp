<script lang="ts">
  import { goto } from '$app/navigation';
  import { api } from '$lib/utils/api';

  let username = $state('admin');
  let password = $state('');
  let error = $state('');
  let loading = $state(false);

  async function login() {
    error = '';
    loading = true;
    try {
      const res: any = await api.post('/auth/login', { username, password });
      localStorage.setItem('judo-token', res.token);
      localStorage.setItem('judo-user', JSON.stringify(res.user));
      goto('/');
    } catch (e: any) {
      error = e.message || 'Error de autenticacion';
    } finally {
      loading = false;
    }
  }
</script>

<div class="min-h-screen bg-gradient-to-br from-slate-900 to-blue-950 flex items-center justify-center p-4">
  <div class="bg-slate-800 rounded-2xl border border-slate-700 p-8 max-w-md w-full">
    <div class="text-center mb-6">
      <h1 class="text-3xl font-bold text-white">JudoComp</h1>
      <p class="text-slate-400 mt-1">Sistema de Competiciones</p>
    </div>

    {#if error}
      <div class="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded mb-4 text-sm">
        {error}
      </div>
    {/if}

    <form onsubmit={(e) => { e.preventDefault(); login(); }} class="space-y-4">
      <div>
        <label class="block text-slate-300 text-sm mb-1">Usuario</label>
        <input bind:value={username} required autocomplete="username"
          class="w-full bg-slate-700 text-white px-4 py-3 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" />
      </div>

      <div>
        <label class="block text-slate-300 text-sm mb-1">Contraseña</label>
        <input type="password" bind:value={password} required autocomplete="current-password"
          class="w-full bg-slate-700 text-white px-4 py-3 rounded border border-slate-600 focus:border-blue-500 focus:outline-none" />
      </div>

      <button type="submit" disabled={loading}
        class="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 text-white py-3 rounded font-bold transition">
        {loading ? 'Entrando...' : 'Entrar'}
      </button>
    </form>

    <div class="mt-6 text-center text-xs text-slate-500">
      Usuario por defecto: admin / admin1234
    </div>
  </div>
</div>
