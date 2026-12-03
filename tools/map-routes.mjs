import fs from 'node:fs';

const main = fs.readFileSync('main-TVL5YJ36.js', 'utf8');

// Find loadComponent: () => import("./...")
const routePattern = /path:\s*["']([^"']*)["'][^}]*loadComponent:\s*\(\)\s*=>\s*import\(["']\.\/([^"']+)["']\)/g;
let match;
while ((match = routePattern.exec(main)) !== null) {
  console.log(`Route: /${match[1]} -> ${match[2]}`);
}
