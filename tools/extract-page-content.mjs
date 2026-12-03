import fs from 'node:fs';

function extractText(chunkFile) {
  const text = fs.readFileSync(chunkFile, 'utf8');
  // Match template text in Angular templates: ɵɵtext(idx, "...") or ɵɵelementStart/End or template strings
  const stringMatches = [];
  // Match ɵɵtext(..., "...")
  const textCalls = text.matchAll(/ɵɵtext\(\s*\d+\s*,\s*("([^"\\]*(\\.[^"\\]*)*)"|'([^'\\]*(\\.[^'\\]*)*)')\)/g);
  for (const t of textCalls) {
    const raw = t[1];
    try {
      const val = JSON.parse(raw.startsWith("'") ? `"${raw.slice(1, -1).replace(/"/g, '\\"')}"` : raw);
      if (val.trim()) stringMatches.push(val.trim());
    } catch {
      stringMatches.push(raw.trim());
    }
  }

  // Also match component properties / objects (e.g. title: "...", description: "...")
  const propMatches = text.matchAll(/(?:title|heading|subtitle|desc|description|name|email|phone|address|label|text|role|location|experience|skills|stat|metric|value):\s*("([^"\\]*(\\.[^"\\]*)*)"|'([^'\\]*(\\.[^'\\]*)*)')/gi);
  for (const p of propMatches) {
    const raw = p[1];
    try {
      const val = JSON.parse(raw.startsWith("'") ? `"${raw.slice(1, -1).replace(/"/g, '\\"')}"` : raw);
      if (val.trim()) stringMatches.push(`${p[0].split(':')[0]}: ${val.trim()}`);
    } catch {
      stringMatches.push(p[0]);
    }
  }

  return stringMatches;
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
  const strings = extractText(file);
  // remove duplicates preserving order
  const unique = [...new Set(strings)];
  for (const s of unique) {
    console.log(s);
  }
}
