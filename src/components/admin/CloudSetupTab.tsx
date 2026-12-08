import React, { useState } from 'react';
import { Check, Cloud, CloudOff, Copy, Database, Rocket } from 'lucide-react';
import {
  getSupabaseConfig,
  saveRuntimeSupabaseConfig
} from '../../lib/supabase';
import { useStore } from '../../context/StoreContext';

export const SUPABASE_SETUP_SQL = `-- Execute este script no SQL Editor do seu projeto gratuito no Supabase:

create table if not exists public.indoor_state (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.indoor_state enable row level security;

create policy "Acesso publico leitura e escrita MVP"
  on public.indoor_state
  for all
  using (true)
  with check (true);

-- Ativa sincronizacao em tempo real (Realtime) para os Players nas TVs
alter publication supabase_realtime add table public.indoor_state;

-- Cria bucket publico para armazenar imagens, videos e MP3
insert into storage.buckets (id, name, public)
values ('indoor-media', 'indoor-media', true)
on conflict (id) do nothing;

create policy "Leitura publica de midias"
  on storage.objects for select
  using (bucket_id = 'indoor-media');

create policy "Upload publico de midias MVP"
  on storage.objects for insert
  with check (bucket_id = 'indoor-media');
`;

export const CloudSetupTab: React.FC = () => {
  const { isCloudConnected, syncStatus, lastSyncError, refreshFromCloud } = useStore();
  const existing = getSupabaseConfig();

  const [url, setUrl] = useState(existing?.url ?? '');
  const [anonKey, setAnonKey] = useState(existing?.anonKey ?? '');
  const [copiedSql, setCopiedSql] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !anonKey.trim()) {
      saveRuntimeSupabaseConfig(null);
      setSavedMsg('Modo local ativado (sem nuvem).');
    } else {
      saveRuntimeSupabaseConfig({ url: url.trim(), anonKey: anonKey.trim() });
      setSavedMsg('Credenciais salvas! Conectando ao Supabase...');
    }
    await refreshFromCloud();
  };

  const copySql = () => {
    void navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${
          isCloudConnected
            ? 'border-emerald-500/30 bg-emerald-500/10'
            : 'border-indigo-500/30 bg-indigo-500/10'
        }`}
      >
        <div className="flex items-center gap-3">
          {isCloudConnected ? (
            <Cloud className="h-7 w-7 text-emerald-400" />
          ) : (
            <CloudOff className="h-7 w-7 text-indigo-400" />
          )}
          <div>
            <h2 className="text-base font-semibold text-white">
              {isCloudConnected
                ? 'Sincronização em Nuvem Ativa (Supabase Realtime)'
                : 'Modo Local Instantâneo Ativo (IndexedDB + Cache Offline)'}
            </h2>
            <p className="text-xs text-zinc-300">
              {isCloudConnected
                ? `Status da sincronização: ${syncStatus.toUpperCase()}`
                : 'Tudo já funciona neste navegador! Para controlar TVs em outros locais pela internet gratuitamente, conecte o Supabase abaixo.'}
            </p>
            {lastSyncError && (
              <p className="mt-1 text-xs text-red-300">
                Aviso Supabase: {lastSyncError} (verifique se executou o SQL abaixo).
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Step 1: Supabase Credentials */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-emerald-400" />
            <h3 className="text-base font-semibold text-white">
              1. Conectar Banco + Storage Gratuito (Supabase)
            </h3>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Crie uma conta gratuita em{' '}
            <a
              href="https://supabase.com"
              target="_blank"
              rel="noreferrer"
              className="text-indigo-400 underline"
            >
              supabase.com
            </a>
            , copie a <strong>Project URL</strong> e a chave <strong>anon public</strong> em{' '}
            <em>Project Settings → API</em>. Para deploy na Vercel, defina{' '}
            <code className="text-indigo-300">VITE_SUPABASE_URL</code> e{' '}
            <code className="text-indigo-300">VITE_SUPABASE_ANON_KEY</code>.
          </p>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              Supabase Project URL
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://seu-projeto.supabase.co"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              Supabase Anon Public Key
            </label>
            <input
              type="password"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-600"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 transition"
            >
              Salvar e Testar Conexão
            </button>
            {url && (
              <button
                type="button"
                onClick={() => {
                  setUrl('');
                  setAnonKey('');
                  saveRuntimeSupabaseConfig(null);
                  void refreshFromCloud();
                }}
                className="text-xs text-zinc-400 hover:text-red-400"
              >
                Desconectar nuvem
              </button>
            )}
          </div>
          {savedMsg && <p className="text-xs text-emerald-300">{savedMsg}</p>}
        </form>

        {/* Step 2: SQL & Vercel */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Rocket className="h-5 w-5 text-indigo-400" />
              <h3 className="text-base font-semibold text-white">
                2. Script SQL + Publicação Rápida (Vercel)
              </h3>
            </div>
            <button
              type="button"
              onClick={copySql}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition"
            >
              {copiedSql ? (
                <>
                  <Check className="h-3.5 w-3.5" /> SQL Copiado!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copiar SQL
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-zinc-400">
            Cole este SQL uma única vez no <strong>SQL Editor</strong> do Supabase para criar a tabela em tempo real e o bucket de arquivos:
          </p>

          <pre className="max-h-52 overflow-auto rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-[11px] text-zinc-300 font-mono">
            {SUPABASE_SETUP_SQL}
          </pre>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-300 space-y-1">
            <p className="font-semibold text-white">Publicação Gratuita em 1 minuto:</p>
            <p>1. Suba este repositório no GitHub.</p>
            <p>
              2. Importe na <strong>Vercel</strong> ou <strong>Cloudflare Pages</strong> (100% grátis).
            </p>
            <p>
              3. Nas Smart TVs ou TV Boxes da loja, acesse{' '}
              <code className="text-emerald-300">seusite.vercel.app/player/LOJA01</code> e instale como App PWA!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
