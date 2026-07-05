const XLSX = require('xlsx');
const fs = require('fs');

const filePath = 'C:\\Users\\miros\\OneDrive\\Desktop\\Interest_Rate_Analyzer_Pro\\Данни\\Депозити\\Bank interest rates - deposits from households with an agreed maturity of up to one year (new business) - euro area .xlsx';
const data = fs.readFileSync(filePath);
const workbook = XLSX.read(data, { type: 'buffer' });

['Данни', 'Анализ'].forEach(sheetName => {
  const worksheet = workbook.Sheets[sheetName];
  if (worksheet) {
    const json = XLSX.utils.sheet_to_json(worksheet);
    console.log(`\n--- Sheet: ${sheetName} ---`);
    console.log("Headers:", json.length > 0 ? Object.keys(json[0]).slice(0, 10) : "empty");
    console.log("First row:", json[0]);
  } else {
    console.log(`Sheet ${sheetName} not found`);
  }
});
