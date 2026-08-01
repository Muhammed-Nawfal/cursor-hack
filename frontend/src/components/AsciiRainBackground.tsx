import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { asciiBackground } from 'asciify-engine';

export function AsciiRainBackground() {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!ref.current || prefersReducedMotion) return;

    const { destroy } = asciiBackground(ref.current, {
      type: 'rain',
      opacity: 0.14,
      colorScheme: 'light',
      lightMode: true,
      color: '#14213d',
      accentColor: '#fca311',
      density: 0.45,
      speed: 0.85,
      tailLength: 12,
      fontSize: 13,
    });

    return destroy;
  }, [prefersReducedMotion]);

  return <div ref={ref} className="ascii-rain-background" aria-hidden="true" />;
}
