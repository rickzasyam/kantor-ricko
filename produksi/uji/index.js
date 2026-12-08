// Node 22+ menganggap `node --test produksi/uji/` sebagai satu file; folder dimuat lewat index.js ini,
// yang mengimpor semua *.test.mjs di sini supaya perintah itu tetap menjalankan seluruh uji.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

for (const f of fs.readdirSync(__dirname).filter((f) => f.endsWith('.test.mjs')).sort()) import(pathToFileURL(path.join(__dirname, f)).href);
