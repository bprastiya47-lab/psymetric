import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Database,
  Lock,
  BookOpen,
  Sliders,
  Upload,
  BarChart3,
  CheckSquare,
  TrendingUp,
  FileText,
  ExternalLink,
  Check,
} from 'lucide-react';
import { PsyMetricLogo } from '../components/PsyMetricLogo';
import { HeroBrain3D } from '../components/HeroBrain3D';

interface LandingPageProps {
  onOpenWorkspace: () => void;
  onTrySampleData: () => void;
}

/**
 * Lightweight IntersectionObserver hook for subtle, 60 FPS editorial scroll-reveal.
 */
function useRevealOnScroll<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

const GUIDE_STEPS = [
  {
    number: '01',
    title: 'Siapkan & Masukkan Data',
    subtitle: 'CSV, XLSX, Tempel Excel/Sheets, atau Data Simulasi',
    description:
      'Unggah berkas mentah hasil kuesioner dalam format .csv atau .xlsx, tempelkan tabel langsung dari Microsoft Excel atau Google Sheets, atau muat dataset sampel psikologi (N = 60) untuk eksplorasi instan.',
    highlights: [
      'Deteksi otomatis kolom numerik (NUM) dan identitas responden (TXT)',
      'Mendukung format desimal koma maupun titik',
      'Seluruh baris diproses langsung di memori lokal browser',
    ],
    previewLabel: 'INGESTI DATASET · N = 60',
    previewRows: [
      { id: 'R01', v1: '31.0', v2: '6.4', v3: 'Q1–Q5' },
      { id: 'R02', v1: '26.0', v2: '7.2', v3: 'Q1–Q5' },
      { id: 'R19', v1: '49.0*', v2: '3.6', v3: 'Outlier IQR' },
    ],
  },
  {
    number: '02',
    title: 'Pilih Modul Uji',
    subtitle: 'Deskriptif, Psikometri Likert, atau Korelasi & Regresi',
    description:
      'Beralih antar modul laboratorium secara instan tanpa memuat ulang data. Periksa skewness & outlier IQR, uji daya beda aitem (Corrected Item-Total) beserta Cronbach’s Alpha, atau hitung korelasi Pearson/Spearman dan regresi linear.',
    highlights: [
      'Nilai p-value dua arah & r tabel dihitung via fungsi distribusi-t eksak',
      'Simulasi otomatis Cronbach’s Alpha if Item Deleted',
      'Visualisasi Histogram & Scatter Plot OLS interaktif',
    ],
    previewLabel: 'EVALUASI PSIKOMETRI · α = .842',
    previewRows: [
      { id: 'Q1', v1: 'r = .741', v2: 'p < .001', v3: 'Valid' },
      { id: 'Q2', v1: 'r = .688', v2: 'p < .001', v3: 'Valid' },
      { id: 'Q5', v1: 'r = -.094', v2: 'p = .475', v3: 'Gugur' },
    ],
  },
  {
    number: '03',
    title: 'Salin Laporan & Grafik',
    subtitle: 'Standar Publikasi APA 7th Edition Siap Tempel',
    description:
      'Dapatkan draf narasi hasil penelitian lengkap dengan penulisan M, SD, r(df), p-value tanpa angka nol di depan, serta tabel berstandar APA 7th Edition (tanpa garis vertikal) yang dapat langsung ditempel ke Microsoft Word.',
    highlights: [
      'Tombol Salin Teks untuk narasi hasil riset siap edit',
      'Tombol Salin Tabel Format APA (HTML bersih + tab-separated)',
      'Format siap pakai untuk skripsi, tesis, dan manuskrip jurnal',
    ],
    previewLabel: 'EKSPOR STANDAR APA 7TH EDITION',
    previewRows: [
      { id: 'Tabel 1', v1: 'M = 28.95', v2: 'SD = 5.84', v3: 'Deskriptif' },
      { id: 'Tabel 2', v1: 'α = .84', v2: '4/5 Valid', v3: 'Reliabilitas' },
      { id: 'Regresi', v1: 'r(58) = -.69', v2: 'p < .001', v3: 'R² = .48' },
    ],
  },
];

