import { formatDeltaPP } from '../../utils/formatDisplay';

export interface DeltaTextProps {
  diff?: number | null;
  decimals?: number;
  includeUnit?: boolean;
  suffix?: string;
  flatLabel?: string;
  staticText?: string;
  fontSize?: string;
}

export default function DeltaText({
  diff,
  decimals = 2,
  includeUnit = true,
  suffix = '',
  flatLabel = 'без промяна',
  staticText,
  fontSize = '12px',
}: DeltaTextProps) {
  if (staticText !== undefined) {
    return (
      <span
        className="le-mono"
        style={{
          fontFamily: 'var(--le-font-mono)',
          fontSize,
          color: 'var(--le-delta-flat)',
        }}
      >
        {staticText}
      </span>
    );
  }

  const formatted = formatDeltaPP(diff, {
    decimals,
    includeUnit,
    suffix,
    flatLabel,
  });

  const colorVar =
    formatted.direction === 'up'
      ? 'var(--le-delta-up)'
      : formatted.direction === 'down'
        ? 'var(--le-delta-down)'
        : 'var(--le-delta-flat)';

  return (
    <span
      className="le-mono"
      style={{
        fontFamily: 'var(--le-font-mono)',
        fontSize,
        color: colorVar,
      }}
    >
      {formatted.fullText}
    </span>
  );
}
