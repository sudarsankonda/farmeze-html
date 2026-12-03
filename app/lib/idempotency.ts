export type IdempotencyOperation =
  | "listing-create"
  | `enquiry-create:${string}`;

export interface PendingSubmission {
  key: string;
  payloadFingerprint: string;
  resourceId?: string;
}

const STORAGE_PREFIX = "farmeze.pending-submission.";

function storageKey(userId: string, operation: IdempotencyOperation) {
  return `${STORAGE_PREFIX}${encodeURIComponent(userId)}.${operation}`;
}

function canonicalize(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((result, key) => {
        result[key] = canonicalize((value as Record<string, unknown>)[key]);
        return result;
      }, {});
  }
  return value;
}

export function payloadFingerprint(payload: unknown): string {
  return JSON.stringify(canonicalize(payload));
}

function generateKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function readRecord(userId: string, operation: IdempotencyOperation): PendingSubmission | null {
  if (typeof sessionStorage === "undefined") {
    return null;
  }
  try {
    const raw = sessionStorage.getItem(storageKey(userId, operation));
    if (!raw) {
      return null;
    }
    const record = JSON.parse(raw) as Partial<PendingSubmission>;
    if (
      typeof record.key !== "string" ||
      typeof record.payloadFingerprint !== "string" ||
      (record.resourceId !== undefined && typeof record.resourceId !== "string")
    ) {
      clearPendingSubmission(userId, operation);
      return null;
    }
    return record as PendingSubmission;
  } catch {
    clearPendingSubmission(userId, operation);
    return null;
  }
}

export function getPendingSubmission(
  userId: string,
  operation: IdempotencyOperation,
): PendingSubmission | null {
  return readRecord(userId, operation);
}

export function beginPendingSubmission(
  userId: string,
  operation: IdempotencyOperation,
  payload: unknown,
): PendingSubmission {
  const fingerprint = payloadFingerprint(payload);
  const existing = readRecord(userId, operation);
  if (existing) {
    if (existing.payloadFingerprint !== fingerprint) {
      throw new IdempotencyConflictError();
    }
    return existing;
  }
  const record = { key: generateKey(), payloadFingerprint: fingerprint };
  if (typeof sessionStorage !== "undefined") {
    sessionStorage.setItem(storageKey(userId, operation), JSON.stringify(record));
  }
  return record;
}

export function setPendingResourceId(
  userId: string,
  operation: IdempotencyOperation,
  resourceId: string,
): void {
  const record = readRecord(userId, operation);
  if (!record || typeof sessionStorage === "undefined") {
    return;
  }
  sessionStorage.setItem(
    storageKey(userId, operation),
    JSON.stringify({ ...record, resourceId }),
  );
}

export function replacePendingSubmission(
  userId: string,
  operation: IdempotencyOperation,
  payload: unknown,
): PendingSubmission {
  clearPendingSubmission(userId, operation);
  return beginPendingSubmission(userId, operation, payload);
}

export function clearPendingSubmission(
  userId: string,
  operation: IdempotencyOperation,
): void {
  if (typeof sessionStorage !== "undefined") {
    sessionStorage.removeItem(storageKey(userId, operation));
  }
}

export class IdempotencyConflictError extends Error {
  constructor() {
    super("This submission conflicts with an earlier pending request.");
    this.name = "IdempotencyConflictError";
  }
}
