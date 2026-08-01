import { useCallback, useEffect, useState } from 'react';
import {
  isLiveScanAvailable,
  loadDemoScan,
  parseUploadedScan,
  runLiveScan,
} from './api';
import { LandingPage } from './components/LandingPage';
import { WorkflowView } from './components/WorkflowView';
import type { DemoTarget, EventFilter, ScanResult } from './types';
import './App.css';

type AppView = 'landing' | 'workflow';

function App() {
  const [view, setView] = useState<AppView>('landing');
  const [target, setTarget] = useState<DemoTarget>('clean');
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlightedEventSeq, setHighlightedEventSeq] = useState<number | null>(
    null,
  );
  const [selectedInvocationSeq, setSelectedInvocationSeq] = useState<
    number | null
  >(null);
  const [eventFilter, setEventFilter] = useState<EventFilter>('all');

  const loadScan = useCallback(async (demoTarget: DemoTarget) => {
    setLoading(true);
    setError(null);
    setHighlightedEventSeq(null);
    setSelectedInvocationSeq(null);
    setEventFilter('all');
    try {
      const result = await loadDemoScan(demoTarget);
      setScan(result);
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

  function handleEnterWorkflow() {
    setView('workflow');
  }

  function handleBackToLanding() {
    setView('landing');
  }

  async function handleRunScan() {
    if (!isLiveScanAvailable()) return;
    setLoading(true);
    setError(null);
    setHighlightedEventSeq(null);
    setSelectedInvocationSeq(null);
    setEventFilter('all');
    try {
      const result = await runLiveScan(target);
      setScan(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Live scan failed');
    } finally {
      setLoading(false);
    }
  }

  function handleUpload(behaviorLogText: string, verdictText: string) {
    setError(null);
    setHighlightedEventSeq(null);
    setSelectedInvocationSeq(null);
    setEventFilter('all');
    try {
      setScan(parseUploadedScan(behaviorLogText, verdictText));
    } catch {
      setError('Invalid JSON files. Expected behavior-log.json and verdict.json.');
    }
  }

  function handleTargetChange(newTarget: DemoTarget) {
    setTarget(newTarget);
  }

  if (view === 'landing') {
    return <LandingPage onEnterWorkflow={handleEnterWorkflow} />;
  }

  if (loading && !scan) {
    return (
      <div className="app loading-screen">
        <p>Loading scan…</p>
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="app error-screen">
        <p>{error ?? 'No scan data available.'}</p>
        <button type="button" onClick={() => loadScan(target)}>
          Retry
        </button>
        <button type="button" onClick={handleBackToLanding}>
          Back to landing
        </button>
      </div>
    );
  }

  return (
    <WorkflowView
      scan={scan}
      target={target}
      loading={loading}
      error={error}
      highlightedEventSeq={highlightedEventSeq}
      selectedInvocationSeq={selectedInvocationSeq}
      eventFilter={eventFilter}
      onTargetChange={handleTargetChange}
      onLoadDemo={() => loadScan(target)}
      onRunScan={handleRunScan}
      onUpload={handleUpload}
      onSelectEvidence={setHighlightedEventSeq}
      onSelectInvocation={setSelectedInvocationSeq}
      onFilterChange={setEventFilter}
      onBackToLanding={handleBackToLanding}
    />
  );
}

export default App;
