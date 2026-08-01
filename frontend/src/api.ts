import type { DemoTarget, ScanResult } from './types';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

export async function loadDemoScan(target: DemoTarget): Promise<ScanResult> {
  const [behaviorLog, verdict] = await Promise.all([
    fetch(`/data/${target}.behavior-log.json`).then((r) => {
      if (!r.ok) throw new Error(`Failed to load ${target} behaviour log`);
      return r.json();
    }),
    fetch(`/data/${target}.verdict.json`).then((r) => {
      if (!r.ok) throw new Error(`Failed to load ${target} verdict`);
      return r.json();
    }),
  ]);
  return { behaviorLog, verdict };
}

export async function runLiveScan(target: DemoTarget): Promise<ScanResult> {
  if (!API_BASE) {
    throw new Error('Live scan API not configured. Set VITE_API_URL or use demo mode.');
  }
  const response = await fetch(`${API_BASE}/scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ serverTarget: target }),
  });
  if (!response.ok) {
    throw new Error(`Scan failed: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

/**
 * Resolve two uploaded files into a scan, in whichever order they were picked.
 * Disambiguates by shape (the verdict is the one with risk_level), falling
 * back to the filename. Every failure names its own cause.
 */
export function parseUploadedFiles(
  files: { name: string; text: string }[],
): ScanResult {
  if (files.length !== 2) {
    throw new Error(
      `Select exactly 2 files, a behaviour log and a verdict. You picked ${files.length}.`,
    );
  }

  const parsed = files.map((file) => {
    try {
      return { name: file.name, data: JSON.parse(file.text) as unknown };
    } catch {
      throw new Error(`Couldn't parse ${file.name} as JSON.`);
    }
  });

  const isVerdict = (value: unknown, name: string) =>
    (typeof value === 'object' && value !== null && 'risk_level' in value) ||
    /verdict/i.test(name);

  const verdicts = parsed.filter((p) => isVerdict(p.data, p.name));
  const logs = parsed.filter((p) => !isVerdict(p.data, p.name));

  if (verdicts.length !== 1 || logs.length !== 1) {
    throw new Error(
      "Couldn't tell which file is the verdict. Expected one file with a risk_level field, and one behaviour log.",
    );
  }

  return {
    behaviorLog: logs[0].data as ScanResult['behaviorLog'],
    verdict: verdicts[0].data as ScanResult['verdict'],
  };
}

export function isLiveScanAvailable(): boolean {
  return Boolean(API_BASE);
}
