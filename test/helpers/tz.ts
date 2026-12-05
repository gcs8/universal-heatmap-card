export function restoreTimeZone(originalTz: string | undefined): void {
  if (originalTz === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTz;
  }
}

// For synchronous assertions that need a particular local calendar.
export function withTimeZone(tz: string, fn: () => void): void {
  const originalTz = process.env.TZ;
  process.env.TZ = tz;
  try {
    fn();
  } finally {
    restoreTimeZone(originalTz);
  }
}
