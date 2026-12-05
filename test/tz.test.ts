import { expect, it } from "vitest";
import { restoreTimeZone, withTimeZone } from "./helpers/tz";

it.each([undefined, "Asia/Kathmandu"])("restores TZ=%s even when an assertion throws", (initialTz) => {
  const hostTz = process.env.TZ;
  try {
    restoreTimeZone(initialTz);
    expect(() => withTimeZone("America/New_York", () => {
      expect(process.env.TZ).toBe("America/New_York");
      throw new Error("end of time zone test");
    })).toThrow("end of time zone test");
    expect(process.env.TZ).toBe(initialTz);
  } finally {
    restoreTimeZone(hostTz);
  }
});
