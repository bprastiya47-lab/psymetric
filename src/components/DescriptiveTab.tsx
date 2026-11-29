import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Dataset } from '../utils/statistics';
import { computeDescriptiveStats } from '../utils/statistics';

interface DescriptiveTabProps {
  dataset: Dataset;
  selectedColumn: string;
  onSelectColumn: (col: string) => void;
}

export function DescriptiveTab({
  dataset,
  selectedColumn,
  onSelectColumn,
}: DescriptiveTabProps) {
  const result = useMemo(
    () => (selectedColumn ? computeDescriptiveStats(dataset, selectedColumn) : null),
    [dataset, selectedColumn]
  );

  if (dataset.numericColumns.length === 0) {
    return (
      <div className="bg-white border border-[#E2E8F0] p-8 text-center text-sm text-[#475569]">
        Tidak ditemukan variabel numerik pada dataset ini.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Variable Selector Bar */}
      <div className="bg-white border border-[#E2E8F0] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif-display text-2xl text-[#0F172A]">
            Statistik Deskriptif &amp; Deteksi Outlier IQR
          </h3>
          <p className="text-xs text-[#475569] mt-0.5">
            Tendensi sentral, dispersi, kemencengan (Fisher-Pearson G₁), kurtosis berlebih (G₂), dan pagar Tukey (1.5 × IQR).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="desc-var-select" className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
            Variabel:
          </label>
          <select
            id="desc-var-select"
            value={selectedColumn}
            onChange={(e) => onSelectColumn(e.target.value)}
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

      {result && (
        <>
          {/* Core Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 border-t border-l border-[#E2E8F0] bg-white">
            {[
              { label: 'N Valid', value: String(result.n), sub: result.missing > 0 ? `${result.missing} hilang` : 'Lengkap' },
              { label: 'Mean (M)', value: result.mean.toFixed(2), sub: 'Rerata' },
              { label: 'Median', value: result.median.toFixed(2), sub: 'Persentil 50' },
              { label: 'SD', value: result.sd.toFixed(2), sub: `Var ${result.variance.toFixed(2)}` },
              { label: 'Min', value: result.min.toFixed(2), sub: `Q1 ${result.q1.toFixed(2)}` },
              { label: 'Max', value: result.max.toFixed(2), sub: `Q3 ${result.q3.toFixed(2)}` },
              {
                label: 'Skewness',
                value: result.skewness.toFixed(3),
                sub: Math.abs(result.skewness) <= 1 ? 'Simetris' : 'Menceng',
              },
              {
                label: 'Kurtosis',
                value: result.kurtosis.toFixed(3),
                sub: Math.abs(result.kurtosis) <= 1 ? 'Mesokurtik' : result.kurtosis > 1 ? 'Leptokurtik' : 'Platikurtik',
              },
            ].map((stat) => (
              <div key={stat.label} className="p-4 border-r border-b border-[#E2E8F0]">
                <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-medium">
                  {stat.label}
                </p>
                <p className="font-mono-num text-xl font-semibold text-[#0F172A] mt-1">
                  {stat.value}
                </p>
                <p className="font-mono-num text-[11px] text-[#64748B] mt-0.5">{stat.sub}</p>
              </div>
            ))}
          </div>

          {/* Histogram + IQR Outlier Diagnostics */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Interactive Histogram */}
            <div className="lg:col-span-2 bg-white border border-[#E2E8F0] p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="text-sm font-semibold text-[#0F172A]">
                    Histogram Distribusi Frekuensi — {result.column}
                  </h4>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Batang merah menandakan interval kelas yang memuat nilai outlier IQR.
                  </p>
                </div>
                <span className="font-mono-num text-[11px] text-[#475569] border border-[#E2E8F0] px-2 py-1 bg-[#F8F9FA]">
                  IQR = {result.iqr.toFixed(2)}
                </span>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.histogram} margin={{ top: 10, right: 16, left: -10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="rangeLabel"
                      tick={{ fontSize: 11, fill: '#475569', fontFamily: 'JetBrains Mono' }}
                      angle={-25}
                      textAnchor="end"
                      height={50}
                      stroke="#CBD5E1"
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#475569', fontFamily: 'JetBrains Mono' }}
                      stroke="#CBD5E1"
                    />
                    <Tooltip
                      cursor={{ fill: '#F1F5F9' }}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        borderRadius: 0,
                        fontSize: '12px',
                        fontFamily: 'JetBrains Mono',
                      }}
                      formatter={(value) => [`${String(value)} observasi`, 'Frekuensi']}
                      labelFormatter={(label) => `Interval: ${String(label)}`}
                    />
                    <Bar dataKey="count" maxBarSize={52}>
                      {result.histogram.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.hasOutlier ? '#DC2626' : '#0F766E'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* IQR Outlier Inspection Panel */}
            <div className="bg-white border border-[#E2E8F0] p-6 flex flex-col">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E2E8F0]">
                <h4 className="text-sm font-semibold text-[#0F172A]">Deteksi Outlier (Metode IQR)</h4>
                <span
                  className={`font-mono-num text-xs font-semibold px-2 py-0.5 border ${
                    result.outliers.length > 0
                      ? 'text-[#DC2626] border-[#FECACA] bg-[#FEF2F2]'
                      : 'text-[#0F766E] border-[#99F6E4] bg-[#F0FDFA]'
                  }`}
                >
                  {result.outliers.length} Outlier
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4 font-mono-num text-xs">
                <div className="p-3 bg-[#F8F9FA] border border-[#E2E8F0]">
                  <span className="text-[10px] uppercase text-[#64748B] block">Batas Bawah (Q1 − 1.5·IQR)</span>
                  <span className="text-sm font-semibold text-[#0F172A]">{result.lowerFence.toFixed(2)}</span>
                </div>
                <div className="p-3 bg-[#F8F9FA] border border-[#E2E8F0]">
                  <span className="text-[10px] uppercase text-[#64748B] block">Batas Atas (Q3 + 1.5·IQR)</span>
                  <span className="text-sm font-semibold text-[#0F172A]">{result.upperFence.toFixed(2)}</span>
                </div>
              </div>

              {result.outliers.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-6 border border-dashed border-[#E2E8F0]">
                  <CheckCircle2 className="w-6 h-6 text-[#0F766E] mb-2" strokeWidth={1.5} />
                  <p className="text-xs font-medium text-[#0F172A]">
                    Tidak ditemukan outlier ekstrem
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-1 px-4">
                    Seluruh observasi berada dalam rentang normal pagar Tukey.
                  </p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto max-h-52 border border-[#FECACA]">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#FEF2F2] border-b border-[#FECACA] text-[#991B1B]">
                        <th className="px-3 py-2 text-left font-medium">Responden</th>
                        <th className="px-3 py-2 text-right font-medium">Nilai</th>
                        <th className="px-3 py-2 text-right font-medium">Posisi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FEE2E2]">
                      {result.outliers.map((out) => (
                        <tr key={`${out.rowIndex}-${out.value}`}>
                          <td className="px-3 py-2 font-mono-num text-[#0F172A]">
                            {out.label} <span className="text-[#94A3B8]">(#{out.rowIndex})</span>
                          </td>
                          <td className="px-3 py-2 text-right font-mono-num font-semibold text-[#DC2626]">
                            {out.value.toFixed(2)}
                          </td>
                          <td className="px-3 py-2 text-right text-[11px] text-[#DC2626] font-medium">
                            <span className="inline-flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" strokeWidth={1.5} />
                              {out.type === 'high' ? 'Atas' : 'Bawah'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
