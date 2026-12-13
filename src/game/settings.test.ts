import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_KEY, loadSettings, saveSettings, textSizePx } from './settings';

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
    removeItem: (k: string) => void items.delete(k),
  };
}

describe('settings', () => {
  it('start at the usual text size', () => {
    expect(loadSettings(memory())).toEqual(DEFAULT_SETTINGS);
    expect(textSizePx('usual')).toBe(18);
  });
  it('keep a chosen text size', () => {
    const s = memory();
    saveSettings(s, { textSize: 'largest' });
    expect(loadSettings(s).textSize).toBe('largest');
  });
  it('fall back to the usual size if what is stored cannot be read', () => {
    const s = memory();
    s.setItem(SETTINGS_KEY, '{not json');
    expect(loadSettings(s)).toEqual(DEFAULT_SETTINGS);
    s.setItem(SETTINGS_KEY, JSON.stringify({ textSize: 'enormous' }));
    expect(loadSettings(s)).toEqual(DEFAULT_SETTINGS);
  });
});
