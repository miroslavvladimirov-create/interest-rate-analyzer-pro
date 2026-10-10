const { spawn } = require('child_process');
const os = require('os');
const path = require('path');

async function auditWidth(viewportW, viewportH) {
  const tmpDir = path.join(os.tmpdir(), 'chrome_audit_' + Math.random().toString(36).substring(2));
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    `--window-size=${viewportW},${viewportH}`,
    `--user-data-dir=${tmpDir}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));

  try {
    const listRes = await fetch('http://127.0.0.1:9222/json/list');
    const tabs = await listRes.json();
    const pageTab = tabs.find(t => t.type === 'page');
    if (!pageTab) throw new Error('No page tab found');

    const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.onopen = res;
      ws.onerror = rej;
    });

    let id = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const msgId = id++;
        const handler = (event) => {
          const data = JSON.parse(event.data);
          if (data.id === msgId) {
            ws.removeEventListener('message', handler);
            resolve(data.result);
          }
        };
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id: msgId, method, params }));
      });
    }

    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: viewportW,
      height: viewportH,
      deviceScaleFactor: 1,
      mobile: viewportW < 600
    });
    await send('Page.navigate', { url: 'https://ir-analysis-pro--step2-xn95ptc2.web.app/app/?sequence=math' });

    // Wait 5 seconds for React to mount, Firestore to load, and charts to render
    await new Promise(r => setTimeout(r, 5000));

    const auditScript = `
      (() => {
        const innerW = window.innerWidth;
        const all = Array.from(document.querySelectorAll('*'));

        // 1. Elements with scrollWidth > clientWidth
        const overflowingContainers = all.filter(el => {
          return el.scrollWidth > el.clientWidth && el.clientWidth > 0;
        }).map(el => {
          const style = window.getComputedStyle(el);
          return {
            tag: el.tagName.toLowerCase(),
            class: (el.className && typeof el.className === 'string') ? el.className.split(' ').slice(0, 5).join(' ') : '',
            clientWidth: el.clientWidth,
            scrollWidth: el.scrollWidth,
            overflowX: style.overflowX,
            textSnippet: (el.innerText || '').substring(0, 25).replace(/\\n/g, ' ')
          };
        });

        // 2. Elements whose bounding rect extends outside the viewport (left < 0 or right > innerW)
        const outOfBounds = all.filter(el => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return false;
          return r.left < -0.5 || r.right > innerW + 0.5;
        }).map(el => {
          const r = el.getBoundingClientRect();
          const style = window.getComputedStyle(el);
          return {
            tag: el.tagName.toLowerCase(),
            class: (el.className && typeof el.className === 'string') ? el.className.split(' ').slice(0, 6).join(' ') : '',
            width: Math.round(r.width),
            left: Math.round(r.left),
            right: Math.round(r.right),
            scrollWidth: el.scrollWidth,
            minWidth: style.minWidth,
            textSnippet: (el.innerText || '').substring(0, 30).replace(/\\n/g, ' ')
          };
        });

        // 3. Widest elements in the entire document
        const widest = all.map(el => {
          const r = el.getBoundingClientRect();
          const style = window.getComputedStyle(el);
          return {
            tag: el.tagName.toLowerCase(),
            class: (el.className && typeof el.className === 'string') ? el.className.split(' ').slice(0, 5).join(' ') : '',
            width: Math.round(r.width),
            scrollWidth: el.scrollWidth,
            left: Math.round(r.left),
            right: Math.round(r.right),
            minWidth: style.minWidth,
            textSnippet: (el.innerText || '').substring(0, 30).replace(/\\n/g, ' ')
          };
        }).filter(x => x.width > innerW).sort((a, b) => b.width - a.width);

        return {
          viewportW: innerW,
          totalElements: all.length,
          overflowingContainersCount: overflowingContainers.length,
          overflowingContainers,
          outOfBoundsCount: outOfBounds.length,
          outOfBounds: outOfBounds.slice(0, 30),
          widest: widest.slice(0, 15)
        };
      })()
    `;

    const res = await send('Runtime.evaluate', {
      expression: auditScript,
      returnByValue: true
    });

    ws.close();
    return res.result.value;
  } finally {
    chrome.kill();
  }
}

async function main() {
  console.log('--- AUDITING 1920px ---');
  const res1920 = await auditWidth(1920, 1080);
  console.log(JSON.stringify(res1920, null, 2));

  console.log('--- AUDITING 1366px ---');
  const res1366 = await auditWidth(1366, 768);
  console.log(JSON.stringify(res1366, null, 2));

  console.log('--- AUDITING 390px ---');
  const res390 = await auditWidth(390, 844);
  console.log(JSON.stringify(res390, null, 2));
}

main().catch(console.error);
