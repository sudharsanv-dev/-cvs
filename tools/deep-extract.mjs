import fs from 'node:fs';

function getStrings(chunkFile) {
  const text = fs.readFileSync(chunkFile, 'utf8');
  // Match string literals ("..." or '...')
  const regex = /(["'])((?:(?!\1)[^\\]|\\.)*)\1/g;
  const results = [];
  let m;
  while ((m = regex.exec(text)) !== null) {
    const s = m[2];
    // filter out css classes, short identifiers, svg paths, etc.
    if (s.length >= 15 && !s.includes('http://www.w3.org') && !s.startsWith('M') && !s.includes('{') && !s.includes(';}')) {
      // unescape
      try {
        const decoded = JSON.parse(`"${s.replace(/"/g, '\\"')}"`);
        if (/[a-zA-Z\s]{10,}/.test(decoded)) {
          results.push(decoded.trim());
        }
      } catch {
        if (/[a-zA-Z\s]{10,}/.test(s)) {
          results.push(s.trim());
        }
      }
    }
  }
  return [...new Set(results)];
}

const mapping = {
  'Home (/)': 'chunk-FTEZRLAZ.js',
  'About (/about)': 'chunk-WRJMWF6P.js',
  'Services (/services)': 'chunk-2UDGOT62.js',
  'Insights (/insights)': 'chunk-BWVQUHJZ.js',
  'Careers (/careers)': 'chunk-TPVYNBRT.js',
  'Contact (/contact)': 'chunk-CKWVIIXK.js',
  'Header/Footer/Shared': 'chunk-6IMIYOKV.js',
};

for (const [name, file] of Object.entries(mapping)) {
  console.log(`\n======================================================`);
  console.log(`PAGE: ${name} (${file})`);
  console.log(`======================================================`);
  const strings = getStrings(file);
  for (const s of strings) {
    console.log(`- ${s}`);
  }
}
