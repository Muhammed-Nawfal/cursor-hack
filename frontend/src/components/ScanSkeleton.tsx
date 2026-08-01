/** Mirrors the real layout so nothing jumps when the scan lands. */
export function ScanSkeleton() {
  return (
    <div className="workflow" aria-busy="true" aria-label="Loading scan">
      <div className="container workflow-main">
        <div className="skeleton skeleton-word" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-ledger" />
        <ul className="skeleton-rows">
          {[0, 1, 2, 3].map((row) => (
            <li key={row} className="skeleton skeleton-row" />
          ))}
        </ul>
      </div>
    </div>
  );
}
