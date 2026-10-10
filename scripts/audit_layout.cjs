const { spawn } = require('child_process');
const http = require('http');

async function testWidth(w, h) {
  return new Promise((resolve) => {
    const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
      '--headless=new',
      '--remote-debugging-port=9222',
      `--window-size=${w},${h}`,
      'https://ir-analysis-pro--step2-xn95ptc2.web.app/app/?sequence=math'
    ]);

    setTimeout(() => {
      http.get('http://127.0.0.1:9222/json', (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          const tabs = JSON.parse(data);
          const appTab = tabs.find(t => t.url && t.url.includes('sequence=math'));
          if (!appTab) {
            console.log('App tab not found for', w);
            chrome.kill();
            return resolve(null);
          }
          const ws = new WebSocket(appTab.webSocketDebuggerUrl);
          ws.onopen = () => {
            const code = `(() => {
              const main = document.querySelector('main');
              const mainRect = main ? main.getBoundingClientRect() : null;
              const all = Array.from(document.querySelectorAll('*'));
              const clipped = [];
              for (const el of all) {
                const r = el.getBoundingClientRect();
                const style = window.getComputedStyle(el);
                if (r.left < 0 || (mainRect && r.left < mainRect.left - 2)) {
                  if (el.offsetWidth > 0 && el.offsetHeight > 0) {
                    clipped.push({
                      tag: el.tagName,
                      class: el.className ? String(el.className).slice(0, 50) : '',
                      text: el.innerText ? el.innerText.trim().slice(0, 40) : '',
                      rectLeft: Math.round(r.left),
                      rectWidth: Math.round(r.width),
                      mainLeft: mainRect ? Math.round(mainRect.left) : null,
                      marginLeft: style.marginLeft,
                      paddingLeft: style.paddingLeft,
                      transform: style.transform
                    });
                  }
                }
              }
              // Check containers that have scrollWidth > clientWidth
              const overflowing = [];
              for (const el of all) {
                if (el.scrollWidth > el.clientWidth + 5 && el.clientWidth > 0) {
                  overflowing.push({
                    tag: el.tagName,
                    class: el.className ? String(el.className).slice(0, 50) : '',
                    clientWidth: el.clientWidth,
                    scrollWidth: el.scrollWidth,
                    scrollLeft: el.scrollLeft
                  });
                }
              }
              return {
                windowWidth: window.innerWidth,
                scrollX: window.scrollX,
                mainScrollLeft: main ? main.scrollLeft : null,
                mainRect: mainRect ? { left: Math.round(mainRect.left), width: Math.round(mainRect.width) } : null,
                clippedCount: clipped.length,
                clipped: clipped.slice(0, 10),
                overflowingCount: overflowing.length,
                overflowing: overflowing.slice(0, 10)
              };
            })()`;

            ws.send(JSON.stringify({
              id: 1,
              method: 'Runtime.evaluate',
              params: { expression: code, returnByValue: true }
            }));
          };
          ws.onmessage = (msg) => {
            const resp = JSON.parse(msg.data);
            const val = resp.result?.result?.value;
            console.log(`=== RESOLUTION ${w}x${h} ===`);
            console.log(JSON.stringify(val, null, 2));
            chrome.kill();
            setTimeout(resolve, 500);
          };
          ws.onerror = (err) => {
            console.error(err);
            chrome.kill();
            resolve(null);
          };
        });
      }).on('error', err => {
        console.error(err);
        chrome.kill();
        resolve(null);
      });
    }, 4000);
  });
}

async function main() {
  await testWidth(1920, 1080);
  await testWidth(1366, 768);
  await testWidth(390, 844);
}
main();
