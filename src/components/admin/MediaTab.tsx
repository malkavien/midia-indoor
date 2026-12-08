import React, { useEffect, useState } from 'react';
import {
  Film,
  Image as ImageIcon,
  Link as LinkIcon,
  Megaphone,
  Music,
  Play,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { MediaItem, MediaType } from '../../types';
import { resolveMediaUrl } from '../../lib/mediaCache';

function detectFileMediaDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    if (!file.type.startsWith('video/') && !file.type.startsWith('audio/')) {
      resolve(10);
      return;
    }
    const el = document.createElement(file.type.startsWith('video/') ? 'video' : 'audio');
    const url = URL.createObjectURL(file);
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      const dur = Number.isFinite(el.duration) && el.duration > 0 ? Math.round(el.duration) : 15;
      resolve(dur);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(15);
    };
    el.src = url;
  });
}

export const MediaTab: React.FC = () => {
  const { state, uploadAndAddMedia, addExternalUrlMedia, deleteMedia } = useStore();
  const [filter, setFilter] = useState<'all' | MediaType>('all');
  const [mode, setMode] = useState<'upload' | 'url'>('upload');

  // Form states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [mediaType, setMediaType] = useState<MediaType>('image');
  const [externalUrl, setExternalUrl] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(10);
  const [videoMuted, setVideoMuted] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Preview resolved URLs & inline audio preview
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [audioEl] = useState(() => new Audio());

  useEffect(() => {
    return () => {
      audioEl.pause();
    };
  }, [audioEl]);

  useEffect(() => {
    if (!state) return;
    let active = true;
    const loadPreviews = async () => {
      const next: Record<string, string> = {};
      for (const item of state.media) {
        next[item.id] = await resolveMediaUrl(item.url);
      }
      if (active) setPreviewUrls(next);
    };
    void loadPreviews();
    return () => {
      active = false;
    };
  }, [state?.media]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setSelectedFile(f);
    setTitle(f.name.replace(/\.[^/.]+$/, ''));

    if (f.type.startsWith('image/')) {
      setMediaType('image');
      setDurationSeconds(10);
    } else if (f.type.startsWith('video/')) {
      setMediaType('video');
      const dur = await detectFileMediaDuration(f);
      setDurationSeconds(dur);
    } else if (f.type.startsWith('audio/')) {
      if (mediaType !== 'ad') setMediaType('music');
      const dur = await detectFileMediaDuration(f);
      setDurationSeconds(dur);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'upload') {
        if (!selectedFile) {
          setErrorMsg('Selecione um arquivo para enviar.');
          return;
        }
        await uploadAndAddMedia(selectedFile, {
          title: title.trim() || selectedFile.name,
          type: mediaType,
          durationSeconds,
          videoMuted
        });
        setSelectedFile(null);
        setTitle('');
      } else {
        if (!externalUrl.trim()) {
          setErrorMsg('Informe uma URL válida da mídia.');
          return;
        }
        await addExternalUrlMedia({
          title: title.trim() || 'Mídia Externa',
          type: mediaType,
          url: externalUrl.trim(),
          durationSeconds,
          videoMuted
        });
        setExternalUrl('');
        setTitle('');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar mídia.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAudioPreview = (item: MediaItem) => {
    const src = previewUrls[item.id] || item.url;
    if (playingAudioId === item.id) {
      audioEl.pause();
      setPlayingAudioId(null);
      return;
    }
    audioEl.src = src;
    audioEl.onended = () => setPlayingAudioId(null);
    void audioEl.play();
    setPlayingAudioId(item.id);
  };

  const items =
    state?.media.filter((m) => (filter === 'all' ? true : m.type === filter)) ?? [];

  const typeBadge = (type: MediaType) => {
    switch (type) {
      case 'image':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-medium text-sky-300">
            <ImageIcon className="h-3 w-3" /> Imagem
          </span>
        );
      case 'video':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2.5 py-0.5 text-xs font-medium text-purple-300">
            <Film className="h-3 w-3" /> Vídeo
          </span>
        );
      case 'music':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
            <Music className="h-3 w-3" /> Música
          </span>
        );
      case 'ad':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
            <Megaphone className="h-3 w-3" /> Vinheta / Anúncio
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Media Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-lg"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Adicionar Nova Mídia</h2>
            <p className="text-xs text-zinc-400">
              Envie imagens, vídeos promocionais, músicas MP3 ou vinhetas comerciais (ficam salvas em cache offline nos players).
            </p>
          </div>
          <div className="flex rounded-xl bg-zinc-950 p-1 border border-zinc-800">
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                mode === 'upload'
                  ? 'bg-indigo-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Upload className="h-3.5 w-3.5" /> Enviar Arquivo
            </button>
            <button
              type="button"
              onClick={() => setMode('url')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                mode === 'url'
                  ? 'bg-indigo-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <LinkIcon className="h-3.5 w-3.5" /> Link / URL
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            {mode === 'upload' ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Arquivo (JPG, PNG, MP4, MP3, WAV)
                </label>
                <input
                  type="file"
                  accept="image/*,video/*,audio/*"
                  onChange={handleFileChange}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-500"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  URL Direta da Mídia (HTTPS)
                </label>
                <input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://exemplo.com/midia.mp4 ou .mp3"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Categoria</label>
            <select
              value={mediaType}
              onChange={(e) => setMediaType(e.target.value as MediaType)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="image">Imagem / Banner (TV)</option>
              <option value="video">Vídeo Promocional (TV)</option>
              <option value="music">Música Ambiente (Rádio)</option>
              <option value="ad">Vinheta / Anúncio (Rádio)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              Duração Padrão (segundos)
            </label>
            <input
              type="number"
              min={2}
              max={7200}
              value={durationSeconds}
              onChange={(e) => setDurationSeconds(Number(e.target.value))}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="flex-1 min-w-[220px]">
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              Título de Identificação
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Promoção Café da Manhã / Vinheta Clube VIP"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {mediaType === 'video' && (
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={!videoMuted}
                onChange={(e) => setVideoMuted(!e.target.checked)}
                className="rounded accent-indigo-500"
              />
              {videoMuted ? (
                <span className="flex items-center gap-1 text-zinc-400">
                  <VolumeX className="h-4 w-4" /> Vídeo Mudo (rádio continua normal)
                </span>
              ) : (
                <span className="flex items-center gap-1 text-emerald-400">
                  <Volume2 className="h-4 w-4" /> Tocar som do vídeo (baixa a rádio automaticamente)
                </span>
              )}
            </label>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-500 disabled:opacity-50 transition"
          >
            {submitting ? 'Salvando...' : '+ Adicionar à Biblioteca'}
          </button>
        </div>

        {errorMsg && (
          <p className="mt-3 rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-300">
            {errorMsg}
          </p>
        )}
      </form>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['all', 'Todas'],
            ['image', 'Imagens'],
            ['video', 'Vídeos'],
            ['music', 'Músicas'],
            ['ad', 'Vinhetas / Anúncios']
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              filter === key
                ? 'bg-indigo-600 text-white'
                : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 border border-zinc-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Media Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const previewSrc = previewUrls[item.id] || item.url;
          const isAudio = item.type === 'music' || item.type === 'ad';
          const isPlaying = playingAudioId === item.id;

          return (
            <div
              key={item.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60 transition hover:border-zinc-700"
            >
              <div className="relative aspect-video w-full bg-zinc-950 flex items-center justify-center overflow-hidden">
                {item.type === 'image' && previewSrc && (
                  <img
                    src={previewSrc}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                )}
                {item.type === 'video' && previewSrc && (
                  <video
                    src={previewSrc}
                    muted
                    className="h-full w-full object-cover"
                    onMouseEnter={(e) => void e.currentTarget.play()}
                    onMouseLeave={(e) => {
                      e.currentTarget.pause();
                      e.currentTarget.currentTime = 0;
                    }}
                  />
                )}
                {isAudio && (
                  <button
                    type="button"
                    onClick={() => toggleAudioPreview(item)}
                    className={`flex flex-col items-center gap-2 rounded-2xl px-6 py-4 transition ${
                      isPlaying
                        ? 'bg-indigo-600/20 text-indigo-300 ring-1 ring-indigo-500'
                        : 'bg-zinc-900/90 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {isPlaying ? (
                      <Square className="h-7 w-7 fill-current" />
                    ) : (
                      <Play className="h-7 w-7 fill-current" />
                    )}
                    <span className="text-xs font-medium">
                      {isPlaying ? 'Parar Prévia' : 'Ouvir Áudio'}
                    </span>
                  </button>
                )}

                <div className="absolute left-3 top-3">{typeBadge(item.type)}</div>
                <div className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-mono text-zinc-200">
                  {item.durationSeconds}s
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 p-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-100" title={item.title}>
                    {item.title}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {item.url.startsWith('idb://') ? 'Salvo no Dispositivo' : 'Sincronizado via URL/Nuvem'}
                    {item.type === 'video' && (item.videoMuted ? ' • Mudo' : ' • Com Som')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteMedia(item.id)}
                  title="Remover mídia"
                  className="rounded-lg p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
