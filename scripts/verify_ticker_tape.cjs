const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

/**
 * Verification script for the moving ticker tape in Interest Rate Analyzer Pro.
 * Usage: node scripts/verify_ticker_tape.cjs [targetUrl]
 */
async function main() {
  const targetUrl = process.argv[2] || 'https://ir-analysis-pro.web.app/app';
  console.log(`Verifying Ticker Tape on: ${targetUrl}`);

  const CHROME_PATH = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const USER_DATA_DIR = path.join(__dirname, '..', 'scratch', 'chrome_test_profile_ticker');

  if (!fs.existsSync(USER_DATA_DIR)) {
    fs.mkdirSync(USER_DATA_DIR, { recursive: true });
  }

  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9249',
    '--user-data-dir=' + USER_DATA_DIR,
    '--no-first-run',
    '--disable-gpu',
    '--disable-extensions',
    '--window-size=1920,1080'
  ]);

  try {
    await new Promise(r => setTimeout(r, 2000));
    const res = await fetch('http://127.0.0.1:9249/json/new?' + encodeURIComponent(targetUrl), { method: 'PUT' });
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
    await new Promise(r => setTimeout(r, 4500));

    // 1. Inspect ticker items
    const tickerData = await evalCode(`
      (() => {
        const wrap = document.querySelector('.ticker-wrap');
        const content = document.querySelector('.ticker-content');
        if (!wrap || !content) return { error: 'Ticker wrap or content not found' };

        const items = Array.from(wrap.querySelectorAll('.ticker-item'));
        const itemTexts = items.map(it => it.innerText.replace(/\\s+/g, ' ').trim());

        // Check computed style for animation
        const initialPlayState = window.getComputedStyle(content).animationPlayState;

        // Check if hover pause is configured in stylesheet
        const hasHoverPauseRule = Array.from(document.styleSheets).some(sheet => {
          try {
            return Array.from(sheet.cssRules || []).some(rule => 
              rule.selectorText && rule.selectorText.includes('ticker') && rule.cssText.includes('paused')
            );
          } catch(e) { return false; }
        });

        return {
          totalItems: items.length,
          sampleItems: itemTexts.slice(0, 9),
          animationPlayState: initialPlayState,
          hasHoverPauseRule
        };
      })()
    `);

    console.log('Ticker Inspection Result:');
    console.log(JSON.stringify(tickerData, null, 2));

    // 2. Take screenshot of the top header area with ticker
    const shot = await send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width: 1920, height: 420, scale: 1 }
    });
    const snapPath = path.join(__dirname, '..', 'scratch', 'ticker_verified.png');
    fs.writeFileSync(snapPath, Buffer.from(shot.data, 'base64'));
    console.log(`Saved screenshot to ${snapPath}`);

    ws.close();
  } finally {
    chromeProc.kill();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
