import type { DemoTarget, ScanResult } from './types';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

export async function loadDemoScan(target: DemoTarget): Promise<ScanResult> {
  const [behaviorLog, verdict] = await Promise.all([
    fetch(`/data/${target}.behavior-log.json`).then((r) => {
      if (!r.ok) throw new Error(`Failed to load ${target} behavior log`);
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

export function parseUploadedScan(
  behaviorLogText: string,
  verdictText: string,
): ScanResult {
  return {
    behaviorLog: JSON.parse(behaviorLogText),
    verdict: JSON.parse(verdictText),
  };
}

export function isLiveScanAvailable(): boolean {
  return Boolean(API_BASE);
}
