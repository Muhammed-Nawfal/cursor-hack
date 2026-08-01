import type { DemoTarget, ScanResult } from '../types';
import { isLiveScanAvailable } from '../api';
import { UploadButton } from './UploadButton';

interface TopBarProps {
  target: DemoTarget;
  scanId?: string;
  loading: boolean;
  onTargetChange: (target: DemoTarget) => void;
  onRunScan: () => void;
  onUpload: (scan: ScanResult) => void;
  onError: (message: string) => void;
  onBackToLanding: () => void;
}

const TARGETS: { value: DemoTarget; label: string }[] = [
  { value: 'clean', label: 'Clean server' },
  { value: 'malicious', label: 'Malicious lookalike' },
];

export function TopBar({
  target,
  scanId,
  loading,
  onTargetChange,
  onRunScan,
  onUpload,
  onError,
  onBackToLanding,
}: TopBarProps) {
  const liveAvailable = isLiveScanAvailable();

  return (
    <header className="topbar">
      <div className="topbar-inner container">
        <button type="button" className="wordmark" onClick={onBackToLanding}>
          glassbox
        </button>

        {/* The segmented control IS the load action, because App's effect reloads on
            every target change, so a separate "Load demo" button was a second
            trigger for the same thing. */}
        <div className="seg" role="group" aria-label="Demo target">
          {TARGETS.map((option) => (
            <button
              key={option.value}
              type="button"
              className="seg-item"
              aria-pressed={target === option.value}
              disabled={loading}
              onClick={() => onTargetChange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="topbar-actions">
          <UploadButton onUpload={onUpload} onError={onError} />
          {liveAvailable && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={loading}
              onClick={onRunScan}
            >
              {loading ? 'Scanning…' : 'Run scan'}
            </button>
          )}
          {scanId && <span className="topbar-scan-id mono">{scanId}</span>}
        </div>
      </div>
    </header>
  );
}
