// Optional anonymous usage counter backed by a small AWS serverless
// endpoint (Lambda Function URL + DynamoDB). Privacy contract: the ONLY
// value sent to AWS is an integer — how many contracts were split in this
// batch. File names, file contents, contract numbers and user identity
// never leave the browser.
//
// The counter is fail-silent by design: if the endpoint is unreachable
// (offline, blocked, not deployed) every function returns null and the
// tool works exactly as before.

const COUNTER_URL =
  'https://jqcqfd2nxbf6ucgnszios72a3q0kbmzf.lambda-url.ap-southeast-2.on.aws/';
const MAX_PER_CALL = 500;

export function clampIncrement(by: number): number {
  const n = Math.floor(Number(by));
  if (!Number.isFinite(n)) return 0;
  return Math.min(MAX_PER_CALL, Math.max(0, n));
}

async function callCounter(init?: RequestInit): Promise<number | null> {
  try {
    const res = await fetch(COUNTER_URL, init);
    if (!res.ok) return null;
    const data = (await res.json()) as { count?: unknown };
    return typeof data.count === 'number' ? data.count : null;
  } catch {
    return null;
  }
}

/** Current public total, or null when the counter is unavailable. */
export async function fetchSplitCount(): Promise<number | null> {
  return callCounter();
}

/** Add `by` to the public total; returns the new total or null. Never throws. */
export async function incrementSplitCount(by: number): Promise<number | null> {
  const amount = clampIncrement(by);
  if (amount <= 0) return null;
  return callCounter({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ by: amount }),
  });
}
