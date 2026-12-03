async function run() {
  const t = await (await fetch('https://cloudvan-ui.onrender.com/chunk-FUHOJPGE.js')).text();
  console.log('chunk-FUHOJPGE.js length:', t.length);
  console.log('Content:\n', t);
}
run();
