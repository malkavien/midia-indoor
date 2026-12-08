import React from 'react';
import {
  DownloadCloud,
  Megaphone,
  MonitorPlay,
  Radio,
  Settings,
  Tv,
  WifiOff
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export const HomePage: React.FC = () => {
  const { state } = useStore();
  const defaultCode = state?.screens[0]?.pairingCode ?? 'LOJA01';

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-between">
      <div className="mx-auto max-w-5xl px-4 py-14 sm:py-20 space-y-12">
        {/* Hero */}
        <div className="text-center space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold text-indigo-300">
            <Radio className="h-3.5 w-3.5 text-emerald-400" />
            PWA Mídia Indoor + Rádio Corporativa Offline-First
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
            Indoor<span className="text-indigo-400">Cast</span>
          </h1>

          <p className="mx-auto max-w-2xl text-sm sm:text-base text-zinc-400 leading-relaxed">
            Transforme qualquer Smart TV, TV Box, tablet ou caixa de som em um ponto profissional de{' '}
            <strong className="text-zinc-200">Mídia Indoor e Rádio Ambiente</strong> com inserção
            automática de vinhetas comerciais e funcionamento contínuo mesmo sem internet.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/admin"
              className="inline-flex items-center gap-2.5 rounded-2xl bg-indigo-600 px-7 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 transition"
            >
              <Settings className="h-4 w-4" />
              Abrir Painel Admin
            </Link>

            <Link
              to={`/player/${defaultCode}`}
              className="inline-flex items-center gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-600/15 px-7 py-4 text-sm font-bold text-emerald-300 hover:bg-emerald-600/25 transition"
            >
              <Tv className="h-4 w-4" />
              Abrir Player Demo ({defaultCode})
            </Link>

            <Link
              to="/player"
              className="inline-flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 px-5 py-4 text-sm font-semibold text-zinc-300 hover:bg-zinc-800 transition"
            >
              Digitar Código de Tela
            </Link>
          </div>
        </div>

        {/* Feature Cards */}
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <MonitorPlay className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">Slideshow de TV & Vídeos</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Exiba ofertas, cardápios e vídeos com tempo individual por slide, relógio digital, transições suaves e barra inferior de avisos.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Megaphone className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">Rádio + Vinhetas Automáticas</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Intercale músicas MP3 com anúncios e vinhetas automaticamente a cada X músicas ou X minutos, com volume independente e auto-ducking.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <WifiOff className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">PWA 100% Offline-First</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Instale como aplicativo na TV ou PC. Todas as imagens, vídeos e áudios são baixados em cache local para nunca parar se o Wi-Fi cair.
            </p>
          </div>
        </div>
      </div>

      <footer className="border-t border-zinc-900 py-5 text-center text-xs text-zinc-500 flex items-center justify-center gap-2">
        <DownloadCloud className="h-3.5 w-3.5 text-indigo-400" />
        <span>Pronto para instalar como PWA e publicar grátis na Vercel + Supabase</span>
      </footer>
    </div>
  );
};
