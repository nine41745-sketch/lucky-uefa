#!/usr/bin/env node
// Static checks for index.html (no dependencies).
// Usage: node tests/static-check.js [--classes]
//   a) every inline <script> parses
//   b) every literal getElementById('x') / querySelector('#x') id exists in the markup or a JS template
//   c) every inline on*="fn(" handler has a `function fn(` definition
//   d) (--classes) every class used in markup / templates has a CSS rule
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(file, 'utf8');
const failures = [];

// a) scripts parse
const scriptRe = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
const scripts = [];
let m;
while ((m = scriptRe.exec(html))) scripts.push(m[1]);
scripts.forEach((src, i) => {
  try { new Function(src); } catch (e) { failures.push(`script #${i + 1} does not parse: ${e.message}`); }
});
const js = scripts.join('\n');

// b) ids
const idDefs = new Set();
for (const mm of html.matchAll(/\bid\s*=\s*["'`]([^"'`$]+)["'`]/g)) idDefs.add(mm[1]);
for (const mm of js.matchAll(/\.id\s*=\s*['"]([^'"]+)['"]/g)) idDefs.add(mm[1]);
const idRefs = new Set();
for (const mm of js.matchAll(/getElementById\(\s*['"]([^'"]+)['"]\s*\)/g)) idRefs.add(mm[1]);
for (const mm of js.matchAll(/querySelector(?:All)?\(\s*['"]#([A-Za-z0-9_-]+)/g)) idRefs.add(mm[1]);
// ids ending in "-" are prefixes concatenated with a runtime value (e.g. '#scratch-topics-'+d)
for (const id of idRefs) if (!id.endsWith('-') && !idDefs.has(id)) failures.push(`id referenced but never defined: #${id}`);

// c) handlers
const fnDefs = new Set();
for (const mm of js.matchAll(/(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g)) fnDefs.add(mm[1]);
for (const mm of js.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function|\()/g)) fnDefs.add(mm[1]);
const builtins = new Set(['event', 'this', 'if', 'document', 'window', 'confirm', 'alert', 'setTimeout', 'clearTimeout']);
const handlerRe = /\bon(?:click|change|input|keydown|keyup|submit|focus|blur|mouseover|mouseout|touchstart|touchend|contextmenu)\s*=\s*["']\s*(?:[A-Za-z_$][\w$.]*\(\)\s*;\s*)*([A-Za-z_$][\w$]*)\(/g;
for (const mm of html.matchAll(handlerRe)) {
  const fn = mm[1];
  if (!builtins.has(fn) && !fnDefs.has(fn)) failures.push(`inline handler calls undefined function: ${fn}()`);
}

// d) classes
if (process.argv.includes('--classes')) {
  const css = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/g) || []).join('\n');
  const cssClasses = new Set();
  for (const mm of css.matchAll(/\.([A-Za-z_-][\w-]*)/g)) cssClasses.add(mm[1]);
  const used = new Set();
  for (const mm of html.matchAll(/\bclass(?:Name)?\s*=\s*["'`]([^"'`]*)["'`]/g)) {
    mm[1].replace(/\$\{[^}]*\}/g, ' ').split(/\s+/).forEach(c => { if (/^[A-Za-z_-][\w-]*$/.test(c)) used.add(c); });
  }
  for (const mm of js.matchAll(/classList\.(?:add|toggle|remove)\(\s*['"]([\w-]+)['"]/g)) used.add(mm[1]);
  // state / JS-only hook classes that intentionally have no standalone rule
  const ignore = new Set((process.env.CLASS_IGNORE || '').split(',').filter(Boolean));
  for (const c of used) if (!cssClasses.has(c) && !ignore.has(c)) failures.push(`class used but has no CSS rule: .${c}`);
}

if (failures.length) {
  console.log(failures.map(f => 'FAIL ' + f).join('\n'));
  console.log(`STATIC FAILED (${failures.length})`);
  process.exit(1);
}
console.log('STATIC OK');
