import type { EvidenceItem } from '../types';

interface ExplanationPanelProps {
  highlightedEventSeq: number | null;
  evidence: EvidenceItem[];
}

export function ExplanationPanel({
  highlightedEventSeq,
  evidence,
}: ExplanationPanelProps) {
  const match =
    highlightedEventSeq != null
      ? evidence.find((e) => e.event_seq === highlightedEventSeq)
      : null;

  return (
    <div
      className={`explanation-panel${match ? ' explanation-panel-visible' : ''}`}
      aria-live="polite"
      aria-hidden={!match}
    >
      {match ? (
        <>
          <div className="explanation-header">
            <h2>LLM Explanation</h2>
            <span className="explanation-seq mono">Event #{match.event_seq}</span>
          </div>
          <p className="explanation-text">{match.explanation}</p>
        </>
      ) : (
        <p className="explanation-placeholder">
          Select an evidence item or timeline event to see the LLM explanation.
        </p>
      )}
    </div>
  );
}
