// Ergänzt die exportierte index.html um alles, was die Web-App auf dem iPhone braucht:
// deutsche Sprache, App-Icon, Vollbild-Start vom Home-Bildschirm und ein Web-App-Manifest.
import fs from 'node:fs';
import path from 'node:path';

const dist = process.argv[2] ?? 'dist';
const base = (process.env.EXPO_BASE_URL || '').replace(/\/$/, '');
const file = path.join(dist, 'index.html');
let html = fs.readFileSync(file, 'utf8');

html = html.replace('<html lang="en">', '<html lang="de">');
html = html.replace(/<meta name="theme-color"[^>]*>/, '');
const head = `
    <meta name="theme-color" content="#FFFFFF" />
    <meta name="description" content="Wie sanft fährt dein Kind? Miss die Erschütterungen im Kinderwagen oder Autositz – präsentiert von Reinartz Babyland." />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="Sanft unterwegs" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <link rel="apple-touch-icon" href="${base}/apple-touch-icon.png" />
    <link rel="manifest" href="${base}/manifest.webmanifest" />
    <style>html, body { background: #FFFFFF; }</style>
  `;
html = html.replace('</head>', `${head}</head>`);
fs.writeFileSync(file, html);

const manifest = {
  name: 'Sanft unterwegs',
  short_name: 'Sanft unterwegs',
  description: 'Erschütterungen im Kinderwagen und Autositz messen – präsentiert von Reinartz Babyland.',
  lang: 'de',
  start_url: `${base}/`,
  scope: `${base}/`,
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#FFFFFF',
  theme_color: '#FFFFFF',
  icons: [
    { src: `${base}/icon-192.png`, sizes: '192x192', type: 'image/png' },
    { src: `${base}/icon-512.png`, sizes: '512x512', type: 'image/png' },
  ],
};
fs.writeFileSync(path.join(dist, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));
console.log(`Web-App vorbereitet in ${dist}/ (Basis-Pfad: "${base || '/'}")`);
