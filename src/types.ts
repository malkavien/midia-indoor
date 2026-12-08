export type MediaType = 'image' | 'video' | 'music' | 'ad';

export interface MediaItem {
  id: string;
  title: string;
  type: MediaType;
  url: string; // https://... or idb://blob-<id>
  durationSeconds: number;
  videoMuted?: boolean;
  fileSize?: number;
  createdAt: string;
}

export interface VisualPlaylistItem {
  id: string;
  mediaId: string;
  durationSeconds: number;
}

export interface VisualPlaylist {
  id: string;
  name: string;
  description: string;
  items: VisualPlaylistItem[];
  transition: 'fade' | 'slide' | 'none';
  showClockOverlay: boolean;
  tickerText: string;
}

export type AdInsertionMode = 'every_x_tracks' | 'every_x_minutes';

export interface RadioPlaylist {
  id: string;
  name: string;
  musicIds: string[];
  adIds: string[];
  adInsertionMode: AdInsertionMode;
  adFrequencyValue: number; // e.g., every 3 tracks or every 10 minutes
  shuffleMusic: boolean;
  musicVolume: number; // 0.0 to 1.0
  adVolume: number; // 0.0 to 1.0
  duckOnVideoAudio: boolean;
}

export type ScreenMode = 'both' | 'visual_only' | 'radio_only';

export interface ScreenDevice {
  id: string;
  name: string;
  pairingCode: string;
  mode: ScreenMode;
  visualPlaylistId: string | null;
  radioPlaylistId: string | null;
  orientation: 'landscape' | 'portrait';
  lastSeenAt: string | null;
}

export interface AppDatabaseState {
  media: MediaItem[];
  visualPlaylists: VisualPlaylist[];
  radioPlaylists: RadioPlaylist[];
  screens: ScreenDevice[];
  updatedAt: string;
}

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}
