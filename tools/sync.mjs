#!/usr/bin/env node
// Valida el catálogo y regenera js/catalog-fallback.js.  Uso: node tools/sync.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const items = JSON.parse(readFileSync(`${root}data/catalog.json`, 'utf8'));
const categories = ['juego', 'simulacion', 'utilidad', 'experimento'];
const problems = [];
const ids = new Set();

for (const p of items) {
  const name = p.id || p.title || '(sin id)';
  if (!p.id || ids.has(p.id)) problems.push(`${name}: "id" vacío o repetido`);
  ids.add(p.id);
  if (!p.title) problems.push(`${name}: falta "title"`);
  if (!categories.includes(p.category)) problems.push(`${name}: categoría no válida`);
  if (!/^apps\/(?!.*\.\.)[\w\-./]+\.html$/i.test(p.file || '')) problems.push(`${name}: ruta no válida`);
  else if (!existsSync(root + p.file)) problems.push(`${name}: no existe ${p.file}`);
}

const listed = new Set(items.map((p) => p.file));
for (const f of readdirSync(`${root}apps`)) {
  if (f.endsWith('.html') && !f.startsWith('_') && !listed.has(`apps/${f}`)) {
    console.warn(`Aviso: apps/${f} no está en el catálogo`);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
writeFileSync(`${root}js/catalog-fallback.js`,
  `// Generado por tools/sync.mjs. No editar a mano.\nwindow.AMARK_FALLBACK = ${JSON.stringify(items, null, 2)};\n`);
console.log(`Catálogo correcto: ${items.length} piezas. Fallback actualizado.`);
