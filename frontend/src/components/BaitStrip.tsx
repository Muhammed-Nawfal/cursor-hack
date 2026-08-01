import type { BehaviorLog } from '../types';
import { baitTouchMap, formatBaitType } from '../lib/derive';

interface BaitStripProps {
  behaviorLog: BehaviorLog;
}

/** Planted bait as a live scoreboard rather than a static list. */
export function BaitStrip({ behaviorLog }: BaitStripProps) {
  const touched = baitTouchMap(behaviorLog);
  const { files, env_vars } = behaviorLog.sandbox.bait;

  const items = [
    ...files.map((file) => ({
      key: file.path,
      label: file.path,
      type: file.bait_type,
    })),
    ...env_vars.map((envVar) => ({
      key: envVar.name,
      label: `$${envVar.name}`,
      type: envVar.bait_type,
    })),
  ];

  return (
    <section className="bait-strip" aria-label="Planted bait">
      <h2 className="label">Bait planted</h2>
      <ul className="bait-list">
        {items.map((item) => {
          const wasRead = touched.has(item.key);
          return (
            <li
              key={item.key}
              className="bait-item"
              data-bait={wasRead ? 'true' : undefined}
            >
              <span className="mono bait-name wrap-any">{item.label}</span>
              <span className="bait-type">{formatBaitType(item.type)}</span>
              {/* Text, not just colour. This is the non-chromatic channel. */}
              {wasRead && <span className="tag bait-read">Read</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
