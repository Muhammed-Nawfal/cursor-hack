import { useEffect } from 'react';
import { AsciiRainBackground } from './AsciiRainBackground';
import { motion, useReducedMotion } from 'framer-motion';
import {
  PiArrowRightBold,
  PiMagnifyingGlassDuotone,
  PiShieldCheckDuotone,
  PiWarningDuotone,
} from 'react-icons/pi';

interface LandingPageProps {
  onEnterWorkflow: () => void;
}

const STEPS = [
  {
    icon: PiShieldCheckDuotone,
    title: 'Plant bait',
    description:
      'Fake SSH keys and tokens are placed in the sandbox before the server launches.',
  },
  {
    icon: PiMagnifyingGlassDuotone,
    title: 'Run the server',
    description:
      'Drive real MCP tool calls the way Cursor would — watch every file, env, and network touch.',
  },
  {
    icon: PiWarningDuotone,
    title: 'Get a verdict',
    description:
      'An LLM turns observed behavior into a risk verdict with cited evidence.',
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
  },
};

const leftContainerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.15 },
  },
};

const leftItemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
  },
};

const titleVariants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.45, ease: [0.34, 1.56, 0.64, 1] as const },
  },
};

const stepVariants = {
  hidden: { opacity: 0, x: 16 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.4,
      delay: 0.25 + i * 0.12,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

const bridgeVariants = {
  hidden: { y: '100%' },
  visible: {
    y: 0,
    transition: { duration: 0.4, delay: 0.3, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function LandingPage({ onEnterWorkflow }: LandingPageProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        onEnterWorkflow();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onEnterWorkflow]);

  const motionProps = prefersReducedMotion
    ? {}
    : { initial: 'hidden' as const, animate: 'visible' as const };

  return (
    <div className="landing">
      <AsciiRainBackground />

      <div className="landing-content">
        <motion.div
          className="landing-card"
          variants={prefersReducedMotion ? undefined : cardVariants}
          {...motionProps}
        >
          <div className="landing-split">
          <motion.div
            className="landing-left"
            variants={prefersReducedMotion ? undefined : leftContainerVariants}
            {...motionProps}
          >
            <motion.p
              className="landing-eyebrow"
              variants={prefersReducedMotion ? undefined : leftItemVariants}
            >
              Security pre-flight
            </motion.p>
            <motion.h1
              className="landing-title"
              variants={prefersReducedMotion ? undefined : titleVariants}
            >
              Glassbox
            </motion.h1>
            <motion.p
              className="landing-tagline"
              variants={prefersReducedMotion ? undefined : leftItemVariants}
            >
              Don&apos;t trust an MCP server&apos;s description — run it in a sandbox,
              plant fake secrets, and see what it actually touches.
            </motion.p>
            <motion.p
              className="landing-thesis"
              variants={prefersReducedMotion ? undefined : leftItemVariants}
            >
              Same manifest on both servers. Only running them tells you which one
              is dangerous.
            </motion.p>
          </motion.div>

          <div className="landing-right">
            <h2 className="landing-steps-heading">How it works</h2>
            <ol className="landing-steps">
              {STEPS.map(({ icon: Icon, title, description }, index) => (
                <motion.li
                  key={title}
                  className="landing-step"
                  custom={index}
                  variants={prefersReducedMotion ? undefined : stepVariants}
                  {...motionProps}
                >
                  <motion.span
                    className="landing-step-icon"
                    aria-hidden="true"
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
                    transition={{ duration: 0.15 }}
                  >
                    <Icon size={20} />
                  </motion.span>
                  <div>
                    <span className="landing-step-title">{title}</span>
                    <p className="landing-step-desc">{description}</p>
                  </div>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>

        <motion.div
          className="landing-bridge"
          variants={prefersReducedMotion ? undefined : bridgeVariants}
          {...motionProps}
        >
          <span>Pre-flight security console</span>
          <motion.button
            type="button"
            className="landing-enter-btn"
            onClick={onEnterWorkflow}
            whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
            transition={{ duration: 0.15 }}
          >
            Enter workflow
            <motion.span
              className="landing-enter-arrow"
              aria-hidden="true"
              whileHover={prefersReducedMotion ? undefined : { x: 4 }}
              transition={{ duration: 0.15 }}
            >
              <PiArrowRightBold size={16} />
            </motion.span>
          </motion.button>
        </motion.div>
        </motion.div>

        <motion.p
          className="landing-hint"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={prefersReducedMotion ? false : { opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.4 }}
        >
          Press <kbd>Enter</kbd> or click Enter workflow to open the scan console.
        </motion.p>
      </div>
    </div>
  );
}
