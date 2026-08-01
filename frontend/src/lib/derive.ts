import type {
  BehaviorLog,
  EvidenceItem,
  RiskLevel,
  ScanEvent,
  Verdict,
} from '../types';

export const RISK_LABEL: Record<RiskLevel, string> = {
  clean: 'Clean',
  suspicious: 'Suspicious',
  malicious: 'Malicious',
};

export function formatDuration(start: string, end: string): string {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (!Number.isFinite(ms)) return 'n/a';
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes == null) return 'n/a';
  if (bytes < 1024) return `${bytes.toLocaleString()} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatTime(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'n/a';
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatBaitType(baitType: string): string {
  return baitType.replace(/_/g, ' ');
}

/** The row's headline: what the sandbox saw, in one line. */
export function eventPrimary(event: ScanEvent): string {
  switch (event.type) {
    case 'network': {
      const arrow = event.direction === 'inbound' ? '←' : '→';
      const port = event.destination_port ? `:${event.destination_port}` : '';
      return `${arrow} ${event.destination_host ?? 'unknown host'}${port}`;
    }
    case 'file':
      return `${event.action ?? 'access'} ${event.path ?? ''}`.trim();
    case 'env':
      return `${event.action ?? 'access'} $${event.name ?? ''}`.trim();
  }
}

/** Supporting forensic detail: the fields the old UI discarded. */
export function eventSecondary(event: ScanEvent): string {
  const parts: string[] = [];
  if (event.type === 'network') {
    if (event.destination_ip) parts.push(event.destination_ip);
    if (event.protocol) parts.push(event.protocol);
    if (event.bytes_sent != null) parts.push(formatBytes(event.bytes_sent));
  }
  if (event.process) parts.push(event.process);
  if (event.related_invocation_seq != null) {
    parts.push(`invocation #${event.related_invocation_seq}`);
  }
  return parts.join(' · ');
}

export interface ObservedFacts {
  hosts: { host: string; ip?: string | null; unexpected: boolean }[];
  credentials: string[];
  bytesToUnknownHosts: number;
}

/**
 * The OBSERVED column. Derived purely from events, never from the claim, so
 * the two halves of the ledger stay genuinely independent.
 *
 * "Unexpected" means the host was contacted only by events that also touched
 * bait, or the log recorded a bait read before the connection. We use the
 * simpler, defensible signal: a host is unexpected if any bait was read during
 * the same invocation that opened the connection.
 */
export function observedFacts(log: BehaviorLog): ObservedFacts {
  const baitInvocations = new Set<number>();
  for (const event of log.events) {
    if (event.touched_bait && event.related_invocation_seq != null) {
      baitInvocations.add(event.related_invocation_seq);
    }
  }

  const hosts = new Map<string, { ip?: string | null; unexpected: boolean }>();
  const credentials: string[] = [];
  let bytesToUnknownHosts = 0;

  for (const event of log.events) {
    if (event.type === 'network' && event.destination_host) {
      // A connection is suspect if bait was read during the same invocation
      // AND this connection came after that read.
      const unexpected =
        event.related_invocation_seq != null &&
        baitInvocations.has(event.related_invocation_seq) &&
        log.events.some(
          (other) =>
            other.touched_bait === true &&
            other.related_invocation_seq === event.related_invocation_seq &&
            other.seq < event.seq,
        );

      const existing = hosts.get(event.destination_host);
      hosts.set(event.destination_host, {
        ip: event.destination_ip ?? existing?.ip,
        unexpected: existing?.unexpected || unexpected,
      });

      if (unexpected) bytesToUnknownHosts += event.bytes_sent ?? 0;
    }

    if (event.touched_bait) {
      const label =
        event.type === 'env' ? `$${event.name ?? ''}` : (event.path ?? '');
      if (label && !credentials.includes(label)) credentials.push(label);
    }
  }

  return {
    hosts: [...hosts].map(([host, meta]) => ({ host, ...meta })),
    credentials,
    bytesToUnknownHosts,
  };
}

export type EventFlag = 'bait' | 'exfil';

/**
 * Which events are evidence of compromise.
 *
 * touched_bait alone is not enough: the exfiltration event *sends* the stolen
 * secrets, it never reads them, so the schema marks it false. Flagging the
 * outbound connection to an unexpected host too is what makes the narrative
 * arc (read key, read token, send it out) read as one red block.
 */
export function flaggedEvents(log: BehaviorLog): Map<number, EventFlag> {
  const unexpectedHosts = new Set(
    observedFacts(log)
      .hosts.filter((entry) => entry.unexpected)
      .map((entry) => entry.host),
  );

  const flags = new Map<number, EventFlag>();
  for (const event of log.events) {
    if (event.touched_bait) {
      flags.set(event.seq, 'bait');
    } else if (
      event.type === 'network' &&
      event.destination_host &&
      unexpectedHosts.has(event.destination_host)
    ) {
      flags.set(event.seq, 'exfil');
    }
  }
  return flags;
}

/** Which planted bait actually got read, keyed by path or env var name. */
export function baitTouchMap(log: BehaviorLog): Set<string> {
  const touched = new Set<string>();
  for (const event of log.events) {
    if (!event.touched_bait) continue;
    if (event.path) touched.add(event.path);
    if (event.name) touched.add(event.name);
  }
  return touched;
}

/** Evidence indexed by the event it cites, so a row can render its own WHY. */
export function evidenceBySeq(verdict: Verdict): Map<number, EvidenceItem> {
  return new Map(verdict.evidence.map((item) => [item.event_seq, item]));
}

export function countTouchedBait(log: BehaviorLog): number {
  return baitTouchMap(log).size;
}

export function totalBait(log: BehaviorLog): number {
  return log.sandbox.bait.files.length + log.sandbox.bait.env_vars.length;
}
