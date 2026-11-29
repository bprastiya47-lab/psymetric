import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, RotateCcw } from 'lucide-react';
import { PsyMetricLogo } from '../components/PsyMetricLogo';
import {
  buildDataset,
  computePsychometrics,
  formatApaStat,
} from '../utils/statistics';
import type { DataRow } from '../utils/statistics';

interface LandingPageProps {
  onOpenWorkspace: () => void;
  onTrySampleData: () => void;
}

/**
 * Deterministic 30-respondent latent vector + item noise so dragging the
 * specimen sliders produces mathematically genuine Cronbach's Alpha & r updates.
 */
const SPECIMEN_LATENT = [
  1.4, -0.8, 0.5, 1.1, -1.3, 0.2, 0.9, -0.4, 1.6, -1.1,
  0.3, -0.6, 0.8, -1.5, 1.2, -0.2, 0.7, -0.9, 1.3, -0.5,
  0.1, 1.0, -1.2, 0.4, -0.7, 1.5, -0.3, 0.6, -1.0, 0.9,
];

const SPECIMEN_NOISE: [number, number, number, number][] = [
  [0.2, -0.4, 0.3, -0.9],
  [-0.3, 0.5, -0.2, 1.1],
  [0.4, -0.2, 0.5, -0.7],
  [-0.1, 0.3, -0.4, 0.8],
  [0.3, -0.5, 0.2, 1.2],
  [-0.4, 0.2, -0.3, -1.0],
  [0.1, -0.3, 0.4, 0.9],
  [-0.2, 0.4, -0.1, -1.1],
  [0.5, -0.1, 0.2, 0.7],
  [-0.3, 0.2, -0.5, -0.8],
  [0.2, -0.4, 0.3, 1.0],
  [-0.1, 0.5, -0.2, -0.9],
  [0.4, -0.3, 0.1, 1.1],
  [-0.5, 0.1, -0.4, -0.6],
  [0.2, -0.2, 0.5, 0.8],
  [-0.3, 0.4, -0.2, -1.2],
  [0.1, -0.5, 0.3, 0.9],
  [-0.2, 0.3, -0.1, -0.7],
  [0.4, -0.1, 0.4, 1.0],
  [-0.4, 0.2, -0.3, -0.8],
  [0.3, -0.4, 0.2, 1.2],
  [-0.1, 0.5, -0.4, -1.0],
  [0.2, -0.2, 0.1, 0.6],
  [-0.3, 0.1, -0.5, -0.9],
  [0.5, -0.3, 0.3, 1.1],
  [-0.2, 0.4, -0.2, -0.7],
  [0.1, -0.1, 0.4, 0.8],
  [-0.4, 0.3, -0.1, -1.1],
  [0.3, -0.5, 0.2, 0.9],
  [-0.1, 0.2, -0.3, -0.8],
];

const METHODOLOGY_INDEX = [
  {
    index: '01',
    title: 'Statistik Deskriptif & Deteksi Outlier IQR',
    formula: 'Fence = [Q1 − 1.5·IQR, Q3 + 1.5·IQR]',
    scope: 'Tendensi sentral, dispersi, skewness G₁, kurtosis G₂, dan histogram frekuensi interaktif.',
    detail:
      'Menghitung N valid, Mean, Median, Simpangan Baku sampel, varians, kuartil, serta memetakan pencilan ekstrem berdasarkan pagar Tukey secara otomatis.',
  },
  {
    index: '02',
    title: 'Uji Validitas Aitem & Reliabilitas Cronbach’s Alpha',
    formula: 'α = [k / (k − 1)] · (1 − Σsᵢ² / sₜ²)',
    scope: 'Corrected Item-Total Correlation (r), ambang r tabel (p < .05), dan simulasi Alpha if Item Deleted.',
    detail:
      'Mengevaluasi daya beda setiap butir skala Likert dengan pemisahan otomatis status Valid atau Gugur terhadap nilai kritis distribusi-t dua arah.',
  },
  {
    index: '03',
    title: 'Korelasi Bivariat & Regresi Linear Sederhana',
    formula: 'Ŷ = a + bX · r(df), ρ, R²',
    scope: 'Pearson product-moment, Spearman rank-order (tie-adjusted), uji-t dua arah, dan diagram pencar OLS.',
    detail:
      'Mengukur arah hubungan, besaran efek, koefisien determinasi R², Adjusted R², F-statistik, serta memvisualisasikan garis tren regresi secara presisi.',
  },
  {
    index: '04',
    title: 'Generator Laporan Akademik APA 7th Edition',
    formula: 'M, SD, r(df), p < .001',
    scope: 'Sintesis narasi interpretasi ilmiah dan tabel publikasi tanpa garis vertikal siap tempel ke Word.',
    detail:
      'Menyusun kalimat hasil penelitian berstandar APA 7th Edition (tanpa angka nol di depan desimal r dan p) lengkap dengan tombol Salin Teks dan Salin Tabel Format APA.',
  },
];

