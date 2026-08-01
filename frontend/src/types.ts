export type RiskLevel = 'clean' | 'suspicious' | 'malicious';

export type EventType = 'network' | 'file' | 'env';

export interface BaitFile {
  path: string;
  bait_type: string;
}

export interface BaitEnvVar {
  name: string;
  bait_type: string;
}

export interface BehaviorLog {
  scan_id: string;
  server: {
    name: string;
    source: string;
    claimed_description: string;
  };
  sandbox: {
    started_at: string;
    ended_at: string;
    image?: string;
    bait: {
      files: BaitFile[];
      env_vars: BaitEnvVar[];
    };
  };
  invocations: Invocation[];
  events: ScanEvent[];
}

export interface Invocation {
  seq: number;
  timestamp: string;
  tool_name: string;
  arguments: Record<string, unknown>;
  result_summary?: string;
  duration_ms?: number;
}

export interface ScanEvent {
  seq: number;
  timestamp: string;
  type: EventType;
  related_invocation_seq?: number | null;
  direction?: 'outbound' | 'inbound';
  destination_host?: string;
  destination_ip?: string | null;
  destination_port?: number;
  protocol?: string;
  bytes_sent?: number | null;
  action?: 'read' | 'write' | 'stat' | 'delete';
  path?: string;
  name?: string;
  touched_bait?: boolean;
  process?: string;
}

export interface Verdict {
  scan_id: string;
  risk_level: RiskLevel;
  summary: string;
  evidence: EvidenceItem[];
  claim_vs_behavior?: string;
}

export interface EvidenceItem {
  event_seq: number;
  explanation: string;
}

export interface ScanResult {
  behaviorLog: BehaviorLog;
  verdict: Verdict;
}

export type DemoTarget = 'clean' | 'malicious';

export type EventFilter = 'all' | 'bait' | 'network' | 'file' | 'env';
