import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Monitor,
  Plus,
  Radio,
  Trash2,
  Tv
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { ScreenDevice, ScreenMode } from '../../types';

function generatePairingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export const ScreensTab: React.FC = () => {
  const { state, saveScreen, deleteScreen } = useStore();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const screens = state?.screens ?? [];
  const visualPlaylists = state?.visualPlaylists ?? [];
  const radioPlaylists = state?.radioPlaylists ?? [];

  const handleCreateScreen = async () => {
    const newScreen: ScreenDevice = {
      id: `scr-${Date.now()}`,
      name: `Novo Ponto ${screens.length + 1}`,
      pairingCode: generatePairingCode(),
      mode: 'both',
      visualPlaylistId: visualPlaylists[0]?.id ?? null,
      radioPlaylistId: radioPlaylists[0]?.id ?? null,
      orientation: 'landscape',
      lastSeenAt: null
    };
    await saveScreen(newScreen);
  };

  const copyPlayerLink = (screen: ScreenDevice) => {
    const url = `${window.location.origin}/player/${screen.pairingCode}`;
    void navigator.clipboard.writeText(url);
    setCopiedId(screen.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Telas & Pontos de Rádio</h2>
          <p className="text-xs text-zinc-400">
            Cada TV, TV Box ou computador de som recebe um código único. Alterações aqui atualizam os players automaticamente.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCreateScreen()}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-500 transition"
        >
          <Plus className="h-4 w-4" /> Novo Ponto / TV
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {screens.map((scr) => {
          const isCopied = copiedId === scr.id;
          return (
            <div
              key={scr.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 flex-1">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/25">
                    {scr.mode === 'radio_only' ? (
                      <Radio className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <Tv className="h-5 w-5" />
                    )}
                  </div>
                  <div className="flex-1">
                    <input
                      type="text"
                      value={scr.name}
                      onChange={(e) =>
                        void saveScreen({ ...scr, name: e.target.value })
                      }
                      className="w-full bg-transparent text-base font-semibold text-white focus:outline-none border-b border-transparent focus:border-indigo-500"
                    />
                    <div className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
                      <span>Código do Player:</span>
                      <span className="rounded-md bg-zinc-950 border border-zinc-800 px-2 py-0.5 font-mono font-bold tracking-wider text-indigo-300">
                        {scr.pairingCode}
                      </span>
                    </div>
                  </div>
                </div>

                {screens.length > 1 && (
                  <button
                    type="button"
                    onClick={() => void deleteScreen(scr.id)}
                    title="Excluir ponto"
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Modo de Operação
                  </label>
                  <select
                    value={scr.mode}
                    onChange={(e) =>
                      void saveScreen({ ...scr, mode: e.target.value as ScreenMode })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                  >
                    <option value="both">TV Visual + Rádio Ambiente</option>
                    <option value="visual_only">Somente TV Visual (Sem Rádio)</option>
                    <option value="radio_only">Somente Rádio Ambiente (Caixa de Som)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Orientação da Tela
                  </label>
                  <select
                    value={scr.orientation}
                    onChange={(e) =>
                      void saveScreen({
                        ...scr,
                        orientation: e.target.value as ScreenDevice['orientation']
                      })
                    }
                    disabled={scr.mode === 'radio_only'}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white disabled:opacity-40"
                  >
                    <option value="landscape">Horizontal (TV Padrão 16:9)</option>
                    <option value="portrait">Vertical (Totem 9:16)</option>
                  </select>
                </div>

                {scr.mode !== 'radio_only' && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                      Programação Visual (TV)
                    </label>
                    <select
                      value={scr.visualPlaylistId ?? ''}
                      onChange={(e) =>
                        void saveScreen({
                          ...scr,
                          visualPlaylistId: e.target.value || null
                        })
                      }
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="">-- Nenhuma --</option>
                      {visualPlaylists.map((vp) => (
                        <option key={vp.id} value={vp.id}>
                          {vp.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {scr.mode !== 'visual_only' && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                      Programação de Rádio & Vinhetas
                    </label>
                    <select
                      value={scr.radioPlaylistId ?? ''}
                      onChange={(e) =>
                        void saveScreen({
                          ...scr,
                          radioPlaylistId: e.target.value || null
                        })
                      }
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="">-- Nenhuma --</option>
                      {radioPlaylists.map((rp) => (
                        <option key={rp.id} value={rp.id}>
                          {rp.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-3">
                <span className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <Monitor className="h-3.5 w-3.5" />
                  {scr.lastSeenAt
                    ? `Última sincronização: ${new Date(scr.lastSeenAt).toLocaleTimeString('pt-BR')}`
                    : 'Aguardando conexão do player'}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyPlayerLink(scr)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 transition"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" /> Link Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copiar Link
                      </>
                    )}
                  </button>

                  <Link
                    to={`/player/${scr.pairingCode}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Abrir Player
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
