const XLSX = require('xlsx');
const fs = require('fs');

const dir = 'C:\\Users\\miros\\OneDrive\\Desktop\\Interest_Rate_Analyzer_Pro\\Данни\\Депозити';
const files = ['Bennet Index – срочни депозити – домакинства (до 2 години).xlsx', 'Депозити на домакинства-годшен темп на ръст.xlsx'];

files.forEach(fileName => {
  const filePath = `${dir}\\${fileName}`;
  if (fs.existsSync(filePath)) {
    const data = fs.readFileSync(filePath);
    const workbook = XLSX.read(data, { type: 'buffer' });
    console.log(`\n================ ${fileName} ================`);
    console.log("Sheets:", workbook.SheetNames);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const json = XLSX.utils.sheet_to_json(worksheet);
    console.log(`First row in sheet ${sheetName}:`, json[0]);
  } else {
    console.log(`File not found: ${fileName}`);
  }
});
