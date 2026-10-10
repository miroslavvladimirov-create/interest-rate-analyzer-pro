const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

/**
 * Verification script for EURIBOR 9M visualization in "Пазарни лихвени проценти".
 * Usage: node scripts/verify_euribor_9m.cjs [targetUrl]
 */
async function main() {
  const targetUrl = process.argv[2] || 'https://ir-analysis-pro.web.app/app';
  console.log(`Verifying EURIBOR 9M visualization on: ${targetUrl}`);

  const CHROME_PATH = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const USER_DATA_DIR = path.join(__dirname, '..', 'scratch', 'chrome_test_profile_euribor9m');

  if (!fs.existsSync(USER_DATA_DIR)) {
    fs.mkdirSync(USER_DATA_DIR, { recursive: true });
  }

  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9245',
    '--user-data-dir=' + USER_DATA_DIR,
    '--no-first-run',
    '--disable-gpu',
    '--disable-extensions',
    '--window-size=1920,2000'
  ]);

  try {
    await new Promise(r => setTimeout(r, 2000));
    const res = await fetch('http://127.0.0.1:9245/json/new?' + encodeURIComponent(targetUrl), { method: 'PUT' });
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

    // 1. Click "Пазарни лихвени проценти" tab
    const tabClicked = await evalCode(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button, nav a, .nav-item, nav button'));
        const tab = buttons.find(b => b.textContent.includes('Пазарни'));
        if (tab) {
          tab.click();
          return true;
        }
        return false;
      })()
    `);
    console.log('Tab "Пазарни" clicked:', tabClicked);
    await new Promise(r => setTimeout(r, 2000));

    // 2. Click "9M" maturity button
    const clickSuccess = await evalCode(`
      (() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn9m = buttons.find(b => b.textContent.trim() === '9M');
        if (btn9m) {
          btn9m.click();
          return true;
        }
        return false;
      })()
    `);
    console.log('Clicked 9M button:', clickSuccess);
    await new Promise(r => setTimeout(r, 1500));

    // 3. Extract Card 2 value, chart points, and table first row
    const inspection = await evalCode(`
      (() => {
        // Find EURIBOR card text
        const cards = Array.from(document.querySelectorAll('.stat-card'));
        const euriborCard = cards.find(c => c.textContent.includes('EURIBOR'));
        const cardText = euriborCard ? euriborCard.innerText.split('\\n').filter(Boolean) : [];

        // Find SVG line for EURIBOR
        const lines = Array.from(document.querySelectorAll('.recharts-line-curve'));
        const linePaths = lines.map(l => l.getAttribute('d')).filter(Boolean);

        // Find Table Rows
        const rows = Array.from(document.querySelectorAll('tbody tr'));
        const firstRowCells = rows.length > 0 
          ? Array.from(rows[0].querySelectorAll('td')).map(td => td.textContent.trim()) 
          : [];

        return {
          cardContent: cardText,
          chartCurvesCount: lines.length,
          firstRowCells: firstRowCells
        };
      })()
    `);

    console.log('Verification inspection result:');
    console.log(JSON.stringify(inspection, null, 2));

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const snapPath = path.join(__dirname, '..', 'scratch', 'euribor_9m_verified.png');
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
