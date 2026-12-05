/**
 * Display formatting utilities for Light Editorial ("Посока B")
 * Source of truth: DESIGN-SPEC.md §2
 *
 * Rules:
 * - Decimal comma (e.g. "2,50%")
 * - True typographical minus sign "−" (U+2212) instead of ASCII "-"
 * - Basis points formatted as "б.т.", percentage points as "п.п."
 * - Pure display formatting only — never mutates underlying numeric data.
 */

export const MINUS_SIGN = '\u2212'; // −

const MONTHS_BG_FULL = [
  'Януари',
  'Февруари',
  'Март',
  'Април',
  'Май',
  'Юни',
  'Юли',
  'Август',
  'Септември',
  'Октомври',
  'Ноември',
  'Декември',
];

export type DeltaDirection = 'up' | 'down' | 'flat';

/**
 * Formats a number with a Bulgarian decimal comma and U+2212 minus sign.
 */
export function formatDecimal(
  value: number | null | undefined,
  decimals: number = 2
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(value * factor) / factor;
  const absStr = Math.abs(rounded).toFixed(decimals).replace('.', ',');
  return rounded < 0 ? `${MINUS_SIGN}${absStr}` : absStr;
}

/**
 * Formats a percentage value with decimal comma (e.g. "2,50%").
 */
export function formatPercent(
  value: number | null | undefined,
  decimals: number = 2
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return `${formatDecimal(value, decimals)}%`;
}

/**
 * Formats an explicit signed number (+0,25 / −0,25 / 0,00).
 */
export function formatSignedDecimal(
  value: number | null | undefined,
  decimals: number = 2
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(value * factor) / factor;
  const absStr = Math.abs(rounded).toFixed(decimals).replace('.', ',');
  if (rounded > 0) return `+${absStr}`;
  if (rounded < 0) return `${MINUS_SIGN}${absStr}`;
  return absStr;
}

/**
 * Formats basis points (e.g. "40 б.т.", "+34 б.т.", "−15 б.т.").
 */
export function formatBasisPoints(
  bps: number | null | undefined,
  options?: { signed?: boolean; includeUnit?: boolean }
): string {
  if (bps === null || bps === undefined || Number.isNaN(bps)) {
    return '—';
  }
  const signed = options?.signed ?? false;
  const includeUnit = options?.includeUnit ?? true;
  const rounded = Math.round(bps);
  const absStr = String(Math.abs(rounded));
  let prefix = '';
  if (rounded < 0) prefix = MINUS_SIGN;
  else if (signed && rounded > 0) prefix = '+';

  return includeUnit ? `${prefix}${absStr} б.т.` : `${prefix}${absStr}`;
}

/**
 * Formats percentage points (e.g. "0,37 п.п.", "+0,25 п.п.", "−0,22 п.п.").
 */
export function formatPercentagePoints(
  pp: number | null | undefined,
  options?: { decimals?: number; signed?: boolean }
): string {
  if (pp === null || pp === undefined || Number.isNaN(pp)) {
    return '—';
  }
  const decimals = options?.decimals ?? 2;
  const signed = options?.signed ?? false;
  const numStr = signed ? formatSignedDecimal(pp, decimals) : formatDecimal(pp, decimals);
  return `${numStr} п.п.`;
}

/**
 * Determines semantic delta direction ('up' | 'down' | 'flat').
 */
export function getDeltaDirection(
  diff: number | null | undefined,
  epsilon: number = 0.0005
): DeltaDirection {
  if (diff === null || diff === undefined || Number.isNaN(diff)) {
    return 'flat';
  }
  if (diff > epsilon) return 'up';
  if (diff < -epsilon) return 'down';
  return 'flat';
}

export interface FormattedDeltaResult {
  direction: DeltaDirection;
  arrow: string;
  valueText: string;
  fullText: string;
}

/**
 * Formats a rate delta according to DESIGN-SPEC §1 & §2:
 * - up:   "▲ +0,25 п.п."
 * - down: "▼ −0,25 п.п."
 * - flat: "без промяна"
 */
export function formatDeltaPP(
  diff: number | null | undefined,
  options?: {
    decimals?: number;
    includeUnit?: boolean;
    suffix?: string;
    flatLabel?: string;
  }
): FormattedDeltaResult {
  const decimals = options?.decimals ?? 2;
  const includeUnit = options?.includeUnit ?? true;
  const suffix = options?.suffix ?? '';
  const flatLabel = options?.flatLabel ?? 'без промяна';

  const factor = Math.pow(10, decimals);
  const rounded =
    diff !== null && diff !== undefined && !Number.isNaN(diff)
      ? Math.round(diff * factor) / factor
      : 0;

  const direction = getDeltaDirection(rounded, 0);
  if (direction === 'flat' || diff === null || diff === undefined || Number.isNaN(diff)) {
    return {
      direction: 'flat',
      arrow: '',
      valueText: flatLabel,
      fullText: flatLabel,
    };
  }

  const absFormatted = Math.abs(rounded).toFixed(decimals).replace('.', ',');
  const arrow = direction === 'up' ? '▲' : '▼';
  const sign = direction === 'up' ? '+' : MINUS_SIGN;
  const unitPart = includeUnit ? ' п.п.' : '';
  const valueText = `${sign}${absFormatted}${unitPart}${suffix}`;

  return {
    direction,
    arrow,
    valueText,
    fullText: `${arrow} ${valueText}`,
  };
}

/**
 * Formats ISO date string ('YYYY-MM-DD') as 'DD.MM.YYYY'.
 */
export function formatDateDdMmYyyy(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }
  return dateStr;
}

/**
 * Formats ISO date string ('YYYY-MM-DD' or 'YYYY-MM') as 'Септември 2026' or 'СЕПТЕМВРИ 2026'.
 */
export function formatMonthYearBg(
  dateStr: string | null | undefined,
  options?: { uppercase?: boolean }
): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length >= 2) {
    const year = parts[0];
    const mIdx = parseInt(parts[1], 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      const result = `${MONTHS_BG_FULL[mIdx]} ${year}`;
      return options?.uppercase ? result.toUpperCase() : result;
    }
  }
  return options?.uppercase ? dateStr.toUpperCase() : dateStr;
}

/**
 * Display-only normalizer for narrative paragraphs generated by existing mathAnalysis utilities:
 * converts decimal dots inside numbers (e.g. "0.45" -> "0,45") and leading ASCII minus before
 * digits ("-0,45" -> "−0,45") without altering underlying calculation code.
 */
export function formatNarrativeDisplayText(text: string): string {
  if (!text) return '';
  return text
    .replace(/(\d)\.(\d)/g, '$1,$2')
    .replace(/(^|[\s(:])-(?=\d)/g, `$1${MINUS_SIGN}`);
}
