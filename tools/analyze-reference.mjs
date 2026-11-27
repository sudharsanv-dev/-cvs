import fs from 'node:fs';

const main = fs.readFileSync('main-TVL5YJ36.js', 'utf8');
const chunk1 = fs.readFileSync('chunk-6IMIYOKV.js', 'utf8');

// Find all .js references
const jsFiles = [...new Set(main.match(/[a-zA-Z0-9_\-]+\.js/g) || [])];
console.log('JS files in main:', jsFiles);

// Find routes
const routeRegex = /path:\s*["']([^"']*)["']/g;
let m;
const routes = [];
while ((m = routeRegex.exec(main)) !== null) {
  routes.push(m[1]);
}
console.log('Routes in main:', routes);

// Check if there are other chunks
async function fetchMore() {
  const base = 'https://cloudvan-ui.onrender.com/';
  for (const f of jsFiles) {
    if (!fs.existsSync(f)) {
      try {
        const res = await fetch(base + f);
        if (res.ok) {
          const txt = await res.text();
          fs.writeFileSync(f, txt);
          console.log(`Fetched lazy chunk: ${f} (${txt.length} bytes)`);
        }
      } catch (e) {
        console.error(`Failed to fetch ${f}:`, e.message);
      }
    }
  }
}
fetchMore();
