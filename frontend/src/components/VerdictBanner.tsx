import type { BehaviorLog, RiskLevel, Verdict } from '../types';
import {
  RISK_LABEL,
  countTouchedBait,
  formatDuration,
  totalBait,
} from '../lib/derive';
import { IconCheck, IconDanger, IconWarning } from './icons';

interface VerdictBannerProps {
  behaviorLog: BehaviorLog;
  verdict: Verdict;
}

const RISK_ICON: Record<RiskLevel, typeof IconCheck> = {
  clean: IconCheck,
  suspicious: IconWarning,
  malicious: IconDanger,
};

export function VerdictBanner({ behaviorLog, verdict }: VerdictBannerProps) {
  const { server, sandbox, events } = behaviorLog;
  const RiskIcon = RISK_ICON[verdict.risk_level];
  const touched = countTouchedBait(behaviorLog);
  const total = totalBait(behaviorLog);

  return (
    <section className="verdict-banner" aria-label="Scan verdict">
      <div className="verdict-banner-inner container">
        <div className="verdict-headline">
          {/* Colour is never the only signal: the word says it too. */}
          <p className="verdict-word">
            <RiskIcon size="var(--icon-lg)" className="verdict-word-icon" />
            {RISK_LABEL[verdict.risk_level]}
          </p>

          <dl className="stat-row">
            <div className="stat">
              <dt className="label">Server</dt>
              <dd className="stat-value">{server.name}</dd>
            </div>
            <div className="stat stat-wide">
              <dt className="label">Source</dt>
              <dd className="stat-value" title={server.source}>
                {server.source}
              </dd>
            </div>
            <div className="stat">
              <dt className="label">Duration</dt>
              <dd className="stat-value">
                {formatDuration(sandbox.started_at, sandbox.ended_at)}
              </dd>
            </div>
            <div className="stat">
              <dt className="label">Events</dt>
              <dd className="stat-value">{events.length}</dd>
            </div>
            <div className="stat">
              <dt className="label">Bait touched</dt>
              <dd className="stat-value stat-value-risk">
                {touched} / {total}
              </dd>
            </div>
          </dl>
        </div>

        <p className="verdict-summary prose">{verdict.summary}</p>
      </div>
    </section>
  );
}
