const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

/**
 * Script to verify the sparkline SVG polylines in the live or preview app.
 * Usage: node scripts/verify_sparkline_svg.cjs [targetUrl]
 */
async function main() {
  const targetUrl = process.argv[2] || 'https://ir-analysis-pro.web.app/app/?sequence=math';
  console.log(`Verifying sparkline SVG on: ${targetUrl}`);

  const CHROME_PATH = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const USER_DATA_DIR = path.join(__dirname, '..', 'scratch', 'chrome_test_profile_sparkline');

  if (!fs.existsSync(USER_DATA_DIR)) {
    fs.mkdirSync(USER_DATA_DIR, { recursive: true });
  }

  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9241',
    '--user-data-dir=' + USER_DATA_DIR,
    '--no-first-run',
    '--disable-gpu',
    '--disable-extensions'
  ]);

  try {
    await new Promise(r => setTimeout(r, 2000));
    const res = await fetch('http://127.0.0.1:9241/json/new?' + encodeURIComponent(targetUrl), { method: 'PUT' });
    const target = await res.json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let id = 1;
    function send(m, p = {}) {
      return new Promise(resolve => {
        const msgId = id++;
        const h = (e) => {
          const d = JSON.parse(e.data);
          if (d.id === msgId) {
            ws.removeEventListener('message', h);
            resolve(d.result);
          }
        };
        ws.addEventListener('message', h);
        ws.send(JSON.stringify({ id: msgId, method: m, params: p }));
      });
    }

    async function evalCode(e) {
      const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
      return r.result ? r.result.value : null;
    }

    console.log('Loading page...');
    await new Promise(r => setTimeout(r, 4000));

    // Navigate to Convergence tab
    await evalCode(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button, nav a, .nav-item'));
        const tab = buttons.find(b => b.textContent.includes('Конвергенция'));
        if (tab) tab.click();
      })()
    `);
    await new Promise(r => setTimeout(r, 1500));

    // Switch to Maturity Spreads mode
    await evalCode(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const spreadBtn = buttons.find(b => b.textContent.trim() === 'Матуритетни спредове');
        if (spreadBtn) spreadBtn.click();
      })()
    `);
    await new Promise(r => setTimeout(r, 1500));

    const result = await evalCode(`
      (() => {
        const svgs = Array.from(document.querySelectorAll('svg')).filter(s => s.getAttribute('width') === '120');
        if (svgs.length === 0) return { error: 'No 120x32 svg found in DOM' };
        
        const svg = svgs[0];
        const polylines = Array.from(svg.querySelectorAll('polyline'));
        const ptsLevel = polylines[0]?.getAttribute('points') || null;
        const ptsProx = polylines[1]?.getAttribute('points') || null;

        return {
          levelPointsRaw: ptsLevel,
          proxPointsRaw: ptsProx,
          totalPointsLevel: ptsLevel ? ptsLevel.trim().split(' ').length : 0,
          totalPointsProx: ptsProx ? ptsProx.trim().split(' ').length : 0
        };
      })()
    `);

    console.log('Result:', JSON.stringify(result, null, 2));
    ws.close();
  } finally {
    chromeProc.kill();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
