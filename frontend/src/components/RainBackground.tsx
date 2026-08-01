import { useEffect, useRef } from 'react';
import { asciiBackground } from 'asciify-engine';

interface RainBackgroundProps {
  children: React.ReactNode;
}

/**
 * ASCII rain as a layout wrapper. The engine paints into this container and the
 * app renders as its children. Workflow panels sit on the opaque
 * --surface-raised, so the rain only shows through in the gutters between them.
 * The landing page has no panels, so it gets the full effect.
 */
export function RainBackground({ children }: RainBackgroundProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    let handle: { destroy: () => void } | undefined;

    // Under reduced motion the engine never starts, so there is no canvas and
    // no requestAnimationFrame loop at all, rather than an animation we pause.
    const sync = () => {
      handle?.destroy();
      handle = undefined;
      if (query.matches || !ref.current) return;
      handle = asciiBackground(ref.current, {
        type: 'rain',
        opacity: 0.15,
        colorScheme: 'auto',
      });
    };

    sync();
    query.addEventListener('change', sync);
    return () => {
      query.removeEventListener('change', sync);
      handle?.destroy();
    };
  }, []);

  return (
    <div ref={ref} className="rain-root">
      {/* Own stacking context, so the engine's absolutely positioned canvas
          cannot paint over static content. */}
      <div className="rain-content">{children}</div>
    </div>
  );
}
