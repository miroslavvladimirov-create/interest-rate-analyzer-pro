const XLSX = require('xlsx');
const fs = require('fs');

const filePath = 'C:\\Users\\miros\\OneDrive\\Desktop\\Interest_Rate_Analyzer_Pro\\Данни\\Депозити\\Bank interest rates - deposits from households with an agreed maturity of up to one year (new business) - euro area .xlsx';
const data = fs.readFileSync(filePath);
const workbook = XLSX.read(data, { type: 'buffer' });

console.log("Sheet names (first 5):", workbook.SheetNames.slice(0, 5));
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const json = XLSX.utils.sheet_to_json(worksheet);
console.log(`First row in sheet ${sheetName}:`, json[0]);
