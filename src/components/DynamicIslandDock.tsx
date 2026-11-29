import { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Table2,
  Database,
  RotateCcw,
  ChevronDown,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { PsyMetricLogo } from './PsyMetricLogo';

export interface IslandSectionInfo {
  id: string;
  code: string;
  label: string;
}

export const LANDING_SECTIONS: IslandSectionInfo[] = [
  { id: 'hero', code: '01', label: 'Korteks 3D' },
  { id: 'specimen', code: '02', label: 'Spesimen' },
  { id: 'methodology', code: '03', label: 'Metodologi' },
  { id: 'workflow', code: '04', label: 'Prosedur' },
];

interface DynamicIslandDockProps {
  currentRoute: 'landing' | 'workspace';
  activeSection?: IslandSectionInfo;
  scrollProgress?: number; // 0 to 1
  datasetSummary?: { name: string; rows: number; numericCols: number } | null;
  onNavigateLanding: () => void;
  onNavigateWorkspace: () => void;
  onLoadSampleData: () => void;
  onReplayIntro: () => void;
}

/**
 * Tactile iPhone Dynamic Island navigation & live telemetry capsule.
 * Compact pill reacts to scroll section & progress; expands smoothly on click/hover
 * into section jump controls and instant workspace actions.
 */
export function DynamicIslandDock({
  currentRoute,
  activeSection = LANDING_SECTIONS[0],
  scrollProgress = 0,
  datasetSummary = null,
  onNavigateLanding,
  onNavigateWorkspace,
  onLoadSampleData,
  onReplayIntro,
}: DynamicIslandDockProps) {
  const [expanded, setExpanded] = useState(false);
  const islandRef = useRef<HTMLDivElement | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && expanded) {
        setExpanded(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (expanded && islandRef.current && !islandRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [expanded]);

  const handleMouseEnter = () => {
    if (window.matchMedia('(hover: hover)').matches) {
      if (closeTimeoutRef.current) {
        window.clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
      setExpanded(true);
    }
  };

  const handleMouseLeave = () => {
    if (window.matchMedia('(hover: hover)').matches) {
      closeTimeoutRef.current = window.setTimeout(() => {
        setExpanded(false);
      }, 220);
    }
  };

  const jumpToSection = (sectionId: string) => {
    if (currentRoute !== 'landing') {
      onNavigateLanding();
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
    setExpanded(false);
  };

  const pct = Math.max(0, Math.min(100, Math.round(scrollProgress * 100)));
  const ringRadius = 7.5;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - pct / 100);

  return (
    <nav
      aria-label="Dynamic Island Navigasi PsyMetric"
      className="fixed top-3 sm:top-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-20px)]"
      style={{ top: 'max(12px, env(safe-area-inset-top))' }}
    >
      <div
        ref={islandRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`dynamic-island-shell bg-[#090A0C]/95 backdrop-blur-xl text-[#F5F5F3] border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_18px_48px_rgba(0,0,0,0.38)] overflow-hidden ${
          expanded
            ? 'w-[min(92vw,540px)] rounded-[28px] p-3.5 sm:p-4'
            : 'w-[min(90vw,310px)] sm:w-[336px] rounded-full px-3.5 py-2'
        }`}
      >
        {/* Compact Dynamic Island Header Bar */}
        <div className="flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Tutup menu Dynamic Island' : 'Buka menu Dynamic Island'}
            className="flex-1 flex items-center justify-between gap-3 text-left cursor-pointer focus:outline-none min-h-[28px]"
          >
            {/* Left: Mini brand + live pulse */}
            <span className="inline-flex items-center gap-2 shrink-0">
              <PsyMetricLogo variant="dark" size={20} showWordmark={false} />
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#14B8A6] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#14B8A6]" />
              </span>
            </span>

            {/* Center: Live Telemetry Pill */}
            <span className="flex-1 min-w-0 flex items-center justify-center gap-2 font-mono-num text-[11px] tracking-[0.12em] uppercase truncate">
              {currentRoute === 'landing' ? (
                <>
                  <span className="text-[#14B8A6] font-semibold">{activeSection.code}</span>
                  <span className="text-white/30">·</span>
                  <span className="text-[#F5F5F3] truncate">{activeSection.label}</span>
                </>
              ) : datasetSummary ? (
                <>
                  <span className="text-[#14B8A6] font-semibold">N={datasetSummary.rows}</span>
                  <span className="text-white/30">·</span>
                  <span className="text-[#F5F5F3] truncate">{datasetSummary.name}</span>
                </>
              ) : (
                <>
                  <span className="text-[#14B8A6] font-semibold">LAB</span>
                  <span className="text-white/30">·</span>
                  <span className="text-[#F5F5F3] truncate">Ruang Kerja</span>
                </>
              )}
            </span>

            {/* Right: Scroll Progress Ring (Landing) or Chevron */}
            <span className="inline-flex items-center gap-1.5 shrink-0">
              {currentRoute === 'landing' && (
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  className="-rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="10"
                    cy="10"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="2"
                  />
                  <circle
                    cx="10"
                    cy="10"
                    r={ringRadius}
                    fill="none"
                    stroke="#14B8A6"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    style={{ transition: 'stroke-dashoffset 120ms linear' }}
                  />
                </svg>
              )}
              {expanded ? (
                <X className="w-3.5 h-3.5 text-[#A1A1AA]" strokeWidth={1.75} />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-[#A1A1AA]" strokeWidth={1.75} />
              )}
            </span>
          </button>
        </div>

        {/* Expanded Dynamic Island Content */}
        {expanded && (
          <div className="mt-3.5 pt-3.5 border-t border-white/10 space-y-3">
            {/* Route Switcher Row */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  onNavigateLanding();
                  setExpanded(false);
                }}
                className={`inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  currentRoute === 'landing'
                    ? 'bg-[#F5F5F3] text-[#090A0C] font-semibold'
                    : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" strokeWidth={1.75} />
                Pengenalan 3D
              </button>

              <button
                type="button"
                onClick={() => {
                  onNavigateWorkspace();
                  setExpanded(false);
                }}
                className={`inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  currentRoute === 'workspace'
                    ? 'bg-[#14B8A6] text-[#090A0C] font-semibold'
                    : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                Ruang Kerja
              </button>
            </div>

            {/* Landing Section Jump Pills */}
            {currentRoute === 'landing' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {LANDING_SECTIONS.map((sec) => {
                  const isCurrent = activeSection.id === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => jumpToSection(sec.id)}
                      className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-mono-num transition-colors cursor-pointer border ${
                        isCurrent
                          ? 'bg-[#14B8A6]/15 border-[#14B8A6]/50 text-[#5EEAD4]'
                          : 'bg-white/[0.03] border-white/[0.06] text-[#A1A1AA] hover:text-white hover:border-white/20'
                      }`}
                    >
                      <span className="opacity-60">{sec.code}</span>
                      <span>{sec.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Quick Laboratory Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onLoadSampleData();
                    setExpanded(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-medium bg-[#0F766E]/25 text-[#5EEAD4] border border-[#14B8A6]/35 hover:bg-[#0F766E] hover:text-white transition-colors cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Muat Sampel (N=60)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onReplayIntro();
                    setExpanded(false);
                  }}
                  title="Putar ulang intro 3D"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-medium text-[#A1A1AA] border border-white/10 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Intro 3D
                </button>
              </div>

              {currentRoute === 'landing' && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateWorkspace();
                    setExpanded(false);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-semibold bg-[#F5F5F3] text-[#090A0C] hover:bg-[#14B8A6] transition-colors cursor-pointer"
                >
                  Mulai Analisis
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
