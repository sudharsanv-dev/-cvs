import fs from 'node:fs';

const chunks = [
  'main-TVL5YJ36.js',
  'chunk-6IMIYOKV.js',
  'chunk-FTEZRLAZ.js',
  'chunk-WRJMWF6P.js',
  'chunk-2UDGOT62.js',
  'chunk-BWVQUHJZ.js',
  'chunk-TPVYNBRT.js',
  'chunk-CKWVIIXK.js',
  'chunk-NITZKYTH.js'
];

for (const c of chunks) {
  if (fs.existsSync(c)) {
    const text = fs.readFileSync(c, 'utf8');
    const compMatches = text.match(/class\s+([A-Za-z0-9_]+Component)/g) || [];
    console.log(`\n=== Chunk: ${c} ===`);
    console.log('Components:', compMatches);
  }
}
