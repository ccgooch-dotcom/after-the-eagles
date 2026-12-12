// The web app manifest: what the phone reads when the game is added to the home screen.
// Kept complete so the game can later be wrapped for Google Play without changes.
import type { ManifestOptions } from 'vite-plugin-pwa';

export const BASE = '/after-the-eagles/';

export const manifest: Partial<ManifestOptions> = {
  id: BASE,
  name: 'After the Eagles',
  short_name: 'After the Eagles',
  description: 'A courier walks south through Gaul in the year 486.',
  lang: 'en',
  start_url: BASE,
  scope: BASE,
  display: 'fullscreen',
  display_override: ['fullscreen', 'standalone'],
  orientation: 'portrait',
  background_color: '#E9DFC7',
  theme_color: '#2E2A25',
  categories: ['games', 'books'],
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
