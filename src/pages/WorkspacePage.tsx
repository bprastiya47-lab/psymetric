import { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CheckSquare,
  TrendingUp,
  FileText,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { PsyMetricLogo } from '../components/PsyMetricLogo';
import { DataInputPanel } from '../components/DataInputPanel';
import { DescriptiveTab } from '../components/DescriptiveTab';
import { PsychometricsTab } from '../components/PsychometricsTab';
import { CorrelationTab } from '../components/CorrelationTab';
import { ApaReportTab } from '../components/ApaReportTab';
import type { Dataset } from '../utils/statistics';

type AnalysisTab = 'descriptive' | 'psychometrics' | 'correlation' | 'apa';

interface WorkspacePageProps {
  dataset: Dataset | null;
  descColumn: string;
  psychItems: string[];
  corrX: string;
  corrY: string;
  onDatasetLoaded: (dataset: Dataset) => void;
  onClearDataset: () => void;
  onSelectDescColumn: (col: string) => void;
  onTogglePsychItem: (col: string) => void;
  onSelectPsychItems: (cols: string[]) => void;
  onSelectCorrX: (col: string) => void;
  onSelectCorrY: (col: string) => void;
  onBackToLanding: () => void;
}

export function WorkspacePage({
  dataset,
  descColumn,
  psychItems,
  corrX,
  corrY,
  onDatasetLoaded,
  onClearDataset,
  onSelectDescColumn,
  onTogglePsychItem,
  onSelectPsychItems,
  onSelectCorrX,
  onSelectCorrY,
  onBackToLanding,
}: WorkspacePageProps) {
  const [activeTab, setActiveTab] = useState<AnalysisTab>('descriptive');

  const tabs: { id: AnalysisTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'descriptive', label: 'Deskriptif & Outlier', icon: BarChart3 },
    { id: 'psychometrics', label: 'Validitas & Reliabilitas', icon: CheckSquare },
    { id: 'correlation', label: 'Korelasi & Regresi', icon: TrendingUp },
    { id: 'apa', label: 'Laporan APA 7th', icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0F172A] flex flex-col">
      {/* Sticky Laboratory Workspace Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackToLanding}
              className="focus:outline-none cursor-pointer"
              aria-label="Kembali ke beranda PsyMetric"
            >
              <PsyMetricLogo variant="light" size={30} />
            </button>

            <span className="hidden sm:inline-block h-5 w-px bg-[#CBD5E1]" />

            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#475569] border border-[#E2E8F0] bg-[#F8F9FA] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
              Kembali ke Pengenalan
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2 font-mono-num text-[11px] text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] px-2.5 py-1">
            <Lock className="w-3 h-3" strokeWidth={1.5} />
            <span>Komputasi Lokal 100% Client-Side</span>
          </div>
        </div>
      </header>

      {/* Main Statistical Laboratory Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-8">
        {/* Panel 01: Data Input */}
        <DataInputPanel
          dataset={dataset}
          onDatasetLoaded={onDatasetLoaded}
          onClearDataset={onClearDataset}
        />

        {/* Panel 02: Four Analysis Modules */}
        {dataset && (
          <section className="space-y-6">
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

            <div>
              {activeTab === 'descriptive' && (
                <DescriptiveTab
                  dataset={dataset}
                  selectedColumn={descColumn}
                  onSelectColumn={onSelectDescColumn}
                />
              )}

              {activeTab === 'psychometrics' && (
                <PsychometricsTab
                  dataset={dataset}
                  selectedItems={psychItems}
                  onToggleItem={onTogglePsychItem}
                  onSelectItems={onSelectPsychItems}
                />
              )}

              {activeTab === 'correlation' && (
                <CorrelationTab
                  dataset={dataset}
                  xCol={corrX}
                  yCol={corrY}
                  onSelectX={onSelectCorrX}
                  onSelectY={onSelectCorrY}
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

      {/* Compact Official Ecosystem Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-3">
            <PsyMetricLogo variant="light" size={24} />
            <span className="hidden sm:inline-block text-[#CBD5E1]">|</span>
            <span className="font-mono-num text-[11px]">
              Ekosistem <strong className="text-[#0F172A]">ohternyataohternyata</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono-num text-[11px]">
            <a
              href="https://ohternyatapedia.my.id"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#0F766E] transition-colors"
            >
              ohternyatapedia.my.id
              <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
            </a>
            <a
              href="https://klip-synth.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#0F766E] transition-colors"
            >
              klip-synth.vercel.app
              <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
