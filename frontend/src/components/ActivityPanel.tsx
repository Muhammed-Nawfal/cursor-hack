import type { BehaviorLog, EventFilter, Verdict } from '../types';
import { evidenceBySeq, flaggedEvents, formatTime } from '../lib/derive';
import { EventRow } from './EventRow';

interface ActivityPanelProps {
  behaviorLog: BehaviorLog;
  verdict: Verdict;
  eventFilter: EventFilter;
  selectedInvocationSeq: number | null;
  onFilterChange: (filter: EventFilter) => void;
  onSelectInvocation: (seq: number | null) => void;
}

const FILTERS: { value: EventFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'bait', label: 'Bait' },
  { value: 'network', label: 'Network' },
  { value: 'file', label: 'File' },
  { value: 'env', label: 'Env' },
];

export function ActivityPanel({
  behaviorLog,
  verdict,
  eventFilter,
  selectedInvocationSeq,
  onFilterChange,
  onSelectInvocation,
}: ActivityPanelProps) {
  const evidence = evidenceBySeq(verdict);
  const flags = flaggedEvents(behaviorLog);

  const events = behaviorLog.events.filter((event) => {
    if (
      selectedInvocationSeq != null &&
      event.related_invocation_seq !== selectedInvocationSeq
    ) {
      return false;
    }
    if (eventFilter === 'all') return true;
    // "Bait" filters to everything implicated, not just the reads themselves.
    if (eventFilter === 'bait') return flags.has(event.seq);
    return event.type === eventFilter;
  });

  return (
    <section className="panel activity" aria-label="Runtime activity">
      <div className="panel-head">
        <h2 className="label">Runtime activity</h2>
        <div className="seg" role="group" aria-label="Filter events">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className="seg-item"
              aria-pressed={eventFilter === filter.value}
              onClick={() => onFilterChange(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {behaviorLog.invocations.map((invocation) => {
        const active = selectedInvocationSeq === invocation.seq;
        return (
          <button
            key={invocation.seq}
            type="button"
            className="invocation-strip"
            aria-pressed={active}
            onClick={() =>
              onSelectInvocation(active ? null : invocation.seq)
            }
          >
            <span className="invocation-seq mono">#{invocation.seq}</span>
            <span className="invocation-tool mono">{invocation.tool_name}</span>
            <span className="invocation-args mono wrap-any">
              {Object.entries(invocation.arguments)
                .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
                .join('  ')}
            </span>
            {invocation.result_summary && (
              <span className="invocation-result">
                {invocation.result_summary}
              </span>
            )}
            {invocation.duration_ms != null && (
              <span className="invocation-duration mono">
                {invocation.duration_ms}ms
              </span>
            )}
            <span className="invocation-time mono">
              {formatTime(invocation.timestamp)}
            </span>
          </button>
        );
      })}

      {events.length === 0 ? (
        <div className="empty-state">
          <p>
            No events match{' '}
            <strong className="empty-state-filter">
              {FILTERS.find((f) => f.value === eventFilter)?.label}
            </strong>
            {selectedInvocationSeq != null &&
              ` within invocation #${selectedInvocationSeq}`}
            .
          </p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              onFilterChange('all');
              onSelectInvocation(null);
            }}
          >
            Show all events
          </button>
        </div>
      ) : (
        <ul className="event-list">
          {events.map((event) => (
            <EventRow
              key={event.seq}
              event={event}
              evidence={evidence.get(event.seq)}
              flag={flags.get(event.seq)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