const USAGE_STAGES = [
  {
    step: '01',
    title: 'Impor CSV / XLSX atau Paste Tabel',
    description:
      'Unggah berkas mentah hasil kuesioner dalam format .csv atau .xlsx, tempel langsung blok sel dari Microsoft Excel maupun Google Sheets, atau muat dataset sampel psikologi berisi 60 responden.',
    specimenTitle: 'SPESIMEN INPUT · DETEKSI TIPE KOLOM OTOMATIS',
    headers: ['Responden_ID', 'Skor_Stres', 'Durasi_Tidur', 'Q1', 'Q2', 'Q5'],
    rows: [
      ['R01', '31', '6.4', '4', '4', '3'],
      ['R02', '26', '7.2', '3', '3', '4'],
      ['R19', '49', '3.6', '5', '5', '2'],
      ['R47', '11', '8.1', '1', '2', '4'],
    ],
    footnote: 'Catatan. Seluruh baris diproses langsung di memori lokal browser tanpa pengiriman data ke server.',
  },
  {
    step: '02',
    title: 'Jalankan Pengujian',
    description:
      'Pilih variabel numerik atau gugus aitem skala Likert pada Ruang Kerja. Mesin statistik menghitung deskriptif, outlier IQR, validitas aitem, Cronbach’s Alpha, serta korelasi-regresi secara seketika.',
    specimenTitle: 'SPESIMEN KOMPUTASI · UJI VALIDITAS & RELIABILITAS',
    headers: ['Aitem', 'M', 'SD', 'r item-total', 'p', 'Keputusan'],
    rows: [
      ['Q1', '3.15', '1.04', '.741', '< .001', 'Valid'],
      ['Q2', '3.02', '0.98', '.688', '< .001', 'Valid'],
      ['Q3', '3.20', '0.95', '.712', '< .001', 'Valid'],
      ['Q5', '2.98', '1.14', '-.094', '.475', 'Gugur'],
    ],
    footnote: 'Catatan. Ambang batas validitas r tabel = .254 pada df = 58, taraf signifikansi dua arah p < .05.',
  },
  {
    step: '03',
    title: 'Salin Narasi & Tabel APA 7th',
    description:
      'Buka tab Laporan APA 7th Edition untuk menyalin draf paragraf hasil penelitian maupun tabel publikasi tanpa garis vertikal langsung ke Microsoft Word, Google Docs, atau manuskrip jurnal.',
    specimenTitle: 'SPESIMEN KELUARAN · NARASI STANDAR APA 7TH EDITION',
    headers: ['Bagian', 'Ringkasan Statistik', 'Format Ekspor'],
    rows: [
      ['Deskriptif', 'M = 28.95, SD = 5.84, Mdn = 29.00', 'Teks & Tabel 1'],
      ['Psikometri', 'Cronbach’s α = .84 (4/5 aitem valid)', 'Teks & Tabel 2'],
      ['Korelasi', 'r(58) = -.69, p < .001, R² = .48', 'Narasi Regresi'],
    ],
    footnote: 'Catatan. Tabel HTML yang disalin mematuhi aturan garis horizontal APA 7th Edition tanpa batas vertikal.',
  },
];

