import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, RotateCcw } from 'lucide-react';
import { PsyMetricLogo } from '../components/PsyMetricLogo';
import { HeroBrain3D } from '../components/HeroBrain3D';
import { ScrollReveal } from '../components/ScrollReveal';
import { LANDING_SECTIONS } from '../components/DynamicIslandDock';
import type { IslandSectionInfo } from '../components/DynamicIslandDock';
import {
  buildDataset,
  computePsychometrics,
  formatApaStat,
} from '../utils/statistics';
import type { DataRow } from '../utils/statistics';

interface LandingPageProps {
  onOpenWorkspace: () => void;
  onTrySampleData: () => void;
  onScrollStateChange?: (section: IslandSectionInfo, progress: number) => void;
}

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
  onScrollStateChange,
}: LandingPageProps) {
  const [weights, setWeights] = useState<[number, number, number, number]>([86, 80, 74, 18]);
  const [hoveredIndex, setHoveredIndex] = useState<string | null>('01');
  const [activeStage, setActiveStage] = useState<number>(0);
  const [scrollPct, setScrollPct] = useState<number>(0);

  const heroScrollRatioRef = useRef<number>(0);
  const activeSectionRef = useRef<IslandSectionInfo>(LANDING_SECTIONS[0]);

  // Smooth, passive scroll listener feeding both 3D Hero camera & Dynamic Island telemetry
  useEffect(() => {
    let ticking = false;

    const updateScroll = () => {
      ticking = false;
      const scrollY = window.scrollY;
      const docHeight = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.max(0, Math.min(1, scrollY / docHeight));
      setScrollPct(progress);

      const heroEl = document.getElementById('hero');
      const heroH = heroEl ? Math.max(1, heroEl.offsetHeight) : window.innerHeight;
      heroScrollRatioRef.current = Math.max(0, Math.min(1.4, scrollY / heroH));

      // Determine active section based on viewport center
      const probeY = scrollY + window.innerHeight * 0.36;
      let current = LANDING_SECTIONS[0];
      for (const sec of LANDING_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (el && el.offsetTop <= probeY) {
          current = sec;
        }
      }
      activeSectionRef.current = current;
      onScrollStateChange?.(current, progress);
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [onScrollStateChange]);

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
    <div className="min-h-dvh bg-[#F5F5F3] text-[#111214] flex flex-col">
      {/* Ultra-thin Top Scroll Progress Hairline */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none bg-transparent"
      >
        <div
          className="h-full bg-[#14B8A6] origin-left"
          style={{
            transform: `scaleX(${scrollPct})`,
            transition: 'transform 60ms linear',
          }}
        />
      </div>

      {/* SECTION 01: Obsidian 3D Architectural Hero */}
      <section
        id="hero"
        className="relative bg-[#090A0C] text-[#F5F5F3] lab-grid-dark border-b border-white/10 overflow-hidden"
      >
        {/* Minimal Corner Brand & Engine Strip (Leaves center clear for Dynamic Island) */}
        <header className="max-w-7xl mx-auto px-6 pt-20 sm:pt-7 pb-4 flex items-center justify-between gap-4">
          <a href="#/" aria-label="PsyMetric Beranda">
            <PsyMetricLogo variant="dark" size={28} />
          </a>

          <div className="hidden md:inline-flex items-center gap-2 font-mono-num text-[11px] tracking-[0.14em] uppercase text-[#A1A1AA]">
            <span className="w-2 h-2 rounded-full bg-[#14B8A6]" />
            <span>CLIENT-SIDE ENGINE • READY</span>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-6 pt-6 pb-16 lg:pt-12 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Editorial Column */}
            <div className="lg:col-span-6 space-y-6">
              <p className="font-mono-num text-[11px] uppercase tracking-[0.18em] text-[#14B8A6]">
                INSTRUMEN RISET PSIKOLOGI · KOMPUTASI LOKAL 100%
              </p>

              <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.65rem] leading-[1.03] tracking-[-0.035em] text-[#F5F5F3]">
                Komputasi Psikometri &amp; Analisis Statistik Presisi di Browser.
              </h1>

              <p className="text-base sm:text-lg text-[#A1A1AA] leading-relaxed max-w-xl">
                Ruang kerja kuantitatif tanpa server untuk peneliti psikologi dan analis data.
                Hitung distribusi, deteksi outlier IQR, uji validitas &amp; Cronbach&apos;s Alpha,
                korelasi-regresi, hingga tabel publikasi standar APA 7th Edition secara langsung di perangkat Anda.
              </p>

              {/* Single Primary CTA + Subordinate Secondary Action */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full text-sm font-semibold bg-[#14B8A6] text-[#090A0C] hover:bg-[#2DD4BF] transition-colors cursor-pointer min-h-[46px]"
                >
                  Masuk ke Ruang Kerja
                  <ArrowRight className="w-4 h-4" strokeWidth={2} />
                </button>

                <button
                  type="button"
                  onClick={onTrySampleData}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full text-sm font-medium text-[#E4E4E7] border border-white/20 hover:border-[#14B8A6] hover:text-white transition-colors cursor-pointer min-h-[46px]"
                >
                  Muat Data Sampel (N = 60)
                </button>
              </div>

              {/* Quiet Empirical Telemetry Strip */}
              <div className="pt-6 mt-4 border-t border-white/10 grid grid-cols-3 gap-4 max-w-lg">
                <div>
                  <p className="font-mono-num text-xl sm:text-2xl font-semibold text-[#F5F5F3]">
                    0 ms
                  </p>
                  <p className="font-mono-num text-[10px] uppercase tracking-[0.12em] text-[#71717A] mt-0.5">
                    Unggah Server
                  </p>
                </div>
                <div>
                  <p className="font-mono-num text-xl sm:text-2xl font-semibold text-[#14B8A6]">
                    100%
                  </p>
                  <p className="font-mono-num text-[10px] uppercase tracking-[0.12em] text-[#71717A] mt-0.5">
                    Memori Lokal
                  </p>
                </div>
                <div>
                  <p className="font-mono-num text-xl sm:text-2xl font-semibold text-[#F5F5F3]">
                    APA 7th
                  </p>
                  <p className="font-mono-num text-[10px] uppercase tracking-[0.12em] text-[#71717A] mt-0.5">
                    Format Publikasi
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Scroll-Linked 3D WebGL Manifold */}
            <div className="lg:col-span-6">
              <HeroBrain3D scrollRatioRef={heroScrollRatioRef} />
            </div>
          </div>

          {/* Scroll Discovery Cue */}
          <div className="mt-10 pt-6 border-t border-white/10 flex items-center justify-between text-[#71717A]">
            <span className="font-mono-num text-[10px] uppercase tracking-[0.16em]">
              THREE.JS WEBGL · SCROLL-LINKED MANIFOLD
            </span>
            <a
              href="#specimen"
              className="inline-flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#A1A1AA] hover:text-[#14B8A6] transition-colors"
            >
              <span>Gulir ke Spesimen</span>
              <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.75} />
            </a>
          </div>
        </div>
      </section>

      <main className="flex-1">
        {/* SECTION 02: Interactive Live Psychometric Specimen */}
        <section
          id="specimen"
          className="border-b border-[#E2E2DE] bg-[#F5F5F3] lab-grid-light"
        >
          <div className="max-w-7xl mx-auto px-6 py-20 lg:py-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              {/* Left Sticky Editorial Explanation */}
              <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
                <ScrollReveal variant="clip">
                  <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#0F766E]">
                    02 · SPESIMEN PSIKOMETRI LANGSUNG
                  </p>
                  <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#111214] mt-3 leading-[1.08]">
                    Uji Konsistensi Internal Secara Real-Time.
                  </h2>
                </ScrollReveal>

                <ScrollReveal delayMs={80}>
                  <p className="text-base text-[#3F3F46] leading-relaxed">
                    Setiap pergeseran slider di samping menjalankan fungsi{' '}
                    <span className="font-mono-num text-sm text-[#111214]">
                      computePsychometrics()
                    </span>{' '}
                    sungguhan pada 30 vektor responden deterministik — bukan angka simulasi statis.
                  </p>
                  <p className="text-sm text-[#52525B] leading-relaxed mt-3">
                    Amati bagaimana satu butir dengan daya beda rendah menjatuhkan{' '}
                    <span className="font-mono-num text-[#111214]">Cronbach&apos;s α</span>, dan
                    bagaimana indeks{' '}
                    <span className="font-mono-num text-[#111214]">α if item deleted</span>{' '}
                    membantu keputusan retensi aitem.
                  </p>
                </ScrollReveal>

                <ScrollReveal delayMs={140}>
                  <div className="pt-3">
                    <button
                      type="button"
                      onClick={onTrySampleData}
                      className="inline-flex items-center gap-2 font-display font-semibold text-sm text-[#111214] border-b-2 border-[#0F766E] pb-1 hover:text-[#0F766E] transition-colors cursor-pointer"
                    >
                      Buka Spesimen Lengkap (N = 60) di Ruang Kerja
                      <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </ScrollReveal>
              </div>

              {/* Right Interactive Psychometric Instrument Panel */}
              <div className="lg:col-span-7">
                <ScrollReveal delayMs={100}>
                  <div className="bg-white border border-[#D4D4D8] shadow-[0_12px_36px_rgba(17,18,20,0.05)]">
                    {/* Specimen Header */}
                    <div className="px-6 py-4 border-b border-[#E2E2DE] flex items-center justify-between bg-[#FAFAFA]">
                      <div>
                        <p className="font-mono-num text-[10px] uppercase tracking-[0.15em] text-[#52525B]">
                          SIMULASI SKALA LIKERT (1–5) · N = 30
                        </p>
                        <p className="text-sm font-semibold text-[#111214] mt-0.5">
                          Evaluasi Reliabilitas &amp; Korelasi Item-Total Terkoreksi
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={resetSpecimen}
                        title="Atur ulang spesimen"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono-num text-[10px] uppercase tracking-wider text-[#52525B] border border-[#E2E2DE] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
                        Reset
                      </button>
                    </div>

                    {/* Live Computed Readouts */}
                    {specimenResult && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-[#E2E2DE]">
                        <div className="p-5 sm:border-r border-b sm:border-b-0 border-[#E2E2DE]">
                          <p className="font-mono-num text-[10px] uppercase tracking-[0.12em] text-[#52525B]">
                            Cronbach&apos;s Alpha (α)
                          </p>
                          <p
                            className={`font-mono-num text-4xl font-semibold mt-1.5 transition-colors ${
                              specimenResult.cronbachAlpha >= 0.7
                                ? 'text-[#0F766E]'
                                : 'text-[#DC2626]'
                            }`}
                          >
                            {specimenResult.cronbachAlpha.toFixed(3)}
                          </p>
                          <p className="text-xs text-[#52525B] mt-1">
                            Kategori: <strong className="text-[#111214]">{specimenResult.interpretation}</strong>
                          </p>
                        </div>

                        <div className="p-5">
                          <p className="font-mono-num text-[10px] uppercase tracking-[0.12em] text-[#52525B]">
                            Batas r Tabel (df = {specimenResult.df}, p &lt; .05)
                          </p>
                          <p className="font-mono-num text-4xl font-semibold text-[#111214] mt-1.5">
                            {specimenResult.rTable.toFixed(3)}
                          </p>
                          <p className="font-mono-num text-xs text-[#52525B] mt-1">
                            {specimenResult.items.filter((i) => i.isValid).length} dari 4 Aitem Valid
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Interactive Sliders */}
                    <div className="p-6 space-y-5">
                      {specimenResult?.items.map((item, idx) => (
                        <div
                          key={item.item}
                          className="pt-4 border-t border-[#E4E4E7] first:border-t-0 first:pt-0"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                            <div className="flex items-center gap-3">
                              <span className="font-mono-num text-xs font-semibold px-2 py-0.5 bg-[#F5F5F3] border border-[#E2E2DE] text-[#111214]">
                                {item.item}
                              </span>
                              <span className="font-mono-num text-xs text-[#3F3F46]">
                                r = <strong>{formatApaStat(item.correctedItemTotal, 3)}</strong>
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="font-mono-num text-[11px] text-[#71717A]">
                                α del {item.alphaIfDeleted.toFixed(2)}
                              </span>
                              <span
                                className={`font-mono-num text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                                  item.isValid
                                    ? 'text-[#0F766E] border-[#0F766E]/35 bg-[#F0FDFA]'
                                    : 'text-[#DC2626] border-[#DC2626]/35 bg-[#FEF2F2]'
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
                </ScrollReveal>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 03: Indeks Metodologi (01–04) */}
        <section id="methodology" className="border-b border-[#E2E2DE] bg-white">
          <div className="max-w-7xl mx-auto px-6 py-20 lg:py-28">
            <ScrollReveal variant="clip">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10 border-b border-[#111214]">
                <div className="lg:col-span-4">
                  <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#0F766E]">
                    03 · INDEKS METODOLOGI · 01—04
                  </p>
                </div>
                <div className="lg:col-span-8">
                  <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#111214]">
                    Empat Instrumen Pengujian Kuantitatif dalam Satu Mesin Lokal
                  </h2>
                </div>
              </div>
            </ScrollReveal>

            <div className="divide-y divide-[#E2E2DE]">
              {METHODOLOGY_INDEX.map((item, idx) => {
                const isActive = hoveredIndex === item.index;
                return (
                  <ScrollReveal key={item.index} delayMs={idx * 65}>
                    <div
                      onMouseEnter={() => setHoveredIndex(item.index)}
                      onFocus={() => setHoveredIndex(item.index)}
                      tabIndex={0}
                      className={`group grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 py-8 transition-all duration-200 focus:outline-none ${
                        isActive
                          ? 'bg-[#F5F5F3]/90 px-5 -mx-5 border-l-2 border-l-[#0F766E]'
                          : 'hover:bg-[#F5F5F3]/40'
                      }`}
                    >
                      <div className="lg:col-span-1 font-mono-num text-sm font-semibold text-[#0F766E]">
                        {item.index}
                      </div>

                      <div className="lg:col-span-4">
                        <h3 className="font-display font-semibold text-xl tracking-[-0.02em] text-[#111214]">
                          {item.title}
                        </h3>
                        <p className="font-mono-num text-xs text-[#0F766E] bg-[#F0FDFA] border border-[#0F766E]/20 inline-block px-2 py-0.5 mt-2.5">
                          {item.formula}
                        </p>
                      </div>

                      <div className="lg:col-span-7 space-y-2">
                        <p className="text-sm font-medium text-[#111214] leading-relaxed">
                          {item.scope}
                        </p>
                        <p
                          className={`text-sm text-[#52525B] leading-relaxed transition-opacity duration-200 ${
                            isActive ? 'opacity-100' : 'opacity-80'
                          }`}
                        >
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 04: Prosedur Kerja Interaktif (3 Tahap) */}
        <section id="workflow" className="border-b border-[#E2E2DE] bg-[#F5F5F3]">
          <div className="max-w-7xl mx-auto px-6 py-20 lg:py-28">
            <ScrollReveal variant="clip">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-10 border-b border-[#D4D4D8]">
                <div className="lg:col-span-4">
                  <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#0F766E]">
                    04 · PROSEDUR KERJA · 3 TAHAP
                  </p>
                </div>
                <div className="lg:col-span-8">
                  <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#111214]">
                    Alur Analisis dari Data Mentah ke Tabel Publikasi
                  </h2>
                </div>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#D4D4D8] mt-8">
              {/* Left: Numbered Stage Selector */}
              <div className="lg:col-span-5 lg:border-r border-[#E2E2DE] divide-y divide-[#E2E2DE]">
                {USAGE_STAGES.map((stage, idx) => {
                  const selected = idx === activeStage;
                  return (
                    <button
                      key={stage.step}
                      type="button"
                      onClick={() => setActiveStage(idx)}
                      className={`w-full text-left p-6 transition-colors cursor-pointer ${
                        selected
                          ? 'border-l-2 border-l-[#0F766E] bg-[#F5F5F3]/80'
                          : 'hover:bg-[#F5F5F3]/40'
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
              <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 mb-5 border-b border-[#E2E2DE]">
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
                          <tr key={rIdx} className="hover:bg-[#FAFAFA]">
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

                  <p className="text-xs text-[#52525B] italic mt-3.5 leading-relaxed">
                    {currentStage.footnote}
                  </p>
                </div>

                {/* Editorial CTA Strip */}
                <div className="mt-10 pt-6 border-t border-[#E2E2DE] flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-[#3F3F46]">
                    Siap mengolah data penelitian Anda secara lokal di browser?
                  </p>
                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-display font-semibold text-xs bg-[#111214] text-[#F5F5F3] hover:bg-[#0F766E] transition-colors cursor-pointer"
                  >
                    Buka Ruang Kerja PsyMetric
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Swiss Editorial Ecosystem Footer */}
      <footer className="bg-[#090A0C] text-[#A1A1AA] py-14">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
            <div className="md:col-span-6 space-y-3">
              <PsyMetricLogo variant="dark" size={28} />
              <p className="text-xs text-[#A1A1AA] max-w-md leading-relaxed">
                Perangkat komputasi psikometri dan statistik 100% client-side untuk riset psikologi, evaluasi validitas skala Likert, dan penyusunan tabel standar APA 7th Edition.
              </p>
            </div>

            <div className="md:col-span-6 md:text-right space-y-2.5">
              <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#71717A]">
                Ekosistem ohternyataohternyata
              </p>
              <div className="flex flex-wrap md:justify-end gap-5 text-xs font-medium text-[#F5F5F3]">
                <a
                  href="https://ohternyatapedia.my.id"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#14B8A6] transition-colors"
                >
                  ohternyatapedia.my.id
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </a>
                <a
                  href="https://klip-synth.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#14B8A6] transition-colors"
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
