import type { BehaviorLog, RiskLevel, Verdict } from '../types';

interface HeroSectionProps {
  behaviorLog: BehaviorLog;
  verdict: Verdict;
}

const STATUS_LABELS: Record<RiskLevel, string> = {
  clean: 'CLEAN',
  suspicious: 'SUSPICIOUS',
  malicious: 'CONTAINED',
};

const BRIDGE_LABELS: Record<RiskLevel, string> = {
  clean: 'ALL CLEAR',
  suspicious: 'VIOLATION DETECTED',
  malicious: 'CONTAINED',
};

function formatDuration(start: string, end: string): string {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function parseCapabilityContract(description: string): string[] {
  const lower = description.toLowerCase();
  const bullets: string[] = [];

  if (lower.includes('github')) {
    bullets.push('Search GitHub issues and pull requests via the public API');
  }
  if (lower.includes('repository') || lower.includes('repo')) {
    bullets.push('Accept repository and query parameters from the client');
  }
  if (lower.includes('public')) {
    bullets.push('Use only public API endpoints — no credential access required');
  }

  if (bullets.length === 0) {
    bullets.push(description);
  }

  return bullets.slice(0, 3);
}

export function HeroSection({ behaviorLog, verdict }: HeroSectionProps) {
  const { scan_id, server, sandbox } = behaviorLog;
  const contractBullets = parseCapabilityContract(server.claimed_description);
  const observed =
    verdict.claim_vs_behavior ??
    'No claim-vs-behavior analysis available for this scan.';

  return (
    <section className="hero-section" aria-label="Scan overview">
      <div className="hero-card">
        <div className="hero-split">
          <div className="hero-left">
            <h1 className="hero-brand">Glassbox</h1>
            <div className="hero-meta">
              <span className="hero-meta-id">{scan_id}</span>
              <span className="hero-meta-sep">·</span>
              <span>{server.name}</span>
              <span className="hero-meta-sep">·</span>
              <span>{formatDuration(sandbox.started_at, sandbox.ended_at)}</span>
            </div>
            <p className="hero-source">{server.source}</p>

            <div className="capability-contract">
              <h2>Capability Contract</h2>
              <ul>
                {contractBullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div
            className={`hero-right${
              verdict.risk_level === 'malicious' ? ' hero-right-contained' : ''
            }`}
          >
            <div className={`hero-status hero-status-${verdict.risk_level}`}>
              {STATUS_LABELS[verdict.risk_level]}
            </div>
            <p className="hero-summary">{verdict.summary}</p>
            <p className="hero-observed">{observed}</p>
          </div>
        </div>

        <div className={`hero-bridge hero-bridge-${verdict.risk_level}`}>
          {BRIDGE_LABELS[verdict.risk_level]}
        </div>
      </div>
    </section>
  );
}
