const { spawn } = require('child_process');
const os = require('os');
const path = require('path');

async function testAlignment() {
  const tmpDir = path.join(os.tmpdir(), 'chrome_align_' + Math.random().toString(36).substring(2));
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9223',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    `--user-data-dir=${tmpDir}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));

  try {
    const listRes = await fetch('http://127.0.0.1:9223/json/list');
    const tabs = await listRes.json();
    const pageTab = tabs.find(t => t.type === 'page');
    const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

    let msgId = 1;
    const send = (method, params = {}) => new Promise(res => {
      const id = msgId++;
      const handler = (evt) => {
        const msg = JSON.parse(evt.data);
        if (msg.id === id) {
          ws.removeEventListener('message', handler);
          res(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });

    await send('Page.enable');
    await send('Page.navigate', { url: 'https://ir-analysis-pro--step2-xn95ptc2.web.app/app/?sequence=math' });
    await new Promise(r => setTimeout(r, 4000));

    // Click on "Конвергенция с ЕЗ" tab
    await send('Runtime.evaluate', {
      expression: `(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const convBtn = buttons.find(b => b.textContent && b.textContent.includes('Конвергенция с ЕЗ'));
        if (convBtn) convBtn.click();
      })()`
    });
    await new Promise(r => setTimeout(r, 2500));

    const evalResult = await send('Runtime.evaluate', {
      expression: `(() => {
        const surfaces = Array.from(document.querySelectorAll('.recharts-surface'));
        let dotSvg = null;
        let barSvg = null;
        for (const s of surfaces) {
          if (s.querySelector('.recharts-scatter')) dotSvg = s;
          if (s.querySelector('.recharts-bar')) barSvg = s;
        }

        if (!dotSvg || !barSvg) {
          return { error: 'Could not find surfaces', count: surfaces.length };
        }

        // Get all dots from dotSvg
        const dotNodes = Array.from(dotSvg.querySelectorAll('.recharts-scatter-symbol circle'))
          .map(c => {
            const bbox = c.getBoundingClientRect();
            return {
              cy: parseFloat(c.getAttribute('cy') || 0),
              clientCenterY: (bbox.top + bbox.bottom) / 2
            };
          });

        // Get unique sorted cy positions for dots
        const uniqueDotY = Array.from(new Set(dotNodes.map(d => Math.round(d.clientCenterY * 10) / 10))).sort((a,b) => a - b);

        // Get all bars from barSvg
        const barNodes = Array.from(barSvg.querySelectorAll('.recharts-bar-rectangle path, .recharts-bar-rectangle rect'))
          .map(b => {
            const bbox = b.getBoundingClientRect();
            return {
              top: bbox.top,
              bottom: bbox.bottom,
              centerY: Math.round(((bbox.top + bbox.bottom) / 2) * 10) / 10,
              height: bbox.height
            };
          });

        const uniqueBarY = Array.from(new Set(barNodes.map(b => b.centerY))).sort((a,b) => a - b);

        // Also check Y-axis tick labels
        const allTexts = Array.from(dotSvg.querySelectorAll('text'))
          .map(t => {
            const bbox = t.getBoundingClientRect();
            return {
              text: t.textContent,
              centerY: Math.round(((bbox.top + bbox.bottom) / 2) * 10) / 10,
              parentClass: t.parentElement ? t.parentElement.className.baseVal || t.parentElement.className : ''
            };
          });

        return {
          uniqueDotYCount: uniqueDotY.length,
          uniqueBarYCount: uniqueBarY.length,
          textCount: allTexts.length,
          texts: allTexts,
          comparison: uniqueDotY.map((dotY, i) => {
            const barY = uniqueBarY[i];
            return {
              index: i,
              dotY,
              barY,
              diff: barY !== undefined ? Math.round((barY - dotY) * 10) / 10 : null
            };
          })
        };
      })()`,
      returnByValue: true
    });

    console.log('Result:', JSON.stringify(evalResult.result.value, null, 2));
    ws.close();
  } finally {
    chrome.kill();
  }
}

testAlignment().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
