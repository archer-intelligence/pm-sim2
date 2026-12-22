// First load must stay under 350 KB compressed (README 11.5).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = 350;
const html = readFileSync('dist/index.html', 'utf8');
const assets = [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map((m) => m[1]);
const files = ['index.html', ...assets];

let total = 0;
for (const file of files) {
  const kb = gzipSync(readFileSync(join('dist', file))).length / 1024;
  total += kb;
  console.log(`${kb.toFixed(1).padStart(7)} KB  ${file}`);
}
console.log(`${total.toFixed(1).padStart(7)} KB  first load, limit ${LIMIT_KB} KB`);
if (total > LIMIT_KB) process.exit(1);
