import fs from 'node:fs';

async function main() {
  const res = await fetch('https://cloudvan-ui.onrender.com/');
  const html = await res.text();
  console.log('HTML length:', html.length);
  const scriptMatches = [...html.matchAll(/src=["']([^"']+\.js)["']/g)].map(m => m[1]);
  console.log('Scripts:', scriptMatches);
  
  for (const s of scriptMatches) {
    const url = new URL(s, 'https://cloudvan-ui.onrender.com/').href;
    const sRes = await fetch(url);
    const text = await sRes.text();
    console.log(s, text.length);
    for (const name of ['Jeevanantham', 'Mahendran', 'Ilampooranan', 'Srinivas', 'Founder', 'Technical Head', 'Delivery Head', 'Sales and Marketing']) {
      if (text.includes(name)) {
        console.log(`=== Found ${name} in ${s} ===`);
        const idx = text.indexOf(name);
        console.log(text.substring(Math.max(0, idx - 100), Math.min(text.length, idx + 800)));
      }
    }
    
    // Also look for lazy loaded chunks
    const chunkMatches = [...text.matchAll(/["']([a-zA-Z0-9_\-]+\.js)["']/g)].map(m => m[1]);
    for (const chunk of new Set(chunkMatches)) {
      if (!scriptMatches.includes(chunk) && chunk.startsWith('chunk-')) {
        try {
          const chunkUrl = new URL(chunk, 'https://cloudvan-ui.onrender.com/').href;
          const cRes = await fetch(chunkUrl);
          if (cRes.ok) {
            const cText = await cRes.text();
            for (const name of ['Jeevanantham', 'Mahendran', 'Ilampooranan', 'Srinivas']) {
              if (cText.includes(name)) {
                console.log(`=== Found ${name} in LAZY CHUNK ${chunk} ===`);
                const idx = cText.indexOf(name);
                console.log(cText.substring(Math.max(0, idx - 200), Math.min(cText.length, idx + 1200)));
              }
            }
          }
        } catch (e) {}
      }
    }
  }
}

main().catch(console.error);
