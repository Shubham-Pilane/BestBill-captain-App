import { Preferences } from '@capacitor/preferences';

const memoryCache = new Map();
const KEYS_TO_HYDRATE = [
  'bestbill_server_url',
  'bestbill_last_username',
  'token',
  'user',
  'app_language',
  'menu_language',
  'theme',
  'cfg_table_card_size'
];

/**
 * Hydrate synchronous cache from Capacitor native Preferences (falls back to localStorage on web).
 * Must be awaited once before rendering the React root.
 */
export async function hydrateStorage() {
  for (const key of KEYS_TO_HYDRATE) {
    try {
      const { value } = await Preferences.get({ key });
      if (value !== null && value !== undefined) {
        memoryCache.set(key, value);
        try {
          localStorage.setItem(key, value);
        } catch {}
      } else {
        const lsVal = localStorage.getItem(key);
        if (lsVal !== null && lsVal !== undefined) {
          memoryCache.set(key, lsVal);
          await Preferences.set({ key, value: lsVal });
        }
      }
    } catch {
      try {
        const lsVal = localStorage.getItem(key);
        if (lsVal !== null && lsVal !== undefined) {
          memoryCache.set(key, lsVal);
        }
      } catch {}
    }
  }
}

export function getStoredItem(key) {
  if (memoryCache.has(key)) {
    return memoryCache.get(key);
  }
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setStoredItem(key, value) {
  const str = String(value);
  memoryCache.set(key, str);
  try {
    localStorage.setItem(key, str);
  } catch {}
  Preferences.set({ key, value: str }).catch(() => {});
}

export function removeStoredItem(key) {
  memoryCache.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {}
  Preferences.remove({ key }).catch(() => {});
}
