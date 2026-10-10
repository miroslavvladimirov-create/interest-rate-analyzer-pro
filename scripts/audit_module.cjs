const fs = require('fs');

const file = 'src/components/QuantitativeAnalysis.tsx';
const content = fs.readFileSync(file, 'utf8');
const lines = content.split('\n');

const checks = [
  { name: '18 държави / 18-те', regex: /18/ },
  { name: '62.89', regex: /62\.89/ },
  { name: 'Октомври 2021', regex: /2021|октомври/i },
  { name: '2.60 / 2.61', regex: /2\.6[01]/ },
  { name: '0.63', regex: /0\.63/ },
  { name: '1.1 млрд', regex: /1\.1\s*млрд/ },
  { name: 'Категории на нивото', regex: /В рамките на ЕЗ|В периферията|Извън ЕЗ/ },
  { name: 'Потенциални причинители на ляво рязане (negative margin, transform, overflow, w-screen)', regex: /-ml-|-mx-|overflow-x|w-screen|-translate-x/ }
];

console.log('=== РЕЗУЛТАТИ ОТ ОДИТА НА HARDCODED ТЕКСТОВЕ И ЧИСЛА В QuantitativeAnalysis.tsx ===');
checks.forEach(check => {
  console.log(`\n--- Търсене за: ${check.name} ---`);
  let count = 0;
  lines.forEach((line, idx) => {
    if (check.regex.test(line)) {
      count++;
      console.log(`Ред ${idx + 1}: ${line.trim()}`);
    }
  });
  if (count === 0) {
    console.log('(няма намерени съвпадения)');
  }
});
