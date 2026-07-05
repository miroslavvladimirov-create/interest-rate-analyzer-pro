import * as XLSX from 'xlsx';
import * as fs from 'fs';

const filePaths = [
    'c:/Users/miros/OneDrive/Desktop/Interest_Rate_Analyzer_Pro/Данни/Депозити/Bennet Index – срочни депозити – домакинства (до 2 години).xlsx',
    'c:/Users/miros/OneDrive/Desktop/Interest_Rate_Analyzer_Pro/Данни/Депозити/Composite cost of deposits-Bank interest rates - deposits from households with an agreed maturity (new business) - euro area  .xlsx',
    'c:/Users/miros/OneDrive/Desktop/Interest_Rate_Analyzer_Pro/Данни/Депозити/Депозити на домакинства-годшен темп на ръст.xlsx'
];

filePaths.forEach(filePath => {
    try {
        console.log(`\n--- Reading ${filePath.split('/').pop()} ---`);
        const workbook = XLSX.readFile(filePath);
        console.log("Sheet names:", workbook.SheetNames);
        
        workbook.SheetNames.forEach(sheetName => {
            console.log(`\nSheet: ${sheetName}`);
            const sheet = workbook.Sheets[sheetName];
            const json = XLSX.utils.sheet_to_json(sheet, {header: 1, range: 0});
            console.log("First 10 rows:");
            console.log(json.slice(0, 10));
        });
    } catch (e) {
        console.error(`Error reading ${filePath}:`, e.message);
    }
});
