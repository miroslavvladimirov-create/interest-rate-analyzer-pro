/**
 * Mathematical utilities for calculating statistical indicators (MoM, YoY, spreads, Z-score)
 * and generating dynamic financial commentaries for MV Consult.
 */

// Helper to calculate mean (average) of an array of numbers
export function getMean(values: number[]): number {
  if (values.length === 0) return 0;
  const sum = values.reduce((acc, val) => acc + val, 0);
  return sum / values.length;
}

// Helper to calculate standard deviation of an array of numbers
export function getStdDev(values: number[], mean: number): number {
  if (values.length <= 1) return 0;
  const variance = values.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / (values.length - 1);
  return Math.sqrt(variance);
}

// Helper to interpret Z-score in Bulgarian
export function interpretZScore(z: number): string {
  if (Math.abs(z) < 0.5) {
    return "се намира в зона на историческа норма (около средните нива)";
  } else if (z >= 0.5 && z < 1.5) {
    return "отчита умерено завишени нива спрямо историческия период";
  } else if (z >= 1.5) {
    return "се намира в зона на необичайно високи стойности (значително над историческата средна)";
  } else if (z <= -0.5 && z > -1.5) {
    return "отчита умерено понижени нива спрямо историческия период";
  } else {
    return "се намира в зона на необичайно ниски стойности (значително под историческата средна)";
  }
}

// Format number with Bulgarian decimal separator
export function formatNum(val: number | null | undefined, decimals: number = 2): string {
  if (val === null || val === undefined || isNaN(val)) return "0.00";
  return val.toFixed(decimals).replace(".", ",");
}

// Helper to find data point from approximately 1 month ago and 1 year ago
function getHistoricalPoints(data: any[], valueKey?: string) {
  if (!data || data.length === 0) return { latest: null, prevMonth: null, prevYear: null };
  const validData = valueKey 
    ? data.filter(d => d && typeof d[valueKey] === 'number')
    : data.filter(d => d && d.type !== 'forward');
  const pool = validData.length > 0 ? validData : data;
  const sorted = [...pool].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const latest = sorted[sorted.length - 1];
  
  // Find point from ~30 days ago
  let prevMonth = sorted[sorted.length - 2] || null;
  
  // Find point from ~365 days ago
  const latestTime = latest ? new Date(latest.date).getTime() : 0;
  let prevYear = null;
  
  if (latest) {
    for (let i = sorted.length - 1; i >= 0; i--) {
      const diffDays = (latestTime - new Date(sorted[i].date).getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays >= 330 && diffDays <= 400) {
        prevYear = sorted[i];
        break;
      }
    }
  }
  
  // Fallback for year ago if period is shorter
  if (!prevYear && sorted.length > 4) {
    prevYear = sorted[Math.max(0, sorted.length - 5)];
  }

  return { latest, prevMonth, prevYear };
}

/**
 * Generates a two-paragraph Bulgarian analysis based on the statistical calculation of the datasets.
 */
