const START = BigInt("0xcbf29ce484222325");
const STEP = BigInt("0x100000001b3");

/**
 * A short text that is the same for the same data (FNV-1a). Idempotency keys use it, because they end up in logs
 * and must not hold an email or a phone number. It protects nothing by itself.
 */
export function fingerprint(value: unknown): string {
  let hash = START;
  for (const char of JSON.stringify(value)) hash = BigInt.asUintN(64, (hash ^ BigInt(char.codePointAt(0) ?? 0)) * STEP);
  return hash.toString(36);
}