const MODULES = [
  {
    code: 'MODUL 01',
    title: 'Statistik Deskriptif & Outlier IQR',
    icon: BarChart3,
    summary:
      'Menghitung N, Mean, Median, SD, Min, Max, Skewness (G₁), Kurtosis (G₂), deteksi pencilan pagar Tukey 1.5×IQR, serta Histogram frekuensi interaktif.',
  },
  {
    code: 'MODUL 02',
    title: 'Validitas & Reliabilitas Psikometri',
    icon: CheckSquare,
    summary:
      'Evaluasi skala Likert melalui Corrected Item-Total Correlation (status Valid/Gugur berdasarkan r tabel p < .05), Cronbach’s Alpha, dan Alpha if Item Deleted.',
  },
  {
    code: 'MODUL 03',
    title: 'Korelasi Bivariat & Regresi Linear',
    icon: TrendingUp,
    summary:
      'Komputasi Pearson r, Spearman ρ (tie-adjusted), t-hitung, p-value dua arah presisi, R², persamaan regresi Y = a + bX, dan Scatter Plot dengan garis tren.',
  },
  {
    code: 'MODUL 04',
    title: 'Laporan Akademik APA 7th Edition',
    icon: FileText,
    summary:
      'Otomatis menyusun narasi interpretasi ilmiah dan tabel publikasi tanpa garis vertikal lengkap dengan tombol Salin Teks & Salin Tabel Format APA.',
  },
];

