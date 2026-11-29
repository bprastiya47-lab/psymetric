import { useMemo } from 'react';
import { Check, X, ShieldCheck, AlertCircle } from 'lucide-react';
import type { Dataset } from '../utils/statistics';
import { computePsychometrics, formatApaPShort, formatApaStat } from '../utils/statistics';

interface PsychometricsTabProps {
  dataset: Dataset;
  selectedItems: string[];
  onToggleItem: (col: string) => void;
  onSelectItems: (cols: string[]) => void;
}

export function PsychometricsTab({
  dataset,
  selectedItems,
  onToggleItem,
  onSelectItems,
}: PsychometricsTabProps) {
  const result = useMemo(
    () => computePsychometrics(dataset, selectedItems),
    [dataset, selectedItems]
  );

  const handleSelectLikertPreset = () => {
    const qCols = dataset.numericColumns.filter((c) => /^(q|item|aitem|p|x)\d+/i.test(c));
    if (qCols.length >= 2) {
      onSelectItems(qCols);
    } else {
      onSelectItems(dataset.numericColumns);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Item Selector */}
      <div className="bg-white border border-[#E2E8F0] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 mb-4 border-b border-[#E2E8F0]">
          <div>
            <h3 className="font-serif-display text-2xl text-[#0F172A]">
              Uji Validitas Aitem &amp; Reliabilitas Cronbach&apos;s Alpha
            </h3>
            <p className="text-xs text-[#475569] mt-0.5">
              Pilih minimal 2 kolom aitem skala Likert untuk menghitung Corrected Item-Total Correlation (r) dan konsistensi internal (α).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectLikertPreset}
              className="px-3 py-1.5 text-xs font-medium border border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
            >
              Pilih Aitem Skala
            </button>
            <button
              type="button"
              onClick={() => onSelectItems([])}
              className="px-3 py-1.5 text-xs font-medium border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              Kosongkan
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {dataset.numericColumns.map((col) => {
            const active = selectedItems.includes(col);
            return (
              <button
                key={col}
                type="button"
                onClick={() => onToggleItem(col)}
                className={`px-3 py-1.5 text-xs font-mono-num border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-[#F8F9FA] text-[#334155] border-[#CBD5E1] hover:border-[#0F766E]'
                }`}
              >
                {col}
              </button>
            );
          })}
        </div>
      </div>

      {!result ? (
        <div className="bg-white border border-[#E2E8F0] p-8 text-center text-xs text-[#64748B]">
          Pilih minimal <strong className="text-[#0F172A]">2 kolom aitem</strong> (dengan minimal 3 observasi lengkap) untuk menjalankan analisis psikometri.
        </div>
      ) : (
        <>
          {/* Reliability Summary Strip */}
          <div className="grid grid-cols-1 md:grid-cols-4 border-t border-l border-[#E2E8F0] bg-white">
            <div className="p-5 border-r border-b border-[#E2E8F0]">
              <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-medium">
                Cronbach&apos;s Alpha (α)
              </p>
              <p
                className={`font-mono-num text-3xl font-semibold mt-1 ${
                  result.cronbachAlpha >= 0.7 ? 'text-[#0F766E]' : 'text-[#DC2626]'
                }`}
              >
                {result.cronbachAlpha.toFixed(3)}
              </p>
              <p className="text-xs text-[#475569] mt-1 font-medium">{result.interpretation}</p>
            </div>

            <div className="p-5 border-r border-b border-[#E2E8F0]">
              <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-medium">
                Batas Validitas (r tabel, p &lt; .05)
              </p>
              <p className="font-mono-num text-3xl font-semibold text-[#0F172A] mt-1">
                {result.rTable.toFixed(3)}
              </p>
              <p className="font-mono-num text-xs text-[#64748B] mt-1">
                N = {result.n}, df = {result.df} (two-tailed)
              </p>
            </div>

            <div className="p-5 border-r border-b border-[#E2E8F0]">
              <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-medium">
                Aitem Valid / Gugur
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono-num text-3xl font-semibold text-[#0F766E]">
                  {result.items.filter((i) => i.isValid).length}
                </span>
                <span className="text-xs text-[#64748B]">Valid</span>
                <span className="text-[#CBD5E1]">/</span>
                <span className="font-mono-num text-3xl font-semibold text-[#DC2626]">
                  {result.items.filter((i) => !i.isValid).length}
                </span>
                <span className="text-xs text-[#64748B]">Gugur</span>
              </div>
              <p className="font-mono-num text-xs text-[#64748B] mt-1">Total {result.k} aitem diuji</p>
            </div>

            <div className="p-5 border-r border-b border-[#E2E8F0]">
              <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-medium">
                Skor Total Skala
              </p>
              <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-1">
                M = {result.scaleMean.toFixed(2)}
              </p>
              <p className="font-mono-num text-xs text-[#64748B] mt-1">
                SD = {result.scaleSd.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Item-Total Statistics Table */}
          <div className="bg-white border border-[#E2E8F0] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h4 className="text-sm font-semibold text-[#0F172A]">
                  Tabel Statistik Item-Total &amp; Simulasi Alpha if Item Deleted
                </h4>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Aitem dinyatakan Valid apabila Corrected Item-Total Correlation (r) ≥ {result.rTable.toFixed(3)} pada taraf signifikansi p &lt; .05.
                </p>
              </div>
              {result.items.some((it) => it.alphaIfDeleted > result.cronbachAlpha + 0.005) ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA]">
                  <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Penghapusan aitem gugur dapat meningkatkan α
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4]">
                  <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Struktur aitem konsisten
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="apa-table">
                <thead>
                  <tr>
                    <th>Aitem</th>
                    <th className="num">M</th>
                    <th className="num">SD</th>
                    <th className="num">Corrected Item-Total (r)</th>
                    <th className="num">p-value</th>
                    <th className="num">Alpha if Deleted</th>
                    <th className="text-right">Status Validitas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {result.items.map((item) => {
                    const improvesAlpha =
                      result.k >= 3 && item.alphaIfDeleted > result.cronbachAlpha + 0.005;
                    return (
                      <tr
                        key={item.item}
                        className={!item.isValid ? 'bg-[#FEF2F2]/60' : 'hover:bg-[#F8F9FA]'}
                      >
                        <td className="font-mono-num font-semibold text-[#0F172A]">{item.item}</td>
                        <td className="num">{item.mean.toFixed(2)}</td>
                        <td className="num">{item.sd.toFixed(2)}</td>
                        <td
                          className={`num font-semibold ${
                            item.isValid ? 'text-[#0F172A]' : 'text-[#DC2626]'
                          }`}
                        >
                          {formatApaStat(item.correctedItemTotal, 3)}
                        </td>
                        <td className="num text-[#475569]">{formatApaPShort(item.pValue)}</td>
                        <td
                          className={`num ${
                            improvesAlpha ? 'font-semibold text-[#0F766E]' : 'text-[#475569]'
                          }`}
                        >
                          {result.k >= 3 ? item.alphaIfDeleted.toFixed(3) : '—'}
                          {improvesAlpha && (
                            <span className="ml-1.5 text-[10px] font-sans uppercase tracking-wider text-[#0F766E]">
                              (+{(item.alphaIfDeleted - result.cronbachAlpha).toFixed(3)})
                            </span>
                          )}
                        </td>
                        <td className="text-right">
                          {item.isValid ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4]">
                              <Check className="w-3 h-3" strokeWidth={2} />
                              Valid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA]">
                              <X className="w-3 h-3" strokeWidth={2} />
                              Gugur
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
