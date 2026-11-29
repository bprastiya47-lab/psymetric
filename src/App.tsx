import { useRef, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  TrendingUp,
  FileText,
  Lock,
} from 'lucide-react';
import { HeroBrain3D } from './components/HeroBrain3D';
import { DataInputPanel } from './components/DataInputPanel';
import { DescriptiveTab } from './components/DescriptiveTab';
import { PsychometricsTab } from './components/PsychometricsTab';
import { CorrelationTab } from './components/CorrelationTab';
import { ApaReportTab } from './components/ApaReportTab';
import type { Dataset } from './utils/statistics';
import { generatePsychologySampleDataset } from './utils/statistics';

type AnalysisTab = 'descriptive' | 'psychometrics' | 'correlation' | 'apa';

export function App() {
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [activeTab, setActiveTab] = useState<AnalysisTab>('descriptive');

  // Analysis selections synchronized across tabs & APA generator
  const [descColumn, setDescColumn] = useState<string>('');
  const [psychItems, setPsychItems] = useState<string[]>([]);
  const [corrX, setCorrX] = useState<string>('');
  const [corrY, setCorrY] = useState<string>('');

  const initializeSelections = (ds: Dataset) => {
    const nums = ds.numericColumns;
    setDescColumn(nums[0] ?? '');

    // Automatically detect Likert-style item columns (e.g., Q1..Q5)
    const likertCandidates = nums.filter((c) => /^(q|item|aitem|p|x)\d+/i.test(c));
    setPsychItems(likertCandidates.length >= 2 ? likertCandidates : nums.slice(0, Math.min(5, nums.length)));

    setCorrX(nums[0] ?? '');
    setCorrY(nums[1] ?? nums[0] ?? '');
  };

  const handleDatasetLoaded = (ds: Dataset) => {
    setDataset(ds);
    initializeSelections(ds);
  };

  const handleClearDataset = () => {
    setDataset(null);
    setDescColumn('');
    setPsychItems([]);
    setCorrX('');
    setCorrY('');
  };

  const scrollToWorkspace = () => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleHeroLoadSample = () => {
    const sample = generatePsychologySampleDataset();
    handleDatasetLoaded(sample);
    scrollToWorkspace();
  };

  const handleTogglePsychItem = (col: string) => {
    setPsychItems((prev) =>
      prev.includes(col) ? prev.filter((item) => item !== col) : [...prev, col]
    );
  };

  const tabs: { id: AnalysisTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'descriptive', label: 'Deskriptif & Outlier', icon: BarChart3 },
    { id: 'psychometrics', label: 'Validitas & Reliabilitas', icon: CheckSquare },
    { id: 'correlation', label: 'Korelasi & Regresi', icon: TrendingUp },
    { id: 'apa', label: 'Laporan APA 7th', icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0F172A] flex flex-col">
      {/* 3D Interactive Carbon Ink Hero */}
      <HeroBrain3D
        onOpenWorkspace={scrollToWorkspace}
        onLoadSample={handleHeroLoadSample}
      />

      {/* Statistical Workspace (Lab Paper) */}
      <div ref={workspaceRef} id="workspace" className="flex-1">
        {/* Sticky Editorial Workspace Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="font-serif-display text-2xl tracking-tight text-[#0F172A]">
                PsyMetric
              </span>
              <span className="hidden sm:inline-block h-4 w-px bg-[#CBD5E1]" />
              <span className="hidden sm:inline-block font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#64748B]">
                Ruang Kerja Statistik &amp; Psikometri
              </span>
            </div>

            <div className="flex items-center gap-2 font-mono-num text-[11px] text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] px-2.5 py-1">
              <Lock className="w-3 h-3" strokeWidth={1.5} />
              <span>Komputasi Lokal 100% Client-Side</span>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
          {/* Panel 01: Data Input */}
          <DataInputPanel
            dataset={dataset}
            onDatasetLoaded={handleDatasetLoaded}
            onClearDataset={handleClearDataset}
          />

          {/* Panel 02: Analysis Modules */}
          {dataset && (
            <section className="space-y-6">
              {/* Swiss Editorial Tab Bar */}
              <div className="border-b border-[#CBD5E1] flex flex-wrap gap-1" role="tablist">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#0F766E] text-[#0F766E] bg-white'
                          : 'border-transparent text-[#475569] hover:text-[#0F172A] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <Icon className="w-4 h-4" strokeWidth={1.5} />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Active Module View */}
              <div>
                {activeTab === 'descriptive' && (
                  <DescriptiveTab
                    dataset={dataset}
                    selectedColumn={descColumn}
                    onSelectColumn={setDescColumn}
                  />
                )}

                {activeTab === 'psychometrics' && (
                  <PsychometricsTab
                    dataset={dataset}
                    selectedItems={psychItems}
                    onToggleItem={handleTogglePsychItem}
                    onSelectItems={setPsychItems}
                  />
                )}

                {activeTab === 'correlation' && (
                  <CorrelationTab
                    dataset={dataset}
                    xCol={corrX}
                    yCol={corrY}
                    onSelectX={setCorrX}
                    onSelectY={setCorrY}
                  />
                )}

                {activeTab === 'apa' && (
                  <ApaReportTab
                    dataset={dataset}
                    descColumn={descColumn}
                    psychItems={psychItems}
                    corrX={corrX}
                    corrY={corrY}
                  />
                )}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Editorial Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
          <p>
            <strong className="text-[#0F172A] font-semibold">PsyMetric</strong> — Instrumen Analisis Statistik &amp; Psikometri untuk Riset Psikologi.
          </p>
          <p className="font-mono-num text-[11px]">
            Seluruh kalkulasi dijalankan di memori browser · Tanpa penyimpanan server eksternal
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
