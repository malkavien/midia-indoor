import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  AppDatabaseState,
  MediaItem,
  RadioPlaylist,
  ScreenDevice,
  VisualPlaylist
} from '../types';
import { createInitialDemoState } from '../lib/demoSeed';
import { idbDeleteBlob, idbGet, idbGetBlob, idbSaveBlob, idbSet } from '../lib/idb';
import {
  getSupabaseClient,
  getSupabaseConfig,
  uploadFileToSupabase
} from '../lib/supabase';

const IDB_STATE_KEY = 'indoorcast_app_state_v1';
const BROADCAST_CHANNEL = 'indoorcast_local_sync';

interface StoreContextValue {
  state: AppDatabaseState | null;
  loading: boolean;
  isCloudConnected: boolean;
  isOnline: boolean;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
  lastSyncError: string | null;
  refreshFromCloud: () => Promise<void>;
  uploadAndAddMedia: (
    file: File,
    meta: { title: string; type: MediaItem['type']; durationSeconds: number; videoMuted?: boolean }
  ) => Promise<MediaItem>;
  addExternalUrlMedia: (meta: {
    title: string;
    type: MediaItem['type'];
    url: string;
    durationSeconds: number;
    videoMuted?: boolean;
  }) => Promise<MediaItem>;
  deleteMedia: (id: string) => Promise<void>;
  saveVisualPlaylist: (playlist: VisualPlaylist) => Promise<void>;
  deleteVisualPlaylist: (id: string) => Promise<void>;
  saveRadioPlaylist: (playlist: RadioPlaylist) => Promise<void>;
  deleteRadioPlaylist: (id: string) => Promise<void>;
  saveScreen: (screen: ScreenDevice) => Promise<void>;
  deleteScreen: (id: string) => Promise<void>;
  pingScreenHeartbeat: (pairingCode: string) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppDatabaseState | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(Boolean(getSupabaseConfig()));
  const [syncStatus, setSyncStatus] = useState<StoreContextValue['syncStatus']>('idle');
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);

  // Track browser online/offline status
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => {
      setIsOnline(false);
      setSyncStatus('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Load state from IndexedDB first (Offline-First), then check Supabase Cloud if configured
  const loadState = async () => {
    setLoading(true);
    try {
      let localState: AppDatabaseState | undefined;
      try {
        localState = await idbGet<AppDatabaseState>(IDB_STATE_KEY);
        if (!localState) {
          localState = await createInitialDemoState();
          await idbSet(IDB_STATE_KEY, localState);
        } else {
          await createInitialDemoState();
        }
      } catch {
        // Fallback for restricted mobile WebViews / Private Browsing where IndexedDB is blocked
        localState = {
          updatedAt: new Date().toISOString(),
          media: [],
          visualPlaylists: [],
          radioPlaylists: [],
          screens: []
        };
      }
      setState(localState);

      const supabase = getSupabaseClient();
      setIsCloudConnected(Boolean(supabase));

      if (supabase && navigator.onLine) {
        setSyncStatus('syncing');
        const { data, error } = await supabase
          .from('indoor_state')
          .select('payload, updated_at')
          .eq('id', 'default')
          .maybeSingle();

        if (error) {
          setLastSyncError(error.message);
          setSyncStatus('error');
        } else if (data?.payload) {
          const cloudState = data.payload as AppDatabaseState;
          setState(cloudState);
          try {
            await idbSet(IDB_STATE_KEY, cloudState);
          } catch {
            // Ignore IDB write error in restricted private mode
          }
          setLastSyncError(null);
          setSyncStatus('synced');
        } else if (localState.screens.length > 0) {
          // Initialize cloud row with current local state
          const { error: upsertErr } = await supabase.from('indoor_state').upsert({
            id: 'default',
            payload: localState,
            updated_at: new Date().toISOString()
          });
          if (upsertErr) {
            setLastSyncError(upsertErr.message);
            setSyncStatus('error');
          } else {
            setLastSyncError(null);
            setSyncStatus('synced');
          }
        }
      }
    } catch (err) {
      setLastSyncError(err instanceof Error ? err.message : 'Erro ao carregar dados');
      setSyncStatus('error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadState();

    // Cross-tab instant sync in the same browser
    if ('BroadcastChannel' in window) {
      const bc = new BroadcastChannel(BROADCAST_CHANNEL);
      bc.onmessage = (ev) => {
        if (ev.data?.type === 'STATE_UPDATED' && ev.data?.payload) {
          setState(ev.data.payload as AppDatabaseState);
        }
      };
      bcRef.current = bc;
    }

    return () => {
      bcRef.current?.close();
    };
  }, []);

  // Subscribe to Supabase Realtime changes so remote TVs/Players update automatically
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const channel = supabase
      .channel('indoor_state_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'indoor_state', filter: 'id=eq.default' },
        async (payload) => {
          const nextRow = payload.new as { payload?: AppDatabaseState } | undefined;
          if (nextRow?.payload) {
            setState(nextRow.payload);
            await idbSet(IDB_STATE_KEY, nextRow.payload);
            setSyncStatus('synced');
          }
        }
      )
      .subscribe();

    // Also poll every 30s as resilient fallback for Smart TVs behind strict firewalls
    const pollTimer = window.setInterval(async () => {
      if (!navigator.onLine) return;
      const { data } = await supabase
        .from('indoor_state')
        .select('payload')
        .eq('id', 'default')
        .maybeSingle();
      if (data?.payload) {
        const remote = data.payload as AppDatabaseState;
        setState((prev) => {
          if (!prev || remote.updatedAt > prev.updatedAt) {
            void idbSet(IDB_STATE_KEY, remote);
            return remote;
          }
          return prev;
        });
      }
    }, 30000);

    return () => {
      window.clearInterval(pollTimer);
      void supabase.removeChannel(channel);
    };
  }, [isCloudConnected]);

  // Auto-migrate any local IndexedDB media (`idb://media-...`) uploaded before Supabase was connected
  const migratingRef = useRef(false);
  useEffect(() => {
    if (!state || !isCloudConnected || !isOnline || migratingRef.current) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const pendingLocalItems = state.media.filter(
      (m) => m.url.startsWith('idb://') && !m.url.startsWith('idb://demo-')
    );
    if (pendingLocalItems.length === 0) return;

    let cancelled = false;
    const migrateLocalBlobs = async () => {
      migratingRef.current = true;
      try {
        const updatedUrlById: Record<string, string> = {};
        for (const item of pendingLocalItems) {
          if (cancelled) break;
          const blobId = item.url.slice('idb://'.length);
          const blob = await idbGetBlob(blobId).catch(() => undefined);
          if (!blob) continue; // Only the device that originally uploaded the file has this blob
          const rawExt = blob.type.split('/')[1]?.split(';')[0] || 'bin';
          const ext = rawExt === 'mpeg' ? 'mp3' : rawExt;
          const cloudUrl = await uploadFileToSupabase(blob, `${item.title}.${ext}`);
          updatedUrlById[item.id] = cloudUrl;
        }

        if (Object.keys(updatedUrlById).length > 0 && !cancelled) {
          await persistState((prev) => ({
            ...prev,
            media: prev.media.map((m) =>
              updatedUrlById[m.id] ? { ...m, url: updatedUrlById[m.id] } : m
            )
          }));
        }
      } catch (err) {
        console.warn('Falha ao migrar midia local para o Supabase:', err);
      } finally {
        migratingRef.current = false;
      }
    };

    void migrateLocalBlobs();
    return () => {
      cancelled = true;
    };
  }, [state?.media, isCloudConnected, isOnline]);

  const persistState = async (updater: (prev: AppDatabaseState) => AppDatabaseState) => {
    if (!state) return;
    const next: AppDatabaseState = {
      ...updater(state),
      updatedAt: new Date().toISOString()
    };

    setState(next);
    await idbSet(IDB_STATE_KEY, next).catch(() => {});
    bcRef.current?.postMessage({ type: 'STATE_UPDATED', payload: next });

    const supabase = getSupabaseClient();
    if (supabase && navigator.onLine) {
      setSyncStatus('syncing');
      const { error } = await supabase.from('indoor_state').upsert({
        id: 'default',
        payload: next,
        updated_at: next.updatedAt
      });
      if (error) {
        setLastSyncError(error.message);
        setSyncStatus('error');
      } else {
        setLastSyncError(null);
        setSyncStatus('synced');
      }
    }
  };

  const uploadAndAddMedia: StoreContextValue['uploadAndAddMedia'] = async (file, meta) => {
    const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let url = '';

    const supabase = getSupabaseClient();
    if (supabase && navigator.onLine) {
      url = await uploadFileToSupabase(file, file.name);
    } else {
      url = await idbSaveBlob(id, file);
    }

    const newItem: MediaItem = {
      id,
      title: meta.title || file.name.replace(/\.[^/.]+$/, ''),
      type: meta.type,
      url,
      durationSeconds: Math.max(1, Math.round(meta.durationSeconds || 10)),
      videoMuted: meta.videoMuted ?? true,
      fileSize: file.size,
      createdAt: new Date().toISOString()
    };

    await persistState((prev) => ({
      ...prev,
      media: [newItem, ...prev.media]
    }));

    return newItem;
  };

  const addExternalUrlMedia: StoreContextValue['addExternalUrlMedia'] = async (meta) => {
    const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newItem: MediaItem = {
      id,
      title: meta.title,
      type: meta.type,
      url: meta.url.trim(),
      durationSeconds: Math.max(1, Math.round(meta.durationSeconds || 10)),
      videoMuted: meta.videoMuted ?? true,
      createdAt: new Date().toISOString()
    };

    await persistState((prev) => ({
      ...prev,
      media: [newItem, ...prev.media]
    }));

    return newItem;
  };

  const deleteMedia = async (id: string) => {
    const target = state?.media.find((m) => m.id === id);
    if (target?.url.startsWith('idb://')) {
      await idbDeleteBlob(target.url.slice('idb://'.length));
    }

    await persistState((prev) => ({
      ...prev,
      media: prev.media.filter((m) => m.id !== id),
      visualPlaylists: prev.visualPlaylists.map((vp) => ({
        ...vp,
        items: vp.items.filter((item) => item.mediaId !== id)
      })),
      radioPlaylists: prev.radioPlaylists.map((rp) => ({
        ...rp,
        musicIds: rp.musicIds.filter((mId) => mId !== id),
        adIds: rp.adIds.filter((aId) => aId !== id)
      }))
    }));
  };

  const saveVisualPlaylist = async (playlist: VisualPlaylist) => {
    await persistState((prev) => {
      const exists = prev.visualPlaylists.some((p) => p.id === playlist.id);
      return {
        ...prev,
        visualPlaylists: exists
          ? prev.visualPlaylists.map((p) => (p.id === playlist.id ? playlist : p))
          : [...prev.visualPlaylists, playlist]
      };
    });
  };

  const deleteVisualPlaylist = async (id: string) => {
    await persistState((prev) => ({
      ...prev,
      visualPlaylists: prev.visualPlaylists.filter((p) => p.id !== id),
      screens: prev.screens.map((s) =>
        s.visualPlaylistId === id ? { ...s, visualPlaylistId: null } : s
      )
    }));
  };

  const saveRadioPlaylist = async (playlist: RadioPlaylist) => {
    await persistState((prev) => {
      const exists = prev.radioPlaylists.some((p) => p.id === playlist.id);
      return {
        ...prev,
        radioPlaylists: exists
          ? prev.radioPlaylists.map((p) => (p.id === playlist.id ? playlist : p))
          : [...prev.radioPlaylists, playlist]
      };
    });
  };

  const deleteRadioPlaylist = async (id: string) => {
    await persistState((prev) => ({
      ...prev,
      radioPlaylists: prev.radioPlaylists.filter((p) => p.id !== id),
      screens: prev.screens.map((s) =>
        s.radioPlaylistId === id ? { ...s, radioPlaylistId: null } : s
      )
    }));
  };

  const saveScreen = async (screen: ScreenDevice) => {
    await persistState((prev) => {
      const exists = prev.screens.some((s) => s.id === screen.id);
      return {
        ...prev,
        screens: exists
          ? prev.screens.map((s) => (s.id === screen.id ? screen : s))
          : [...prev.screens, screen]
      };
    });
  };

  const deleteScreen = async (id: string) => {
    await persistState((prev) => ({
      ...prev,
      screens: prev.screens.filter((s) => s.id !== id)
    }));
  };

  const pingScreenHeartbeat = async (pairingCode: string) => {
    if (!state) return;
    const normalized = pairingCode.trim().toUpperCase();
    const found = state.screens.find((s) => s.pairingCode.toUpperCase() === normalized);
    if (!found) return;

    await persistState((prev) => ({
      ...prev,
      screens: prev.screens.map((s) =>
        s.id === found.id ? { ...s, lastSeenAt: new Date().toISOString() } : s
      )
    }));
  };

  const refreshFromCloud = async () => {
    setIsCloudConnected(Boolean(getSupabaseConfig()));
    await loadState();
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        loading,
        isCloudConnected,
        isOnline,
        syncStatus,
        lastSyncError,
        refreshFromCloud,
        uploadAndAddMedia,
        addExternalUrlMedia,
        deleteMedia,
        saveVisualPlaylist,
        deleteVisualPlaylist,
        saveRadioPlaylist,
        deleteRadioPlaylist,
        saveScreen,
        deleteScreen,
        pingScreenHeartbeat
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
