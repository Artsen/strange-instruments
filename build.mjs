// Bakes shared lib/ modules into each instrument so every published instrument is
// one self-contained HTML file.
//
//   src/<slug>/index.html   source; its script has a line:  // @use random frame save
//                           and may have:  // @local scenes  (pastes src/<slug>/scenes.js)
//   lib/<name>.js           shared module; `export` keywords are stripped when inlined;
//                           a `// @needs other` line pulls in another module first
//   site/instruments/<slug>/index.html   built output (committed; site/ is what gets served)
//
// node build.mjs           build everything
// node build.mjs --check   fail if any built file is out of date
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('.', import.meta.url).pathname;
const check = process.argv.includes('--check');

function resolve(names, seen = new Set(), order = []) {
  for (const n of names) {
    if (seen.has(n)) continue;
    seen.add(n);
    const file = join(root, 'lib', `${n}.js`);
    if (!existsSync(file)) throw new Error(`lib/${n}.js not found`);
    const src = readFileSync(file, 'utf8');
    if (/^\s*import\s/m.test(src)) throw new Error(`lib/${n}.js uses import; use a // @needs line instead`);
    const needs = [...src.matchAll(/^\/\/ @needs (.+)$/gm)].flatMap(m => m[1].trim().split(/\s+/));
    resolve(needs, seen, order);
    order.push([n, src]);
  }
  return order;
}

const strip = src => src.replace(/^export (async function|function|const|let|class) /gm, '$1 ').replace(/^\/\/ @needs .+\n/gm, '').trim();

function inlineLocal(html, slug) {
  return html.replace(/^([ \t]*)\/\/ @local (.+)$/gm, (_, ind, names) => names.trim().split(/\s+/).map(n => {
    const file = join(root, 'src', slug, `${n}.js`);
    if (!existsSync(file)) throw new Error(`src/${slug}/${n}.js not found`);
    const src = readFileSync(file, 'utf8');
    if (/^\s*import\s/m.test(src)) throw new Error(`src/${slug}/${n}.js uses import`);
    return `// ---- src/${slug}/${n}.js ----\n${strip(src)}\n// ---- end ${n} ----`;
  }).join('\n'));
}

function inline(html, slug) {
  html = inlineLocal(html, slug);
  const m = html.match(/^([ \t]*)\/\/ @use (.+)$/m);
  if (!m) return html;
  const mods = resolve(m[2].trim().split(/\s+/));
  const body = mods.map(([n, src]) =>
    `// ---- lib/${n}.js ----\n` + strip(src)
  ).join('\n\n');
  if (/^export /m.test(body)) throw new Error(`${slug}: a lib module has an export form the build does not strip`);
  return html.replace(m[0], `// Built from shared lib/ modules: ${mods.map(x => x[0]).join(', ')}. Edit src/${slug}/, then run node build.mjs.\n${body}\n// ---- end lib ----`);
}

let stale = 0;
for (const slug of readdirSync(join(root, 'src'))) {
  const srcFile = join(root, 'src', slug, 'index.html');
  if (!existsSync(srcFile)) continue;
  const out = inline(readFileSync(srcFile, 'utf8'), slug);
  const outDir = join(root, 'site', 'instruments', slug), outFile = join(outDir, 'index.html');
  const current = existsSync(outFile) ? readFileSync(outFile, 'utf8') : '';
  if (check) {
    if (current !== out) { console.error(`out of date: site/instruments/${slug}/index.html`); stale++; }
    continue;
  }
  mkdirSync(outDir, { recursive: true });
  if (current !== out) writeFileSync(outFile, out);
  console.log(`${current === out ? 'unchanged' : 'built'}  site/instruments/${slug}/index.html`);
}
if (stale) { console.error('Run node build.mjs and commit the result.'); process.exit(1); }
