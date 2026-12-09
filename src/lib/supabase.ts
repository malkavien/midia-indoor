import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SupabaseRuntimeConfig } from '../types';

const RUNTIME_CONFIG_KEY = 'indoorcast_supabase_config';

let cachedClient: SupabaseClient | null = null;
let cachedConfigSig = '';

export function getSupabaseConfig(): SupabaseRuntimeConfig | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY) as string | undefined;

  if (envUrl && envKey && envUrl.startsWith('http')) {
    return { url: envUrl.trim(), anonKey: envKey.trim() };
  }

  try {
    const raw = localStorage.getItem(RUNTIME_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupabaseRuntimeConfig;
    if (parsed?.url?.startsWith('http') && parsed?.anonKey) {
      return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
    }
  } catch {
    return null;
  }

  return null;
}

export function saveRuntimeSupabaseConfig(config: SupabaseRuntimeConfig | null): void {
  if (!config || !config.url || !config.anonKey) {
    localStorage.removeItem(RUNTIME_CONFIG_KEY);
  } else {
    localStorage.setItem(RUNTIME_CONFIG_KEY, JSON.stringify(config));
  }
  cachedClient = null;
  cachedConfigSig = '';
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const sig = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedConfigSig === sig) {
    return cachedClient;
  }

  cachedClient = createClient(cfg.url, cfg.anonKey, {
    realtime: {
      params: {
        eventsPerSecond: 5
      }
    }
  });
  cachedConfigSig = sig;
  return cachedClient;
}

/**
 * Uploads a File/Blob to Supabase Storage bucket `indoor-media` and returns its public URL.
 */
export async function uploadFileToSupabase(file: File | Blob, fileName: string): Promise<string> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase não configurado.');
  }

  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`;

  const { error } = await supabase.storage.from('indoor-media').upload(path, file, {
    cacheControl: '31536000',
    contentType: file.type || undefined,
    upsert: false
  });

  if (error) {
    throw new Error(`Falha no upload para o Supabase Storage: ${error.message}`);
  }

  const { data } = supabase.storage.from('indoor-media').getPublicUrl(path);
  return data.publicUrl;
}
