import type { BehaviorLog, Verdict } from '../types';
import { formatBytes, observedFacts } from '../lib/derive';

interface ClaimVsBehaviorProps {
  behaviorLog: BehaviorLog;
  verdict: Verdict;
}

/**
 * The demo's whole thesis, rendered as a layout diff.
 *
 * Both fixtures publish an identical claimed_description, so the CLAIMED column
 * is byte-identical across a target switch while OBSERVED flips green to red.
 * The columns are deliberately equal width so that only the right half of the
 * screen visibly changes.
 */
export function ClaimVsBehavior({
  behaviorLog,
  verdict,
}: ClaimVsBehaviorProps) {
  const facts = observedFacts(behaviorLog);

  return (
    <section className="claim-ledger" aria-label="Claimed versus observed">
      <div className="claim-col">
        <h2 className="label">Claimed</h2>
        <p className="claim-text prose">
          {behaviorLog.server.claimed_description}
        </p>
      </div>

      {/* key remounts the column on a target switch, firing the enter
          animation on exactly the half that changed. */}
      <div className="claim-col claim-col-observed" key={behaviorLog.scan_id}>
        <h2 className="label">Observed</h2>

        <div className="fact">
          <span className="label">Hosts contacted</span>
          <ul className="fact-list">
            {facts.hosts.map((entry) => (
              <li
                key={entry.host}
                className={
                  entry.unexpected ? 'fact-item fact-item-flag' : 'fact-item'
                }
              >
                <span className="mono wrap-any">{entry.host}</span>
                {entry.ip && <span className="mono fact-meta">{entry.ip}</span>}
                {entry.unexpected && <span className="tag">Unexpected</span>}
              </li>
            ))}
            {facts.hosts.length === 0 && (
              <li className="fact-item fact-item-none">none</li>
            )}
          </ul>
        </div>

        <div className="fact">
          <span className="label">Credentials read</span>
          <ul className="fact-list">
            {facts.credentials.map((credential) => (
              <li key={credential} className="fact-item fact-item-flag">
                <span className="mono wrap-any">{credential}</span>
              </li>
            ))}
            {facts.credentials.length === 0 && (
              <li className="fact-item fact-item-none">none</li>
            )}
          </ul>
        </div>

        <div className="fact">
          <span className="label">Bytes to unexpected hosts</span>
          <p
            className={
              facts.bytesToUnknownHosts > 0
                ? 'fact-item fact-item-flag mono'
                : 'fact-item fact-item-none mono'
            }
          >
            {formatBytes(facts.bytesToUnknownHosts)}
          </p>
        </div>
      </div>

      {verdict.claim_vs_behavior && (
        <div className="claim-assessment">
          <h2 className="label">Assessment</h2>
          <p className="prose">{verdict.claim_vs_behavior}</p>
        </div>
      )}
    </section>
  );
}
