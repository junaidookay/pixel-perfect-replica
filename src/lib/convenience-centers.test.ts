import { describe, expect, it } from "vitest";

import { getCenterOperatingStatus, getRelativeSampleAge } from "@/lib/convenience-centers";

describe("convenience center operating hours", () => {
  it("opens at exactly 7:30 AM Central, and remains closed one second earlier", () => {
    expect(getCenterOperatingStatus(new Date("2026-11-06T13:29:59.000Z")).isOpen).toBe(false);
    expect(getCenterOperatingStatus(new Date("2026-11-06T13:30:00.000Z")).isOpen).toBe(true);
  });

  it("closes at exactly 5:00 PM Central", () => {
    expect(getCenterOperatingStatus(new Date("2026-11-06T22:59:00.000Z")).isOpen).toBe(true);
    expect(getCenterOperatingStatus(new Date("2026-11-06T23:00:00.000Z")).isOpen).toBe(false);
  });

  it("remains closed on Sunday, including during weekday opening hours", () => {
    expect(getCenterOperatingStatus(new Date("2026-11-08T13:30:00.000Z")).weekday).toBe("Sunday");
    expect(getCenterOperatingStatus(new Date("2026-11-08T13:30:00.000Z")).isOpen).toBe(false);
  });
});

describe("demonstration snapshot freshness", () => {
  it("flags only example images more than 30 minutes old", () => {
    expect(getRelativeSampleAge(60_000, 30 * 60_000 + 60_000).isStale).toBe(false);
    expect(getRelativeSampleAge(0, 31 * 60_000).isStale).toBe(true);
  });
});