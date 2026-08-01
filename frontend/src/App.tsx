import { useCallback, useEffect, useState } from 'react';
import { isLiveScanAvailable, loadDemoScan, runLiveScan } from './api';
import { LandingPage } from './components/LandingPage';
import { RainBackground } from './components/RainBackground';
import { ScanSkeleton } from './components/ScanSkeleton';
import { WorkflowView } from './components/WorkflowView';
import type { DemoTarget, EventFilter, ScanResult } from './types';

type AppView = 'landing' | 'workflow';

function App() {
  const [view, setView] = useState<AppView>('landing');
  const [target, setTarget] = useState<DemoTarget>('clean');
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedInvocationSeq, setSelectedInvocationSeq] = useState<
    number | null
  >(null);
  const [eventFilter, setEventFilter] = useState<EventFilter>('all');

  function resetViewState() {
    setSelectedInvocationSeq(null);
    setEventFilter('all');
  }

  const loadScan = useCallback(async (demoTarget: DemoTarget) => {
    setLoading(true);
    setError(null);
    setSelectedInvocationSeq(null);
    setEventFilter('all');
    try {
      setScan(await loadDemoScan(demoTarget));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load demo scan');
      setScan(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (view !== 'workflow') return;
    loadScan(target);
  }, [view, target, loadScan]);

  async function handleRunScan() {
    if (!isLiveScanAvailable()) return;
    setLoading(true);
    setError(null);
    resetViewState();
    try {
      setScan(await runLiveScan(target));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Live scan failed');
    } finally {
      setLoading(false);
    }
  }

  function handleUpload(result: ScanResult) {
    setError(null);
    resetViewState();
    setScan(result);
  }

  let content: React.ReactNode;

  if (view === 'landing') {
    content = <LandingPage onEnterWorkflow={() => setView('workflow')} />;
  } else if (loading && !scan) {
    content = <ScanSkeleton />;
  } else if (!scan) {
    content = (
      <div className="state-screen container">
        <p className="alert" role="alert">
          {error ?? 'No scan data available.'}
        </p>
        <div className="state-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => loadScan(target)}
          >
            Retry
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setView('landing')}
          >
            Back to landing
          </button>
        </div>
      </div>
    );
  } else {
    content = (
      <WorkflowView
        scan={scan}
        target={target}
        loading={loading}
        error={error}
        selectedInvocationSeq={selectedInvocationSeq}
        eventFilter={eventFilter}
        onTargetChange={setTarget}
        onRunScan={handleRunScan}
        onUpload={handleUpload}
        onError={setError}
        onSelectInvocation={setSelectedInvocationSeq}
        onFilterChange={setEventFilter}
        onBackToLanding={() => setView('landing')}
      />
    );
  }

  // Mounted once around every branch so the canvas survives view switches.
  return <RainBackground>{content}</RainBackground>;
}

export default App;
