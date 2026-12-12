// Checks that the home-screen manifest has everything Android needs to install
// the game full-screen, and that later wrapping for Google Play will need.
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { BASE, manifest } from './manifest';

describe('web app manifest', () => {
  it('names the game and opens full-screen in portrait', () => {
    expect(manifest.name).toBe('After the Eagles');
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.display).toBe('fullscreen');
    expect(manifest.orientation).toBe('portrait');
    expect(manifest.start_url).toBe(BASE);
    expect(manifest.scope).toBe(BASE);
  });

  it('has 192 and 512 pixel icons, plus a maskable one, and the files exist', () => {
    const icons = manifest.icons ?? [];
    const sizes = icons.map((i) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(icons.some((i) => i.purpose === 'maskable')).toBe(true);
    for (const icon of icons) {
      expect(existsSync(join(__dirname, '..', 'public', icon.src))).toBe(true);
    }
  });
});
