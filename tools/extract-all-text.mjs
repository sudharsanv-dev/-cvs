import fs from 'node:fs';

function printAllStrings(filename) {
  const code = fs.readFileSync(filename, 'utf8');
  // Match any quoted string
  const matches = code.match(/"([^"\\]|\\.)*"|'([^'\\]|\\.)*'/g) || [];
  const textStrings = [];
  for (const raw of matches) {
    const s = raw.slice(1, -1);
    if (s.length > 5 && !s.startsWith('M') && !s.startsWith('/') && !s.includes('{') && !s.includes('px') && !s.includes('rgba') && !s.includes('var(')) {
      try {
        const decoded = JSON.parse(`"${s.replace(/"/g, '\\"')}"`);
        if (/[a-zA-Z\s]{6,}/.test(decoded)) {
          textStrings.push(decoded);
        }
      } catch {
        if (/[a-zA-Z\s]{6,}/.test(s)) {
          textStrings.push(s);
        }
      }
    }
  }
  return [...new Set(textStrings)];
}

const files = {
  'About': 'chunk-WRJMWF6P.js',
  'Contact': 'chunk-CKWVIIXK.js',
  'Careers': 'chunk-TPVYNBRT.js',
  'Services': 'chunk-2UDGOT62.js',
  'Home': 'chunk-FTEZRLAZ.js'
};

for (const [k, v] of Object.entries(files)) {
  console.log(`\n========================================\n${k}\n========================================`);
  const list = printAllStrings(v);
  console.log(list.join('\n'));
}
