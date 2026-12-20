import { describe, expect, it } from 'vite-plus/test';
import {
  readThemePreference,
  resolveMetaColorScheme,
  THEME_STORAGE_KEY,
  writeThemePreference,
} from './theme-state';

function createMemoryStorage(initialEntries: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initialEntries));

  return {
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
    has(key: string) {
      return store.has(key);
    },
  };
}

describe('theme-state', () => {
  it('defaults to system on null storage, missing key, unknown values, or throwing getItem', () => {
    expect(readThemePreference(null)).toBe('system');
    expect(readThemePreference(createMemoryStorage())).toBe('system');

    expect(readThemePreference(createMemoryStorage({ [THEME_STORAGE_KEY]: 'sepia' }))).toBe(
      'system',
    );

    expect(
      readThemePreference({
        getItem() {
          throw new Error('storage blocked');
        },
      }),
    ).toBe('system');
  });

  it('reads valid stored light and dark preferences', () => {
    expect(readThemePreference(createMemoryStorage({ [THEME_STORAGE_KEY]: 'light' }))).toBe(
      'light',
    );

    expect(readThemePreference(createMemoryStorage({ [THEME_STORAGE_KEY]: 'dark' }))).toBe('dark');
  });

  it('removes stored key when writing system and persists light or dark values', () => {
    const storage = createMemoryStorage({ [THEME_STORAGE_KEY]: 'dark' });

    writeThemePreference('system', storage);

    expect(storage.has(THEME_STORAGE_KEY)).toBe(false);

    writeThemePreference('light', storage);

    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('light');

    writeThemePreference('dark', storage);

    expect(storage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('tolerates null storage and throwing setItem/removeItem without throwing', () => {
    const throwingStorage = {
      setItem() {
        throw new Error('quota exceeded');
      },
      removeItem() {
        throw new Error('storage blocked');
      },
    };

    expect(() => writeThemePreference('dark', null)).not.toThrow();
    expect(() => writeThemePreference('dark', throwingStorage)).not.toThrow();
    expect(() => writeThemePreference('system', throwingStorage)).not.toThrow();
  });

  it('resolves meta color-scheme values for system, light, and dark', () => {
    expect(resolveMetaColorScheme('system')).toBe('light dark');
    expect(resolveMetaColorScheme('light')).toBe('light');
    expect(resolveMetaColorScheme('dark')).toBe('dark');
  });
});
