import React, { useState } from 'react';
import {
  Cloud,
  FolderKanban,
  Home,
  LayoutGrid,
  MonitorPlay,
  Radio,
  Wifi,
  WifiOff
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { ScreensTab } from '../components/admin/ScreensTab';
import { MediaTab } from '../components/admin/MediaTab';
import { VisualPlaylistsTab } from '../components/admin/VisualPlaylistsTab';
import { RadioPlaylistsTab } from '../components/admin/RadioPlaylistsTab';
import { CloudSetupTab } from '../components/admin/CloudSetupTab';

type AdminTab = 'screens' | 'media' | 'visual' | 'radio' | 'cloud';

export const AdminPage: React.FC = () => {
  const { loading, isOnline, isCloudConnected } = useStore();
  const [tab, setTab] = useState<AdminTab>('screens');

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-300">
        Carregando painel IndoorCast...
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'screens', label: 'Telas & Pontos', icon: <LayoutGrid className="h-4 w-4" /> },
    { id: 'visual', label: 'Playlists TV (Visual)', icon: <MonitorPlay className="h-4 w-4" /> },
    { id: 'radio', label: 'Rádio & Vinhetas', icon: <Radio className="h-4 w-4" /> },
    { id: 'media', label: 'Biblioteca de Mídias', icon: <FolderKanban className="h-4 w-4" /> },
    { id: 'cloud', label: 'Nuvem & Deploy Grátis', icon: <Cloud className="h-4 w-4" /> }
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow hover:bg-indigo-500 transition"
              title="Voltar ao Início"
            >
              <Home className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">
                IndoorCast <span className="text-indigo-400">Admin</span>
              </h1>
              <p className="text-[11px] text-zinc-400">
                Gestão Central de Mídia Indoor & Rádio Corporativa
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                isOnline
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
              }`}
            >
              {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {isOnline ? 'Online' : 'Modo Offline'}
            </span>

            <button
              type="button"
              onClick={() => setTab('cloud')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                isCloudConnected
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                  : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white'
              }`}
            >
              <Cloud className="h-3.5 w-3.5" />
              {isCloudConnected ? 'Supabase Conectado' : 'Sincronização Local'}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-6xl px-4">
          <nav className="flex gap-1 overflow-x-auto pb-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        {tab === 'screens' && <ScreensTab />}
        {tab === 'visual' && <VisualPlaylistsTab />}
        {tab === 'radio' && <RadioPlaylistsTab />}
        {tab === 'media' && <MediaTab />}
        {tab === 'cloud' && <CloudSetupTab />}
      </main>
    </div>
  );
};