export function LandingPage({
  onOpenWorkspace,
  onTrySampleData,
}: LandingPageProps) {
  const [activeStep, setActiveStep] = useState<number>(0);

  const whyReveal = useRevealOnScroll<HTMLElement>();
  const guideReveal = useRevealOnScroll<HTMLElement>();
  const modulesReveal = useRevealOnScroll<HTMLElement>();

  const currentStep = GUIDE_STEPS[activeStep];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0F172A] flex flex-col">
      {/* Sticky Dark Editorial Navbar */}
      <header className="sticky top-0 z-30 bg-[#0A0B0D] border-b border-[#1E293B]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="#/"
            className="focus:outline-none"
            aria-label="PsyMetric Beranda"
          >
            <PsyMetricLogo variant="dark" size={32} />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#CBD5E1]">
            <a href="#keunggulan" className="hover:text-white transition-colors">
              Keunggulan
            </a>
            <a href="#cara-pakai" className="hover:text-white transition-colors">
              Cara Pakai
            </a>
            <a href="#modul" className="hover:text-white transition-colors">
              Modul Analisis
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onTrySampleData}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#CBD5E1] border border-white/15 hover:border-white/40 hover:text-white transition-colors cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" strokeWidth={1.5} />
              Data Sampel
            </button>
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0F766E] text-white border border-[#14B8A6]/40 hover:bg-[#115E59] transition-colors cursor-pointer"
            >
              Buka Ruang Kerja
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      {/* SECTION 1: Hero Split / Terstruktur (Anti-Tumpuk) */}
      <section className="bg-[#0A0B0D] text-[#F8F9FA] border-b border-[#1E293B]">
        <div className="max-w-7xl mx-auto px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Copy & CTAs */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#14B8A6]/35 bg-[#0F172A]/60 text-[#14B8A6] font-mono-num text-[11px] tracking-[0.08em] uppercase">
                <Lock className="w-3 h-3" strokeWidth={1.5} />
                <span>100% Client-Side • Privasi Data Terjamin</span>
              </div>

              <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.08] tracking-[-0.01em] text-white">
                Analisis Psikometri &amp; Statistik Presisi Langsung di Browser
              </h1>

              <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed max-w-xl">
                Laboratorium komputasi kuantitatif untuk peneliti psikologi, mahasiswa, dan analis data.
                Evaluasi distribusi, deteksi outlier IQR, uji validitas &amp; Cronbach&apos;s Alpha,
                korelasi-regresi, hingga susun tabel publikasi APA 7th Edition tanpa mengunggah data ke server.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#0F766E] text-white border border-[#14B8A6]/40 hover:bg-[#115E59] transition-colors cursor-pointer"
                >
                  Buka Ruang Kerja
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={onTrySampleData}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-[#0A0B0D] text-[#E2E8F0] border border-white/25 hover:border-white hover:text-white transition-colors cursor-pointer"
                >
                  <Database className="w-4 h-4" strokeWidth={1.5} />
                  Coba Data Sampel
                </button>
              </div>

              {/* Concise Technical Spec Strip */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-lg">
                <div>
                  <p className="font-mono-num text-lg font-semibold text-white">4 Modul</p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">Uji Kuantitatif Inti</p>
                </div>
                <div>
                  <p className="font-mono-num text-lg font-semibold text-[#14B8A6]">APA 7th</p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">Tabel &amp; Narasi Siap Salin</p>
                </div>
                <div>
                  <p className="font-mono-num text-lg font-semibold text-white">0 Byte</p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">Data Dikirim ke Server</p>
                </div>
              </div>
            </div>

            {/* Right Column: Strictly Contained 3D Cortical Canvas */}
            <div className="lg:col-span-6">
              <HeroBrain3D />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Mengapa PsyMetric (3 Kartu Editorial) */}
      <section
        id="keunggulan"
        ref={whyReveal.ref}
        className="py-20 bg-[#F8F9FA] border-b border-[#E2E8F0]"
      >
        <div
          className={`max-w-7xl mx-auto px-6 transition-all duration-700 ${
            whyReveal.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
          }`}
        >
          <div className="max-w-2xl mb-12">
            <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#0F766E] mb-2">
              01 · Keunggulan Inti
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl text-[#0F172A] leading-tight">
              Dirancang untuk Ketelitian Metodologis &amp; Keamanan Data Responden
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                icon: Lock,
                title: 'Privasi Mutlak (Zero Server Upload)',
                desc: 'Seluruh kalkulasi statistik berjalan 100% lokal di memori browser Anda. Berkas CSV/XLSX responden tidak pernah meninggalkan perangkat sehingga aman untuk etika penelitian klinis maupun akademik.',
              },
              {
                num: '02',
                icon: BookOpen,
                title: 'Standar Akademik & Jurnal (APA 7th Edition)',
                desc: 'Menghasilkan draf interpretasi ilmiah beserta tabel publikasi tanpa garis vertikal dan format p-value presisi (tanpa angka nol di depan), siap ditempel langsung ke Microsoft Word.',
              },
              {
                num: '03',
                icon: Sliders,
                title: 'Uji Psikometri Sekali Klik',
                desc: 'Hitung Corrected Item-Total Correlation (status Valid/Gugur otomatis terhadap r tabel p < .05), Cronbach’s Alpha (α), dan simulasi Alpha if Item Deleted tanpa merangkai rumus manual.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.num}
                  className="bg-white border border-[#E2E8F0] p-7 flex flex-col justify-between hover:border-[#0F766E]/60 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <span className="inline-flex items-center justify-center w-10 h-10 bg-[#F8F9FA] border border-[#E2E8F0] text-[#0F766E]">
                        <Icon className="w-5 h-5" strokeWidth={1.5} />
                      </span>
                      <span className="font-mono-num text-xs text-[#94A3B8]">{card.num}</span>
                    </div>
                    <h3 className="font-editorial text-xl font-semibold text-[#0F172A] mb-3">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed">{card.desc}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: Cara Pakai dalam 3 Langkah (Interactive Step-by-Step Guide) */}
      <section
        id="cara-pakai"
        ref={guideReveal.ref}
        className="py-20 bg-white border-b border-[#E2E8F0]"
      >
        <div
          className={`max-w-7xl mx-auto px-6 transition-all duration-700 ${
            guideReveal.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
          }`}
        >
          <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#0F766E] mb-2">
                02 · Alur Kerja Penelitian
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl text-[#0F172A] leading-tight">
                Dari Data Mentah ke Laporan APA dalam 3 Langkah Terukur
              </h2>
            </div>

            {/* Step Progress Indicator */}
            <div className="w-full sm:w-64">
              <div className="flex items-center justify-between font-mono-num text-[11px] text-[#475569] mb-1.5">
                <span>PROGRES PANDUAN</span>
                <span className="text-[#0F766E] font-semibold">
                  0{activeStep + 1} / 03
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#E2E8F0] overflow-hidden">
                <div
                  className="h-full bg-[#0F766E] transition-all duration-300"
                  style={{ width: `${((activeStep + 1) / GUIDE_STEPS.length) * 100}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Step Selector Tabs */}
            <div className="lg:col-span-5 space-y-3">
              {GUIDE_STEPS.map((step, idx) => {
                const isActive = idx === activeStep;
                return (
                  <button
                    key={step.number}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`w-full text-left p-5 border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#F8F9FA] border-[#0F766E] border-l-4'
                        : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`font-mono-num text-xs font-semibold ${
                          isActive ? 'text-[#0F766E]' : 'text-[#94A3B8]'
                        }`}
                      >
                        LANGKAH {step.number}
                      </span>
                      {idx < activeStep && (
                        <Check className="w-4 h-4 text-[#0F766E]" strokeWidth={1.75} />
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-[#0F172A]">{step.title}</h3>
                    <p className="text-xs text-[#64748B] mt-1">{step.subtitle}</p>
                  </button>
                );
              })}
            </div>

            {/* Active Step Detail + Schematic Preview */}
            <div className="lg:col-span-7 bg-[#F8F9FA] border border-[#E2E8F0] p-7 sm:p-8">
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E2E8F0]">
                <span className="font-mono-num text-xs font-semibold text-[#0F766E]">
                  LANGKAH {currentStep.number} — {currentStep.title.toUpperCase()}
                </span>
                <Upload className="w-4 h-4 text-[#64748B]" strokeWidth={1.5} />
              </div>

              <p className="text-sm text-[#334155] leading-relaxed mb-6">
                {currentStep.description}
              </p>

              <ul className="space-y-2.5 mb-7">
                {currentStep.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-xs text-[#0F172A]">
                    <span className="mt-0.5 inline-flex items-center justify-center w-4 h-4 bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] shrink-0">
                      <Check className="w-3 h-3" strokeWidth={2} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Crisp Editorial Output Preview Box */}
              <div className="bg-white border border-[#CBD5E1] p-4">
                <p className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#64748B] mb-3">
                  {currentStep.previewLabel}
                </p>
                <div className="divide-y divide-[#E2E8F0] font-mono-num text-xs">
                  {currentStep.previewRows.map((r) => (
                    <div
                      key={r.id}
                      className="py-2 flex items-center justify-between gap-4"
                    >
                      <span className="font-semibold text-[#0F172A]">{r.id}</span>
                      <span className="text-[#475569]">{r.v1}</span>
                      <span className="text-[#475569]">{r.v2}</span>
                      <span
                        className={`px-2 py-0.5 text-[11px] border ${
                          r.v3 === 'Gugur' || r.v3 === 'Outlier IQR'
                            ? 'text-[#DC2626] bg-[#FEF2F2] border-[#FECACA]'
                            : 'text-[#0F766E] bg-[#F0FDFA] border-[#99F6E4]'
                        }`}
                      >
                        {r.v3}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Pratinjau 4 Modul & Bottom CTA */}
      <section
        id="modul"
        ref={modulesReveal.ref}
        className="py-20 bg-[#F8F9FA]"
      >
        <div
          className={`max-w-7xl mx-auto px-6 transition-all duration-700 ${
            modulesReveal.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
          }`}
        >
          <div className="max-w-2xl mb-12">
            <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#0F766E] mb-2">
              03 · Instrumen Laboratorium
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl text-[#0F172A] leading-tight">
              Empat Modul Analisis Terintegrasi dalam Satu Ruang Kerja
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.code}
                  className="bg-white border border-[#E2E8F0] p-6 flex items-start gap-4"
                >
                  <div className="w-10 h-10 bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="font-mono-num text-[10px] tracking-[0.14em] uppercase text-[#64748B]">
                      {mod.code}
                    </p>
                    <h3 className="text-base font-semibold text-[#0F172A] mt-0.5 mb-2">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed">{mod.summary}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Editorial Bottom CTA Banner */}
          <div className="bg-[#0A0B0D] text-white border border-[#1E293B] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl">
              <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#14B8A6] mb-2">
                Siap Memulai Komputasi?
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl text-white leading-tight mb-3">
                Buka Laboratorium Statistik PsyMetric Sekarang
              </h2>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                Gunakan data penelitian Anda sendiri atau jelajahi seluruh modul menggunakan dataset sampel psikologi 60 responden.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#0F766E] text-white border border-[#14B8A6]/40 hover:bg-[#115E59] transition-colors cursor-pointer"
              >
                Masuk ke Ruang Kerja PsyMetric
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={onTrySampleData}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium bg-[#0A0B0D] text-[#E2E8F0] border border-white/25 hover:border-white hover:text-white transition-colors cursor-pointer"
              >
                Coba Data Sampel
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Official Ecosystem Footer (ohternyataohternyata) */}
      <footer className="bg-white border-t border-[#E2E8F0] mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#E2E8F0]">
            <div className="md:col-span-6 space-y-3">
              <PsyMetricLogo variant="light" size={30} />
              <p className="text-xs text-[#475569] max-w-md leading-relaxed">
                Instrumen analisis statistik dan psikometri 100% client-side untuk riset psikologi, evaluasi skala Likert, dan penyusunan laporan standar APA 7th Edition.
              </p>
              <p className="font-mono-num text-[11px] text-[#64748B]">
                Bagian dari ekosistem kreatif &amp; riset{' '}
                <strong className="text-[#0F172A]">ohternyataohternyata</strong>.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#64748B]">
                Navigasi
              </p>
              <ul className="space-y-2 text-xs text-[#334155]">
                <li>
                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    className="hover:text-[#0F766E] transition-colors cursor-pointer"
                  >
                    Ruang Kerja Analisis
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onTrySampleData}
                    className="hover:text-[#0F766E] transition-colors cursor-pointer"
                  >
                    Muat Dataset Sampel (N = 60)
                  </button>
                </li>
                <li>
                  <a href="#cara-pakai" className="hover:text-[#0F766E] transition-colors">
                    Panduan Penggunaan
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#64748B]">
                Ekosistem ohternyataohternyata
              </p>
              <ul className="space-y-2 text-xs text-[#334155]">
                <li>
                  <a
                    href="https://ohternyatapedia.my.id"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[#0F766E] transition-colors"
                  >
                    ohternyatapedia.my.id
                    <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                  </a>
                </li>
                <li>
                  <a
                    href="https://klip-synth.vercel.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[#0F766E] transition-colors"
                  >
                    klip-synth.vercel.app
                    <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono-num text-[#64748B]">
            <span>© {new Date().getFullYear()} PsyMetric · ohternyataohternyata</span>
            <span>Komputasi Lokal 100% Client-Side · Tanpa Pengunggahan Server</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
