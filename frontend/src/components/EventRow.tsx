import type { EvidenceItem, ScanEvent } from '../types';
import type { EventFlag } from '../lib/derive';
import { eventPrimary, eventSecondary, formatTime } from '../lib/derive';
import { IconFile, IconKey, IconNetwork } from './icons';

interface EventRowProps {
  event: ScanEvent;
  evidence?: EvidenceItem;
  flag?: EventFlag;
}

const TYPE_ICON = {
  network: IconNetwork,
  file: IconFile,
  env: IconKey,
} as const;

export function EventRow({ event, evidence, flag }: EventRowProps) {
  const TypeIcon = TYPE_ICON[event.type];
  const secondary = eventSecondary(event);

  return (
    <li
      className="event-row"
      data-bait={flag ? 'true' : undefined}
      id={`event-${event.seq}`}
    >
      <span className="event-seq mono">#{event.seq}</span>

      <span className="event-kind">
        <TypeIcon size="var(--icon-sm)" />
        {/* Two channels and no more: the rail colour, and this word. */}
        {flag ? `${event.type} · ${flag}` : event.type}
      </span>

      <span className="event-detail">
        <span className="event-primary mono wrap-any">
          {eventPrimary(event)}
        </span>
        {secondary && (
          <span className="event-secondary mono">{secondary}</span>
        )}

        {evidence && (
          <span className="event-why">
            <span className="label">Why</span>
            <span className="event-why-text">{evidence.explanation}</span>
          </span>
        )}
      </span>

      <time className="event-time mono" dateTime={event.timestamp}>
        {formatTime(event.timestamp)}
      </time>
    </li>
  );
}
