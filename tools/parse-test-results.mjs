import fs from 'node:fs';
import path from 'node:path';

const dir = 'api/build/test-results/test';
if (!fs.existsSync(dir)) {
  console.log('Directory not found:', dir);
  process.exit(1);
}

const files = fs.readdirSync(dir).filter(f => f.endsWith('.xml'));
let totalTests = 0;
let totalSkipped = 0;
let totalFailures = 0;

console.log('| Test Class | Tests | Skipped | Failures | Time |');
console.log('|---|---|---|---|---|');

for (const f of files) {
  const content = fs.readFileSync(path.join(dir, f), 'utf8');
  const m = content.match(/<testsuite\s+name="([^"]+)"\s+tests="(\d+)"\s+skipped="(\d+)"\s+failures="(\d+)"\s+errors="(\d+)"\s+timestamp="[^"]*"\s+hostname="[^"]*"\s+time="([^"]+)"/);
  if (m) {
    const className = m[1].replace('com.corporate.inquiry.', '');
    const tests = parseInt(m[2], 10);
    const skipped = parseInt(m[3], 10);
    const failures = parseInt(m[4], 10) + parseInt(m[5], 10);
    const time = m[6];
    totalTests += tests;
    totalSkipped += skipped;
    totalFailures += failures;
    console.log(`| ${className} | ${tests} | ${skipped} | ${failures} | ${time}s |`);
  }
}

console.log(`| **Total** | **${totalTests}** | **${totalSkipped}** | **${totalFailures}** | |`);
