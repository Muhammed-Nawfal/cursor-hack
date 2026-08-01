import { useEffect } from 'react';

interface LandingPageProps {
  onEnterWorkflow: () => void;
}

const STEPS = [
  {
    num: '01',
    title: 'Plant bait',
    description:
      'Fake SSH keys and tokens go into the sandbox before the server starts.',
  },
  {
    num: '02',
    title: 'Run the server',
    description:
      'Make the same tool calls Cursor would, and watch every file, env var and connection.',
  },
  {
    num: '03',
    title: 'Get a verdict',
    description:
      'An LLM reads what happened and returns a risk level, with the evidence it used.',
  },
];

export function LandingPage({ onEnterWorkflow }: LandingPageProps) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if ((e.target as HTMLElement)?.closest('button')) return;
        e.preventDefault();
        onEnterWorkflow();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onEnterWorkflow]);

  return (
    <div className="landing">
      <p className="wordmark landing-brand">glassbox</p>

      <div className="landing-main">
        <section className="landing-col">
          <h1 className="landing-headline">
            Same manifest on both servers. Only running them tells you which one
            is dangerous.
          </h1>
          <p className="landing-body prose">
            An MCP server&apos;s description tells you nothing. Run it in a
            sandbox, leave fake secrets lying around, and see what it reaches
            for.
          </p>
        </section>

        <section className="landing-col landing-col-steps">
          <h2 className="label">How it works</h2>
          <ol className="landing-steps">
            {STEPS.map((step) => (
              <li key={step.num} className="landing-step">
                <span className="landing-step-num mono">{step.num}</span>
                <span className="landing-step-title">{step.title}</span>
                <p className="landing-step-desc">{step.description}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="landing-footer">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onEnterWorkflow}
        >
          Enter workflow
        </button>
        <span className="landing-hint">
          or press <kbd>Enter</kbd>
        </span>
      </div>
    </div>
  );
}
