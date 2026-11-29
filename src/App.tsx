import { useCallback, useEffect, useState } from 'react';
import { LandingPage } from './pages/LandingPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { SiteIntro } from './components/SiteIntro';
import {
  DynamicIslandDock,
  LANDING_SECTIONS,
} from './components/DynamicIslandDock';
import type { IslandSectionInfo } from './components/DynamicIslandDock';
import type { Dataset } from './utils/statistics';
import { generatePsychologySampleDataset } from './utils/statistics';

type AppRoute = 'landing' | 'workspace';

function getRouteFromHash(): AppRoute {
  const hash = window.location.hash.toLowerCase();
  if (hash.startsWith('#/workspace')) {
    return 'workspace';
  }
  return 'landing';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => getRouteFromHash());
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [introKey, setIntroKey] = useState<number>(0);

  const [dataset, setDataset] = useState<Dataset | null>(null);

  // Analysis selections synchronized across tabs & APA generator
  const [descColumn, setDescColumn] = useState<string>('');
  const [psychItems, setPsychItems] = useState<string[]>([]);
  const [corrX, setCorrX] = useState<string>('');
  const [corrY, setCorrY] = useState<string>('');

  // Dynamic Island live scroll telemetry
  const [activeSection, setActiveSection] = useState<IslandSectionInfo>(LANDING_SECTIONS[0]);
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(getRouteFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = (target: AppRoute) => {
    const targetHash = target === 'workspace' ? '#/workspace' : '#/';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const initializeSelections = (ds: Dataset) => {
    const nums = ds.numericColumns;
    setDescColumn(nums[0] ?? '');

    const likertCandidates = nums.filter((c) => /^(q|item|aitem|p|x)\d+/i.test(c));
    setPsychItems(
      likertCandidates.length >= 2
        ? likertCandidates
        : nums.slice(0, Math.min(5, nums.length))
    );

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

  const handleTrySampleData = () => {
    const sample = generatePsychologySampleDataset();
    handleDatasetLoaded(sample);
    navigateTo('workspace');
  };

  const handleTogglePsychItem = (col: string) => {
    setPsychItems((prev) =>
      prev.includes(col) ? prev.filter((item) => item !== col) : [...prev, col]
    );
  };

  const handleReplayIntro = () => {
    setIntroKey((k) => k + 1);
    setShowIntro(true);
  };

  const handleScrollStateChange = useCallback(
    (section: IslandSectionInfo, progress: number) => {
      setActiveSection(section);
      setScrollProgress(progress);
    },
    []
  );

  return (
    <>
      {showIntro && (
        <SiteIntro key={introKey} onComplete={() => setShowIntro(false)} />
      )}

      {route === 'workspace' ? (
        <WorkspacePage
          dataset={dataset}
          descColumn={descColumn}
          psychItems={psychItems}
          corrX={corrX}
          corrY={corrY}
          onDatasetLoaded={handleDatasetLoaded}
          onClearDataset={handleClearDataset}
          onSelectDescColumn={setDescColumn}
          onTogglePsychItem={handleTogglePsychItem}
          onSelectPsychItems={setPsychItems}
          onSelectCorrX={setCorrX}
          onSelectCorrY={setCorrY}
          onBackToLanding={() => navigateTo('landing')}
        />
      ) : (
        <LandingPage
          onOpenWorkspace={() => navigateTo('workspace')}
          onTrySampleData={handleTrySampleData}
          onScrollStateChange={handleScrollStateChange}
        />
      )}

      <DynamicIslandDock
        currentRoute={route}
        activeSection={activeSection}
        scrollProgress={scrollProgress}
        datasetSummary={
          dataset
            ? {
                name: dataset.name,
                rows: dataset.rows.length,
                numericCols: dataset.numericColumns.length,
              }
            : null
        }
        onNavigateLanding={() => navigateTo('landing')}
        onNavigateWorkspace={() => navigateTo('workspace')}
        onLoadSampleData={handleTrySampleData}
        onReplayIntro={handleReplayIntro}
      />
    </>
  );
}

export default App;
