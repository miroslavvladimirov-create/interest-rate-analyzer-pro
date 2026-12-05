/**
 * Shared ECB policy rates merger, bounded forward-fill, and corridor validator.
 * Used across sdmxClient.ts, ecbDataService.ts, and AdminPanel.tsx (single source of truth).
 *
 * Historical note:
 * - 01.01.1999 – 27.06.2000 and 15.10.2008 – present: Fixed rate tenders (MRR_FR -> 'FR')
 * - 28.06.2000 – 14.10.2008: Variable rate tenders, minimum bid rate (MRR_MBR -> 'MBR')
 */

export type MroSource = 'FR' | 'MBR';

export interface MergedMroPoint {
  value: number;
  mroSource: MroSource;
}

export interface EcbPolicyRow {
  date: string;
  dfr: number | null;
  mro: number | null;
  mlf: number | null;
  mroSource: MroSource | null;
  timestamp: number;
}

export interface MroFirestoreDocRow {
  date: string;
  U2: number;
  mroSource: MroSource;
}

export interface CorridorValidationWarning {
  date: string;
  dfr: number;
  mro: number;
  mlf: number;
  message: string;
}

function isFiniteRate(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/**
 * Merges Fixed Rate (FR) and Minimum Bid Rate (MBR) MRO maps using rule:
 * mro = FR[date] ?? MBR[date], tagging each observation with mroSource: 'FR' | 'MBR'.
 */
export function mergeMroSeries(
  frMap: Record<string, number>,
  mbrMap: Record<string, number>
): Record<string, MergedMroPoint> {
  const allDates = new Set<string>([
    ...Object.keys(frMap || {}),
    ...Object.keys(mbrMap || {}),
  ]);
  const sortedDates = Array.from(allDates).sort();
  const merged: Record<string, MergedMroPoint> = {};

  for (const date of sortedDates) {
    const frVal = frMap?.[date];
    const mbrVal = mbrMap?.[date];

    if (isFiniteRate(frVal)) {
      merged[date] = { value: frVal, mroSource: 'FR' };
    } else if (isFiniteRate(mbrVal)) {
      merged[date] = { value: mbrVal, mroSource: 'MBR' };
    }
  }

  return merged;
}

/**
 * Splits stored Firestore / Excel MRO rows into FR and MBR maps so they pass through mergeMroSeries.
 */
export function splitMroRowsBySource(rows: any[]): {
  frMap: Record<string, number>;
  mbrMap: Record<string, number>;
} {
  const frMap: Record<string, number> = {};
  const mbrMap: Record<string, number> = {};

  for (const r of rows || []) {
    if (!r || !r.date) continue;
    const date = String(r.date).trim();

    if (isFiniteRate(r.mro_mbr)) {
      mbrMap[date] = r.mro_mbr;
    }
    if (isFiniteRate(r.mro_fr)) {
      frMap[date] = r.mro_fr;
    }

    const val = isFiniteRate(r.U2) ? r.U2 : isFiniteRate(r.mro) ? r.mro : null;
    if (val !== null) {
      if (r.mroSource === 'MBR') {
        mbrMap[date] = val;
      } else {
        frMap[date] = val;
      }
    }
  }

  return { frMap, mbrMap };
}

/**
 * Validates ECB interest rate corridor invariant: dfr <= mro <= mlf for every complete record.
 */
export function validateEcbCorridor(
  rows: Array<{ date: string; dfr: number | null; mro: number | null; mlf: number | null }>
): CorridorValidationWarning[] {
  const warnings: CorridorValidationWarning[] = [];
  const EPS = 1e-6;

  for (const row of rows) {
    if (isFiniteRate(row.dfr) && isFiniteRate(row.mro) && isFiniteRate(row.mlf)) {
      if (row.dfr > row.mro + EPS || row.mro > row.mlf + EPS) {
        warnings.push({
          date: row.date,
          dfr: row.dfr,
          mro: row.mro,
          mlf: row.mlf,
          message: `Нарушение на коридора (${row.date}): DFR=${row.dfr}%, MRO=${row.mro}%, MLF=${row.mlf}%`,
        });
      }
    }
  }

  return warnings;
}

/**
 * Builds the aligned DFR / MRO / MLF series:
 * - Bounded forward-fill ONLY between real observations of each series
 * - Optional compression of unchanged daily businessweek rows into effective-date steps
 * - Corridor validation (dfr <= mro <= mlf)
 */
export function buildAlignedEcbPolicySeries(params: {
  mroMergedMap: Record<string, MergedMroPoint>;
  dfrMap: Record<string, number>;
  mlfMap: Record<string, number>;
  compressUnchangedDays?: boolean;
}): {
  rows: EcbPolicyRow[];
  mroDocRows: MroFirestoreDocRow[];
  warnings: CorridorValidationWarning[];
} {
  const { mroMergedMap, dfrMap, mlfMap, compressUnchangedDays = false } = params;

  const mroDates = Object.keys(mroMergedMap).sort();
  const dfrDates = Object.keys(dfrMap).filter((d) => isFiniteRate(dfrMap[d])).sort();
  const mlfDates = Object.keys(mlfMap).filter((d) => isFiniteRate(mlfMap[d])).sort();

  const minMroDate = mroDates[0] ?? null;
  const maxMroDate = mroDates[mroDates.length - 1] ?? null;
  const minDfrDate = dfrDates[0] ?? null;
  const maxDfrDate = dfrDates[dfrDates.length - 1] ?? null;
  const minMlfDate = mlfDates[0] ?? null;
  const maxMlfDate = mlfDates[mlfDates.length - 1] ?? null;

  const allDates = Array.from(
    new Set<string>([...mroDates, ...dfrDates, ...mlfDates])
  ).sort();

  let lastMro: number | null = null;
  let lastMroSource: MroSource | null = null;
  let lastDfr: number | null = null;
  let lastMlf: number | null = null;

  const dailyOrRawRows: EcbPolicyRow[] = [];

  for (const date of allDates) {
    const obsMro = mroMergedMap[date];
    if (obsMro) {
      lastMro = obsMro.value;
      lastMroSource = obsMro.mroSource;
    }

    const obsDfr = dfrMap[date];
    if (isFiniteRate(obsDfr)) {
      lastDfr = obsDfr;
    }

    const obsMlf = mlfMap[date];
    if (isFiniteRate(obsMlf)) {
      lastMlf = obsMlf;
    }

    // Forward-fill strictly within the real observation span [minDate .. maxDate] of each series
    const effectiveMro =
      minMroDate && maxMroDate && date >= minMroDate && date <= maxMroDate
        ? lastMro
        : null;
    const effectiveMroSource =
      minMroDate && maxMroDate && date >= minMroDate && date <= maxMroDate
        ? lastMroSource
        : null;
    const effectiveDfr =
      minDfrDate && maxDfrDate && date >= minDfrDate && date <= maxDfrDate
        ? lastDfr
        : null;
    const effectiveMlf =
      minMlfDate && maxMlfDate && date >= minMlfDate && date <= maxMlfDate
        ? lastMlf
        : null;

    dailyOrRawRows.push({
      date,
      dfr: effectiveDfr,
      mro: effectiveMro,
      mlf: effectiveMlf,
      mroSource: effectiveMroSource,
      timestamp: new Date(date).getTime(),
    });
  }

  const finalRows: EcbPolicyRow[] = compressUnchangedDays
    ? dailyOrRawRows.filter((row, idx) => {
        if (idx === 0) return true;
        const prev = dailyOrRawRows[idx - 1];
        return (
          row.dfr !== prev.dfr ||
          row.mro !== prev.mro ||
          row.mlf !== prev.mlf ||
          row.mroSource !== prev.mroSource
        );
      })
    : dailyOrRawRows;

  const mroDocRows: MroFirestoreDocRow[] = finalRows
    .filter(
      (r): r is EcbPolicyRow & { mro: number; mroSource: MroSource } =>
        isFiniteRate(r.mro) && r.mroSource !== null
    )
    .map((r) => ({
      date: r.date,
      U2: r.mro,
      mroSource: r.mroSource,
    }));

  const warnings = validateEcbCorridor(finalRows);

  return {
    rows: finalRows,
    mroDocRows,
    warnings,
  };
}
