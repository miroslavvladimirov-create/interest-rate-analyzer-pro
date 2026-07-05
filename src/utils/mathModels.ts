/**
 * Quantitative Financial Models & Analysis
 * Used for calculating spreads, term premiums, z-scores, and econometric metrics.
 */

// Basic statistical functions
export const sum = (arr: number[]) => arr.reduce((acc, val) => acc + val, 0);

export const mean = (arr: number[]) => {
  if (arr.length === 0) return 0;
  return sum(arr) / arr.length;
};

export const variance = (arr: number[], sample: boolean = true) => {
  if (arr.length < (sample ? 2 : 1)) return 0;
  const m = mean(arr);
  const sqDiffs = arr.map(val => Math.pow(val - m, 2));
  return sum(sqDiffs) / (arr.length - (sample ? 1 : 0));
};

export const stdDev = (arr: number[], sample: boolean = true) => {
  return Math.sqrt(variance(arr, sample));
};

export const covariance = (arr1: number[], arr2: number[], sample: boolean = true) => {
  if (arr1.length !== arr2.length || arr1.length < (sample ? 2 : 1)) return 0;
  const m1 = mean(arr1);
  const m2 = mean(arr2);
  let covSum = 0;
  for (let i = 0; i < arr1.length; i++) {
    covSum += (arr1[i] - m1) * (arr2[i] - m2);
  }
  return covSum / (arr1.length - (sample ? 1 : 0));
};

export const correlation = (arr1: number[], arr2: number[]) => {
  const cov = covariance(arr1, arr2);
  const sd1 = stdDev(arr1);
  const sd2 = stdDev(arr2);
  if (sd1 === 0 || sd2 === 0) return 0;
  return cov / (sd1 * sd2);
};

export const beta = (asset: number[], benchmark: number[]) => {
  const cov = covariance(asset, benchmark);
  const varB = variance(benchmark);
  if (varB === 0) return 0;
  return cov / varB;
};

// Time Series Metrics
/**
 * Calculates absolute change over N periods
 * @param series Time series ordered ascending (oldest first)
 * @param periods Number of periods to look back
 */
export const change = (series: number[], periods: number) => {
  if (series.length <= periods) return null;
  const current = series[series.length - 1];
  const previous = series[series.length - 1 - periods];
  return current - previous;
};

/**
 * Calculates average over last N periods
 */
export const movingAverage = (series: number[], periods: number) => {
  if (series.length === 0) return null;
  const slice = series.slice(-periods);
  return mean(slice);
};

export const movingStdDev = (series: number[], periods: number) => {
  if (series.length === 0) return null;
  const slice = series.slice(-periods);
  return stdDev(slice);
};

/**
 * Calculates Z-score based on last N periods history
 */
export const zScore = (series: number[], periods: number) => {
  if (series.length < 2) return null;
  const slice = series.slice(-periods);
  const m = mean(slice);
  const sd = stdDev(slice);
  if (sd === 0) return 0;
  const current = series[series.length - 1];
  return (current - m) / sd;
};

/**
 * Calculates tracking error (standard deviation of the spread)
 */
export const trackingError = (asset: number[], benchmark: number[], periods: number) => {
  if (asset.length === 0 || benchmark.length === 0) return null;
  const len = Math.min(asset.length, benchmark.length, periods);
  const spreadSlice = [];
  for (let i = 0; i < len; i++) {
    const a = asset[asset.length - 1 - i];
    const b = benchmark[benchmark.length - 1 - i];
    spreadSlice.push(a - b);
  }
  return stdDev(spreadSlice);
};

export const calcSpreadSeries = (asset: number[], benchmark: number[]) => {
  const len = Math.min(asset.length, benchmark.length);
  const result = [];
  for (let i = 0; i < len; i++) {
    result.push(asset[asset.length - len + i] - benchmark[benchmark.length - len + i]);
  }
  return result; // Ascending order
};
