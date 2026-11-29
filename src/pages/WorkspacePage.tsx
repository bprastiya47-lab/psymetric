import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  TrendingUp,
  FileText,
  ArrowUpRight,
  ArrowLeft,
} from 'lucide-react';
import { PsyMetricLogo } from '../components/PsyMetricLogo';
import { DataInputPanel } from '../components/DataInputPanel';
import { DescriptiveTab } from '../components/DescriptiveTab';
import { PsychometricsTab } from '../components/PsychometricsTab';
import { CorrelationTab } from '../components/CorrelationTab';
import { ApaReportTab } from '../components/ApaReportTab';
import {
  computeCorrelationRegression,
  computeDescriptiveStats,
  computePsychometrics,
  formatApaStat,
} from '../utils/statistics';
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

  // Keyboard shortcuts Alt+1..4 for instant module switching
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || !dataset) return;
      if (e.key === '1') setActiveTab('descriptive');
      if (e.key === '2') setActiveTab('psychometrics');
      if (e.key === '3') setActiveTab('correlation');
      if (e.key === '4') setActiveTab('apa');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dataset]);

  // Live lightweight summary telemetry badges for the 4 analysis tabs
  const liveBadges = useMemo(() => {
    if (!dataset) return null;
    const desc = descColumn ? computeDescriptiveStats(dataset, descColumn) : null;
    const psych = psychItems.length >= 2 ? computePsychometrics(dataset, psychItems) : null;
    const corr =
      corrX && corrY && corrX !== corrY
        ? computeCorrelationRegression(dataset, corrX, corrY)
        : null;
    return {
      outliers: desc ? desc.outliers.length : null,
      alpha: psych ? psych.cronbachAlpha : null,
      pearsonR: corr ? corr.pearsonR : null,
    };
  }, [dataset, descColumn, psychItems, corrX, corrY]);

  const tabs: {
    id: AnalysisTab;
    num: string;
    label: string;
    icon: typeof BarChart3;
    badge?: string;
    badgeTone?: 'teal' | 'alert' | 'neutral';
  }[] = [
    {
      id: 'descriptive',
      num: '01',
      label: 'Deskriptif & Outlier',
      icon: BarChart3,
      badge:
        liveBadges?.outliers !== null && liveBadges?.outliers !== undefined
          ? liveBadges.outliers > 0
            ? `${liveBadges.outliers} outlier`
            : '0 outlier'
          : undefined,
      badgeTone: liveBadges?.outliers && liveBadges.outliers > 0 ? 'alert' : 'teal',
    },
    {
      id: 'psychometrics',
      num: '02',
      label: 'Validitas & Reliabilitas',
      icon: CheckSquare,
      badge:
        liveBadges?.alpha !== null && liveBadges?.alpha !== undefined
          ? `α ${formatApaStat(liveBadges.alpha, 2)}`
          : undefined,
      badgeTone:
        liveBadges?.alpha !== null && liveBadges?.alpha !== undefined && liveBadges.alpha >= 0.7
          ? 'teal'
          : 'alert',
    },
    {
      id: 'correlation',
      num: '03',
      label: 'Korelasi & Regresi',
      icon: TrendingUp,
      badge:
        liveBadges?.pearsonR !== null && liveBadges?.pearsonR !== undefined
          ? `r ${formatApaStat(liveBadges.pearsonR, 2)}`
          : undefined,
      badgeTone: 'neutral',
    },
    {
      id: 'apa',
      num: '04',
      label: 'Laporan APA 7th',
      icon: FileText,
      badge: 'Siap Salin',
      badgeTone: 'teal',
    },
  ];

  return (
    <div className="min-h-dvh bg-[#F5F5F3] text-[#111214] flex flex-col">
      {/* Precision Architectural Header (Center clear for Dynamic Island) */}
      <header className="bg-white border-b border-[#E2E2DE]">
        <div className="max-w-7xl mx-auto px-6 pt-20 sm:pt-4 pb-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-3 focus:outline-none cursor-pointer group"
            aria-label="Kembali ke beranda 3D PsyMetric"
          >
            <PsyMetricLogo variant="light" size={28} />
          </button>

          <div className="flex items-center gap-3">
            <div className="hidden md:inline-flex items-center gap-2 font-mono-num text-[11px] tracking-[0.14em] uppercase text-[#52525B]">
              <span className="w-2 h-2 rounded-full bg-[#0F766E]" />
              <span>CLIENT-SIDE ENGINE • READY</span>
            </div>
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#52525B] border border-[#E2E2DE] hover:border-[#111214] hover:text-[#111214] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
              Beranda
            </button>
          </div>
        </div>
      </header>

      {/* Main Statistical Laboratory Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-8">
        {/* Panel 01: Data Input & Inspector */}
        <DataInputPanel
          dataset={dataset}
          onDatasetLoaded={onDatasetLoaded}
          onClearDataset={onClearDataset}
        />

        {/* Panel 02: Four Precision Analysis Modules */}
        {dataset && (
          <section className="space-y-6" aria-label="Modul Analisis Statistik">
            {/* Sticky Segmented Laboratory Module Bar */}
            <div className="sticky top-[68px] sm:top-[72px] z-20 bg-[#F5F5F3]/95 backdrop-blur-md py-2 -mx-2 px-2">
              <div
                className="flex items-center gap-1.5 overflow-x-auto p-1.5 bg-white border border-[#E2E2DE] shadow-[0_4px_16px_rgba(17,18,20,0.04)]"
                role="tablist"
                aria-label="Pilih modul analisis"
              >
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
                      className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer min-h-[42px] ${
                        isActive
                          ? 'bg-[#111214] text-[#F5F5F3]'
                          : 'text-[#52525B] hover:text-[#111214] hover:bg-[#F5F5F3]'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#14B8A6]' : 'text-[#71717A]'
                        }`}
                        strokeWidth={1.75}
                      />
                      <span>{tab.label}</span>
                      {tab.badge && (
                        <span
                          className={`ml-1 font-mono-num text-[10px] px-1.5 py-0.5 rounded-full ${
                            isActive
                              ? 'bg-white/15 text-[#5EEAD4]'
                              : tab.badgeTone === 'alert'
                                ? 'bg-[#FEF2F2] text-[#DC2626]'
                                : tab.badgeTone === 'teal'
                                  ? 'bg-[#F0FDFA] text-[#0F766E]'
                                  : 'bg-[#F5F5F3] text-[#52525B]'
                          }`}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Module Viewport */}
            <div role="tabpanel">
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

      {/* Compact Swiss Editorial Footer */}
      <footer className="border-t border-[#E2E2DE] bg-white mt-12 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#52525B]">
          <div className="flex items-center gap-3">
            <PsyMetricLogo variant="light" size={24} />
            <span className="hidden sm:inline-block text-[#D4D4D8]">|</span>
            <span className="font-mono-num text-[11px]">
              Ekosistem <strong className="text-[#111214]">ohternyataohternyata</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-mono-num text-[11px]">
            <a
              href="https://ohternyatapedia.my.id"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#0F766E] transition-colors"
            >
              ohternyatapedia.my.id
              <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
            </a>
            <a
              href="https://klip-synth.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#0F766E] transition-colors"
            >
              klip-synth.vercel.app
              <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
