#!/usr/bin/env node
/* Statbook build: assemble src/ modules into the single-file app and sync it
   (plus manifest, icons, service worker and the vendored Excel reader) into
   both published folders. One command:  node build.mjs
   The service-worker cache version is a hash of the built files, so it bumps
   automatically whenever anything in the shell changes. */
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = p => readFileSync(join(root, p), 'utf8');

/* Main-app modules, concatenated in order inside one IIFE (shared scope,
   exactly as in the original single file). */
const MODULES = ['core.js', 'parser.js', 'dataset.js', 'charts.js', 'ui.js',
  'panels.js', 'guide.js', 'ai.js', 'advanced.js', 'data.js', 'eda-math.js',
  'eda.js', 'export.js', 'boot.js'];

const html =
  read('src/head.html') +
  '<style id="sb-style">\n' + read('src/styles.css') + '</style>\n' +
  read('src/body.html') +
  '<script>\n' + read('src/math.js') + '</script>\n\n' +
  '<script>\n(function(){\n\'use strict\';\n' +
  MODULES.map(m => read('src/' + m)).join('') +
  '})();\n</script>\n\n' +
  '<script>\n' + read('src/pwa.js') + '</script>\n</body>\n</html>\n';

const xlsx = readFileSync(join(root, 'vendor/xlsx.full.min.js'));
const version = createHash('sha256').update(html).update(xlsx).digest('hex').slice(0, 12);
const sw = read('src/sw.js').replace('__CACHE_VERSION__', version);
if (sw.includes('__CACHE_VERSION__')) throw new Error('sw.js version stamp failed');

const ASSETS = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
for (const dir of ['statbook-app', 'statbook-native/app']) {
  mkdirSync(join(root, dir), { recursive: true });
  writeFileSync(join(root, dir, 'index.html'), html);
  writeFileSync(join(root, dir, 'sw.js'), sw);
  copyFileSync(join(root, 'vendor/xlsx.full.min.js'), join(root, dir, 'xlsx.full.min.js'));
  copyFileSync(join(root, 'vendor/LICENSE'), join(root, dir, 'xlsx-LICENSE.txt'));
  for (const a of ASSETS) copyFileSync(join(root, 'src/assets', a), join(root, dir, a));
  console.log(dir + ': index.html ' + Buffer.byteLength(html) + ' bytes, sw cache statbook-cache-' + version);
}
console.log('build ok');
