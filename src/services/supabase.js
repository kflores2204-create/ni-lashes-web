import { createClient } from '@supabase/supabase-js';

// Las credenciales vienen SOLO de variables de entorno (Vercel). Sin conexion manual desde el navegador.
export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
export const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Limpia credenciales antiguas guardadas por la version anterior del panel
try {
  localStorage.removeItem('ni_supabase_url');
  localStorage.removeItem('ni_supabase_key');
} catch { /* sin acceso a storage */ }

export const isSupabaseConfigured = () => {
  return Boolean(supabaseUrl && supabaseAnonKey && supabaseUrl.includes('supabase.co'));
};

export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
