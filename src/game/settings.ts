// The player's settings, kept on the phone apart from the journey, so a new journey keeps them.
import type { Storage } from './save';

export const SETTINGS_KEY = 'after-the-eagles/settings';

export const TEXT_SIZES = [
  { id: 'smaller', label: 'Smaller', px: 16 },
  { id: 'usual', label: 'Usual', px: 18 },
  { id: 'larger', label: 'Larger', px: 20 },
  { id: 'largest', label: 'Largest', px: 22 },
] as const;

export type TextSize = (typeof TEXT_SIZES)[number]['id'];

export interface Settings {
  textSize: TextSize;
}

export const DEFAULT_SETTINGS: Settings = { textSize: 'usual' };

/** Read the settings, falling back to the usual ones if there are none or they cannot be read. */
export function loadSettings(storage: Storage): Settings {
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const data = JSON.parse(raw) as Partial<Settings>;
    const textSize = TEXT_SIZES.find((s) => s.id === data.textSize)?.id ?? DEFAULT_SETTINGS.textSize;
    return { textSize };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(storage: Storage, settings: Settings): void {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage full or switched off: the setting still holds until the game is closed.
  }
}

/** The page's base text size, in pixels; every size in the game is measured from it. */
export function textSizePx(size: TextSize): number {
  return TEXT_SIZES.find((s) => s.id === size)!.px;
}
