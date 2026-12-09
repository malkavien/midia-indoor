import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  Music,
  Plus,
  Radio,
  Save,
  Shuffle,
  Trash2,
  Volume2
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AdInsertionMode, RadioPlaylist } from '../../types';

export const RadioPlaylistsTab: React.FC = () => {
  const { state, saveRadioPlaylist, deleteRadioPlaylist } = useStore();
  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState<RadioPlaylist | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const playlists = state?.radioPlaylists ?? [];
  const musicList = state?.media.filter((m) => m.type === 'music') ?? [];
  const adList = state?.media.filter((m) => m.type === 'ad') ?? [];

  useEffect(() => {
    if (!playlists.length) {
      setDraft(null);
      return;
    }
    const target = playlists.find((p) => p.id === selectedId) ?? playlists[0];
    setSelectedId(target.id);
    setDraft(JSON.parse(JSON.stringify(target)));
  }, [playlists.length, selectedId]);

  const handleCreate = async () => {
    const newPl: RadioPlaylist = {
      id: `rpl-${Date.now()}`,
      name: `Rádio Loja ${playlists.length + 1}`,
      musicIds: musicList.map((m) => m.id),
      adIds: adList.map((a) => a.id),
      adInsertionMode: 'every_x_tracks',
      adFrequencyValue: 3,
      shuffleMusic: true,
      musicVolume: 0.7,
      adVolume: 1.0,
      duckOnVideoAudio: true
    };
    await saveRadioPlaylist(newPl);
    setSelectedId(newPl.id);
    setDraft(JSON.parse(JSON.stringify(newPl)));
  };

  const toggleMusic = (id: string) => {
    if (!draft) return;
    const exists = draft.musicIds.includes(id);
    setDraft({
      ...draft,
      musicIds: exists ? draft.musicIds.filter((x) => x !== id) : [...draft.musicIds, id]
    });
  };

  const toggleAd = (id: string) => {
    if (!draft) return;
    const exists = draft.adIds.includes(id);
    setDraft({
      ...draft,
      adIds: exists ? draft.adIds.filter((x) => x !== id) : [...draft.adIds, id]
    });
  };

  const handleSave = async () => {
    if (!draft) return;
    await saveRadioPlaylist(draft);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Sidebar */}
      <div className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Programações de Rádio
          </h2>
          <button
            type="button"
            onClick={() => void handleCreate()}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition"
          >
            <Plus className="h-3.5 w-3.5" /> Nova Rádio
          </button>
        </div>

        <div className="space-y-2">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              onClick={() => {
                setSelectedId(pl.id);
                setDraft(JSON.parse(JSON.stringify(pl)));
              }}
              className={`cursor-pointer rounded-xl border p-3.5 transition ${
                pl.id === selectedId
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4 text-emerald-400" />
                  <p className="font-medium text-white text-sm">{pl.name}</p>
                </div>
                {playlists.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void deleteRadioPlaylist(pl.id);
                    }}
                    className="rounded p-1 text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {pl.musicIds.length} músicas • {pl.adIds.length} vinhetas (a cada{' '}
                {pl.adFrequencyValue}{' '}
                {pl.adInsertionMode === 'every_x_tracks' ? 'músicas' : 'min'})
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Main Editor */}
      <div className="lg:col-span-8">
        {draft ? (
          <div className="space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="flex-1 min-w-[220px]">
                <label className="block text-[11px] uppercase tracking-wider text-zinc-400">
                  Nome da Programação de Rádio
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm font-medium text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition"
              >
                <Save className="h-4 w-4" />
                {savedToast ? 'Salvo e Sincronizado!' : 'Salvar Rádio'}
              </button>
            </div>

            {/* Automatic Ad / Jingle Insertion Rules */}
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 space-y-4">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-amber-200">
                  Automação de Anúncios & Vinhetas Comerciais
                </h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-300">
                    Regra de Disparo
                  </label>
                  <select
                    value={draft.adInsertionMode}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        adInsertionMode: e.target.value as AdInsertionMode
                      })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="every_x_tracks">A cada X músicas tocadas</option>
                    <option value="every_x_minutes">A cada X minutos de programação</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-300">
                    {draft.adInsertionMode === 'every_x_tracks'
                      ? 'Quantidade de músicas entre vinhetas'
                      : 'Intervalo em minutos entre vinhetas'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={draft.adFrequencyValue}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          adFrequencyValue: Math.max(1, Number(e.target.value))
                        })
                      }
                      className="w-28 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                    />
                    <span className="text-xs text-zinc-400">
                      {draft.adInsertionMode === 'every_x_tracks'
                        ? 'música(s) → toca 1 anúncio/vinheta'
                        : 'minuto(s) → insere próximo anúncio'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Volume & Playback Options */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
                <div className="flex items-center justify-between text-xs text-zinc-300 mb-2">
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="h-4 w-4 text-emerald-400" /> Volume das Músicas
                  </span>
                  <span className="font-mono">{Math.round(draft.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={draft.musicVolume}
                  onChange={(e) =>
                    setDraft({ ...draft, musicVolume: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
                <div className="flex items-center justify-between text-xs text-zinc-300 mb-2">
                  <span className="flex items-center gap-1.5">
                    <Megaphone className="h-4 w-4 text-amber-400" /> Volume das Vinhetas (Destaque)
                  </span>
                  <span className="font-mono">{Math.round(draft.adVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={draft.adVolume}
                  onChange={(e) => setDraft({ ...draft, adVolume: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-zinc-200">
                <input
                  type="checkbox"
                  checked={draft.shuffleMusic}
                  onChange={(e) => setDraft({ ...draft, shuffleMusic: e.target.checked })}
                  className="rounded accent-indigo-500"
                />
                <Shuffle className="h-3.5 w-3.5 text-indigo-400" />
                Embaralhar ordem das músicas (Shuffle)
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-zinc-200">
                <input
                  type="checkbox"
                  checked={draft.duckOnVideoAudio}
                  onChange={(e) =>
                    setDraft({ ...draft, duckOnVideoAudio: e.target.checked })
                  }
                  className="rounded accent-indigo-500"
                />
                Reduzir som da rádio quando passar vídeo com áudio na TV (Auto-Ducking)
              </label>
            </div>

            {/* Music & Ads Selection */}
            <div className="grid gap-5 md:grid-cols-2 border-t border-zinc-800 pt-4">
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  <Music className="h-3.5 w-3.5" /> Repertório Musical ({draft.musicIds.length}{' '}
                  selecionadas)
                </h4>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {musicList.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      Envie arquivos MP3 como "Música Ambiente" na aba Mídias.
                    </p>
                  ) : (
                    musicList.map((m) => {
                      const checked = draft.musicIds.includes(m.id);
                      return (
                        <label
                          key={m.id}
                          className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs transition ${
                            checked
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-white'
                              : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleMusic(m.id)}
                              className="accent-emerald-500"
                            />
                            <span className="truncate">{m.title}</span>
                          </div>
                          <span className="font-mono text-[11px] text-zinc-500">
                            {m.durationSeconds}s
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                  <Megaphone className="h-3.5 w-3.5" /> Vinhetas & Anúncios ({draft.adIds.length}{' '}
                  ativos)
                </h4>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {adList.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      Envie arquivos MP3 como "Vinheta / Anúncio" na aba Mídias.
                    </p>
                  ) : (
                    adList.map((ad) => {
                      const checked = draft.adIds.includes(ad.id);
                      return (
                        <label
                          key={ad.id}
                          className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs transition ${
                            checked
                              ? 'border-amber-500/40 bg-amber-500/10 text-white'
                              : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAd(ad.id)}
                              className="accent-amber-500"
                            />
                            <span className="truncate">{ad.title}</span>
                          </div>
                          <span className="font-mono text-[11px] text-zinc-500">
                            {ad.durationSeconds}s
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
