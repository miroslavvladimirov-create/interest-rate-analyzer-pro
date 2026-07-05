const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const dir = 'C:\\Users\\miros\\OneDrive\\Desktop\\Interest_Rate_Analyzer_Pro\\Данни\\Депозити';
const files = fs.readdirSync(dir);

let depositMerged = {};

function formatExcelDate(rawDate) {
  if (rawDate instanceof Date) {
    if (!isNaN(rawDate.getTime())) {
      const userTimezoneOffset = rawDate.getTimezoneOffset() * 60000;
      const localDate = new Date(rawDate.getTime() - userTimezoneOffset);
      return localDate.toISOString().split('T')[0];
    }
  }
  if (typeof rawDate === 'number') {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const jsDate = new Date(excelEpoch.getTime() + rawDate * 24 * 60 * 60 * 1000);
    return jsDate.toISOString().split('T')[0];
  }
  const dateStr = String(rawDate).trim();
  const parts = dateStr.split('.');
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    const year = parts[2];
    return `${year}-${month}-${day}`;
  }
  return dateStr;
}

files.forEach(fileName => {
  const filePath = path.join(dir, fileName);
  const data = fs.readFileSync(filePath);
  // Replicating: XLSX.read(data, { type: 'array', cellDates: true })
  // In node, we pass 'buffer' instead of 'array' for read, but cellDates: true
  const workbook = XLSX.read(data, { type: 'buffer', cellDates: true });
  
    workbook.SheetNames.forEach(sheetName => {
      const worksheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(worksheet);
      const nameLower = sheetName.toLowerCase().trim();
      const fileLower = fileName.toLowerCase();

      if (json.length === 0) return;
      if (nameLower === 'данни' || nameLower === 'анализ' || nameLower === 'readme' || nameLower.includes('metadata')) return;

    if (nameLower.includes('deposit') || nameLower.includes('депозит') || fileLower.includes('deposit') || fileLower.includes('депозит') || fileLower.includes('bennet')) {
      let key = 'upTo1y';
      const fileNameLower = fileLower;
      if (fileNameLower.includes('bennet')) key = 'bennet';
      else if (fileNameLower.includes('composite')) key = 'composite';
      else if (fileNameLower.includes('ръст')) key = 'growth';
      else if (fileNameLower.includes('up to one year') || fileNameLower.includes('до 1')) key = 'upTo1y';
      else if (fileNameLower.includes('over one year')) key = 'over1y';
      else if (fileNameLower.includes('over two years') || fileNameLower.includes('над 2')) key = 'over2y';
      else if (fileNameLower.includes('corporations')) key = 'corporate';

      const isLongFormat = json.some(row => row["REF_AREA"] !== undefined);

      json.forEach(row => {
        const rawDate = row["TIME_PERIOD"] || row["Date"] || row["date"] || row["Период"] || Object.values(row)[0];
        if (rawDate) {
          const dateStr = formatExcelDate(rawDate);
          if (!dateStr || dateStr.includes('/') || dateStr.length > 10 || dateStr.toLowerCase().includes('обнов') || dateStr.toLowerCase().includes('после')) {
            return;
          }
          
          if (isLongFormat) {
            // ECB Long format
            if (row["REF_AREA"] !== undefined && row["OBS_VALUE"] !== undefined) {
              const countryCode = String(row["REF_AREA"]).trim();
              if (countryCode && !countryCode.startsWith('_') && countryCode.length <= 10) {
                const val = parseFloat(row["OBS_VALUE"]);
                if (!isNaN(val)) {
                  if (!depositMerged[dateStr]) depositMerged[dateStr] = { date: dateStr };
                  depositMerged[dateStr][`${key}_${countryCode}`] = val;
                }
              }
            }
          } else {
            // Wide format
            Object.keys(row).forEach(col => {
              const val = parseFloat(row[col]);
              if (!isNaN(val) && col !== 'TIME_PERIOD' && col !== 'Date' && col !== 'date' && col !== 'Период' && row[col] !== rawDate) {
                if (!col.startsWith('__EMPTY') && col.trim() !== '') {
                  if (!depositMerged[dateStr]) depositMerged[dateStr] = { date: dateStr };
                  depositMerged[dateStr][`${key}_${col.trim()}`] = val;
                }
              }
            });
          }
        }
      });
    }
  });
});

const depositList = Object.values(depositMerged).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
console.log("Total parsed deposits rows:", depositList.length);
if (depositList.length > 0) {
  console.log("First row keys:", Object.keys(depositList[0]));
  console.log("Last row keys:", Object.keys(depositList[depositList.length - 1]));
  
  // Find a row where 'upTo1y_U2' or similar exists
  const rowWithUpTo1y = depositList.find(row => Object.keys(row).some(k => k.startsWith('upTo1y_')));
  if (rowWithUpTo1y) {
    console.log("Row with upTo1y found:", rowWithUpTo1y.date);
    console.log("Keys on that row:", Object.keys(rowWithUpTo1y).filter(k => k.startsWith('upTo1y_')).slice(0, 5));
  } else {
    console.log("No row with upTo1y_ keys found!");
  }
}
