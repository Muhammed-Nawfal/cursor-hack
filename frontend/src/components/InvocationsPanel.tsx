import type { Invocation } from '../types';

interface InvocationsPanelProps {
  invocations: Invocation[];
  selectedInvocationSeq: number | null;
  onSelectInvocation: (seq: number | null) => void;
}

export function InvocationsPanel({
  invocations,
  selectedInvocationSeq,
  onSelectInvocation,
}: InvocationsPanelProps) {
  if (invocations.length === 0) {
    return null;
  }

  return (
    <section className="invocations-panel" aria-label="Tool invocations">
      <h2>Invocations</h2>
      <div className="invocation-chips">
        {invocations.map((inv) => (
          <button
            key={inv.seq}
            type="button"
            className={`invocation-chip${
              selectedInvocationSeq === inv.seq ? ' active' : ''
            }`}
            onClick={() =>
              onSelectInvocation(selectedInvocationSeq === inv.seq ? null : inv.seq)
            }
          >
            <span className="invocation-chip-seq mono">[{inv.seq}]</span>
            <span className="invocation-chip-tool">{inv.tool_name}</span>
            <code className="invocation-chip-args">
              {JSON.stringify(inv.arguments)}
            </code>
            {inv.result_summary && (
              <span className="invocation-chip-result">{inv.result_summary}</span>
            )}
            {inv.duration_ms != null && (
              <span className="invocation-chip-duration mono">
                {inv.duration_ms}ms
              </span>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
