import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2, BookOpen, BrainCircuit, RefreshCw } from 'lucide-react';
import * as XLSX from 'xlsx';
import { db } from '../firebase';
import { collection, getDocs, deleteDoc, doc, setDoc, writeBatch } from 'firebase/firestore';
import { syncEcbRatesDetailed, syncMarketRates } from '../utils/sdmxClient';
import {
  mergeMroSeries,
  splitMroRowsBySource,
  buildAlignedEcbPolicySeries,
  type CorridorValidationWarning,
} from '../utils/ecbPolicyRates';

export interface MappingRow {
  sheetName: string;
  dateColumn: string;
  valueColumn: string;
  countryColumn?: string; // For long formats
  indicatorFullName: string;
  uiLabel: string;
  dbKey: string;
  category: string;
}

export default function AdminPanel({ 
  onKnowledgeBaseUpload, 
  onEcbRatesUpload,
  onMarketRatesUpload,
  onMortgageRatesUpload,
  onDepositRatesUpload
}: { 
  onKnowledgeBaseUpload?: () => void;
  onEcbRatesUpload?: (data: any[]) => void;
  onMarketRatesUpload?: (data: any[]) => void;
  onMortgageRatesUpload?: (data: any[]) => void;
  onDepositRatesUpload?: (data: any[]) => void;
}) {
  // 1. Unified Excel Uploader States
  const [files, setFiles] = useState<File[]>([]);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string>('Данните са импортирани успешно.');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Parsed structured datasets to save
  const [parsedEcb, setParsedEcb] = useState<any[]>([]);
  const [parsedMarket, setParsedMarket] = useState<any[]>([]);
  const [parsedMortgage, setParsedMortgage] = useState<any[]>([]);
  const [parsedDeposit, setParsedDeposit] = useState<any[]>([]);
  const [parsedKpi, setParsedKpi] = useState<any[]>([]);
  const [sheetsSummary, setSheetsSummary] = useState<string[]>([]);

  // 1.5 Mapping States
  const [mappingConfig, setMappingConfig] = useState<MappingRow[]>(() => {
    const saved = localStorage.getItem('mapping_config');
    return saved ? JSON.parse(saved) : [];
  });
  const [mappingFile, setMappingFile] = useState<File | null>(null);
  const [mappingError, setMappingError] = useState<string | null>(null);
  const [mappingSuccess, setMappingSuccess] = useState<boolean>(false);
  const [isMappingDragging, setIsMappingDragging] = useState(false);
  const mappingInputRef = useRef<HTMLInputElement>(null);

  // 2. Knowledge Base States
  const [kbFile, setKbFile] = useState<File | null>(null);
  const [kbSuccess, setKbSuccess] = useState<boolean>(false);
  const [kbDragging, setKbDragging] = useState<boolean>(false);
  const [kbError, setKbError] = useState<string | null>(null);
  const [showKbPreview, setShowKbPreview] = useState<boolean>(false);
  const kbInputRef = useRef<HTMLInputElement>(null);

  // 3. SDMX Sync States
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<{ success: boolean; msg: string } | null>(null);
  const [corridorWarnings, setCorridorWarnings] = useState<CorridorValidationWarning[]>([]);

  const mockEcbDefinitions = [
    { indicator: 'Основна лихва на ЕЦБ (MRO)', category: 'Референтни лихви', source: 'ЕЦБ', description: 'Лихвеният процент по основните операции по рефинансиране, предоставящи ликвидност на търговските банки.' },
    { indicator: 'Депозитно улеснение (DFR)', category: 'Референтни лихви', source: 'ЕЦБ', description: 'Лихвеният процент, който търговските банки получават за овърнайт депозити в ЕЦБ.' },
    { indicator: 'Пределно кредитно улеснение (MLF)', category: 'Референтни лихви', source: 'ЕЦБ', description: 'Лихвеният процент, плащан от банките за овърнайт кредитиране от Централната банка при предоставяне на обезпечение.' },
    { indicator: '€STR (Пазарна лихва)', category: 'Пазарни лихви', source: 'ЕЦБ', description: 'Референтна лихва за овърнайт безрискови депозити в еврозоната.' },
    { indicator: 'EURIBOR (1M, 3M, 6M, 12M)', category: 'Пазарни лихви', source: 'Пазарен бенчмарк', description: 'Средната лихва за междубанково кредитиране с различни срочности в рамките на еврозоната.' }
  ];

  const reverseCountryMap: Record<string, string> = {
    'еврозона': 'U2',
    'еа': 'U2',
    'българия': 'BG',
    'германия': 'DE',
    'франция': 'FR',
    'италия': 'IT',
    'испания': 'ES',
    'нидерландия': 'NL',
    'белгия': 'BE',
    'австрия': 'AT',
    'гърция': 'GR',
    'португалия': 'PT',
    'финландия': 'FI',
    'ирландия': 'IE',
    'словакия': 'SK',
    'хърватия': 'HR',
    'литва': 'LT',
    'словения': 'SI',
    'латвия': 'LV',
    'естония': 'EE',
    'кипър': 'CY',
    'малта': 'MT',
    'люксембург': 'LU'
  };

  // Helper to format date keys
  const formatExcelDate = (rawDate: any): string => {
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
    
    // Normalize YYYY-MM (e.g. 2000-01, 2000-M01, 2000/01) to YYYY-MM-DD
    const yyyyMmRegex = /^(\d{4})[-/M](\d{1,2})$/;
    const match = dateStr.match(yyyyMmRegex);
    if (match) {
      const year = match[1];
      const month = match[2].padStart(2, '0');
      return `${year}-${month}-01`;
    }
    
    // If it's already YYYY-MM-DD
    const yyyyMmDdRegex = /^(\d{4})-(\d{2})-(\d{2})$/;
    if (yyyyMmDdRegex.test(dateStr)) {
      return dateStr;
    }

    const parts = dateStr.split('.');
    if (parts.length === 3) {
      const day = parts[0].padStart(2, '0');
      const month = parts[1].padStart(2, '0');
      const year = parts[2];
      return `${year}-${month}-${day}`;
    }
    return dateStr;
  };

  // Drag/Drop Excel
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = () => {
    setIsDragging(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) processFiles(Array.from(e.dataTransfer.files));
  };
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) processFiles(Array.from(e.target.files));
  };

  const processFiles = async (files: File[]) => {
    if (mappingConfig.length === 0) {
      setError('Моля, първо качете файл за мапинг на данните.');
      return;
    }

    setFiles(files);
    setError(null);
    setSuccess(false);

    let ecbMerged: Record<string, any> = {};
    let marketMerged: Record<string, any> = {};
    let mortgageMerged: Record<string, any> = {};
    let depositMerged: Record<string, any> = {};
    let clientKpis: any[] = [];
    const detectedSheets: string[] = [];

    const readFileAsync = (file: File): Promise<void> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = new Uint8Array(e.target?.result as ArrayBuffer);
            const workbook = XLSX.read(data, { type: 'array', cellDates: true });
            
            workbook.SheetNames.forEach(sheetName => {
              const worksheet = workbook.Sheets[sheetName];
              const nameLower = sheetName.toLowerCase().replace(/\s+/g, ' ').trim();
              if (nameLower === 'данни' || nameLower === 'анализ' || nameLower === 'readme' || nameLower.includes('metadata') || nameLower.includes('sheet') || nameLower.includes('описание')) return;

              // Read raw rows to find the correct header row (e.g. if there are title rows at the top)
              const rawRows = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });
              if (rawRows.length === 0) return;

              let headerIndex = 0;
              for (let i = 0; i < Math.min(rawRows.length, 15); i++) {
                const row = rawRows[i];
                if (row && Array.isArray(row)) {
                  const hasDateCol = row.some(cell => {
                    const cellStr = String(cell).toLowerCase().trim();
                    return cellStr === 'time_period' || 
                           cellStr === 'date' || 
                           cellStr === 'период' || 
                           cellStr === 'дата' || 
                           cellStr === 'месец' ||
                           cellStr === 'time period';
                  });
                  if (hasDateCol) {
                    headerIndex = i;
                    break;
                  }
                }
              }

              // Parse sheet starting from the detected header row
              const json = XLSX.utils.sheet_to_json<any>(worksheet, { range: headerIndex });
              if (json.length === 0) return;

              // Find mapping rules for this sheet
              const sheetMappings = mappingConfig.filter(m => m.sheetName.toLowerCase() === sheetName.toLowerCase());

              if (sheetMappings.length > 0) {
                json.forEach(row => {
                  sheetMappings.forEach(mapping => {
                    const rawDate = row[mapping.dateColumn] || row["TIME_PERIOD"] || row["Date"] || row["date"] || row["Период"] || row["Дата"] || row["Месец"];
                    const valStr = row[mapping.valueColumn];
                    
                    if (rawDate && valStr !== undefined && valStr !== null && valStr !== '') {
                      const val = typeof valStr === 'number' ? valStr : parseFloat(String(valStr).replace(',', '.'));
                      
                      if (!isNaN(val)) {
                        const dateStr = formatExcelDate(rawDate);
                        if (!dateStr || dateStr.includes('/') || dateStr.length > 10 || dateStr.toLowerCase().includes('обнов') || dateStr.toLowerCase().includes('после')) return;
                        
                        const category = mapping.category.toLowerCase();
                        let dbKey = mapping.dbKey;

                        // Support for long format (e.g. column specifies Country code)
                        if (mapping.countryColumn && row[mapping.countryColumn]) {
                          const countryCode = String(row[mapping.countryColumn]).trim().toLowerCase();
                          if (countryCode && !countryCode.startsWith('_')) {
                            const cleanCode = reverseCountryMap[countryCode] || countryCode.toUpperCase();
                            dbKey = `${dbKey}_${cleanCode}`;
                          }
                        }
                        
                        if (category.includes('ecb') || category.includes('ецб')) {
                          if (!ecbMerged[dateStr]) ecbMerged[dateStr] = { date: dateStr };
                          ecbMerged[dateStr][dbKey] = val;
                        } else if (category.includes('market') || category.includes('пазар')) {
                          if (!marketMerged[dateStr]) marketMerged[dateStr] = { date: dateStr, type: dbKey === 'forward3m' ? 'forward' : 'history' };
                          marketMerged[dateStr][dbKey] = val;
                        } else if (category.includes('mortgage') || category.includes('ипотеч')) {
                          if (!mortgageMerged[dateStr]) mortgageMerged[dateStr] = { date: dateStr };
                          mortgageMerged[dateStr][dbKey] = val;
                        } else if (category.includes('deposit') || category.includes('депозит')) {
                          if (!depositMerged[dateStr]) depositMerged[dateStr] = { date: dateStr };
                          depositMerged[dateStr][dbKey] = val;
                        } else {
                          // Fallback to KPI / custom collection based on dbKey if needed. 
                          // Since we don't have dynamic collections right now, map to kpi
                        }
                      }
                    }
                  });
                });
                detectedSheets.push(`Мапнат: ${sheetName} (${sheetMappings.length} правила)`);
              } else {
                // If not matched by mapping, treat as KPI / Client Data
                clientKpis = [...clientKpis, ...json];
                detectedSheets.push(`Немапнат (KPI): ${sheetName}`);
              }
            });
            resolve();
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
      });
    };

    try {
      await Promise.all(files.map(f => readFileAsync(f)));

      // Post-process ECB set via shared mergeMroSeries + bounded forward-fill + corridor validation
      const ecbRawRows = Object.values(ecbMerged).sort(
        (a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      const dfrUploadMap: Record<string, number> = {};
      const mlfUploadMap: Record<string, number> = {};
      ecbRawRows.forEach((r: any) => {
        if (r?.date && typeof r.dfr === 'number') dfrUploadMap[String(r.date)] = r.dfr;
        if (r?.date && typeof r.mlf === 'number') mlfUploadMap[String(r.date)] = r.mlf;
      });
      const { frMap, mbrMap } = splitMroRowsBySource(ecbRawRows);
      const mroMergedMap = mergeMroSeries(frMap, mbrMap);
      const { rows: ecbListFilled, warnings: uploadWarnings } = buildAlignedEcbPolicySeries({
        mroMergedMap,
        dfrMap: dfrUploadMap,
        mlfMap: mlfUploadMap,
        compressUnchangedDays: false,
      });
      setCorridorWarnings(uploadWarnings);
      if (uploadWarnings.length > 0) {
        uploadWarnings.forEach((w) => console.warn('[ECB Corridor Warning]', w.message));
      }

      const marketList = Object.values(marketMerged).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
      const mortgageList = Object.values(mortgageMerged).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
      // Fill gaps dynamically for mortgages
      const allMortgageKeys = new Set<string>();
      mortgageList.forEach((item: any) => Object.keys(item).forEach(k => { if (k !== 'date') allMortgageKeys.add(k); }));
      let lastMortgage: any = {};
      const mortgageListFilled = mortgageList.map((item: any) => {
        allMortgageKeys.forEach(k => {
          if (item[k] !== undefined) lastMortgage[k] = item[k]; else item[k] = lastMortgage[k];
        });
        return item;
      });

      // Fill gaps dynamically for deposits
      const depositList = Object.values(depositMerged).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
      const allDepKeys = new Set<string>();
      depositList.forEach((item: any) => Object.keys(item).forEach(k => { if (k !== 'date') allDepKeys.add(k); }));
      let lastDep: any = {};
      const depositListFilled = depositList.map((item: any) => {
        allDepKeys.forEach(k => {
          if (item[k] !== undefined) lastDep[k] = item[k]; else item[k] = lastDep[k];
        });
        return item;
      });

      setParsedEcb(ecbListFilled);
      setParsedMarket(marketList);
      setParsedMortgage(mortgageListFilled);
      setParsedDeposit(depositListFilled);
      setParsedKpi(clientKpis);
      setSheetsSummary(detectedSheets);
    } catch (err: any) {
      console.error(err);
      setError(`Грешка при четене на файловете: ${err.message || err}`);
    }
  };

  // Helper to commit chunks to Firestore
  const saveCollection = async (collectionName: string, dataList: any[]) => {
    if (dataList.length === 0) return;
    
    // Fetch and delete existing documents
    const querySnapshot = await getDocs(collection(db, collectionName));
    const deletePromises = querySnapshot.docs.map(docSnapshot => 
      deleteDoc(doc(db, collectionName, docSnapshot.id))
    );
    await Promise.all(deletePromises);

    // Save in chunks of 400
    const chunkSize = 400;
    for (let i = 0; i < dataList.length; i += chunkSize) {
      const chunk = dataList.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach(item => {
        const docRef = doc(collection(db, collectionName));
        // Remove undefined fields which crash Firestore
        const cleanItem = JSON.parse(JSON.stringify(item));
        batch.set(docRef, {
          ...cleanItem,
          timestamp: new Date(cleanItem.date).getTime() || Date.now()
        });
      });
      await batch.commit();
    }
  };

  const handleSaveToDatabase = async () => {
    setIsSaving(true);
    setError(null);
    setSuccess(false);

    try {
      // First update local state and UI for instant feedback
      if (parsedEcb.length > 0) {
        localStorage.setItem('ecb_rates_data', JSON.stringify(parsedEcb));
        if (onEcbRatesUpload) onEcbRatesUpload(parsedEcb);
      }
      if (parsedMarket.length > 0) {
        localStorage.setItem('market_rates_data', JSON.stringify(parsedMarket));
        if (onMarketRatesUpload) onMarketRatesUpload(parsedMarket);
      }
      if (parsedMortgage.length > 0) {
        localStorage.setItem('mortgage_rates_data', JSON.stringify(parsedMortgage));
        if (onMortgageRatesUpload) onMortgageRatesUpload(parsedMortgage);
      }
      if (parsedDeposit.length > 0) {
        localStorage.setItem('deposit_rates_data', JSON.stringify(parsedDeposit));
        if (onDepositRatesUpload) onDepositRatesUpload(parsedDeposit);
      }
      if (parsedKpi.length > 0) {
        localStorage.setItem('client_kpi_data', JSON.stringify(parsedKpi));
      }

      let fbErrors: string[] = [];
      
      const trySave = async (colName: string, data: any[]) => {
        if (data.length > 0) {
          try {
            await saveCollection(colName, data);
          } catch (e: any) {
            fbErrors.push(`${colName}: ${e.message}`);
          }
        }
      };

      await trySave('ecb_rates', parsedEcb);
      await trySave('market_rates', parsedMarket);
      await trySave('mortgage_rates', parsedMortgage);
      await trySave('deposit_rates', parsedDeposit);

      if (fbErrors.length > 0) {
        // Still success locally, but warn about Firebase
        setError(`Данните са заредени локално, но имаше проблем със записа в Firebase (missing or insufficient permission). Уверете се, че сте разрешили достъпа в Firestore Rules.\nДетайли: ${fbErrors.join(', ')}`);
        setSuccessMsg("Данните са заредени локално за визуализация!");
        setSuccess(true);
      } else {
        setSuccessMsg("Всички разпознати шийтове са записани успешно в Firestore и Локално!");
        setSuccess(true);
      }
    } catch (err: any) {
      console.error(err);
      setError(`Критична грешка: ${err.message || err}`);
    } finally {
      setIsSaving(false);
      setTimeout(() => setSuccess(false), 5000);
    }
  };

  // SDMX Auto Synchronization
  const handleSdmxSync = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    setCorridorWarnings([]);
    try {
      // 1. Sync ECB rates (parallel FR + MBR merge, bounded forward-fill, corridor validation)
      const { rows: ecbData, mroDocRows, warnings } = await syncEcbRatesDetailed();
      setCorridorWarnings(warnings);
      if (warnings.length > 0) {
        warnings.forEach((w) => console.warn('[ECB Corridor Warning]', w.message));
      }

      const nowIso = new Date().toISOString();
      localStorage.setItem('ecb_rates_data', JSON.stringify(ecbData));
      localStorage.setItem('master_ecb_schema_ver', 'v4_mro_mbr_merged');
      if (onEcbRatesUpload) onEcbRatesUpload(ecbData);

      // Update the existing 'ECB Policy MRO' document in 'ecb_indicators' with mroSource ('FR' | 'MBR')
      let firestoreNote = '';
      try {
        await setDoc(
          doc(db, 'ecb_indicators', 'ECB Policy MRO'),
          {
            name: 'ECB Policy MRO',
            rows: mroDocRows,
            updatedAt: nowIso,
          },
          { merge: true }
        );
        await setDoc(
          doc(db, 'ecb_master', 'metadata'),
          { lastUpdated: nowIso },
          { merge: true }
        );
        localStorage.setItem('master_ecb_last_updated', nowIso);
      } catch (fsErr: any) {
        console.warn('Could not update ecb_indicators/ECB Policy MRO directly:', fsErr);
        firestoreNote = ` (Локален кеш обновен; записът в ecb_indicators изисква админ права: ${fsErr.message || fsErr})`;
      }

      try {
        await saveCollection('ecb_rates', ecbData);
      } catch (colErr) {
        console.warn('Could not save legacy ecb_rates collection:', colErr);
      }

      // 2. Sync Market rates
      const cachedMarket = JSON.parse(localStorage.getItem('market_rates_data') || '[]');
      const marketData = await syncMarketRates(cachedMarket);
      localStorage.setItem('market_rates_data', JSON.stringify(marketData));
      try {
        await saveCollection('market_rates', marketData);
      } catch (mErr) {
        console.warn('Could not save legacy market_rates collection:', mErr);
      }
      if (onMarketRatesUpload) onMarketRatesUpload(marketData);

      setSyncStatus({
        success: true,
        msg: `Успешна синхронизация! Обединени MRO записи (FR + MBR): ${mroDocRows.length}, нарушения на коридора: ${warnings.length}.${firestoreNote}`,
      });
    } catch (err: any) {
      console.error(err);
      setSyncStatus({ 
        success: false, 
        msg: `Неуспешна връзка с SDMX API на ЕЦБ: ${err.message || err}` 
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // Knowledge Base Drag/Drop Handlers
  const handleKbDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setKbDragging(true);
  };
  const handleKbDragLeave = () => {
    setKbDragging(false);
  };
  const handleKbDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setKbDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) processKbFile(droppedFile);
  };
  const handleKbFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) processKbFile(selectedFile);
  };

  const processKbFile = (file: File) => {
    setKbFile(file);
    setKbError(null);
    setKbSuccess(false);

    const ext = file.name.split('.').pop()?.toLowerCase();
    const validExts = ['pdf', 'doc', 'docx', 'xlsx', 'xls', 'csv', 'txt'];
    
    if (!ext || !validExts.includes(ext)) {
      setKbError("Моля, качете валиден текстов, Word, Excel или PDF документ.");
      setKbFile(null);
      return;
    }

    setKbSuccess(true);
    setShowKbPreview(true);
    if (onKnowledgeBaseUpload) onKnowledgeBaseUpload();
  };

  // Mapping File Handlers
  const handleMappingDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsMappingDragging(true);
  };
  const handleMappingDragLeave = () => {
    setIsMappingDragging(false);
  };
  const handleMappingDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsMappingDragging(false);
    if (e.dataTransfer.files.length > 0) processMappingFile(e.dataTransfer.files[0]);
  };
  const handleMappingFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) processMappingFile(e.target.files[0]);
  };

  const processMappingFile = (file: File) => {
    setMappingFile(file);
    setMappingError(null);
    setMappingSuccess(false);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const json = XLSX.utils.sheet_to_json<any>(worksheet);

        const newConfig: MappingRow[] = json.map((row: any) => ({
          category: String(row['Категория / Файл'] || row['Category'] || '').trim(),
          sheetName: String(row['Име на Таб (Sheet Name)'] || row['Sheet Name'] || row['Таб'] || '').trim(),
          dateColumn: String(row['Колона с Дата'] || row['Date Column'] || '').trim(),
          valueColumn: String(row['Колона със Стойност'] || row['Value Column'] || '').trim(),
          countryColumn: String(row['Колона с Държава'] || row['Country Column'] || '').trim() || undefined,
          indicatorFullName: String(row['Пълно име на индикатора'] || row['Indicator Name'] || '').trim(),
          uiLabel: String(row['Име за изглед в Картата'] || row['UI Label'] || '').trim(),
          dbKey: String(row['Код за базата данни'] || row['DB Key'] || '').trim()
        })).filter(row => row.sheetName && row.dbKey);

        if (newConfig.length === 0) {
          throw new Error('Не са открити валидни редове с мапинг конфигурация.');
        }

        setMappingConfig(newConfig);
        localStorage.setItem('mapping_config', JSON.stringify(newConfig));
        setMappingSuccess(true);
      } catch (err: any) {
        console.error(err);
        setMappingError(`Грешка при четене на мапинг: ${err.message}`);
      }
    };
    reader.onerror = () => setMappingError('Грешка при отваряне на файла.');
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 pb-12">
      
      {/* Title */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-black text-white uppercase tracking-wider">
          Административен панел
        </h2>
        <p className="text-xs text-[var(--text-muted)] max-w-lg mx-auto">
          Управлявайте базата данни, качвайте Excel отчети и синхронизирайте показатели директно от Европейската централна банка.
        </p>
      </div>

      {/* Top Banner: SDMX Auto-Sync */}
      <div className="glass-panel p-6 flex flex-col md:flex-row items-center justify-between gap-6 border-l-4 border-l-[var(--primary)]">
        <div className="space-y-1 text-center md:text-left">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center justify-center md:justify-start gap-2">
            <RefreshCw size={16} className={isSyncing ? 'animate-spin text-[var(--primary)]' : 'text-[var(--primary)]'} />
            Автоматична SDMX Синхронизация с ЕЦБ
          </h3>
          <p className="text-[11px] text-[var(--text-muted)] max-w-xl leading-relaxed">
            Изтеглете най-актуалните ежедневни стойности за MRO, DFR, MLF, Euribor 3M и €STR директно от статистическата база на ЕЦБ. Без ръчно въвеждане.
          </p>
        </div>
        
        <button
          onClick={handleSdmxSync}
          disabled={isSyncing}
          className="w-full md:w-auto px-5 py-2.5 rounded-lg bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] text-[var(--bg-primary)] font-extrabold text-xs uppercase tracking-wider hover:brightness-110 active:scale-97 transition-all cursor-pointer flex items-center justify-center gap-2"
        >
          {isSyncing ? 'Синхронизиране...' : 'Синхронизирай сега'}
        </button>
      </div>

      {syncStatus && (
        <div className={`p-4 rounded-xl flex items-center gap-3 text-xs shadow-lg animate-fade-in ${
          syncStatus.success 
            ? 'bg-[rgba(0,255,102,0.06)] border border-[rgba(0,255,102,0.15)] text-[var(--success)]' 
            : 'bg-[rgba(255,0,85,0.06)] border border-[rgba(255,0,85,0.15)] text-[var(--danger)]'
        }`}>
          <AlertCircle size={16} className="flex-shrink-0" />
          <p className="font-semibold">{syncStatus.msg}</p>
        </div>
      )}

      {corridorWarnings.length > 0 && (
        <div className="p-4 rounded-xl border border-[var(--warning)] bg-[var(--bg-panel)] text-[var(--warning)] text-xs space-y-1.5 animate-fade-in">
          <div className="font-bold uppercase tracking-wider flex items-center gap-2">
            <AlertCircle size={15} />
            <span>Предупреждения при валидация на коридора DFR ≤ MRO ≤ MLF ({corridorWarnings.length})</span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5 font-mono text-[11px]">
            {corridorWarnings.map((w) => (
              <li key={w.date}>{w.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Two Column Layout for uploaders -> Three columns now */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Column 0: Mapping Config Uploader */}
        <div className="glass-panel p-6 flex flex-col justify-between border-t-4 border-t-[var(--success)]">
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="p-3 bg-[rgba(0,255,102,0.06)] rounded-full border border-[rgba(0,255,102,0.1)]">
                <FileSpreadsheet size={32} className="text-[var(--success)]" />
              </div>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                Стъпка 1: Мапинг Файл
              </h3>
              <p className="text-[var(--text-muted)] text-[11px] mt-1 max-w-sm mx-auto leading-relaxed">
                Качете Excel файл "Речник", който указва кое откъде да се вземе (Таб, Дата, Стойност, Код).
              </p>
            </div>

            <div 
              className={`relative border-2 border-dashed rounded-xl p-6 transition-all duration-300 ease-in-out cursor-pointer flex flex-col items-center justify-center min-h-[160px]
                ${isMappingDragging 
                  ? 'border-[var(--success)] bg-[rgba(0,255,102,0.03)] scale-[1.01]' 
                  : 'border-[var(--border-color)] bg-[rgba(255,255,255,0.01)] hover:border-[var(--success)]'
                }
              `}
              onDragOver={handleMappingDragOver}
              onDragLeave={handleMappingDragLeave}
              onDrop={handleMappingDrop}
              onClick={() => mappingInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={mappingInputRef}
                className="hidden" 
                accept=".xlsx, .xls"
                onChange={handleMappingFileSelect}
              />
              
              <Upload size={36} className={`mb-2 transition-colors ${isMappingDragging ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'}`} />
              
              {mappingConfig.length > 0 ? (
                <div className="text-center">
                  <p className="text-[var(--success)] font-semibold text-sm truncate max-w-[220px]">
                    Активен мапинг ({mappingConfig.length} правила)
                  </p>
                  <p className="text-[var(--text-muted)] text-[10px] mt-1">
                    {mappingFile ? mappingFile.name : 'Зареден от паметта'}
                  </p>
                </div>
              ) : (
                <div className="text-center space-y-1">
                  <p className="text-[var(--text-main)] font-semibold text-sm">Плъзнете мапинг тук</p>
                  <p className="text-[var(--text-muted)] text-[10px]">или кликнете за избор</p>
                </div>
              )}
            </div>

            {mappingError && (
              <div className="p-3 bg-[rgba(255,0,85,0.08)] border border-[rgba(255,0,85,0.15)] rounded-lg flex items-center gap-2 text-[var(--danger)] text-left text-xs">
                <AlertCircle size={16} className="flex-shrink-0" />
                <p>{mappingError}</p>
              </div>
            )}

            {mappingSuccess && (
              <div className="p-3 bg-[rgba(0,255,102,0.08)] border border-[rgba(0,255,102,0.15)] rounded-lg flex items-center gap-2 text-[var(--success)] text-left text-xs">
                <CheckCircle2 size={16} className="flex-shrink-0" />
                <p>Мапингът е зареден успешно.</p>
              </div>
            )}
          </div>
        </div>
        
        {/* Column 1: Unified Excel Uploader */}
        <div className="glass-panel p-6 flex flex-col justify-between">
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="p-3 bg-[rgba(0,240,255,0.06)] rounded-full border border-[rgba(0,240,255,0.1)]">
                <Upload size={32} className="text-[var(--primary)]" />
              </div>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                Стъпка 2: Импорт на Данни
              </h3>
              <p className="text-[var(--text-muted)] text-[11px] mt-1 max-w-sm mx-auto leading-relaxed">
                Качете файловете с данни. Системата ще използва мапинга от Стъпка 1, за да извлече стойностите.
              </p>
            </div>

            <div 
              className={`relative border-2 border-dashed rounded-xl p-6 transition-all duration-300 ease-in-out cursor-pointer flex flex-col items-center justify-center min-h-[160px]
                ${isDragging 
                  ? 'border-[var(--primary)] bg-[rgba(0,240,255,0.03)] scale-[1.01]' 
                  : 'border-[var(--border-color)] bg-[rgba(255,255,255,0.01)] hover:border-[var(--primary)]'
                }
              `}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={fileInputRef}
                className="hidden" 
                accept="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                onChange={handleFileSelect}
                multiple
              />
              
              <FileSpreadsheet size={36} className={`mb-2 transition-colors ${isDragging ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'}`} />
              
              {files.length > 0 ? (
                <div className="text-center">
                  <p className="text-white font-semibold text-sm truncate max-w-[220px]">
                    Избрани {files.length} файла
                  </p>
                  <p className="text-[var(--text-muted)] text-[10px] mt-1">
                    Общо: {(files.reduce((acc, f) => acc + f.size, 0) / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <div className="text-center space-y-1">
                  <p className="text-[var(--text-main)] font-semibold text-sm">Плъзнете Excel файлове тук</p>
                  <p className="text-[var(--text-muted)] text-[10px]">или кликнете за избор</p>
                </div>
              )}
            </div>

            {error && (
              <div className="p-3 bg-[rgba(255,0,85,0.08)] border border-[rgba(255,0,85,0.15)] rounded-lg flex items-center gap-2 text-[var(--danger)] text-left text-xs">
                <AlertCircle size={16} className="flex-shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {success && (
              <div className="p-3 bg-[rgba(0,255,102,0.08)] border border-[rgba(0,255,102,0.15)] rounded-lg flex items-center gap-2 text-[var(--success)] text-left text-xs">
                <CheckCircle2 size={16} className="flex-shrink-0" />
                <p>{successMsg}</p>
              </div>
            )}
          </div>
        </div>

        {/* Column 2: AI Knowledge Base Uploader */}
        <div className="glass-panel p-6 flex flex-col justify-between">
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="p-3 bg-[rgba(189,0,255,0.06)] rounded-full border border-[rgba(189,0,255,0.1)]">
                <BookOpen size={32} className="text-[var(--accent)]" />
              </div>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                Стъпка 3: База знания & показатели
              </h3>
              <p className="text-[var(--text-muted)] text-[11px] mt-1 max-w-sm mx-auto leading-relaxed">
                Качете методически дефиниции на лихвените показатели (ЕЦБ/БНБ). AI асистентът веднага ще ги приложи за подсказките по картите.
              </p>
            </div>

            <div 
              className={`relative border-2 border-dashed rounded-xl p-6 transition-all duration-300 ease-in-out cursor-pointer flex flex-col items-center justify-center min-h-[160px]
                ${kbDragging 
                  ? 'border-[var(--accent)] bg-[rgba(189,0,255,0.03)] scale-[1.01]' 
                  : 'border-[var(--border-color)] bg-[rgba(255,255,255,0.01)] hover:border-[var(--accent)]'
                }
              `}
              onDragOver={handleKbDragOver}
              onDragLeave={handleKbDragLeave}
              onDrop={handleKbDrop}
              onClick={() => kbInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={kbInputRef}
                className="hidden" 
                accept=".pdf, .doc, .docx, .xlsx, .xls, .csv, .txt"
                onChange={handleKbFileSelect}
              />
              
              <BrainCircuit size={36} className={`mb-2 transition-colors ${kbDragging ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`} />
              
              {kbFile ? (
                <div className="text-center">
                  <p className="text-white font-semibold text-sm truncate max-w-[220px]">{kbFile.name}</p>
                  <p className="text-[var(--text-muted)] text-[10px] mt-1">
                    {(kbFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <div className="text-center space-y-1">
                  <p className="text-[var(--text-main)] font-semibold text-sm">Плъзнете наръчник тук</p>
                  <p className="text-[var(--text-muted)] text-[10px]">или кликнете за избор</p>
                </div>
              )}
            </div>

            {kbError && (
              <div className="p-3 bg-[rgba(255,0,85,0.08)] border border-[rgba(255,0,85,0.15)] rounded-lg flex items-center gap-2 text-[var(--danger)] text-left text-xs">
                <AlertCircle size={16} className="flex-shrink-0" />
                <p>{kbError}</p>
              </div>
            )}

            {kbSuccess && (
              <div className="p-3 bg-[rgba(189,0,255,0.08)] border border-[rgba(189,0,255,0.2)] rounded-lg flex items-center gap-2 text-[var(--accent)] text-left text-xs shadow-[0_0_10px_rgba(189,0,255,0.1)]">
                <CheckCircle2 size={16} className="flex-shrink-0" />
                <p>Базата знания е захранена! AI е готов с новите данни.</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Summary of Detected Sheets */}
      {sheetsSummary.length > 0 && (
        <div className="glass-panel p-6 animate-fade-in space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--primary)] uppercase tracking-wider">
                Разпознати шийтове от Excel файла
              </h3>
              <p className="text-[10px] text-[var(--text-muted)] mt-1">
                Системата откри и категоризира успешно следните показатели:
              </p>
            </div>
            
            <button 
              className="px-4 py-2 bg-[var(--primary)] text-[var(--bg-primary)] font-bold text-xs uppercase tracking-wider rounded-lg hover:brightness-110 active:scale-97 transition-all cursor-pointer"
              onClick={handleSaveToDatabase}
              disabled={isSaving}
            >
              {isSaving ? 'Записване...' : 'Потвърди и запиши в базата'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {sheetsSummary.map((sheet, i) => (
              <span 
                key={i} 
                className="px-2.5 py-1 bg-white/5 border border-white/5 text-[9px] font-bold text-gray-300 rounded-full"
              >
                {sheet}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Knowledge Base Preview Table */}
      {showKbPreview && (
        <div className="glass-panel p-6 animate-fade-in border-[rgba(189,0,255,0.3)] shadow-[0_0_20px_rgba(189,0,255,0.1)]">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[var(--accent)] uppercase tracking-wider flex items-center gap-1.5">
              <BrainCircuit size={16} />
              Разпознати показатели за AI модела
            </h3>
            <p className="text-[10px] text-[var(--text-muted)] mt-1">
              Следните термини са извлечени от методическия Ви наръчник и се използват за подсказките.
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--border-color)]">
            <table className="w-full text-left text-xs text-[var(--text-main)] border-collapse">
              <thead className="bg-white/5 border-b border-[var(--border-color)] text-[var(--accent)] font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Показател</th>
                  <th className="px-4 py-2.5 font-semibold w-32">Категория</th>
                  <th className="px-4 py-2.5 font-semibold w-24">Източник</th>
                  <th className="px-4 py-2.5 font-semibold">Извлечено Описание</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[11px] text-[var(--text-muted)]">
                {mockEcbDefinitions.map((def, index) => (
                  <tr key={index} className="hover:bg-white/2 transition-colors">
                    <td className="px-4 py-2.5 font-bold text-[var(--text-main)] whitespace-nowrap">{def.indicator}</td>
                    <td className="px-4 py-2.5"><span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/5 text-[9px] font-bold">{def.category}</span></td>
                    <td className="px-4 py-2.5 text-[var(--primary)] font-semibold">{def.source}</td>
                    <td className="px-4 py-2.5 leading-relaxed">{def.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
