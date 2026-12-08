-- Script de configuração rápida no Supabase (100% gratuito)
-- Cole no SQL Editor do seu projeto em https://supabase.com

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

-- Ativa sincronizacao em tempo real (WebSockets Realtime) para atualizar TVs na hora
alter publication supabase_realtime add table public.indoor_state;

-- Cria bucket publico para upload de imagens, videos MP4 e audios MP3
insert into storage.buckets (id, name, public)
values ('indoor-media', 'indoor-media', true)
on conflict (id) do nothing;

create policy "Leitura publica de midias"
  on storage.objects for select
  using (bucket_id = 'indoor-media');

create policy "Upload publico de midias MVP"
  on storage.objects for insert
  with check (bucket_id = 'indoor-media');
