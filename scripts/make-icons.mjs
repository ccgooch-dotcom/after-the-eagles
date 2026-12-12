// Draws the app icon (a terracotta wax seal) and saves it as PNG files in public/.
// Run with: npm run icons   (only needed if the icon design changes)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Uses the Playwright browser that is already installed on the build machine.
const { chromium } = createRequire(import.meta.url)('playwright');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = readFileSync(
  join(root, 'node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-600-normal.woff2'),
).toString('base64');

// A wobbly circle, so the seal looks pressed by hand rather than drawn by machine.
function wobblyCircle(cx, cy, r, wobble, points = 72) {
  let d = '';
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * Math.PI * 2;
    const rr = r + Math.sin(a * 5) * wobble + Math.sin(a * 11 + 1.3) * wobble * 0.6;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2) + ' ';
  }
  return d + 'Z';
}

// scale: how much of the canvas the seal fills (maskable icons need a safe margin)
function iconSvg(scale) {
  const r = 256 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <style>@font-face{font-family:G;src:url(data:font/woff2;base64,${font}) format('woff2');}</style>
    <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4"/>
      <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.27  0 0 0 0 0.15  0 0 0 0.10 0"/>
      <feComposite in2="SourceGraphic" operator="in"/></filter>
    <radialGradient id="wax" cx="40%" cy="35%" r="70%">
      <stop offset="0" stop-color="#C0684A"/><stop offset="0.7" stop-color="#A8553A"/><stop offset="1" stop-color="#7E3B27"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" fill="#E9DFC7"/>
  <rect width="512" height="512" fill="#E9DFC7" filter="url(#paper)"/>
  <path d="${wobblyCircle(256, 262, r * 0.86, r * 0.025)}" fill="#2E2A25" opacity="0.18"/>
  <path d="${wobblyCircle(256, 256, r * 0.86, r * 0.025)}" fill="url(#wax)"/>
  <circle cx="256" cy="256" r="${r * 0.68}" fill="none" stroke="#E9DFC7" stroke-opacity="0.55" stroke-width="${r * 0.025}"/>
  <text x="256" y="${256 + r * 0.25}" text-anchor="middle" font-family="G" font-weight="600"
    font-size="${r * 0.78}" fill="#E9DFC7" fill-opacity="0.92">Æ</text>
</svg>`;
}

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
async function render(svg, size, file) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0">${svg.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body></html>`,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(root, 'public', file), clip: { x: 0, y: 0, width: size, height: size } });
}
await render(iconSvg(1), 512, 'icon-512.png');
await render(iconSvg(1), 192, 'icon-192.png');
await render(iconSvg(0.78), 512, 'icon-maskable-512.png');
await render(iconSvg(0.9), 180, 'apple-touch-icon.png');
await browser.close();

// Small browser-tab icon, kept as SVG (no font needed at this size).
writeFileSync(
  join(root, 'public', 'favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="${wobblyCircle(32, 32, 29, 0.8)}" fill="#A8553A"/>` +
    `<circle cx="32" cy="32" r="22" fill="none" stroke="#E9DFC7" stroke-opacity="0.6" stroke-width="1.5"/>` +
    `<text x="32" y="42" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="28" fill="#E9DFC7">Æ</text></svg>\n`,
);
console.log('Icons written to public/');
