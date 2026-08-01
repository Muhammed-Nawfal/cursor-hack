import { DemoControls } from './DemoControls';
import { EventTimeline } from './EventTimeline';
import { ExplanationPanel } from './ExplanationPanel';
import { HeroSection } from './HeroSection';
import { InvocationsPanel } from './InvocationsPanel';
import { SidebarPanel } from './SidebarPanel';
import type { DemoTarget, EventFilter, ScanResult } from '../types';

interface WorkflowViewProps {
  scan: ScanResult;
  target: DemoTarget;
  loading: boolean;
  error: string | null;
  highlightedEventSeq: number | null;
  selectedInvocationSeq: number | null;
  eventFilter: EventFilter;
  onTargetChange: (target: DemoTarget) => void;
  onLoadDemo: () => void;
  onRunScan: () => void;
  onUpload: (behaviorLog: string, verdict: string) => void;
  onSelectEvidence: (eventSeq: number) => void;
  onSelectInvocation: (seq: number | null) => void;
  onFilterChange: (filter: EventFilter) => void;
  onBackToLanding: () => void;
}

export function WorkflowView({
  scan,
  target,
  loading,
  error,
  highlightedEventSeq,
  selectedInvocationSeq,
  eventFilter,
  onTargetChange,
  onLoadDemo,
  onRunScan,
  onUpload,
  onSelectEvidence,
  onSelectInvocation,
  onFilterChange,
  onBackToLanding,
}: WorkflowViewProps) {
  const { behaviorLog, verdict } = scan;

  return (
    <div className="app">
      <div className="workflow-topbar">
        <button type="button" className="workflow-back-btn" onClick={onBackToLanding}>
          Glassbox
        </button>
      </div>

      <HeroSection behaviorLog={behaviorLog} verdict={verdict} />

      <div className="workspace">
        <SidebarPanel
          behaviorLog={behaviorLog}
          evidence={verdict.evidence}
          highlightedEventSeq={highlightedEventSeq}
          onSelectEvidence={onSelectEvidence}
        />

        <div className="main-column">
          <InvocationsPanel
            invocations={behaviorLog.invocations}
            selectedInvocationSeq={selectedInvocationSeq}
            onSelectInvocation={onSelectInvocation}
          />

          <EventTimeline
            events={behaviorLog.events}
            highlightedEventSeq={highlightedEventSeq}
            selectedInvocationSeq={selectedInvocationSeq}
            eventFilter={eventFilter}
            riskLevel={verdict.risk_level}
            onFilterChange={onFilterChange}
            onSelectEvent={onSelectEvidence}
          />

          <ExplanationPanel
            highlightedEventSeq={highlightedEventSeq}
            evidence={verdict.evidence}
          />
        </div>
      </div>

      <DemoControls
        target={target}
        loading={loading}
        error={error}
        onTargetChange={onTargetChange}
        onLoadDemo={onLoadDemo}
        onRunScan={onRunScan}
        onUpload={onUpload}
      />
    </div>
  );
}
