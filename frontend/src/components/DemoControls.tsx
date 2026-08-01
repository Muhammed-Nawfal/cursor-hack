import { useRef, type ChangeEvent } from 'react';
import type { DemoTarget } from '../types';
import { isLiveScanAvailable } from '../api';

interface DemoControlsProps {
  target: DemoTarget;
  loading: boolean;
  error: string | null;
  onTargetChange: (target: DemoTarget) => void;
  onLoadDemo: () => void;
  onRunScan: () => void;
  onUpload: (behaviorLog: string, verdict: string) => void;
}

export function DemoControls({
  target,
  loading,
  error,
  onTargetChange,
  onLoadDemo,
  onRunScan,
  onUpload,
}: DemoControlsProps) {
  const behaviorInputRef = useRef<HTMLInputElement>(null);
  const verdictInputRef = useRef<HTMLInputElement>(null);
  const liveAvailable = isLiveScanAvailable();

  function handleUploadClick() {
    behaviorInputRef.current?.click();
  }

  function handleBehaviorSelected(e: ChangeEvent<HTMLInputElement>) {
    const behaviorFile = e.target.files?.[0];
    if (!behaviorFile) return;
    verdictInputRef.current?.click();
    (verdictInputRef.current as HTMLInputElement & { _behaviorFile?: File })._behaviorFile =
      behaviorFile;
    e.target.value = '';
  }

  async function handleVerdictSelected(e: ChangeEvent<HTMLInputElement>) {
    const verdictFile = e.target.files?.[0];
    const behaviorFile = (
      verdictInputRef.current as HTMLInputElement & { _behaviorFile?: File }
    )._behaviorFile;
    if (!verdictFile || !behaviorFile) return;

    const [behaviorLog, verdict] = await Promise.all([
      behaviorFile.text(),
      verdictFile.text(),
    ]);
    onUpload(behaviorLog, verdict);
    e.target.value = '';
  }

  return (
    <footer className="demo-controls" aria-label="Demo controls">
      <div className="demo-controls-row">
        <label className="demo-select-label">
          Demo target
          <select
            value={target}
            onChange={(e) => onTargetChange(e.target.value as DemoTarget)}
            disabled={loading}
          >
            <option value="clean">Clean server</option>
            <option value="malicious">Malicious lookalike</option>
          </select>
        </label>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onLoadDemo}
          disabled={loading}
        >
          {loading ? 'Loading…' : 'Load demo'}
        </button>

        {liveAvailable && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onRunScan}
            disabled={loading}
          >
            {loading ? 'Scanning…' : 'Run live scan'}
          </button>
        )}

        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleUploadClick}
          disabled={loading}
        >
          Upload JSON
        </button>

        <input
          ref={behaviorInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={handleBehaviorSelected}
        />
        <input
          ref={verdictInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={handleVerdictSelected}
        />
      </div>

      {error && (
        <p className="demo-error" role="alert">
          {error}
        </p>
      )}

      {!liveAvailable && (
        <p className="demo-hint">
          Live scan: set <code>VITE_API_URL</code> to enable POST /scan integration.
        </p>
      )}
    </footer>
  );
}