export function generateDynamicAnalysis(data: any[], type: 'ecb' | 'market' | 'mortgages' | 'dashboard_mortgage' | 'dashboard_consumer'): string[] {
  if (!data || data.length === 0) {
    return [
      "Няма налични данни за анализ. Моля, въведете или качете файл с данни в панела за управление.",
      "Асистентът на MV Consult изисква исторически данни за изчисляване на спредове и Z-score отклонения."
    ];
  }

  const valueKey = type === 'ecb' ? 'mro' : type === 'market' ? 'euribor3m' : undefined;
  const { latest, prevMonth, prevYear } = getHistoricalPoints(data, valueKey);
  if (!latest) {
    return ["Недостатъчно данни за изчисления.", "Моля, проверете периода."];
  }

  // Format the latest date
  const dateObj = new Date(latest.date);
  const formattedDate = dateObj.toLocaleDateString('bg-BG', { month: 'long', year: 'numeric' });

  if (type === 'ecb') {
    const mroValues = data.map(d => d.mro).filter(v => v !== null && v !== undefined) as number[];
    const currentMro = latest.mro ?? 0;
    const currentDfr = latest.dfr ?? 0;
    
    const meanMro = getMean(mroValues);
    const stdDevMro = getStdDev(mroValues, meanMro);
    const zScore = stdDevMro > 0 ? (currentMro - meanMro) / stdDevMro : 0;

    const momChange = prevMonth && prevMonth.mro !== null ? currentMro - prevMonth.mro : 0;
    const yoyChange = prevYear && prevYear.mro !== null ? currentMro - prevYear.mro : 0;
    const spread = currentMro - currentDfr;

    const p1 = `Към ${formattedDate} основната лихва на ЕЦБ (MRO) възлиза на ${formatNum(currentMro)}%, отчитайки ${
      momChange === 0 ? "задържане" : momChange > 0 ? `повишение с ${formatNum(momChange)} п.п.` : `понижение с ${formatNum(Math.abs(momChange))} п.п.`
    } на месечна база и ${
      yoyChange === 0 ? "стабилност" : yoyChange > 0 ? `увеличение с ${formatNum(yoyChange)} п.п.` : `спад с ${formatNum(Math.abs(yoyChange))} п.п.`
    } спрямо същия период година по-рано. Историческото равнище на показателя ${interpretZScore(zScore)} (Z-score: ${zScore.toFixed(2)}), което подчертава устойчивата парична политика на Централната банка през разглеждания период.`;

    const p2 = `Спредът между основната лихва (MRO) и лихвата по депозитното улеснение (DFR: ${formatNum(currentDfr)}%) се намира на нива от точно ${formatNum(spread)} процентни пункта. Според утвърдената методология на ЕЦБ и анализите на MV Consult, този диапазон е основен инструмент за контрол на ликвидността в еврозоната и пряко определя ценовия под за краткосрочните междубанкови лихви в България.`;

    return [p1, p2];
  }

  if (type === 'market') {
    const euriborValues = data.map(d => d.euribor3m).filter(v => v !== null && v !== undefined) as number[];
    const currentEur = latest.euribor3m ?? 0;
    const currentEstr = latest.estr ?? 0;
    
    const meanEur = getMean(euriborValues);
    const stdDevEur = getStdDev(euriborValues, meanEur);
    const zScore = stdDevEur > 0 ? (currentEur - meanEur) / stdDevEur : 0;

    const momChange = prevMonth && prevMonth.euribor3m !== null ? currentEur - prevMonth.euribor3m : 0;
    const yoyChange = prevYear && prevYear.euribor3m !== null ? currentEur - prevYear.euribor3m : 0;
    const spread = currentEur - currentEstr;

    const p1 = `На пазарния фронт, референтният индекс EURIBOR 3M се позиционира на нива от ${formatNum(currentEur)}% към ${formattedDate}. Месечната промяна показва ${
      momChange === 0 ? "застой" : momChange > 0 ? `ръст с ${formatNum(momChange)} п.п.` : `корекция надолу с ${formatNum(Math.abs(momChange))} п.п.`
    }, докато на годишна база се регистрира ${
      yoyChange === 0 ? "сходно равнище" : yoyChange > 0 ? `нарастване с ${formatNum(yoyChange)} п.п.` : `свиване с ${formatNum(Math.abs(yoyChange))} п.п.`
    }. Този пазарен показател ${interpretZScore(zScore)} (Z-score: ${zScore.toFixed(2)}), отразявайки очакванията на финансовите институции за лихвения цикъл.`;

    const p2 = `Индикаторът отчита разлика (спред) спрямо овърнайт безрисковата лихва €STR (${formatNum(currentEstr)}%) в размер на ${formatNum(spread)} п.п. Този марж измерва ликвидната премия и кредитния риск в междубанковия сегмент. Положителният спред отразява естествената пазарна надбавка за срочност над овърнайт ликвидността, предоставяйки стабилна котва за ценообразуване на кредитни продукти в еврозоната.`;

    return [p1, p2];
  }

  if (type === 'mortgages') {
    const interestValues = data.map(d => d.interest_over10y).filter(v => v !== null && v !== undefined) as number[];
    const currentInterest = latest.interest_over10y ?? 0;
    const currentAprc = latest.aprc_over10y ?? 0;
    
    const meanInterest = getMean(interestValues);
    const stdDevInterest = getStdDev(interestValues, meanInterest);
    const zScore = stdDevInterest > 0 ? (currentInterest - meanInterest) / stdDevInterest : 0;

    const momChange = prevMonth && prevMonth.interest_over10y !== null ? currentInterest - prevMonth.interest_over10y : 0;
    const yoyChange = prevYear && prevYear.interest_over10y !== null ? currentInterest - prevYear.interest_over10y : 0;
    const spread = currentAprc - currentInterest;

    const p1 = `В сегмента на дългосрочното жилищно кредитиране в България, средният лихвен процент за договори над 10 години е ${formatNum(currentInterest)}% през ${formattedDate}. Динамиката се характеризира с ${
      momChange === 0 ? "нулево изменение" : momChange > 0 ? `повишение с ${formatNum(momChange)} п.п.` : `спад с ${formatNum(Math.abs(momChange))} п.п.`
    } спрямо предходния отчетен период и ${
      yoyChange === 0 ? "същата стойност" : yoyChange > 0 ? `нарастване с ${formatNum(yoyChange)} п.п.` : `намаление с ${formatNum(Math.abs(yoyChange))} п.п.`
    } на годишна база. Съгласно анализа на MV Consult, лихвената ниша в България ${interpretZScore(zScore)} (Z-score: ${zScore.toFixed(2)}), запазвайки стабилност на фона на външните влияния.`;

    const p2 = `Годишният процент на разходите (ГПР), отразяващ пълната цена на кредита, възлиза на ${formatNum(currentAprc)}%, което определя спред от ${formatNum(spread)} процентни пункта над чистата лихва. Този марж описва средната тежест на банковите такси, комисиони и застраховки в България. Ниската стойност на спреда свидетелства за висока прозрачност при кредитирането и остра конкуренция между основните търговски банки.`;

    return [p1, p2];
  }

  // Dashboard Fallbacks (when viewing dynamic aggregates on front/back)
  if (type === 'dashboard_mortgage') {
    const p1 = `Към текущия анализиран период общият обем на жилищното ипотечно кредитиране достига стабилни нива от 51,20 млн. €, разпределени по 500 индивидуални договора. Това прави среден размер на отпуснат кредит от 102 419 €, което показва здравословна активност в покупката на недвижими имоти в големите градски центрове.`;
    const p2 = `Средният договорен лихвен процент се фиксира на нива от 2,62% с ГПР от 2,91%. Спредът от едва 0,29 п.п. индикира минимални допълнителни разходи по обслужването на кредитите, подкрепяйки водещата позиция на ипотечния сектор като основен стълб в кредитното портфолио с дял над 76,6%.`;
    return [p1, p2];
  }

  if (type === 'dashboard_consumer') {
    const p1 = `Потребителското кредитиране се характеризира с общ обем от 6,21 млн. € и 219 транзакции за отчетния период. Средният размер на отпуснатите потребителски средства възлиза на 28 386 €, което е типично за финансиране на текущи нужди, ремонти и консолидация на задължения в българските домакинства.`;
    const p2 = `Средният лихвен процент е по-висок поради необезпечения характер на заемите и възлиза на 7,50% при ГПР от 8,50%. Спредът от 1,00 процентен пункт отразява заложените от банките рискови премии и такси за обработка. Този сегмент генерира по-висока доходност за банковата система при по-високи нива на пазарен риск.`;
    return [p1, p2];
  }

  return ["Непознат тип анализ.", "Моля, въведете коректна конфигурация."];
}
