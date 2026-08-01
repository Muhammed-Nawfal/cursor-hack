import type { DemoTarget, EventFilter, ScanResult } from '../types';
import { TopBar } from './TopBar';
import { VerdictBanner } from './VerdictBanner';
import { ClaimVsBehavior } from './ClaimVsBehavior';
import { BaitStrip } from './BaitStrip';
import { ActivityPanel } from './ActivityPanel';

interface WorkflowViewProps {
  scan: ScanResult;
  target: DemoTarget;
  loading: boolean;
  error: string | null;
  selectedInvocationSeq: number | null;
  eventFilter: EventFilter;
  onTargetChange: (target: DemoTarget) => void;
  onRunScan: () => void;
  onUpload: (scan: ScanResult) => void;
  onError: (message: string) => void;
  onSelectInvocation: (seq: number | null) => void;
  onFilterChange: (filter: EventFilter) => void;
  onBackToLanding: () => void;
}

export function WorkflowView({
  scan,
  target,
  loading,
  error,
  selectedInvocationSeq,
  eventFilter,
  onTargetChange,
  onRunScan,
  onUpload,
  onError,
  onSelectInvocation,
  onFilterChange,
  onBackToLanding,
}: WorkflowViewProps) {
  const { behaviorLog, verdict } = scan;

  return (
    // One attribute drives every risk-tinted colour beneath it.
    <div className="workflow" data-risk={verdict.risk_level}>
      <TopBar
        target={target}
        scanId={behaviorLog.scan_id}
        loading={loading}
        onTargetChange={onTargetChange}
        onRunScan={onRunScan}
        onUpload={onUpload}
        onError={onError}
        onBackToLanding={onBackToLanding}
      />

      {error && (
        <div className="container workflow-alert">
          <p className="alert" role="alert">
            {error}
          </p>
        </div>
      )}

      <VerdictBanner behaviorLog={behaviorLog} verdict={verdict} />

      <main className="container workflow-main">
        <ClaimVsBehavior behaviorLog={behaviorLog} verdict={verdict} />
        <BaitStrip behaviorLog={behaviorLog} />
        <ActivityPanel
          behaviorLog={behaviorLog}
          verdict={verdict}
          eventFilter={eventFilter}
          selectedInvocationSeq={selectedInvocationSeq}
          onFilterChange={onFilterChange}
          onSelectInvocation={onSelectInvocation}
        />
      </main>
    </div>
  );
}
