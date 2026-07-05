const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const fullPath = 'c:\\Users\\miros\\OneDrive\\Desktop\\Interest_Rate_Analyzer_Pro\\Данни\\Депозити\\Bank interest rates - deposits from households with an agreed maturity of up to one year (new business) - euro area .xlsx';

const workbook = XLSX.readFile(fullPath);
const sheetName = workbook.SheetNames[0];
const sheet = workbook.Sheets[sheetName];
const json = XLSX.utils.sheet_to_json(sheet);

console.log("First row:");
console.log(JSON.stringify(json[0], null, 2));

console.log("\nKeys of the first row:");
console.log(Object.keys(json[0]));
