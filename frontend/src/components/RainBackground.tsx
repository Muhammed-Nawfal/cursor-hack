import { useEffect, useRef } from 'react';
import { asciiBackground } from 'asciify-engine';

interface RainBackgroundProps {
  children: React.ReactNode;
}

/**
 * ASCII rain layout wrapper for the landing page only. The engine paints into
 * this container; landing content renders as its children. Unmounting destroys
 * the canvas and stops the animation loop.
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

      const root = getComputedStyle(document.documentElement);
      const accentColor =
        root.getPropertyValue('--clean-fg').trim() || '#4ade80';
      const trailColor = root.getPropertyValue('--accent').trim() || '#7c86f0';
      const opacity = parseFloat(root.getPropertyValue('--rain-opacity')) || 0.38;
      const density = parseFloat(root.getPropertyValue('--rain-density')) || 0.62;

      handle = asciiBackground(ref.current, {
        type: 'rain',
        opacity,
        density,
        fontSize: 14,
        accentColor,
        color: trailColor,
        colorScheme: 'dark',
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
