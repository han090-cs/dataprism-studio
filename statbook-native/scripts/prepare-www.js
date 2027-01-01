#!/usr/bin/env node
'use strict';
/* Copies ./app into ./mobile/www so Capacitor can wrap it. Works on Windows, Mac and Linux. */
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'app'), dst = path.join(__dirname, '..', 'mobile', 'www');
if (!fs.existsSync(path.join(src, 'index.html'))) { console.error('app/index.html is missing.'); process.exit(1); }
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
console.log('Copied app -> mobile/www');
