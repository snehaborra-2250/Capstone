export function validateExpiryDays(value: unknown): 1 | 7 | 30 | null {
  const num = Number(value);
  if (num === 1 || num === 7 || num === 30) {
    return num;
  }
  return null;
}

export function computeExpiryDate(createdAt: Date, expiresInDays: 1 | 7 | 30): Date {
  return new Date(createdAt.getTime() + expiresInDays * 24 * 60 * 60 * 1000);
}

export function isExpiredTimestamp(expiresAt: Date | string, now: Date = new Date()): boolean {
  const expiryTime = expiresAt instanceof Date ? expiresAt.getTime() : new Date(expiresAt).getTime();
  return now.getTime() >= expiryTime;
}
