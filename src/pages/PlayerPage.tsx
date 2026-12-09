import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Maximize,
  Megaphone,
  Music,
  Pause,
  Play,
  Radio,
  Settings,
  SkipForward,
  Volume2,
  WifiOff
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { MediaItem } from '../types';
import { preloadMediaItems } from '../lib/mediaCache';

const SAVED_SCREEN_CODE_KEY = 'indoorcast_paired_code';

export const PlayerPage: React.FC = () => {
  const { code } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const { state, loading, isOnline, pingScreenHeartbeat } = useStore();

  const [inputCode, setInputCode] = useState(
    (code || localStorage.getItem(SAVED_SCREEN_CODE_KEY) || 'LOJA01').toUpperCase()
  );

  const activeCode = (code || '').toUpperCase();

  // Locate paired ScreenDevice
  const screen = useMemo(() => {
    if (!state || !activeCode) return null;
    return (
      state.screens.find((s) => s.pairingCode.toUpperCase() === activeCode) ?? null
    );
  }, [state, activeCode]);

  const visualPlaylist = useMemo(() => {
    if (!state || !screen?.visualPlaylistId || screen.mode === 'radio_only') return null;
    return state.visualPlaylists.find((p) => p.id === screen.visualPlaylistId) ?? null;
  }, [state, screen]);

  const radioPlaylist = useMemo(() => {
    if (!state || !screen?.radioPlaylistId || screen.mode === 'visual_only') return null;
    return state.radioPlaylists.find((p) => p.id === screen.radioPlaylistId) ?? null;
  }, [state, screen]);

  // Save code locally so reopening installed PWA goes straight to this screen
  useEffect(() => {
    if (screen) {
      localStorage.setItem(SAVED_SCREEN_CODE_KEY, screen.pairingCode);
      void pingScreenHeartbeat(screen.pairingCode);
    }
  }, [screen?.id]);

  // Keep screen awake 24/7 via Screen Wake Lock API
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Ignore if unsupported by browser
      }
    };
    void requestWakeLock();
    const onVis = () => {
      if (document.visibilityState === 'visible') void requestWakeLock();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      void wakeLock?.release();
    };
  }, []);

  // Preload & cache all visual + radio media offline
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [cacheProgress, setCacheProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0
  });

  const requiredMedia = useMemo(() => {
    if (!state) return [];
    const ids = new Set<string>();
    visualPlaylist?.items.forEach((i) => ids.add(i.mediaId));
    radioPlaylist?.musicIds.forEach((id) => ids.add(id));
    radioPlaylist?.adIds.forEach((id) => ids.add(id));
    return state.media.filter((m) => ids.has(m.id));
  }, [state, visualPlaylist, radioPlaylist]);

  useEffect(() => {
    let active = true;
    if (requiredMedia.length === 0) {
      setCacheProgress({ done: 0, total: 0 });
      return;
    }
    void preloadMediaItems(requiredMedia, (done, total) => {
      if (active) setCacheProgress({ done, total });
    }).then((map) => {
      if (active) setResolvedUrls((prev) => ({ ...prev, ...map }));
    });
    return () => {
      active = false;
    };
  }, [requiredMedia]);

  // Digital Clock state
  const [nowTime, setNowTime] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNowTime(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  // Auto-hide HUD controls after 3.5s
  const [hudVisible, setHudVisible] = useState(true);
  const hudTimerRef = useRef<number | null>(null);
  const revealHud = useCallback(() => {
    setHudVisible(true);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setHudVisible(false), 3500);
  }, []);

  useEffect(() => {
    revealHud();
    return () => {
      if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    };
  }, [revealHud]);

  const getPlayableUrl = useCallback(
    (m: MediaItem): string => {
      if (resolvedUrls[m.id]) return resolvedUrls[m.id];
      if (m.url.startsWith('idb://')) return '';
      return m.url;
    },
    [resolvedUrls]
  );

  // ================= VISUAL SLIDESHOW ENGINE =================
  const [slideIdx, setSlideIdx] = useState(0);

  const playableVisualItems = useMemo(() => {
    if (!visualPlaylist || !state) return [];
    return visualPlaylist.items.filter((it) => {
      const m = state.media.find((x) => x.id === it.mediaId);
      return Boolean(m && getPlayableUrl(m));
    });
  }, [visualPlaylist, state, getPlayableUrl]);

  const currentSlideItem =
    playableVisualItems.length > 0
      ? playableVisualItems[slideIdx % playableVisualItems.length]
      : null;

  const currentVisualMedia: MediaItem | null = useMemo(() => {
    if (!currentSlideItem || !state) return null;
    return state.media.find((m) => m.id === currentSlideItem.mediaId) ?? null;
  }, [currentSlideItem, state]);

  const advanceSlide = useCallback(() => {
    if (playableVisualItems.length === 0) return;
    setSlideIdx((prev) => (prev + 1) % playableVisualItems.length);
  }, [playableVisualItems.length]);

  useEffect(() => {
    if (!currentSlideItem || !currentVisualMedia) return;
    // For images, advance after durationSeconds; for videos, use durationSeconds + 3s as safety fallback
    const timeoutMs =
      currentVisualMedia.type === 'video'
        ? Math.max(currentSlideItem.durationSeconds + 3, 15) * 1000
        : currentSlideItem.durationSeconds * 1000;

    const timer = window.setTimeout(advanceSlide, timeoutMs);
    return () => window.clearTimeout(timer);
  }, [currentSlideItem, currentVisualMedia, advanceSlide, slideIdx]);

  const isVideoWithSoundPlaying =
    currentVisualMedia?.type === 'video' && currentVisualMedia.videoMuted === false;

  // ================= RADIO & AUTOMATIC VINHETA ENGINE =================
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentAudioTrack, setCurrentAudioTrack] = useState<MediaItem | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [audioProgress, setAudioProgress] = useState({ current: 0, duration: 0 });

  const musicCursorRef = useRef(0);
  const adCursorRef = useRef(0);
  const tracksSinceAdRef = useRef(0);
  const lastAdTimeRef = useRef<number>(Date.now());
  const [tracksSinceAdDisplay, setTracksSinceAdDisplay] = useState(0);

  const musicPool = useMemo(() => {
    if (!radioPlaylist || !state) return [];
    const tracks = radioPlaylist.musicIds
      .map((id) => state.media.find((m) => m.id === id))
      .filter((m): m is MediaItem => Boolean(m && getPlayableUrl(m)));
    if (radioPlaylist.shuffleMusic) {
      return [...tracks].sort((a, b) => a.id.localeCompare(b.id));
    }
    return tracks;
  }, [radioPlaylist, state, getPlayableUrl]);

  const adPool = useMemo(() => {
    if (!radioPlaylist || !state) return [];
    return radioPlaylist.adIds
      .map((id) => state.media.find((m) => m.id === id))
      .filter((m): m is MediaItem => Boolean(m && getPlayableUrl(m)));
  }, [radioPlaylist, state, getPlayableUrl]);

  const pickAndPlayAudio = useCallback(
    async (forceAd = false) => {
      if (!radioPlaylist || !audioRef.current) return;

      let chosen: MediaItem | null = null;
      let isAd = false;

      const canPlayAd = adPool.length > 0 && currentAudioTrack?.type !== 'ad';

      if (forceAd && adPool.length > 0) {
        isAd = true;
      } else if (canPlayAd) {
        if (radioPlaylist.adInsertionMode === 'every_x_tracks') {
          if (tracksSinceAdRef.current >= radioPlaylist.adFrequencyValue) {
            isAd = true;
          }
        } else {
          const elapsedMs = Date.now() - lastAdTimeRef.current;
          if (elapsedMs >= radioPlaylist.adFrequencyValue * 60 * 1000) {
            isAd = true;
          }
        }
      }

      if (isAd && adPool.length > 0) {
        chosen = adPool[adCursorRef.current % adPool.length];
        adCursorRef.current = (adCursorRef.current + 1) % adPool.length;
        tracksSinceAdRef.current = 0;
        setTracksSinceAdDisplay(0);
        lastAdTimeRef.current = Date.now();
      } else if (musicPool.length > 0) {
        if (radioPlaylist.shuffleMusic && musicPool.length > 1) {
          const nextIdx =
            (musicCursorRef.current + 1 + Math.floor(Math.random() * (musicPool.length - 1))) %
            musicPool.length;
          musicCursorRef.current = nextIdx;
        } else {
          musicCursorRef.current = musicCursorRef.current % musicPool.length;
        }
        chosen = musicPool[musicCursorRef.current];
        if (!radioPlaylist.shuffleMusic) {
          musicCursorRef.current = (musicCursorRef.current + 1) % musicPool.length;
        }
        tracksSinceAdRef.current += 1;
        setTracksSinceAdDisplay(tracksSinceAdRef.current);
      } else if (adPool.length > 0) {
        chosen = adPool[adCursorRef.current % adPool.length];
        adCursorRef.current = (adCursorRef.current + 1) % adPool.length;
      }

      if (!chosen) return;

      const src = getPlayableUrl(chosen);
      if (!src) return;
      setCurrentAudioTrack(chosen);

      const el = audioRef.current;
      el.src = src;

      const baseVol =
        chosen.type === 'ad' ? radioPlaylist.adVolume : radioPlaylist.musicVolume;
      const finalVol =
        isVideoWithSoundPlaying && radioPlaylist.duckOnVideoAudio
          ? baseVol * 0.15
          : baseVol;
      el.volume = Math.max(0, Math.min(1, finalVol));

      try {
        await el.play();
        setIsAudioPlaying(true);
        setAutoplayBlocked(false);
      } catch (err) {
        setIsAudioPlaying(false);
        const errName =
          err instanceof DOMException ? err.name : (err as { name?: string })?.name;
        if (errName === 'NotAllowedError') {
          setAutoplayBlocked(true);
        } else {
          setAutoplayBlocked(false);
        }
      }
    },
    [
      radioPlaylist,
      adPool,
      musicPool,
      getPlayableUrl,
      currentAudioTrack?.type,
      isVideoWithSoundPlaying
    ]
  );

  // Dynamically apply Auto-Ducking or Volume changes in real time
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !radioPlaylist || !currentAudioTrack) return;
    const baseVol =
      currentAudioTrack.type === 'ad'
        ? radioPlaylist.adVolume
        : radioPlaylist.musicVolume;
    const finalVol =
      isVideoWithSoundPlaying && radioPlaylist.duckOnVideoAudio
        ? baseVol * 0.15
        : baseVol;
    el.volume = Math.max(0, Math.min(1, finalVol));
  }, [
    isVideoWithSoundPlaying,
    radioPlaylist?.musicVolume,
    radioPlaylist?.adVolume,
    radioPlaylist?.duckOnVideoAudio,
    currentAudioTrack
  ]);

  // Boot initial radio track once media URLs are ready
  useEffect(() => {
    if (!radioPlaylist || currentAudioTrack) return;
    if (musicPool.length === 0 && adPool.length === 0) return;
    void pickAndPlayAudio(false);
  }, [radioPlaylist, musicPool, adPool, currentAudioTrack, pickAndPlayAudio]);

  const unlockAudioAndFullscreen = async () => {
    // Always close the prompt overlay immediately when tapped
    setAutoplayBlocked(false);

    // 1. Start audio FIRST right inside the user tap gesture (required on iOS Safari & Android Chrome)
    if (audioRef.current && currentAudioTrack) {
      try {
        await audioRef.current.play();
        setIsAudioPlaying(true);
      } catch {
        void pickAndPlayAudio(false);
      }
    } else {
      void pickAndPlayAudio(false);
    }

    // 2. Request fullscreen AFTER starting audio so fullscreen doesn't consume the mobile gesture token
    try {
      if (!document.fullscreenElement && screen?.mode !== 'radio_only') {
        await document.documentElement.requestFullscreen?.();
      }
    } catch {
      // Ignore fullscreen restriction on mobile browsers like iOS Safari
    }
  };

  const togglePlayPauseAudio = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      await unlockAudioAndFullscreen();
    } else {
      el.pause();
      setIsAudioPlaying(false);
    }
  };

  // ================= PAIRING SCREEN IF NO VALID CODE =================
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-zinc-400">
        Iniciando Player IndoorCast...
      </div>
    );
  }

  if (!activeCode || !screen) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-4 text-center">
        <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900/80 p-8 shadow-2xl space-y-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <Radio className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Conectar Player Indoor</h1>
            <p className="mt-1 text-xs text-zinc-400">
              Digite o código da Tela / Rádio gerado no Painel Admin (ex.:{' '}
              <strong className="text-indigo-300">LOJA01</strong> ou{' '}
              <strong className="text-emerald-300">RADIO1</strong>)
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (inputCode.trim()) {
                navigate(`/player/${inputCode.trim().toUpperCase()}`);
              }
            }}
            className="space-y-4"
          >
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              placeholder="CÓDIGO (EX: LOJA01)"
              className="w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3.5 text-center font-mono text-xl font-bold tracking-widest text-white uppercase focus:border-indigo-500 focus:outline-none"
            />
            {activeCode && !screen && (
              <p className="text-xs text-amber-400">
                Código "{activeCode}" não encontrado. Verifique no Painel Admin.
              </p>
            )}
            <button
              type="submit"
              className="w-full rounded-2xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg hover:bg-indigo-500 transition"
            >
              Iniciar Exibição
            </button>
          </form>

          {state && state.screens.length > 0 && (
            <div className="border-t border-zinc-800 pt-4">
              <p className="mb-2 text-[11px] uppercase tracking-wider text-zinc-500">
                Pontos disponíveis:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {state.screens.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigate(`/player/${s.pairingCode}`)}
                    className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-mono text-indigo-300 hover:border-indigo-500"
                  >
                    {s.pairingCode} ({s.name})
                  </button>
                ))}
              </div>
            </div>
          )}

          <Link to="/admin" className="block text-xs text-zinc-500 hover:text-zinc-300">
            Ir para o Painel Admin →
          </Link>
        </div>
      </div>
    );
  }

  const transitionClass =
    visualPlaylist?.transition === 'slide'
      ? 'animate-slide-in'
      : visualPlaylist?.transition === 'fade'
      ? 'animate-fade-in'
      : '';

  const currentVisualSrc = currentVisualMedia ? getPlayableUrl(currentVisualMedia) : '';

  return (
    <div
      onMouseMove={revealHud}
      onClick={revealHud}
      className="relative h-screen w-screen overflow-hidden bg-black select-none"
    >
      {/* Hidden Audio Element for Radio + Vinhetas */}
      <audio
        ref={audioRef}
        onEnded={() => void pickAndPlayAudio(false)}
        onError={() => {
          // Resilient skip if an external audio stream fails
          window.setTimeout(() => void pickAndPlayAudio(false), 1500);
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setAudioProgress({
            current: el.currentTime || 0,
            duration: Number.isFinite(el.duration) ? el.duration : 0
          });
        }}
      />

      {/* MODE 1: RADIO ONLY STUDIO INTERFACE */}
      {screen.mode === 'radio_only' ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-950 via-zinc-900 to-emerald-950/40 p-6">
          <div className="w-full max-w-xl rounded-3xl border border-zinc-800 bg-zinc-900/85 p-8 shadow-2xl backdrop-blur space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <Radio className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-white">{screen.name}</h1>
                  <p className="text-xs text-zinc-400">
                    {radioPlaylist?.name ?? 'Sem programação de rádio vinculada'}
                  </p>
                </div>
              </div>
              <span className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-1 font-mono text-xs text-emerald-300">
                {screen.pairingCode}
              </span>
            </div>

            {/* Now Playing Card */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-3">
              <div className="flex items-center justify-between">
                {currentAudioTrack?.type === 'ad' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300 animate-pulse">
                    <Megaphone className="h-3.5 w-3.5" /> VINHETA / ANÚNCIO NO AR
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                    <Music className="h-3.5 w-3.5" /> MÚSICA AMBIENTE NO AR
                  </span>
                )}

                {radioPlaylist && adPool.length > 0 && currentAudioTrack?.type !== 'ad' && (
                  <span className="text-[11px] text-zinc-400">
                    {radioPlaylist.adInsertionMode === 'every_x_tracks'
                      ? `Vinheta: ${tracksSinceAdDisplay}/${radioPlaylist.adFrequencyValue} músicas`
                      : `Vinheta a cada ${radioPlaylist.adFrequencyValue} min`}
                  </span>
                )}
              </div>

              <p className="text-xl font-bold text-white truncate">
                {currentAudioTrack?.title ?? 'Aguardando início da rádio...'}
              </p>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className={`h-full transition-all ${
                      currentAudioTrack?.type === 'ad' ? 'bg-amber-400' : 'bg-emerald-500'
                    }`}
                    style={{
                      width:
                        audioProgress.duration > 0
                          ? `${Math.min(
                              100,
                              (audioProgress.current / audioProgress.duration) * 100
                            )}%`
                          : '0%'
                    }}
                  />
                </div>
                <div className="flex justify-between font-mono text-[11px] text-zinc-500">
                  <span>{Math.floor(audioProgress.current)}s</span>
                  <span>{Math.floor(audioProgress.duration)}s</span>
                </div>
              </div>
            </div>

            {/* Studio Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void togglePlayPauseAudio()}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 transition"
                >
                  {isAudioPlaying ? (
                    <>
                      <Pause className="h-4 w-4" /> Pausar
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" /> Tocar Rádio
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void pickAndPlayAudio(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 transition"
                >
                  <SkipForward className="h-4 w-4" /> Próxima
                </button>
              </div>

              {adPool.length > 0 && (
                <button
                  type="button"
                  onClick={() => void pickAndPlayAudio(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition"
                >
                  <Megaphone className="h-4 w-4" /> Disparar Vinheta Agora
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* MODE 2: VISUAL TV SLIDESHOW (+ OPTIONAL BACKGROUND RADIO) */
        <div className="relative h-full w-full flex items-center justify-center bg-black">
          {currentVisualMedia && currentVisualSrc ? (
            currentVisualMedia.type === 'video' ? (
              <video
                key={`${currentSlideItem?.id}-${slideIdx}`}
                src={currentVisualSrc}
                autoPlay
                playsInline
                muted={currentVisualMedia.videoMuted ?? true}
                onEnded={advanceSlide}
                onError={advanceSlide}
                className={`h-full w-full object-contain ${transitionClass}`}
              />
            ) : (
              <img
                key={`${currentSlideItem?.id}-${slideIdx}`}
                src={currentVisualSrc}
                alt={currentVisualMedia.title}
                onError={advanceSlide}
                className={`h-full w-full object-cover ${transitionClass}`}
              />
            )
          ) : (
            <div className="text-center text-zinc-500 space-y-2">
              <p className="text-lg font-semibold text-zinc-300">{screen.name}</p>
              <p className="text-xs">
                Nenhum slide configurado na Playlist Visual deste ponto ({screen.pairingCode}).
              </p>
            </div>
          )}

          {/* Top-Right Digital Clock Overlay */}
          {visualPlaylist?.showClockOverlay && (
            <div className="pointer-events-none absolute right-6 top-6 rounded-2xl border border-white/15 bg-black/55 px-5 py-2.5 text-right backdrop-blur-md shadow-xl">
              <div className="font-mono text-3xl font-extrabold tracking-tight text-white">
                {nowTime.toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-300">
                {nowTime.toLocaleDateString('pt-BR', {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short'
                })}
              </div>
            </div>
          )}

          {/* Subtle Commercial Ad Indicator when a Radio Vinheta plays on TV */}
          {screen.mode === 'both' && isAudioPlaying && currentAudioTrack?.type === 'ad' && (
            <div className="pointer-events-none absolute left-6 top-6 flex items-center gap-2 rounded-full border border-amber-400/40 bg-black/70 px-4 py-2 text-xs font-bold text-amber-300 backdrop-blur-md shadow-lg">
              <Megaphone className="h-4 w-4 animate-bounce" />
              <span>{currentAudioTrack.title}</span>
            </div>
          )}

          {/* Bottom News / Promotions Ticker */}
          {visualPlaylist?.tickerText && visualPlaylist.tickerText.trim().length > 0 && (
            <div className="pointer-events-none absolute bottom-0 inset-x-0 overflow-hidden border-t border-white/15 bg-zinc-950/90 py-3 backdrop-blur-md">
              <div className="animate-marquee text-lg font-semibold tracking-wide text-amber-300">
                {visualPlaylist.tickerText} &nbsp; • &nbsp; {visualPlaylist.tickerText}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Autoplay Sound Unlock Prompt (if browser blocked initial unmuted audio) */}
      {autoplayBlocked && radioPlaylist && (musicPool.length > 0 || adPool.length > 0) && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-sm">
          <button
            type="button"
            onClick={() => void unlockAudioAndFullscreen()}
            className="flex flex-col items-center gap-3 rounded-3xl border border-indigo-400/40 bg-indigo-600 px-10 py-7 text-white shadow-2xl hover:bg-indigo-500 transition transform hover:scale-105"
          >
            <Volume2 className="h-12 w-12 animate-pulse" />
            <span className="text-xl font-extrabold">
              Iniciar Som da Rádio & Tela Cheia
            </span>
            <span className="text-xs text-indigo-100">
              Clique ou pressione OK no controle remoto da TV uma vez
            </span>
          </button>
        </div>
      )}

      {/* Auto-Hiding Operator HUD Bar */}
      <div
        className={`absolute top-4 left-4 right-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-zinc-950/85 px-4 py-2.5 backdrop-blur-md transition-opacity duration-300 ${
          hudVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-lg bg-indigo-600/30 border border-indigo-500/40 px-2.5 py-1 font-mono text-xs font-bold text-indigo-200">
            {screen.pairingCode}
          </span>
          <span className="text-xs font-semibold text-white">{screen.name}</span>

          {/* Offline Cache Status */}
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-300 border border-zinc-800">
            {!isOnline ? (
              <>
                <WifiOff className="h-3 w-3 text-amber-400" /> Rodando em Cache Offline
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3 w-3 text-emerald-400" /> Cache Offline:{' '}
                {cacheProgress.done}/{cacheProgress.total}
              </>
            )}
          </span>
        </div>

        {/* Mini Radio Controls inside HUD */}
        <div className="flex flex-wrap items-center gap-2">
          {radioPlaylist && screen.mode !== 'visual_only' && (
            <div className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-1 text-xs">
              <Radio className="h-3.5 w-3.5 text-emerald-400" />
              <span className="max-w-[180px] truncate text-zinc-200">
                {currentAudioTrack?.title ?? 'Rádio pronta'}
              </span>
              <button
                type="button"
                onClick={() => void togglePlayPauseAudio()}
                className="ml-1 rounded p-1 hover:bg-zinc-800 text-white"
                title={isAudioPlaying ? 'Pausar Rádio' : 'Tocar Rádio'}
              >
                {isAudioPlaying ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void pickAndPlayAudio(false)}
                className="rounded p-1 hover:bg-zinc-800 text-zinc-300"
                title="Pular música"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
              {adPool.length > 0 && (
                <button
                  type="button"
                  onClick={() => void pickAndPlayAudio(true)}
                  className="rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/30"
                  title="Tocar vinheta comercial agora"
                >
                  Vinheta
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) {
                void document.exitFullscreen();
              } else {
                void document.documentElement.requestFullscreen();
              }
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800"
          >
            <Maximize className="h-3.5 w-3.5" /> Tela Cheia
          </button>

          <Link
            to="/player"
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            Trocar Código
          </Link>

          <Link
            to="/admin"
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Settings className="h-3.5 w-3.5" /> Admin
          </Link>
        </div>
      </div>
    </div>
  );
};
