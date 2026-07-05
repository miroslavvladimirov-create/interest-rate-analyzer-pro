const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const dir = 'C:\\Users\\miros\\OneDrive\\Desktop\\Interest_Rate_Analyzer_Pro\\Данни\\Депозити';
const files = fs.readdirSync(dir);

files.forEach(fileName => {
    const filePath = path.join(dir, fileName);
    const data = fs.readFileSync(filePath);
    const workbook = XLSX.read(data, { type: 'buffer' });
    
    workbook.SheetNames.forEach(sheetName => {
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet);
        if (json.length > 0) {
            console.log(`\n--- File: ${fileName} | Sheet: ${sheetName} ---`);
            console.log("Headers:", Object.keys(json[0]).join(", "));
            console.log("First row data:", json[0]);
        }
    });
});
