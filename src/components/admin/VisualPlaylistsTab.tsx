import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Film,
  Image as ImageIcon,
  Plus,
  Save,
  Trash2
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { VisualPlaylist, VisualPlaylistItem } from '../../types';

export const VisualPlaylistsTab: React.FC = () => {
  const { state, saveVisualPlaylist, deleteVisualPlaylist } = useStore();
  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState<VisualPlaylist | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const playlists = state?.visualPlaylists ?? [];
  const visualMedia =
    state?.media.filter((m) => m.type === 'image' || m.type === 'video') ?? [];

  useEffect(() => {
    if (!playlists.length) {
      setDraft(null);
      return;
    }
    const target = playlists.find((p) => p.id === selectedId) ?? playlists[0];
    setSelectedId(target.id);
    setDraft(JSON.parse(JSON.stringify(target)));
  }, [playlists.length, selectedId]);

  const handleCreatePlaylist = async () => {
    const newPl: VisualPlaylist = {
      id: `vpl-${Date.now()}`,
      name: `Nova Programação TV ${playlists.length + 1}`,
      description: 'Slideshow promocional',
      transition: 'fade',
      showClockOverlay: true,
      tickerText: '',
      items: []
    };
    await saveVisualPlaylist(newPl);
    setSelectedId(newPl.id);
    setDraft(JSON.parse(JSON.stringify(newPl)));
  };

  const addSlideToDraft = (mediaId: string) => {
    if (!draft) return;
    const media = visualMedia.find((m) => m.id === mediaId);
    if (!media) return;
    const newItem: VisualPlaylistItem = {
      id: `vpli-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      mediaId: media.id,
      durationSeconds: media.durationSeconds || 10
    };
    setDraft({
      ...draft,
      items: [...draft.items, newItem]
    });
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    if (!draft) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= draft.items.length) return;
    const copy = [...draft.items];
    const [removed] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, removed);
    setDraft({ ...draft, items: copy });
  };

  const updateItemDuration = (itemId: string, sec: number) => {
    if (!draft) return;
    setDraft({
      ...draft,
      items: draft.items.map((it) =>
        it.id === itemId ? { ...it, durationSeconds: Math.max(2, sec) } : it
      )
    });
  };

  const removeItem = (itemId: string) => {
    if (!draft) return;
    setDraft({
      ...draft,
      items: draft.items.filter((it) => it.id !== itemId)
    });
  };

  const handleSave = async () => {
    if (!draft) return;
    await saveVisualPlaylist(draft);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Sidebar list of Visual Playlists */}
      <div className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Grades de TV (Visuais)
          </h2>
          <button
            type="button"
            onClick={() => void handleCreatePlaylist()}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition"
          >
            <Plus className="h-3.5 w-3.5" /> Nova Grade
          </button>
        </div>

        <div className="space-y-2">
          {playlists.map((pl) => {
            const totalDuration = pl.items.reduce((acc, i) => acc + i.durationSeconds, 0);
            return (
              <div
                key={pl.id}
                onClick={() => {
                  setSelectedId(pl.id);
                  setDraft(JSON.parse(JSON.stringify(pl)));
                }}
                className={`cursor-pointer rounded-xl border p-3.5 transition ${
                  pl.id === selectedId
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-medium text-white text-sm">{pl.name}</p>
                  {playlists.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void deleteVisualPlaylist(pl.id);
                      }}
                      className="rounded p-1 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  {pl.items.length} slides • Ciclo de {totalDuration}s
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Editor */}
      <div className="lg:col-span-8">
        {draft ? (
          <div className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="flex-1 min-w-[220px]">
                <label className="block text-[11px] uppercase tracking-wider text-zinc-400">
                  Nome da Playlist Visual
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
                {savedToast ? 'Salvo e Sincronizado!' : 'Salvar Alterações'}
              </button>
            </div>

            {/* Settings */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Efeito de Transição
                </label>
                <select
                  value={draft.transition}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      transition: e.target.value as VisualPlaylist['transition']
                    })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                >
                  <option value="fade">Fade Suave (Recomendado)</option>
                  <option value="slide">Deslizar Lateral</option>
                  <option value="none">Corte Direto</option>
                </select>
              </div>

              <div className="flex items-end">
                <label className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-zinc-200">
                  <input
                    type="checkbox"
                    checked={draft.showClockOverlay}
                    onChange={(e) =>
                      setDraft({ ...draft, showClockOverlay: e.target.checked })
                    }
                    className="rounded accent-indigo-500"
                  />
                  <Clock className="h-4 w-4 text-indigo-400" />
                  Exibir Relógio Digital no canto da TV
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Barra Inferior de Avisos / Ofertas Rápidas (opcional — deixe em branco para ocultar)
              </label>
              <input
                type="text"
                value={draft.tickerText}
                onChange={(e) => setDraft({ ...draft, tickerText: e.target.value })}
                placeholder="Ex.: Confira nossas promoções do dia • Wi-Fi Grátis para clientes..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {/* Ordered Slides */}
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Sequência de Exibição ({draft.items.length} itens)
              </h3>

              {draft.items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
                  Nenhum slide adicionado ainda. Clique nas imagens ou vídeos abaixo para incluir na programação.
                </div>
              ) : (
                <div className="space-y-2">
                  {draft.items.map((item, idx) => {
                    const media = state?.media.find((m) => m.id === item.mediaId);
                    if (!media) return null;
                    return (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/90 px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-zinc-300">
                            {idx + 1}
                          </span>
                          {media.type === 'video' ? (
                            <Film className="h-4 w-4 shrink-0 text-purple-400" />
                          ) : (
                            <ImageIcon className="h-4 w-4 shrink-0 text-sky-400" />
                          )}
                          <span className="truncate text-sm text-zinc-100">{media.title}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="text-xs text-zinc-400">Tempo:</label>
                          <input
                            type="number"
                            min={2}
                            max={3600}
                            value={item.durationSeconds}
                            onChange={(e) =>
                              updateItemDuration(item.id, Number(e.target.value))
                            }
                            className="w-16 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-center text-xs text-white"
                          />
                          <span className="text-xs text-zinc-500">seg</span>

                          <button
                            type="button"
                            onClick={() => moveItem(idx, -1)}
                            disabled={idx === 0}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(idx, 1)}
                            disabled={idx === draft.items.length - 1}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="rounded p-1 text-zinc-500 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Available Media Picker */}
            <div className="border-t border-zinc-800 pt-4">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Adicionar Imagem ou Vídeo da Biblioteca
              </h3>
              <div className="flex flex-wrap gap-2">
                {visualMedia.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => addSlideToDraft(m.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-200 hover:border-indigo-500 hover:bg-indigo-500/10 transition"
                  >
                    <Plus className="h-3.5 w-3.5 text-indigo-400" />
                    {m.title} ({m.durationSeconds}s)
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
