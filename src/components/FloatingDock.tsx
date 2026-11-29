import { Compass, Table2, Database, RotateCcw } from 'lucide-react';

interface FloatingDockProps {
  currentRoute: 'landing' | 'workspace';
  onNavigateLanding: () => void;
  onNavigateWorkspace: () => void;
  onLoadSampleData: () => void;
  onReplayIntro: () => void;
}

/**
 * Precision Floating Bottom Dock navigation bar.
 * Dark Carbon pill (#111214) with sharp 1px #27272A border (zero blurred glassmorphism).
 */
export function FloatingDock({
  currentRoute,
  onNavigateLanding,
  onNavigateWorkspace,
  onLoadSampleData,
  onReplayIntro,
}: FloatingDockProps) {
  return (
    <nav
      aria-label="Navigasi utama PsyMetric"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-24px)]"
    >
      <div className="flex items-center gap-1 p-1.5 bg-[#111214] border border-[#27272A] text-[#E4E4E7]">
        {/* 1. Pengenalan (Landing Page) */}
        <button
          type="button"
          onClick={onNavigateLanding}
          className={`relative inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
            currentRoute === 'landing'
              ? 'bg-[#1C1E22] text-white'
              : 'text-[#A1A1AA] hover:text-white hover:bg-[#18191D]'
          }`}
        >
          <Compass className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
          <span className="whitespace-nowrap">Pengenalan</span>
          {currentRoute === 'landing' && (
            <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#14B8A6]" />
          )}
        </button>

        {/* 2. Ruang Kerja (Work Page) */}
        <button
          type="button"
          onClick={onNavigateWorkspace}
          className={`relative inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
            currentRoute === 'workspace'
              ? 'bg-[#1C1E22] text-white'
              : 'text-[#A1A1AA] hover:text-white hover:bg-[#18191D]'
          }`}
        >
          <Table2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
          <span className="whitespace-nowrap">Ruang Kerja</span>
          {currentRoute === 'workspace' && (
            <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#14B8A6]" />
          )}
        </button>

        <span className="h-5 w-px bg-[#27272A] mx-0.5" aria-hidden="true" />

        {/* 3. Muat Data Sampel */}
        <button
          type="button"
          onClick={onLoadSampleData}
          title="Buka Ruang Kerja dengan 60 data sampel psikologi"
          className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 text-xs font-medium text-[#14B8A6] hover:bg-[#0F766E] hover:text-white transition-colors cursor-pointer"
        >
          <Database className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
          <span className="hidden sm:inline whitespace-nowrap">Data Sampel</span>
        </button>

        {/* 4. Putar Ulang Intro */}
        <button
          type="button"
          onClick={onReplayIntro}
          title="Putar ulang animasi intro 3D"
          aria-label="Putar ulang animasi intro 3D"
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium text-[#A1A1AA] hover:text-white hover:bg-[#18191D] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
          <span className="hidden md:inline whitespace-nowrap">Intro</span>
        </button>
      </div>
    </nav>
  );
}
