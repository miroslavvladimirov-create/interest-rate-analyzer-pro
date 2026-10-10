const fs = require('fs');

const content = fs.readFileSync('c:/Users/miros/OneDrive/Desktop/Interest_Rate_Analyzer_Pro/src/components/QuantitativeAnalysis.tsx', 'utf8');
const lines = content.split('\n');

console.log('=== ДЪЛБОК ОДИТ НА ТЕКСТОВЕ С ЧИСЛА В QuantitativeAnalysis.tsx ===');
lines.forEach((line, idx) => {
  // Check for lines in JSX that contain hardcoded digits followed by text or static metric claims
  if (
    line.includes('млн') ||
    line.includes('млрд') ||
    line.includes('страни') ||
    line.includes('държави') ||
    /20\d\d\s*г\./.test(line) ||
    /\b(18|19|20)\b.*(Еврозона|ЕЗ|панел)/i.test(line)
  ) {
    console.log(`Ред ${idx + 1}: ${line.trim()}`);
  }
});
