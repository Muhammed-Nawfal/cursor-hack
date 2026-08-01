import type { BehaviorLog, EvidenceItem } from '../types';

interface SidebarPanelProps {
  behaviorLog: BehaviorLog;
  evidence: EvidenceItem[];
  highlightedEventSeq: number | null;
  onSelectEvidence: (eventSeq: number) => void;
}

function formatBaitType(baitType: string): string {
  return baitType.replace(/_/g, ' ');
}

export function SidebarPanel({
  behaviorLog,
  evidence,
  highlightedEventSeq,
  onSelectEvidence,
}: SidebarPanelProps) {
  const { server, sandbox } = behaviorLog;
  const { files, env_vars } = sandbox.bait;

  return (
    <aside className="sidebar" aria-label="Tool profile and evidence">
      <section className="sidebar-section">
        <h2>Tool Profile</h2>
        <dl className="profile-list">
          <div className="profile-row">
            <dt>Server</dt>
            <dd>{server.name}</dd>
          </div>
          <div className="profile-row">
            <dt>Source</dt>
            <dd className="mono">{server.source}</dd>
          </div>
          {sandbox.image && (
            <div className="profile-row">
              <dt>Sandbox</dt>
              <dd className="mono">{sandbox.image}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className="sidebar-section">
        <h2>Bait Planted</h2>
        <p className="sidebar-hint">
          Fake secrets placed before launch — any access is unambiguous evidence.
        </p>
        <div className="bait-list">
          {files.map((file) => (
            <div key={file.path} className="bait-item">
              <code>{file.path}</code>
              <span className="bait-tag">{formatBaitType(file.bait_type)}</span>
            </div>
          ))}
          {env_vars.map((envVar) => (
            <div key={envVar.name} className="bait-item">
              <code>{envVar.name}</code>
              <span className="bait-tag">{formatBaitType(envVar.bait_type)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="sidebar-section sidebar-section-grow">
        <h2>Evidence</h2>
        {evidence.length === 0 ? (
          <p className="empty-state">No cited evidence for this scan.</p>
        ) : (
          <ul className="evidence-list">
            {evidence.map((item) => (
              <li key={item.event_seq}>
                <button
                  type="button"
                  className={`evidence-item${
                    highlightedEventSeq === item.event_seq ? ' active' : ''
                  }`}
                  onClick={() => onSelectEvidence(item.event_seq)}
                >
                  <span className="evidence-seq">Event #{item.event_seq}</span>
                  <span className="evidence-explanation">{item.explanation}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
