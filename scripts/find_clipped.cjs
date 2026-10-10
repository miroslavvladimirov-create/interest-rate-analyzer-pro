const fs = require('fs');

const content = fs.readFileSync('c:/Users/miros/OneDrive/Desktop/Interest_Rate_Analyzer_Pro/src/components/QuantitativeAnalysis.tsx', 'utf8');
const lines = content.split('\n');

console.log('=== ELEMENTS WITH POTENTIAL OVERFLOW IN QA ===');
lines.forEach((l, i) => {
  if (
    /min-w-\[?\d+|w-\[\d+px\]|table-fixed|w-screen|-mx-|-ml-|-mr-|translate/i.test(l)
  ) {
    console.log(`Line ${i+1}: ${l.trim()}`);
  }
});
