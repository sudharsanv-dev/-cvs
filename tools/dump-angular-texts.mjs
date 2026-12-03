import fs from 'node:fs';

const chunks = [
  { name: 'Home (/)', file: 'chunk-FTEZRLAZ.js' },
  { name: 'About (/about)', file: 'chunk-WRJMWF6P.js' },
  { name: 'Services (/services)', file: 'chunk-2UDGOT62.js' },
  { name: 'Insights (/insights)', file: 'chunk-BWVQUHJZ.js' },
  { name: 'Careers (/careers)', file: 'chunk-TPVYNBRT.js' },
  { name: 'Contact (/contact)', file: 'chunk-CKWVIIXK.js' },
  { name: 'Shared/Header/Footer', file: 'chunk-6IMIYOKV.js' }
];

for (const { name, file } of chunks) {
  if (!fs.existsSync(file)) continue;
  const content = fs.readFileSync(file, 'utf8');
  console.log(`\n================================================================`);
  console.log(`PAGE: ${name}`);
  console.log(`================================================================`);

  // Find all n(idx, "...") calls which are text nodes in Angular minified template functions
  const matches = content.matchAll(/n\(\d+,\s*("([^"\\]*(\\.[^"\\]*)*)"|'([^'\\]*(\\.[^'\\]*)*)')\)/g);
  for (const m of matches) {
    try {
      const parsed = JSON.parse(m[1].startsWith("'") ? `"${m[1].slice(1, -1).replace(/"/g, '\\"')}"` : m[1]);
      if (parsed.trim()) console.log(parsed.trim());
    } catch {
      console.log(m[1]);
    }
  }

  // Also check if there are object arrays (e.g. data arrays defined in components)
  // Search for arrays of objects with title, text, desc, etc.
  const objMatches = content.matchAll(/\{[^{}]*(?:title|heading|quote|author|position|role|location|department)[^{}]*\}/g);
  for (const om of objMatches) {
    if (om[0].length > 20 && !om[0].includes('viewBox')) {
      console.log('DATA_OBJ:', om[0]);
    }
  }
}
