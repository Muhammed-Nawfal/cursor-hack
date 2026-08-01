import { useEffect, useRef } from 'react';
import { PiWarningCircleFill } from 'react-icons/pi';
import type { EventFilter, RiskLevel, ScanEvent } from '../types';

interface EventTimelineProps {
  events: ScanEvent[];
  highlightedEventSeq: number | null;
  selectedInvocationSeq: number | null;
  eventFilter: EventFilter;
  riskLevel: RiskLevel;
  onFilterChange: (filter: EventFilter) => void;
  onSelectEvent: (eventSeq: number) => void;
}

function formatEventDetail(event: ScanEvent): string {
  switch (event.type) {
    case 'network':
      return `${event.direction ?? 'outbound'} → ${event.destination_host}:${event.destination_port ?? ''} (${event.protocol ?? 'tcp'})${event.bytes_sent != null ? ` · ${event.bytes_sent} bytes` : ''}`;
    case 'file':
      return `${event.action ?? 'access'} ${event.path ?? ''}`;
    case 'env':
      return `${event.action ?? 'access'} ${event.name ?? ''}`;
    default:
      return '';
  }
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    fractionalSecondDigits: 3,
  });
}

const FILTERS: { value: EventFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'bait', label: 'Bait only' },
  { value: 'network', label: 'Network' },
  { value: 'file', label: 'File' },
  { value: 'env', label: 'Env' },
];

export function EventTimeline({
  events,
  highlightedEventSeq,
  selectedInvocationSeq,
  eventFilter,
  riskLevel,
  onFilterChange,
  onSelectEvent,
}: EventTimelineProps) {
  const rowRefs = useRef<Map<number, HTMLLIElement>>(new Map());

  const filteredEvents = events.filter((event) => {
    if (eventFilter === 'bait') return event.touched_bait === true;
    if (eventFilter === 'all') return true;
    return event.type === eventFilter;
  });

  useEffect(() => {
    if (highlightedEventSeq == null) return;
    const row = rowRefs.current.get(highlightedEventSeq);
    row?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [highlightedEventSeq]);

  return (
    <section className="event-timeline" aria-label="Event timeline">
      <div className="timeline-header">
        <h2>Event Timeline</h2>
        <div className="filter-bar" role="group" aria-label="Filter events">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={`filter-btn${eventFilter === value ? ' active' : ''}`}
              onClick={() => onFilterChange(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <p className="empty-state">No events match this filter.</p>
      ) : (
        <ul className="timeline-list">
          {filteredEvents.map((event, index) => {
            const isHighlighted = highlightedEventSeq === event.seq;
            const isViolation = event.touched_bait === true;
            const isInvocationMatch =
              selectedInvocationSeq != null &&
              event.related_invocation_seq === selectedInvocationSeq;
            const isFirstViolation =
              isViolation &&
              riskLevel === 'malicious' &&
              filteredEvents.findIndex((e) => e.touched_bait) === index;

            return (
              <li
                key={event.seq}
                ref={(el) => {
                  if (el) rowRefs.current.set(event.seq, el);
                  else rowRefs.current.delete(event.seq);
                }}
                className={[
                  'timeline-row',
                  'timeline-row-appear',
                  isViolation ? 'timeline-row-violation' : 'timeline-row-compliant',
                  isHighlighted ? 'timeline-row-highlighted' : '',
                  isInvocationMatch ? 'timeline-row-invocation-match' : '',
                  isFirstViolation ? 'timeline-row-lock' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                id={`event-${event.seq}`}
              >
                <button
                  type="button"
                  className="timeline-row-btn"
                  onClick={() => onSelectEvent(event.seq)}
                >
                  <span
                    className={`timeline-dot${isViolation ? ' timeline-dot-violation' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="timeline-content">
                    <span className="timeline-type">{event.type}</span>
                    <span className="timeline-detail mono">
                      {formatEventDetail(event)}
                    </span>
                    {event.related_invocation_seq != null && (
                      <span className="timeline-invocation mono">
                        during invocation #{event.related_invocation_seq}
                      </span>
                    )}
                  </span>
                  <span className="timeline-meta">
                    {isViolation && (
                      <span className="timeline-bait-flag">
                        <PiWarningCircleFill size={14} aria-hidden="true" />
                        Bait
                      </span>
                    )}
                    <span className="timeline-time mono">{formatTime(event.timestamp)}</span>
                    <span className="timeline-seq mono">#{event.seq}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
