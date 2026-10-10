const { spawn } = require('child_process');
const os = require('os');
const path = require('path');

async function auditConvergence(width, height) {
  const tmpDir = path.join(os.tmpdir(), 'chrome_test_' + Math.random().toString(36).substring(2));
  const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    `--window-size=${width},${height}`,
    `--user-data-dir=${tmpDir}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));
  const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
  const pageTab = list.find(t => t.type === 'page');
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const send = (method, params = {}) => new Promise(res => {
    const msgId = id++;
    const h = e => {
      const d = JSON.parse(e.data);
      if (d.id === msgId) { ws.removeEventListener('message', h); res(d.result); }
    };
    ws.addEventListener('message', h);
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 600
  });
  await send('Page.navigate', { url: 'https://ir-analysis-pro--step2-xn95ptc2.web.app/app/?sequence=math' });
  await new Promise(r => setTimeout(r, 4000));

  // Click on the 'Конвергенция с ЕЗ' button
  const clickRes = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const convBtn = btns.find(b => b.innerText && b.innerText.includes('Конвергенция с ЕЗ'));
        if (convBtn) {
          convBtn.click();
          return 'CLICKED_CONVERGENCE';
        }
        return 'BTN_NOT_FOUND';
      })()
    `,
    returnByValue: true
  });

  await new Promise(r => setTimeout(r, 3000));

  // Audit out-of-bounds elements on Convergence tab
  const auditRes = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const innerW = window.innerWidth;
        const all = Array.from(document.querySelectorAll('*'));
        
        // Find elements with scrollWidth > clientWidth
        const scrollOverflow = all.filter(el => el.scrollWidth > el.clientWidth && el.clientWidth > 0).map(el => {
          const s = window.getComputedStyle(el);
          return {
            tag: el.tagName.toLowerCase(),
            class: (el.className && typeof el.className === 'string') ? el.className.split(' ').slice(0, 5).join(' ') : '',
            clientWidth: el.clientWidth,
            scrollWidth: el.scrollWidth,
            overflowX: s.overflowX,
            text: (el.innerText || '').substring(0, 30).replace(/\\n/g, ' ')
          };
        });

        // Find elements that extend out of viewport
        const out = all.filter(el => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return false;
          return r.left < -0.5 || r.right > innerW + 0.5;
        }).map(el => {
          const r = el.getBoundingClientRect();
          const s = window.getComputedStyle(el);
          return {
            tag: el.tagName.toLowerCase(),
            class: (el.className && typeof el.className === 'string') ? el.className.split(' ').slice(0, 6).join(' ') : '',
            width: Math.round(r.width),
            left: Math.round(r.left),
            right: Math.round(r.right),
            scrollW: el.scrollWidth,
            minW: s.minWidth,
            maxW: s.maxWidth,
            text: (el.innerText || '').substring(0, 40).replace(/\\n/g, ' ')
          };
        });

        // Widest elements
        const widest = all.map(el => {
          const r = el.getBoundingClientRect();
          const s = window.getComputedStyle(el);
          return {
            tag: el.tagName.toLowerCase(),
            class: (el.className && typeof el.className === 'string') ? el.className.split(' ').slice(0, 5).join(' ') : '',
            width: Math.round(r.width),
            scrollWidth: el.scrollWidth,
            left: Math.round(r.left),
            right: Math.round(r.right),
            minWidth: s.minWidth,
            text: (el.innerText || '').substring(0, 30).replace(/\\n/g, ' ')
          };
        }).filter(x => x.width > innerW).sort((a, b) => b.width - a.width);

        return {
          viewportW: innerW,
          tabSwitch: ${JSON.stringify(clickRes.result.value)},
          scrollOverflowCount: scrollOverflow.length,
          scrollOverflow: scrollOverflow.slice(0, 10),
          outCount: out.length,
          out: out.slice(0, 30),
          widest: widest.slice(0, 10)
        };
      })()
    `,
    returnByValue: true
  });

  ws.close();
  chrome.kill();
  return auditRes.result.value;
}

async function main() {
  console.log('=== AUDITING 1920px ===');
  const res1920 = await auditConvergence(1920, 1080);
  console.log(JSON.stringify(res1920, null, 2));

  console.log('=== AUDITING 1366px ===');
  const res1366 = await auditConvergence(1366, 768);
  console.log(JSON.stringify(res1366, null, 2));

  console.log('=== AUDITING 390px ===');
  const res390 = await auditConvergence(390, 844);
  console.log(JSON.stringify(res390, null, 2));
}

main().catch(console.error);
