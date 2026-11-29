import { useMemo } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { ArrowLeftRight } from 'lucide-react';
import type { Dataset } from '../utils/statistics';
import {
  computeCorrelationRegression,
  formatApaP,
  formatApaStat,
} from '../utils/statistics';

interface CorrelationTabProps {
  dataset: Dataset;
  xCol: string;
  yCol: string;
  onSelectX: (col: string) => void;
  onSelectY: (col: string) => void;
}

export function CorrelationTab({
  dataset,
  xCol,
  yCol,
  onSelectX,
  onSelectY,
}: CorrelationTabProps) {
  const result = useMemo(
    () => (xCol && yCol ? computeCorrelationRegression(dataset, xCol, yCol) : null),
    [dataset, xCol, yCol]
  );

  const handleSwap = () => {
    onSelectX(yCol);
    onSelectY(xCol);
  };

  if (dataset.numericColumns.length < 2) {
    return (
      <div className="bg-white border border-[#E2E8F0] p-8 text-center text-sm text-[#475569]">
        Dibutuhkan minimal 2 variabel numerik untuk menjalankan analisis korelasi dan regresi linear.
      </div>
    );
  }

  const signStr = result && result.slope >= 0 ? '+' : '−';
  const absSlope = result ? Math.abs(result.slope).toFixed(3) : '0.000';

  return (
    <div className="space-y-6">
      {/* Variable Pair Selector */}
      <div className="bg-white border border-[#E2E8F0] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif-display text-2xl text-[#0F172A]">
            Korelasi Bivariat &amp; Regresi Linear Sederhana
          </h3>
          <p className="text-xs text-[#475569] mt-0.5">
            Komputasi Pearson r, Spearman ρ (peringkat tie-adjusted), uji-t dua arah, R², dan garis regresi OLS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <label htmlFor="corr-x-select" className="text-xs font-semibold text-[#475569]">
              X (Prediktor):
            </label>
            <select
              id="corr-x-select"
              value={xCol}
              onChange={(e) => onSelectX(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-[#CBD5E1] text-[#0F172A] focus:outline-none focus:border-[#0F766E] cursor-pointer"
            >
              {dataset.numericColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            title="Tukar variabel X dan Y"
            className="p-2 border border-[#CBD5E1] bg-[#F8F9FA] text-[#475569] hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <div className="flex items-center gap-1.5">
            <label htmlFor="corr-y-select" className="text-xs font-semibold text-[#475569]">
              Y (Kriterium):
            </label>
            <select
              id="corr-y-select"
              value={yCol}
              onChange={(e) => onSelectY(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-[#CBD5E1] text-[#0F172A] focus:outline-none focus:border-[#0F766E] cursor-pointer"
            >
              {dataset.numericColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {result && (
        <>
          {/* Statistical Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#E2E8F0] bg-white">
            <div className="p-5 border-r border-b border-[#E2E8F0]">
              <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-medium">
                Pearson Product-Moment (r)
              </p>
              <p
                className={`font-mono-num text-3xl font-semibold mt-1 ${
                  result.pearsonP < 0.05 ? 'text-[#0F766E]' : 'text-[#0F172A]'
                }`}
              >
                r = {formatApaStat(result.pearsonR, 3)}
              </p>
              <p className="font-mono-num text-xs text-[#475569] mt-1">
                t({result.df}) = {Number.isFinite(result.pearsonT) ? result.pearsonT.toFixed(2) : '∞'}, p{' '}
                {formatApaP(result.pearsonP)}
              </p>
            </div>

            <div className="p-5 border-r border-b border-[#E2E8F0]">
              <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-medium">
                Spearman Rank-Order (ρ)
              </p>
              <p className="font-mono-num text-3xl font-semibold text-[#0F172A] mt-1">
                ρ = {formatApaStat(result.spearmanRho, 3)}
              </p>
              <p className="font-mono-num text-xs text-[#475569] mt-1">
                t({result.df}) = {Number.isFinite(result.spearmanT) ? result.spearmanT.toFixed(2) : '∞'}, p{' '}
                {formatApaP(result.spearmanP)}
              </p>
            </div>

            <div className="p-5 border-r border-b border-[#E2E8F0]">
              <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-medium">
                Koefisien Determinasi (R²)
              </p>
              <p className="font-mono-num text-3xl font-semibold text-[#0F172A] mt-1">
                {(result.rSquared * 100).toFixed(1)}%
              </p>
              <p className="font-mono-num text-xs text-[#475569] mt-1">
                R² = {formatApaStat(result.rSquared, 3)} · Adj. R² = {formatApaStat(result.adjustedRSquared, 3)}
              </p>
            </div>

            <div className="p-5 border-r border-b border-[#E2E8F0]">
              <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-medium">
                Persamaan Regresi Linear
              </p>
              <p className="font-mono-num text-lg font-semibold text-[#0F172A] mt-2 leading-snug">
                Ŷ = {result.intercept.toFixed(3)} {signStr} {absSlope}X
              </p>
              <p className="font-mono-num text-xs text-[#475569] mt-1">
                F(1, {result.df}) = {Number.isFinite(result.fStatistic) ? result.fStatistic.toFixed(2) : '∞'} · SEE ={' '}
                {result.seEstimate.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Scatter Plot with OLS Regression Trend Line */}
          <div className="bg-white border border-[#E2E8F0] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h4 className="text-sm font-semibold text-[#0F172A]">
                  Diagram Pencar (Scatter Plot) &amp; Garis Tren Regresi Linear
                </h4>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Arah hubungan <strong className="text-[#0F172A]">{result.directionLabel}</strong> dengan besaran efek{' '}
                  <strong className="text-[#0F172A]">{result.effectSizeLabel}</strong> (N = {result.n}).
                </p>
              </div>
              <span
                className={`font-mono-num text-xs px-2.5 py-1 border ${
                  result.pearsonP < 0.05
                    ? 'text-[#0F766E] border-[#99F6E4] bg-[#F0FDFA]'
                    : 'text-[#475569] border-[#E2E8F0] bg-[#F8F9FA]'
                }`}
              >
                {result.pearsonP < 0.05 ? 'Signifikan (p < .05)' : 'Tidak Signifikan (p ≥ .05)'}
              </span>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 16, right: 24, bottom: 28, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    type="number"
                    dataKey="x"
                    name={result.xCol}
                    domain={['auto', 'auto']}
                    tick={{ fontSize: 11, fill: '#475569', fontFamily: 'JetBrains Mono' }}
                    stroke="#CBD5E1"
                    label={{
                      value: result.xCol,
                      position: 'insideBottom',
                      offset: -16,
                      style: { fontSize: 11, fill: '#0F172A', fontWeight: 600 },
                    }}
                  />
                  <YAxis
                    type="number"
                    dataKey="y"
                    name={result.yCol}
                    domain={['auto', 'auto']}
                    tick={{ fontSize: 11, fill: '#475569', fontFamily: 'JetBrains Mono' }}
                    stroke="#CBD5E1"
                    label={{
                      value: result.yCol,
                      angle: -90,
                      position: 'insideLeft',
                      offset: 4,
                      style: { fontSize: 11, fill: '#0F172A', fontWeight: 600 },
                    }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3', stroke: '#94A3B8' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      borderRadius: 0,
                      fontSize: '12px',
                      fontFamily: 'JetBrains Mono',
                    }}
                    formatter={(value, name) => [Number(value).toFixed(2), String(name)]}
                  />
                  <Scatter
                    name="Observasi"
                    data={result.points}
                    fill="#0F766E"
                    fillOpacity={0.72}
                  />
                  {result.trendLine.length === 2 && (
                    <ReferenceLine
                      segment={[
                        { x: result.trendLine[0].x, y: result.trendLine[0].y },
                        { x: result.trendLine[1].x, y: result.trendLine[1].y },
                      ]}
                      stroke="#0F172A"
                      strokeWidth={2}
                      strokeDasharray="6 3"
                    />
                  )}
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
