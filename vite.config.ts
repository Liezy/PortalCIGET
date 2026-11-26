import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_SUPABASE_');
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (key && !key.startsWith('sb_publishable_')) {
    throw new Error('Use somente uma chave publicável sb_publishable_ nas variáveis do frontend.');
  }
  if (Object.keys(env).some((name) => name !== 'VITE_SUPABASE_URL' && name !== 'VITE_SUPABASE_PUBLISHABLE_KEY')) {
    throw new Error('O frontend aceita somente VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY para o Supabase.');
  }
  return { plugins: [tailwindcss()] };
});
