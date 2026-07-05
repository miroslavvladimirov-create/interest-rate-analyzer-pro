const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const dir = 'C:\\Users\\miros\\OneDrive\\Desktop\\Interest_Rate_Analyzer_Pro\\Данни\\Депозити';
const files = fs.readdirSync(dir);

let depositMerged = {};

function formatExcelDate(dateVal) {
    if (!dateVal) return '';
    if (typeof dateVal === 'number') {
        const d = new Date(Math.round((dateVal - 25569) * 86400 * 1000));
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    if (typeof dateVal === 'string') {
        if (dateVal.match(/^\d{4}-\d{2}$/)) return `${dateVal}-01`;
    }
    try {
        const d = new Date(dateVal);
        if (!isNaN(d.getTime())) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    } catch(e) {}
    return String(dateVal);
}

files.forEach(fileName => {
    const filePath = path.join(dir, fileName);
    const data = fs.readFileSync(filePath);
    const workbook = XLSX.read(data, { type: 'buffer', cellDates: true });
    
    workbook.SheetNames.forEach(sheetName => {
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet);
        
        const nameLower = sheetName.toLowerCase().trim();
        const fileLower = fileName.toLowerCase();
        
        if (nameLower.includes('deposit') || nameLower.includes('депозит') || fileLower.includes('deposit') || fileLower.includes('депозит') || fileLower.includes('bennet')) {
            let key = 'upTo1y';
            if (fileLower.includes('bennet')) key = 'bennet';
            else if (fileLower.includes('composite')) key = 'composite';
            else if (fileLower.includes('ръст')) key = 'growth';
            else if (fileLower.includes('up to one year') || fileLower.includes('до 1')) key = 'upTo1y';
            else if (fileLower.includes('over one year')) key = 'over1y';
            else if (fileLower.includes('over two years') || fileLower.includes('над 2')) key = 'over2y';
            else if (fileLower.includes('corporations')) key = 'corporate';

            json.forEach(row => {
              const rawDate = row["TIME_PERIOD"] || row["Date"] || row["date"] || row["Период"];
              const valStr = row["OBS_VALUE"] || row["value"] || row["Стойност"] || row[sheetName];
              const val = parseFloat(valStr);
              if (rawDate && !isNaN(val)) {
                const dateStr = formatExcelDate(rawDate);
                if (!depositMerged[dateStr]) depositMerged[dateStr] = { date: dateStr };
                depositMerged[dateStr][key] = val;
              }
            });
        }
    });
});

const depositList = Object.values(depositMerged).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
let lastDep = {};
const depositListFilled = depositList.map(item => {
  ['upTo1y', 'over1y', 'over2y', 'bennet', 'composite', 'growth', 'corporate'].forEach(k => {
    if (item[k] !== undefined) lastDep[k] = item[k]; else item[k] = lastDep[k];
  });
  return item;
});

console.log("Parsed deposit records:", depositListFilled.length);
if (depositListFilled.length > 0) {
    console.log("First record:", depositListFilled[0]);
    console.log("Mid record:", depositListFilled[Math.floor(depositListFilled.length / 2)]);
    console.log("Last record:", depositListFilled[depositListFilled.length - 1]);
}
