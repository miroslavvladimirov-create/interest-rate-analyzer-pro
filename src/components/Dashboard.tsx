import { useState, useMemo } from 'react';
import { formatDecimal, formatMonthYearBg } from '../utils/formatDisplay';
import { generateDynamicAnalysis } from '../utils/mathAnalysis';
import {
  PROFILE_COUNTRIES,
  buildNationalProfile,
  formatProfileValue,
} from '../utils/nationalProfiles';
import ModuleLead, { EditorialDateStepper } from './editorial/ModuleLead';
import { FigureRow, FigureCell } from './editorial/FigureRow';
import EditorialCountrySelect, {
  type EditorialCountryItem,
} from './editorial/EditorialCountrySelect';
import DotStrip from './editorial/DotStrip';
import AnalysisBlock from './editorial/AnalysisBlock';

export interface DashboardProps {
  depositRatesData?: any[];
  mortgageRatesData?: any[];
  onAskAi?: (query: string) => void;
}

export default function Dashboard({
  depositRatesData = [],
  mortgageRatesData = [],
  onAskAi,
}: DashboardProps) {
  void onAskAi;

  const [selectedCountry, setSelectedCountry] = useState<string>('BG');
  const [comparedCountry, setComparedCountry] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>('');

  const profile = useMemo(
    () =>
      buildNationalProfile({
        depositRatesData,
        mortgageRatesData,
        selectedCountry,
        comparedCountry,
        selectedMonth,
      }),
    [depositRatesData, mortgageRatesData, selectedCountry, comparedCountry, selectedMonth]
  );

  const selectedCountryName = useMemo(
    () =>
      PROFILE_COUNTRIES.find((c) => c.code === selectedCountry)?.name || selectedCountry,
    [selectedCountry]
  );

  const comparedCountryName = useMemo(() => {
    if (!comparedCountry || comparedCountry === selectedCountry) return null;
    return PROFILE_COUNTRIES.find((c) => c.code === comparedCountry)?.name || comparedCountry;
  }, [comparedCountry, selectedCountry]);

  const hasComparison = Boolean(comparedCountry && comparedCountryName);

  const mortgageIndicator = useMemo(
    () => profile.allRows.find((r) => r.def.id === 'mortgage_rate') || null,
    [profile.allRows]
  );

  const countriesForSelect = useMemo<EditorialCountryItem[]>(() => {
    return PROFILE_COUNTRIES.map((c) => {
      const val = mortgageIndicator?.valuesByCountry[c.code] ?? null;
      return {
        code: c.code,
        name: c.name,
        value: val,
        formattedValue: val !== null ? `${formatDecimal(val, 2)}%` : '—',
      };
    });
  }, [mortgageIndicator]);

  const activeMonthIdx = useMemo(() => {
    if (!profile.activeMonth || profile.availableMonths.length === 0) return -1;
    return profile.availableMonths.indexOf(profile.activeMonth);
  }, [profile.availableMonths, profile.activeMonth]);

  const canStepPrev = activeMonthIdx > 0;
  const canStepNext =
    activeMonthIdx >= 0 && activeMonthIdx < profile.availableMonths.length - 1;

  const handleStepPrev = () => {
    if (canStepPrev) {
      setSelectedMonth(profile.availableMonths[activeMonthIdx - 1]);
    }
  };

  const handleStepNext = () => {
    if (canStepNext) {
      setSelectedMonth(profile.availableMonths[activeMonthIdx + 1]);
    }
  };

  const analysisParagraphs = useMemo(() => {
    if (profile.distinctiveRows.length === 0 || !profile.activeDate) {
      return [];
    }
    return generateDynamicAnalysis([], 'profile', {
      profileSummary: {
        countryName: selectedCountryName,
        activeDate: profile.activeDate,
        topIndicators: profile.distinctiveRows.map((row) => ({
          label: row.def.label,
          valueFormatted: formatProfileValue(
            row.selectedValue,
            row.def.unit,
            row.def.decimals
          ),
          u2Formatted:
            row.u2Value !== null
              ? formatProfileValue(row.u2Value, row.def.unit, row.def.decimals)
              : null,
        })),
        withinOneSdCount: profile.withinOneSdCount,
        totalZIndicators: profile.zScoredCount,
      },
    });
  }, [profile, selectedCountryName]);

  return (
    <div className="le-module-container">
      {/* 1. Editorial Lead */}
      <ModuleLead
        kicker={`НАЦИОНАЛЕН ПРОФИЛ · ${selectedCountryName.toUpperCase()}${
          profile.activeDate
            ? ` · ${formatMonthYearBg(profile.activeDate, { uppercase: true })}`
            : ''
        }`}
        title={`С какво се отличава ${selectedCountryName} в еврозоната`}
        subtitle="Структура на депозитите и ценообразуване — изчислени от официалните серии на ЕЦБ и подредени спрямо останалите държави от еврозоната."
      />

      {/* 2. Filter Bar between --le-rule lines */}
      <section
        aria-label="Филтри"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '14px 24px',
          alignItems: 'flex-end',
          padding: '16px 0',
          borderTop: '1px solid var(--le-rule)',
          borderBottom: '1px solid var(--le-rule)',
        }}
      >
        <EditorialCountrySelect
          label="ДЪРЖАВА"
          countries={countriesForSelect}
          selectedCountry={selectedCountry}
          onSelectCountry={(code) => {
            setSelectedCountry(code);
            if (comparedCountry === code) {
              setComparedCountry(null);
            }
          }}
          comparedCountry={comparedCountry}
          onSelectComparedCountry={setComparedCountry}
          unit="%"
        />

        <div style={{ flex: '1 1 0', minWidth: 0 }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--le-text-muted)',
            }}
          >
            ОТЧЕТЕН МЕСЕЦ
          </span>
          <EditorialDateStepper
            label={profile.activeDate ? formatMonthYearBg(profile.activeDate) : 'Няма данни'}
            canPrev={canStepPrev}
            canNext={canStepNext}
            onPrev={handleStepPrev}
            onNext={handleStepNext}
            prevAriaLabel="Предишен месец"
            nextAriaLabel="Следващ месец"
          />
        </div>
      </section>

      {/* 3. Distinctive Traits (Top 3 by |Z|) */}
      {profile.distinctiveRows.length > 0 && (
        <section
          aria-label="Най-отличителни показатели"
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          <div className="le-kicker">НАЙ-ОТЛИЧИТЕЛНИ ПОКАЗАТЕЛИ</div>
          <FigureRow ariaLabel="Най-отличителни показатели">
            {profile.distinctiveRows.map((row) => {
              const numText =
                row.selectedValue !== null
                  ? formatDecimal(row.selectedValue, row.def.decimals)
                  : '—';
              const u2Text =
                row.u2Value !== null
                  ? formatProfileValue(row.u2Value, row.def.unit, row.def.decimals)
                  : null;
              const rankNote =
                row.rank !== null
                  ? `позиция № ${row.rank} от ${row.validCount}`
                  : null;
              const noteParts = [
                u2Text ? `еврозона: ${u2Text}` : null,
                rankNote,
              ].filter(Boolean);

              return (
                <FigureCell
                  key={row.def.id}
                  label={row.def.label}
                  swatchColor="var(--le-accent)"
                  swatchHeight={4}
                  value={numText}
                  unit={
                    row.selectedValue !== null
                      ? row.def.unit === '%'
                        ? '%'
                        : ` ${row.def.unit}`
                      : undefined
                  }
                  description={
                    <span style={{ fontFamily: 'var(--le-font-sans)' }}>
                      {noteParts.join(' · ') || 'Няма данни'}
                    </span>
                  }
                />
              );
            })}
          </FigureRow>
          <p
            style={{
              margin: 0,
              fontSize: '12px',
              color: 'var(--le-text-muted)',
            }}
          >
            Трите показателя с най-голямо отклонение от средното за останалите държави (по |Z|), изчислени автоматично.
          </p>
        </section>
      )}

      {/* 4. Indicator Groups */}
      {profile.groups.map((group) => (
        <section
          key={group.id}
          aria-label={group.title}
          style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
        >
          <h2 className="le-h2">{group.title}</h2>
          <div
            style={{
              overflowX: 'auto',
              borderTop: '2px solid var(--le-rule-strong)',
            }}
          >
            <div style={{ minWidth: hasComparison ? '940px' : '860px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: hasComparison
                    ? 'minmax(0, 2.2fr) 96px 96px 96px 96px minmax(0, 2.8fr)'
                    : 'minmax(0, 2.2fr) 96px 96px 96px minmax(0, 3fr)',
                  gap: '16px',
                  padding: '10px 0',
                  borderBottom: '1px solid var(--le-rule)',
                  fontSize: '11px',
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  color: 'var(--le-text-muted)',
                  textTransform: 'uppercase',
                }}
              >
                <span>ПОКАЗАТЕЛ</span>
                <span style={{ textAlign: 'right' }}>{selectedCountryName.toUpperCase()}</span>
                {hasComparison && (
                  <span style={{ textAlign: 'right', color: 'var(--le-series-2)' }}>
                    {comparedCountryName!.toUpperCase()}
                  </span>
                )}
                <span style={{ textAlign: 'right' }}>ЕВРОЗОНА</span>
                <span style={{ textAlign: 'right' }}>ПОЗИЦИЯ</span>
                <span>РАЗПРЕДЕЛЕНИЕ ПО ДЪРЖАВИ (НИСКО → ВИСОКО)</span>
              </div>

              {group.rows.map((row) => {
                const selectedFmt = formatProfileValue(
                  row.selectedValue,
                  row.def.unit,
                  row.def.decimals
                );
                const comparedFmt = formatProfileValue(
                  row.comparedValue,
                  row.def.unit,
                  row.def.decimals
                );
                const u2Fmt = formatProfileValue(
                  row.u2Value,
                  row.def.unit,
                  row.def.decimals
                );
                const rankText =
                  row.rank !== null ? `№ ${row.rank} от ${row.validCount}` : '—';
                const stripAriaLabel =
                  row.selectedValue !== null && row.rank !== null
                    ? `${selectedCountryName}: ${selectedFmt}, позиция ${row.rank} от ${row.validCount}`
                    : `${selectedCountryName}: няма данни`;

                const points = PROFILE_COUNTRIES.map((c) => {
                  const val = row.valuesByCountry[c.code] ?? null;
                  return {
                    code: c.code,
                    name: c.name,
                    value: val,
                    formattedValue: formatProfileValue(val, row.def.unit, row.def.decimals),
                  };
                });

                return (
                  <div
                    key={row.def.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: hasComparison
                        ? 'minmax(0, 2.2fr) 96px 96px 96px 96px minmax(0, 2.8fr)'
                        : 'minmax(0, 2.2fr) 96px 96px 96px minmax(0, 3fr)',
                      gap: '16px',
                      alignItems: 'center',
                      minHeight: '58px',
                      borderBottom: '1px solid var(--le-rule-soft)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                        padding: '8px 0',
                        minWidth: 0,
                      }}
                    >
                      <span style={{ fontWeight: 500, color: 'var(--le-ink)' }}>
                        {row.def.label}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--le-text-muted)' }}>
                        {row.def.formula}
                      </span>
                    </div>

                    <span
                      className="le-mono"
                      style={{
                        textAlign: 'right',
                        fontFamily: 'var(--le-font-mono)',
                        fontSize: '14px',
                        fontWeight: 500,
                        color: 'var(--le-ink)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {selectedFmt}
                    </span>

                    {hasComparison && (
                      <span
                        className="le-mono"
                        style={{
                          textAlign: 'right',
                          fontFamily: 'var(--le-font-mono)',
                          fontSize: '14px',
                          fontWeight: 500,
                          color: 'var(--le-series-2)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {comparedFmt}
                      </span>
                    )}

                    <span
                      className="le-mono"
                      style={{
                        textAlign: 'right',
                        fontFamily: 'var(--le-font-mono)',
                        fontSize: '14px',
                        color: 'var(--le-text-secondary)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {u2Fmt}
                    </span>

                    <span
                      style={{
                        textAlign: 'right',
                        fontFamily: 'var(--le-font-sans)',
                        fontSize: '13px',
                        color:
                          row.rank !== null ? 'var(--le-ink)' : 'var(--le-text-muted)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {rankText}
                    </span>

                    <DotStrip
                      points={points}
                      selectedCode={selectedCountry}
                      comparedCode={hasComparison ? comparedCountry : null}
                      u2Value={row.u2Value}
                      u2FormattedValue={u2Fmt}
                      minVal={row.minVal}
                      maxVal={row.maxVal}
                      ariaLabel={stripAriaLabel}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ))}

      {/* 5. Legend below tables */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '10px 20px',
          fontSize: '12px',
          color: 'var(--le-text-secondary)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span
            aria-hidden="true"
            style={{
              width: '12px',
              height: '12px',
              borderRadius: '999px',
              background: 'var(--le-accent)',
            }}
          />
          <span style={{ fontWeight: 600, color: 'var(--le-ink)' }}>{selectedCountryName}</span>
        </span>

        {hasComparison && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              aria-hidden="true"
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '999px',
                background: 'var(--le-series-2)',
              }}
            />
            <span style={{ fontWeight: 600, color: 'var(--le-series-2)' }}>
              {comparedCountryName} (сравнение)
            </span>
          </span>
        )}

        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span
            aria-hidden="true"
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '999px',
              background: 'var(--le-rule)',
            }}
          />
          <span>Останалите държави</span>
        </span>

        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span
            aria-hidden="true"
            style={{
              width: 0,
              height: '14px',
              borderLeft: '2px dashed var(--le-zero-line)',
            }}
          />
          <span>Еврозона (агрегат на ЕЦБ)</span>
        </span>

        <span style={{ flex: '1 1 auto' }} />

        <span style={{ color: 'var(--le-text-muted)' }}>
          Позиция: 1 = най-висока стойност.
        </span>
      </div>

      {/* 6. Editorial Analysis Block */}
      {analysisParagraphs.length > 0 && (
        <AnalysisBlock paragraphs={analysisParagraphs} />
      )}
    </div>
  );
}
