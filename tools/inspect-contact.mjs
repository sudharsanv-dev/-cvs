import fs from 'node:fs';

const code = fs.readFileSync('chunk-CKWVIIXK.js', 'utf8');
const regex = /"([^"\\]|\\.)*"|'([^'\\]|\\.)*'/g;
let m;
while ((m = regex.exec(code)) !== null) {
  const s = m[0].slice(1, -1);
  if (s.length > 3 && !s.includes('{') && !s.includes('px') && !s.startsWith('/')) {
    console.log(s);
  }
}
