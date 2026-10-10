const fs = require('fs');

const files = ['src/App.tsx', 'src/components/QuantitativeAnalysis.tsx', 'src/index.css'];
files.forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');
  lines.forEach((l, i) => {
    if (/-ml-|-mx-|margin-left.*-|left:.*-|translate-x|-translate/i.test(l)) {
      console.log(f + ':' + (i + 1) + ' -> ' + l.trim());
    }
  });
});
