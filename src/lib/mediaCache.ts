import { idbGetBlob } from './idb';
import { MediaItem } from '../types';

const CACHE_NAME = 'indoorcast-offline-media-v1';
const resolvedBlobUrls = new Map<string, string>();

/**
 * Resolves any media URL (idb:// local blob OR https:// remote URL)
 * into a fast, offline-ready local Object URL whenever possible.
 */
export async function resolveMediaUrl(rawUrl: string): Promise<string> {
  if (!rawUrl) return '';
  if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
    return rawUrl;
  }

  const existing = resolvedBlobUrls.get(rawUrl);
  if (existing) return existing;

  // 1. Local IndexedDB blob (idb://<id>)
  if (rawUrl.startsWith('idb://')) {
    const blobId = rawUrl.slice('idb://'.length);
    const blob = await idbGetBlob(blobId);
    if (blob) {
      const objUrl = URL.createObjectURL(blob);
      resolvedBlobUrls.set(rawUrl, objUrl);
      return objUrl;
    }
    return '';
  }

  // 2. Remote URL cached in Cache Storage API for 100% offline playback
  if ('caches' in window) {
    try {
      const cache = await caches.open(CACHE_NAME);
      let response = await cache.match(rawUrl);

      if (!response && navigator.onLine) {
        const fetched = await fetch(rawUrl, { mode: 'cors' });
        if (fetched.ok) {
          await cache.put(rawUrl, fetched.clone());
          response = fetched;
        }
      }

      if (response) {
        const blob = await response.blob();
        const objUrl = URL.createObjectURL(blob);
        resolvedBlobUrls.set(rawUrl, objUrl);
        return objUrl;
      }
    } catch {
      // If a 3rd-party URL blocks CORS fetch, fall back to direct streaming URL
      return rawUrl;
    }
  }

  return rawUrl;
}

/**
 * Preloads & caches an array of MediaItems in the background, reporting progress.
 */
export async function preloadMediaItems(
  items: MediaItem[],
  onProgress?: (cachedCount: number, total: number) => void
): Promise<Record<string, string>> {
  const uniqueItems = Array.from(new Map(items.map((item) => [item.id, item])).values());
  const urlMap: Record<string, string> = {};
  let count = 0;

  onProgress?.(0, uniqueItems.length);

  for (const item of uniqueItems) {
    const resolved = await resolveMediaUrl(item.url);
    urlMap[item.id] = resolved || (item.url.startsWith('idb://') ? '' : item.url);
    count++;
    onProgress?.(count, uniqueItems.length);
  }

  return urlMap;
}