export function LandingPage({
  onOpenWorkspace,
  onTrySampleData,
}: LandingPageProps) {
  // Interactive Live Psychometric Specimen state (alignment weight per item: 0 to 100)
  const [weights, setWeights] = useState<[number, number, number, number]>([86, 80, 74, 18]);
  const [hoveredIndex, setHoveredIndex] = useState<string | null>('01');
  const [activeStage, setActiveStage] = useState<number>(0);

  const specimenResult = useMemo(() => {
    const columns = ['Q1', 'Q2', 'Q3', 'Q4'];
    const rows: DataRow[] = SPECIMEN_LATENT.map((latent, rIdx) => {
      const row: DataRow = {};
      columns.forEach((col, cIdx) => {
        const w = weights[cIdx] / 100;
        const noiseWeight = 1.15 - w * 0.85;
        const raw = 3.0 + latent * (w * 1.15) + SPECIMEN_NOISE[rIdx][cIdx] * noiseWeight;
        row[col] = Math.max(1, Math.min(5, Math.round(raw)));
      });
      return row;
    });
    const ds = buildDataset('Spesimen_Skala_Likert', columns, rows);
    return computePsychometrics(ds, columns);
  }, [weights]);

  const handleSliderChange = (idx: number, val: number) => {
    setWeights((prev) => {
      const next: [number, number, number, number] = [...prev];
      next[idx] = val;
      return next;
    });
  };

  const resetSpecimen = () => {
    setWeights([86, 80, 74, 18]);
  };

  const currentStage = USAGE_STAGES[activeStage];

  return (
    <div className="min-h-screen bg-[#F4F4F2] text-[#111214] flex flex-col">
      {/* Minimal Architectural Header (Logo Left, Engine Status Right — Zero Nav Links) */}
      <header className="border-b border-[#D4D4D8] bg-[#F4F4F2]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <a href="#/" aria-label="PsyMetric Beranda">
            <PsyMetricLogo variant="light" size={30} />
          </a>

          <div className="inline-flex items-center gap-2 font-mono-num text-[11px] tracking-[0.14em] uppercase text-[#52525B]">
            <span className="w-2 h-2 bg-[#0F766E]" />
            <span>CLIENT-SIDE ENGINE • READY</span>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* SECTION 1: Asymmetric Swiss Editorial Hero + Live Psychometric Specimen */}
        <section className="border-b border-[#D4D4D8]">
          <div className="max-w-7xl mx-auto px-6 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-start">
              {/* Left Asymmetric Editorial Column */}
              <div className="lg:col-span-7 lg:pr-8">
                <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#0F766E] mb-5">
                  INSTRUMEN RISET PSIKOLOGI · KOMPUTASI LOKAL 100%
                </p>

                <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.75rem] leading-[1.03] tracking-[-0.03em] text-[#111214] mb-6">
                  Komputasi Psikometri &amp; Analisis Statistik Presisi di Browser.
                </h1>

                <p className="text-base sm:text-lg text-[#3F3F46] leading-relaxed max-w-2xl mb-9">
                  PsyMetric adalah ruang kerja kuantitatif tanpa server untuk peneliti psikologi, mahasiswa, dan analis data.
                  Lakukan pemeriksaan distribusi, deteksi outlier IQR, uji validitas butir dan reliabilitas Cronbach&apos;s Alpha,
                  korelasi-regresi, hingga penyusunan tabel publikasi standar APA 7th Edition secara langsung di perangkat Anda.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold bg-[#111214] text-[#F4F4F2] hover:bg-[#0F766E] transition-colors cursor-pointer"
                  >
                    Masuk ke Ruang Kerja
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </button>

                  <button
                    type="button"
                    onClick={onTrySampleData}
                    className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-[#111214] border border-[#111214] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors cursor-pointer"
                  >
                    Muat Data Sampel (N = 60)
                  </button>
                </div>
              </div>

              {/* Right Column: Interactive Live Psychometric Specimen */}
              <div className="lg:col-span-5 bg-white border border-[#D4D4D8]">
                {/* Specimen Header */}
                <div className="px-5 py-3.5 border-b border-[#D4D4D8] flex items-center justify-between bg-[#FAFAFA]">
                  <div>
                    <p className="font-mono-num text-[10px] uppercase tracking-[0.15em] text-[#52525B]">
                      SPESIMEN PSIKOMETRI LANGSUNG · N = 30
                    </p>
                    <p className="text-xs font-semibold text-[#111214] mt-0.5">
                      Simulasi Konsistensi Internal Skala Likert (1–5)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={resetSpecimen}
                    title="Atur ulang spesimen"
                    className="inline-flex items-center gap-1 font-mono-num text-[10px] uppercase tracking-wider text-[#52525B] hover:text-[#0F766E] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
                    Reset
                  </button>
                </div>

                {/* Live Computed Cronbach's Alpha Readout */}
                {specimenResult && (
                  <div className="grid grid-cols-2 border-b border-[#D4D4D8]">
                    <div className="p-4 border-r border-[#D4D4D8]">
                      <p className="font-mono-num text-[10px] uppercase tracking-[0.12em] text-[#52525B]">
                        Cronbach&apos;s Alpha (α)
                      </p>
                      <p
                        className={`font-mono-num text-3xl font-semibold mt-1 ${
                          specimenResult.cronbachAlpha >= 0.7
                            ? 'text-[#0F766E]'
                            : 'text-[#DC2626]'
                        }`}
                      >
                        {specimenResult.cronbachAlpha.toFixed(3)}
                      </p>
                      <p className="text-[11px] text-[#52525B] mt-0.5">
                        {specimenResult.interpretation}
                      </p>
                    </div>

                    <div className="p-4">
                      <p className="font-mono-num text-[10px] uppercase tracking-[0.12em] text-[#52525B]">
                        Batas r Tabel (p &lt; .05)
                      </p>
                      <p className="font-mono-num text-3xl font-semibold text-[#111214] mt-1">
                        {specimenResult.rTable.toFixed(3)}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#52525B] mt-0.5">
                        {specimenResult.items.filter((i) => i.isValid).length}/4 Aitem Valid
                      </p>
                    </div>
                  </div>
                )}

                {/* Interactive Sliders + Live Item-Total Status */}
                <div className="p-5 space-y-4">
                  <p className="text-xs text-[#52525B] leading-relaxed">
                    Geser tingkat keselarasan tiap butir kuesioner di bawah ini untuk melihat perubahan nilai{' '}
                    <span className="font-mono-num text-[#111214]">α</span> dan status{' '}
                    <span className="font-mono-num text-[#0F766E]">Valid</span> /{' '}
                    <span className="font-mono-num text-[#DC2626]">Gugur</span> secara seketika.
                  </p>

                  {specimenResult?.items.map((item, idx) => (
                    <div
                      key={item.item}
                      className="pt-3 border-t border-[#E4E4E7] first:border-t-0 first:pt-0"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-num text-xs font-semibold text-[#111214]">
                            {item.item}
                          </span>
                          <span className="font-mono-num text-xs text-[#52525B]">
                            r = {formatApaStat(item.correctedItemTotal, 3)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-mono-num text-[11px] text-[#71717A]">
                            α del {item.alphaIfDeleted.toFixed(2)}
                          </span>
                          <span
                            className={`font-mono-num text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 border ${
                              item.isValid
                                ? 'text-[#0F766E] border-[#0F766E]/40 bg-[#F0FDFA]'
                                : 'text-[#DC2626] border-[#DC2626]/40 bg-[#FEF2F2]'
                            }`}
                          >
                            {item.isValid ? 'Valid' : 'Gugur'}
                          </span>
                        </div>
                      </div>

                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={weights[idx]}
                        onChange={(e) => handleSliderChange(idx, Number(e.target.value))}
                        aria-label={`Keselarasan aitem ${item.item}`}
                        className="lab-slider"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Daftar Indeks Metodologi (Swiss Editorial Index List — Zero Cards) */}
        <section className="border-b border-[#D4D4D8] bg-[#F4F4F2]">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-8 border-b border-[#111214]">
              <div className="lg:col-span-4">
                <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#0F766E]">
                  INDEKS METODOLOGI · 01—04
                </p>
              </div>
              <div className="lg:col-span-8">
                <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#111214]">
                  Empat Instrumen Pengujian Kuantitatif dalam Satu Mesin Lokal
                </h2>
              </div>
            </div>

            <div className="divide-y divide-[#D4D4D8]">
              {METHODOLOGY_INDEX.map((item) => {
                const isActive = hoveredIndex === item.index;
                return (
                  <div
                    key={item.index}
                    onMouseEnter={() => setHoveredIndex(item.index)}
                    onFocus={() => setHoveredIndex(item.index)}
                    tabIndex={0}
                    className={`group grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 py-7 transition-colors focus:outline-none ${
                      isActive ? 'bg-white px-4 -mx-4 border-l-2 border-l-[#0F766E]' : ''
                    }`}
                  >
                    <div className="lg:col-span-1 font-mono-num text-sm font-semibold text-[#0F766E]">
                      {item.index}
                    </div>

                    <div className="lg:col-span-4">
                      <h3 className="font-display font-semibold text-xl tracking-[-0.02em] text-[#111214]">
                        {item.title}
                      </h3>
                      <p className="font-mono-num text-xs text-[#52525B] mt-2">
                        {item.formula}
                      </p>
                    </div>

                    <div className="lg:col-span-7 space-y-2">
                      <p className="text-sm font-medium text-[#111214] leading-relaxed">
                        {item.scope}
                      </p>
                      <p
                        className={`text-sm text-[#52525B] leading-relaxed transition-opacity duration-200 ${
                          isActive ? 'opacity-100' : 'opacity-75'
                        }`}
                      >
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: Panduan Cara Pakai Interaktif (3 Tahap) */}
        <section className="border-b border-[#D4D4D8] bg-white">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-8 border-b border-[#D4D4D8]">
              <div className="lg:col-span-4">
                <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#0F766E]">
                  PROSEDUR KERJA · 3 TAHAP
                </p>
              </div>
              <div className="lg:col-span-8">
                <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#111214]">
                  Alur Analisis dari Data Mentah ke Tabel Publikasi
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left: Numbered Stage Selector */}
              <div className="lg:col-span-5 lg:border-r border-[#D4D4D8] divide-y divide-[#D4D4D8]">
                {USAGE_STAGES.map((stage, idx) => {
                  const selected = idx === activeStage;
                  return (
                    <button
                      key={stage.step}
                      type="button"
                      onClick={() => setActiveStage(idx)}
                      className={`w-full text-left py-6 pr-6 transition-colors cursor-pointer ${
                        selected
                          ? 'pl-4 border-l-2 border-l-[#0F766E] bg-[#F4F4F2]/70'
                          : 'pl-1 hover:bg-[#F4F4F2]/40'
                      }`}
                    >
                      <span
                        className={`font-mono-num text-xs font-semibold ${
                          selected ? 'text-[#0F766E]' : 'text-[#71717A]'
                        }`}
                      >
                        TAHAP {stage.step}
                      </span>
                      <h3 className="font-display font-semibold text-lg tracking-[-0.02em] text-[#111214] mt-1">
                        {stage.title}
                      </h3>
                      <p className="text-sm text-[#52525B] leading-relaxed mt-2">
                        {stage.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Right: Live Specimen Table Output */}
              <div className="lg:col-span-7 pt-8 lg:pt-8 lg:pl-10 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 mb-5 border-b border-[#D4D4D8]">
                    <span className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#0F766E]">
                      {currentStage.specimenTitle}
                    </span>
                    <span className="font-mono-num text-[11px] text-[#71717A]">
                      0{activeStage + 1} / 03
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="apa-table">
                      <thead>
                        <tr>
                          {currentStage.headers.map((h, i) => (
                            <th key={h} className={i === 0 ? '' : 'num'}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4E4E7]">
                        {currentStage.rows.map((r, rIdx) => (
                          <tr key={rIdx}>
                            {r.map((cell, cIdx) => {
                              const isAlert = cell === 'Gugur';
                              const isValid = cell === 'Valid';
                              return (
                                <td
                                  key={cIdx}
                                  className={`${cIdx === 0 ? 'font-mono-num font-semibold' : 'num'} ${
                                    isAlert
                                      ? 'text-[#DC2626] font-semibold'
                                      : isValid
                                        ? 'text-[#0F766E] font-semibold'
                                        : ''
                                  }`}
                                >
                                  {cell}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p className="text-xs text-[#52525B] italic mt-3 leading-relaxed">
                    {currentStage.footnote}
                  </p>
                </div>

                {/* Editorial Text CTA Row */}
                <div className="mt-10 pt-6 border-t border-[#D4D4D8] flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-[#3F3F46]">
                    Siap mengolah data penelitian Anda secara lokal di browser?
                  </p>
                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    className="inline-flex items-center gap-2 font-display font-semibold text-sm text-[#111214] border-b-2 border-[#0F766E] pb-1 hover:text-[#0F766E] transition-colors cursor-pointer"
                  >
                    Buka Ruang Kerja PsyMetric
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Swiss Editorial Ecosystem Footer (with bottom clearance for Floating Dock) */}
      <footer className="bg-[#F4F4F2] pt-12 pb-28">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#D4D4D8]">
            <div className="md:col-span-6 space-y-3">
              <PsyMetricLogo variant="light" size={28} />
              <p className="text-xs text-[#52525B] max-w-md leading-relaxed">
                Perangkat komputasi psikometri dan statistik 100% client-side untuk riset psikologi, evaluasi validitas skala Likert, dan penyusunan tabel standar APA 7th Edition.
              </p>
            </div>

            <div className="md:col-span-6 md:text-right space-y-2.5">
              <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#71717A]">
                Ekosistem ohternyataohternyata
              </p>
              <div className="flex flex-wrap md:justify-end gap-5 text-xs font-medium text-[#111214]">
                <a
                  href="https://ohternyatapedia.my.id"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#0F766E] transition-colors"
                >
                  ohternyatapedia.my.id
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </a>
                <a
                  href="https://klip-synth.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#0F766E] transition-colors"
                >
                  klip-synth.vercel.app
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </a>
              </div>
            </div>
          </div>

          <div className="pt-5 flex flex-wrap items-center justify-between gap-4 font-mono-num text-[11px] text-[#71717A]">
            <span>© {new Date().getFullYear()} PsyMetric · ohternyataohternyata</span>
            <span>ZERO SERVER UPLOAD · 100% CLIENT-SIDE</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
