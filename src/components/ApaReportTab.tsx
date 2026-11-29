import { useMemo, useState } from 'react';
import { Copy, Check, FileText, Table } from 'lucide-react';
import type { Dataset } from '../utils/statistics';
import {
  computeDescriptiveStats,
  computePsychometrics,
  computeCorrelationRegression,
  formatApaP,
  formatApaPShort,
  formatApaStat,
} from '../utils/statistics';

interface ApaReportTabProps {
  dataset: Dataset;
  descColumn: string;
  psychItems: string[];
  corrX: string;
  corrY: string;
}

export function ApaReportTab({
  dataset,
  descColumn,
  psychItems,
  corrX,
  corrY,
}: ApaReportTabProps) {
  const [copiedText, setCopiedText] = useState(false);
  const [copiedTable, setCopiedTable] = useState(false);

  const desc = useMemo(
    () => (descColumn ? computeDescriptiveStats(dataset, descColumn) : null),
    [dataset, descColumn]
  );

  const psych = useMemo(
    () => computePsychometrics(dataset, psychItems),
    [dataset, psychItems]
  );

  const corr = useMemo(
    () => (corrX && corrY ? computeCorrelationRegression(dataset, corrX, corrY) : null),
    [dataset, corrX, corrY]
  );

  // Compose publication-ready APA 7th Edition prose paragraphs
  const narrativeParagraphs = useMemo(() => {
    const paragraphs: { title: string; text: string }[] = [];

    if (desc) {
      const skewDesc =
        Math.abs(desc.skewness) <= 1
          ? 'cenderung simetris'
          : desc.skewness > 1
            ? 'menceng positif (right-skewed)'
            : 'menceng negatif (left-skewed)';
      const outlierSentence =
        desc.outliers.length === 0
          ? 'Berdasarkan kriteria pagar Tukey (1.5 × IQR), tidak ditemukan nilai pencilan (outlier) ekstrem pada distribusi data.'
          : `Berdasarkan kriteria pagar Tukey (1.5 × IQR; rentang normal ${desc.lowerFence.toFixed(2)}–${desc.upperFence.toFixed(2)}), teridentifikasi sebanyak ${desc.outliers.length} nilai pencilan (outlier), yakni pada responden ${desc.outliers
              .map((o) => `${o.label} (${o.value.toFixed(2)})`)
              .join(', ')}.`;

      paragraphs.push({
        title: 'Analisis Statistik Deskriptif',
        text: `Hasil analisis statistik deskriptif terhadap variabel ${desc.column} (N = ${desc.n}) menunjukkan nilai rerata sebesar M = ${desc.mean.toFixed(2)} (SD = ${desc.sd.toFixed(2)}, Mdn = ${desc.median.toFixed(2)}), dengan rentang skor mulai dari ${desc.min.toFixed(2)} hingga ${desc.max.toFixed(2)}. Distribusi skor tergolong ${skewDesc} (skewness = ${desc.skewness.toFixed(2)}, kurtosis = ${desc.kurtosis.toFixed(2)}). ${outlierSentence}`,
      });
    }

    if (psych) {
      const validItems = psych.items.filter((i) => i.isValid);
      const droppedItems = psych.items.filter((i) => !i.isValid);
      const rVals = psych.items.map((i) => i.correctedItemTotal);
      const minR = Math.min(...rVals);
      const maxR = Math.max(...rVals);

      const droppedNote =
        droppedItems.length > 0
          ? ` Sebanyak ${droppedItems.length} aitem dinyatakan gugur (${droppedItems.map((d) => `${d.item}, r = ${formatApaStat(d.correctedItemTotal, 2)}`).join('; ')}) karena memiliki daya beda di bawah r tabel (${formatApaStat(psych.rTable, 3)}, df = ${psych.df}, p < .05).`
          : ` Seluruh ${validItems.length} aitem dinyatakan valid dengan korelasi item-total terkoreksi melampaui ambang r tabel (${formatApaStat(psych.rTable, 3)}, df = ${psych.df}, p < .05).`;

      paragraphs.push({
        title: 'Uji Validitas & Reliabilitas Instrumen',
        text: `Evaluasi psikometri terhadap ${psych.k} aitem skala (${psychItems.join(', ')}; N = ${psych.n}) menghasilkan koefisien konsistensi internal Cronbach's α = ${formatApaStat(psych.cronbachAlpha, 2)} (kategori: ${psych.interpretation}; M total = ${psych.scaleMean.toFixed(2)}, SD = ${psych.scaleSd.toFixed(2)}). Koefisien korelasi item-total terkoreksi (corrected item-total correlation) bergerak pada rentang r = ${formatApaStat(minR, 2)} hingga r = ${formatApaStat(maxR, 2)}.${droppedNote}`,
      });
    }

    if (corr) {
      const sigWord = corr.pearsonP < 0.05 ? 'signifikan secara statistik' : 'tidak signifikan secara statistik';
      const sign = corr.slope >= 0 ? '+' : '−';
      paragraphs.push({
        title: 'Analisis Korelasi & Regresi Linear Sederhana',
        text: `Uji korelasi Pearson product-moment menunjukkan adanya hubungan ${corr.directionLabel} yang ${corr.effectSizeLabel} dan ${sigWord} antara ${corr.xCol} dan ${corr.yCol}, r(${corr.df}) = ${formatApaStat(corr.pearsonR, 2)}, p ${formatApaP(corr.pearsonP)} (konfirmasi non-parametrik Spearman ρ = ${formatApaStat(corr.spearmanRho, 2)}, p ${formatApaP(corr.spearmanP)}). Analisis regresi linear sederhana menghasilkan persamaan prediksi Ŷ = ${corr.intercept.toFixed(2)} ${sign} ${Math.abs(corr.slope).toFixed(2)}X, F(1, ${corr.df}) = ${Number.isFinite(corr.fStatistic) ? corr.fStatistic.toFixed(2) : '∞'}, p ${formatApaP(corr.pearsonP)}, yang menjelaskan ${(corr.rSquared * 100).toFixed(1)}% varians pada ${corr.yCol} (R² = ${formatApaStat(corr.rSquared, 2)}, Adj. R² = ${formatApaStat(corr.adjustedRSquared, 2)}).`,
      });
    }

    return paragraphs;
  }, [desc, psych, corr, psychItems]);

  const handleCopyText = async () => {
    const fullText = narrativeParagraphs.map((p) => `${p.title}\n${p.text}`).join('\n\n');
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2200);
    } catch {
      // Fallback for non-HTTPS contexts
      const ta = document.createElement('textarea');
      ta.value = fullText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2200);
    }
  };

  const handleCopyApaTable = async () => {
    // Build strict APA 7th Edition HTML table (top/bottom 2px rule, header 1px rule, NO vertical lines)
    const rowsHtml: string[] = [];
    const rowsTsv: string[] = [];

    if (desc) {
      rowsHtml.push(`
        <p style="font-family:'Times New Roman',serif;font-size:12pt;margin:0 0 4pt 0;"><strong>Tabel 1</strong></p>
        <p style="font-family:'Times New Roman',serif;font-size:12pt;font-style:italic;margin:0 0 8pt 0;">Statistik Deskriptif Variabel ${desc.column}</p>
        <table style="border-collapse:collapse;width:100%;font-family:'Times New Roman',serif;font-size:11pt;border-top:1.5pt solid #000;border-bottom:1.5pt solid #000;">
          <thead>
            <tr style="border-bottom:1pt solid #000;">
              <th style="text-align:left;padding:6px 8px;">Variabel</th>
              <th style="text-align:right;padding:6px 8px;">N</th>
              <th style="text-align:right;padding:6px 8px;">M</th>
              <th style="text-align:right;padding:6px 8px;">SD</th>
              <th style="text-align:right;padding:6px 8px;">Mdn</th>
              <th style="text-align:right;padding:6px 8px;">Min</th>
              <th style="text-align:right;padding:6px 8px;">Max</th>
              <th style="text-align:right;padding:6px 8px;">Skewness</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="text-align:left;padding:6px 8px;">${desc.column}</td>
              <td style="text-align:right;padding:6px 8px;">${desc.n}</td>
              <td style="text-align:right;padding:6px 8px;">${desc.mean.toFixed(2)}</td>
              <td style="text-align:right;padding:6px 8px;">${desc.sd.toFixed(2)}</td>
              <td style="text-align:right;padding:6px 8px;">${desc.median.toFixed(2)}</td>
              <td style="text-align:right;padding:6px 8px;">${desc.min.toFixed(2)}</td>
              <td style="text-align:right;padding:6px 8px;">${desc.max.toFixed(2)}</td>
              <td style="text-align:right;padding:6px 8px;">${desc.skewness.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      `);

      rowsTsv.push(
        `Tabel 1. Statistik Deskriptif Variabel ${desc.column}\nVariabel\tN\tM\tSD\tMdn\tMin\tMax\tSkewness\n${desc.column}\t${desc.n}\t${desc.mean.toFixed(2)}\t${desc.sd.toFixed(2)}\t${desc.median.toFixed(2)}\t${desc.min.toFixed(2)}\t${desc.max.toFixed(2)}\t${desc.skewness.toFixed(2)}`
      );
    }

    if (psych) {
      const itemRowsHtml = psych.items
        .map(
          (it) => `
          <tr>
            <td style="text-align:left;padding:5px 8px;">${it.item}</td>
            <td style="text-align:right;padding:5px 8px;">${it.mean.toFixed(2)}</td>
            <td style="text-align:right;padding:5px 8px;">${it.sd.toFixed(2)}</td>
            <td style="text-align:right;padding:5px 8px;">${formatApaStat(it.correctedItemTotal, 3)}</td>
            <td style="text-align:right;padding:5px 8px;">${formatApaPShort(it.pValue)}</td>
            <td style="text-align:right;padding:5px 8px;">${psych.k >= 3 ? it.alphaIfDeleted.toFixed(3) : '—'}</td>
            <td style="text-align:right;padding:5px 8px;">${it.isValid ? 'Valid' : 'Gugur'}</td>
          </tr>`
        )
        .join('');

      rowsHtml.push(`
        <p style="font-family:'Times New Roman',serif;font-size:12pt;margin:16pt 0 4pt 0;"><strong>Tabel 2</strong></p>
        <p style="font-family:'Times New Roman',serif;font-size:12pt;font-style:italic;margin:0 0 8pt 0;">Hasil Uji Validitas Aitem dan Reliabilitas Skala (Cronbach's α = ${formatApaStat(psych.cronbachAlpha, 2)})</p>
        <table style="border-collapse:collapse;width:100%;font-family:'Times New Roman',serif;font-size:11pt;border-top:1.5pt solid #000;border-bottom:1.5pt solid #000;">
          <thead>
            <tr style="border-bottom:1pt solid #000;">
              <th style="text-align:left;padding:6px 8px;">Aitem</th>
              <th style="text-align:right;padding:6px 8px;">M</th>
              <th style="text-align:right;padding:6px 8px;">SD</th>
              <th style="text-align:right;padding:6px 8px;">r item-total</th>
              <th style="text-align:right;padding:6px 8px;">p</th>
              <th style="text-align:right;padding:6px 8px;">α if Deleted</th>
              <th style="text-align:right;padding:6px 8px;">Status</th>
            </tr>
          </thead>
          <tbody>${itemRowsHtml}</tbody>
        </table>
      `);

      const itemRowsTsv = psych.items
        .map(
          (it) =>
            `${it.item}\t${it.mean.toFixed(2)}\t${it.sd.toFixed(2)}\t${formatApaStat(it.correctedItemTotal, 3)}\t${formatApaPShort(it.pValue)}\t${psych.k >= 3 ? it.alphaIfDeleted.toFixed(3) : '—'}\t${it.isValid ? 'Valid' : 'Gugur'}`
        )
        .join('\n');

      rowsTsv.push(
        `Tabel 2. Validitas Aitem dan Reliabilitas (Cronbach's α = ${formatApaStat(psych.cronbachAlpha, 2)})\nAitem\tM\tSD\tr item-total\tp\tα if Deleted\tStatus\n${itemRowsTsv}`
      );
    }

    const htmlPayload = rowsHtml.join('\n');
    const plainPayload = rowsTsv.join('\n\n');

    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        const item = new ClipboardItem({
          'text/html': new Blob([htmlPayload], { type: 'text/html' }),
          'text/plain': new Blob([plainPayload], { type: 'text/plain' }),
        });
        await navigator.clipboard.write([item]);
      } else {
        await navigator.clipboard.writeText(plainPayload);
      }
      setCopiedTable(true);
      setTimeout(() => setCopiedTable(false), 2200);
    } catch {
      await navigator.clipboard.writeText(plainPayload);
      setCopiedTable(true);
      setTimeout(() => setCopiedTable(false), 2200);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Copy Actions */}
      <div className="bg-white border border-[#E2E8F0] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif-display text-2xl text-[#0F172A]">
            Generator Laporan Akademik — Standar APA 7th Edition
          </h3>
          <p className="text-xs text-[#475569] mt-0.5">
            Sintesis otomatis narasi ilmiah dan tabel publikasi tanpa garis vertikal, siap ditempel ke Microsoft Word atau naskah jurnal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0F766E] text-white border border-[#0F766E] hover:bg-[#115E59] transition-colors cursor-pointer"
          >
            {copiedText ? (
              <>
                <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                Teks Disalin
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                Salin Teks
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyApaTable}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-white text-[#0F172A] border border-[#0F172A] hover:bg-[#0F172A] hover:text-white transition-colors cursor-pointer"
          >
            {copiedTable ? (
              <>
                <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                Tabel APA Disalin
              </>
            ) : (
              <>
                <Table className="w-3.5 h-3.5" strokeWidth={1.5} />
                Salin Tabel Format APA
              </>
            )}
          </button>
        </div>
      </div>

      {/* Narrative Section (Editorial Paper Sheet) */}
      <div className="bg-white border border-[#E2E8F0] p-8">
        <div className="flex items-center gap-2 pb-3 mb-6 border-b border-[#E2E8F0]">
          <FileText className="w-4 h-4 text-[#0F766E]" strokeWidth={1.5} />
          <span className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#475569]">
            Draf Narasi Hasil Penelitian (APA 7th Edition)
          </span>
        </div>

        <div className="space-y-6 max-w-4xl">
          {narrativeParagraphs.map((para) => (
            <article key={para.title}>
              <h4 className="font-editorial text-lg font-semibold text-[#0F172A] mb-1.5">
                {para.title}
              </h4>
              <p className="font-editorial text-[15px] leading-7 text-[#1E293B]">
                {para.text}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* Preview of Strict APA 7th Edition Tables (No Vertical Rules) */}
      <div className="bg-white border border-[#E2E8F0] p-8 space-y-8">
        {desc && (
          <div>
            <p className="text-sm font-bold text-[#0F172A]">Tabel 1</p>
            <p className="font-editorial italic text-sm text-[#334155] mb-3">
              Statistik Deskriptif dan Pemeriksaan Distribusi Variabel {desc.column}
            </p>
            <div className="overflow-x-auto">
              <table className="apa-table">
                <thead>
                  <tr>
                    <th>Variabel</th>
                    <th className="num">N</th>
                    <th className="num">M</th>
                    <th className="num">SD</th>
                    <th className="num">Mdn</th>
                    <th className="num">Min</th>
                    <th className="num">Max</th>
                    <th className="num">Skewness</th>
                    <th className="num">Kurtosis</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{desc.column}</td>
                    <td className="num">{desc.n}</td>
                    <td className="num">{desc.mean.toFixed(2)}</td>
                    <td className="num">{desc.sd.toFixed(2)}</td>
                    <td className="num">{desc.median.toFixed(2)}</td>
                    <td className="num">{desc.min.toFixed(2)}</td>
                    <td className="num">{desc.max.toFixed(2)}</td>
                    <td className="num">{desc.skewness.toFixed(2)}</td>
                    <td className="num">{desc.kurtosis.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="font-editorial text-xs text-[#475569] mt-2">
              <em>Catatan.</em> N = jumlah observasi valid; M = rerata; SD = simpangan baku; Mdn = median.
              Outlier diperiksa menggunakan kriteria pagar Tukey 1.5 × IQR (terdeteksi {desc.outliers.length} outlier).
            </p>
          </div>
        )}

        {psych && (
          <div>
            <p className="text-sm font-bold text-[#0F172A]">Tabel 2</p>
            <p className="font-editorial italic text-sm text-[#334155] mb-3">
              Ringkasan Uji Validitas Aitem dan Reliabilitas Konsistensi Internal (N = {psych.n}, α ={' '}
              {formatApaStat(psych.cronbachAlpha, 2)})
            </p>
            <div className="overflow-x-auto">
              <table className="apa-table">
                <thead>
                  <tr>
                    <th>Aitem</th>
                    <th className="num">M</th>
                    <th className="num">SD</th>
                    <th className="num">r item-total</th>
                    <th className="num">p</th>
                    <th className="num">α if Deleted</th>
                    <th className="num">Keputusan</th>
                  </tr>
                </thead>
                <tbody>
                  {psych.items.map((it) => (
                    <tr key={it.item}>
                      <td>{it.item}</td>
                      <td className="num">{it.mean.toFixed(2)}</td>
                      <td className="num">{it.sd.toFixed(2)}</td>
                      <td className="num">{formatApaStat(it.correctedItemTotal, 3)}</td>
                      <td className="num">{formatApaPShort(it.pValue)}</td>
                      <td className="num">{psych.k >= 3 ? it.alphaIfDeleted.toFixed(3) : '—'}</td>
                      <td className={`num ${it.isValid ? 'text-[#0F172A]' : 'text-[#DC2626]'}`}>
                        {it.isValid ? 'Valid' : 'Gugur'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="font-editorial text-xs text-[#475569] mt-2">
              <em>Catatan.</em> Ambang batas validitas r tabel = {formatApaStat(psych.rTable, 3)} pada df ={' '}
              {psych.df}, taraf signifikansi dua arah p &lt; .05.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
