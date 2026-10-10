const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

/**
 * Script to verify leave-one-out and focus country switching on convergence.
 * Usage: node scripts/verify_convergence_focus.cjs [targetUrl]
 */
async function main() {
  const targetUrl = process.argv[2] || 'https://ir-analysis-pro.web.app/app/?sequence=math';
  console.log(`Verifying convergence focus & leave-one-out on: ${targetUrl}`);

  const CHROME_PATH = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const USER_DATA_DIR = path.join(__dirname, '..', 'scratch', 'chrome_test_profile_focus');

  if (!fs.existsSync(USER_DATA_DIR)) {
    fs.mkdirSync(USER_DATA_DIR, { recursive: true });
  }

  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9242',
    '--user-data-dir=' + USER_DATA_DIR,
    '--no-first-run',
    '--disable-gpu',
    '--disable-extensions'
  ]);

  try {
    await new Promise(r => setTimeout(r, 2000));
    const res = await fetch('http://127.0.0.1:9242/json/new?' + encodeURIComponent(targetUrl), { method: 'PUT' });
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

    const checkStats = async (label) => {
      return await evalCode(`
        (() => {
          const text = document.body.innerText;
          const meanMatch = text.match(/Средна лихва[^\n]*\n([0-9.,]+)%?/i) || text.match(/Средна стойност[^\n]*\n([0-9.,]+)%?/i);
          const sigmaMatch = text.match(/Дисперсия[^\n]*\n([0-9.,]+)%?/i) || text.match(/Стандартно отклонение[^\n]*\n([0-9.,]+)%?/i);
          const titleMatch = text.match(/ПОЗИЦИЯ НА ([^\n]+)/i);
          return {
            label: '${label}',
            mean: meanMatch ? meanMatch[1] : null,
            sigma: sigmaMatch ? sigmaMatch[1] : null,
            focusTitle: titleMatch ? titleMatch[1] : null
          };
        })()
      `);
    };

    const initialStats = await checkStats('Initial (BG)');

    // Switch focus country to DE (Germany)
    await evalCode(`
      (() => {
        const selects = Array.from(document.querySelectorAll('select'));
        for (const s of selects) {
          const opt = Array.from(s.options).find(o => o.value === 'DE' || o.text.includes('Германия'));
          if (opt) {
            s.value = opt.value;
            s.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          }
        }
        return false;
      })()
    `);
    await new Promise(r => setTimeout(r, 1500));

    const deStats = await checkStats('Switched to DE');

    console.log('Stats Check:', JSON.stringify({ initialStats, deStats }, null, 2));
    ws.close();
  } finally {
    chromeProc.kill();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
