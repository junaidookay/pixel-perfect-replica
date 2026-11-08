import { describe, expect, it } from "vitest";

import {
  CONVENIENCE_CENTERS,
  getCenterOperatingStatus,
  getRelativeSampleAge,
  PAGE_REFRESH_INTERVAL_MS,
} from "@/lib/convenience-centers";

describe("snapshot refresh interval", () => {
  it("refreshes the page every 15 minutes", () => {
    expect(PAGE_REFRESH_INTERVAL_MS).toBe(15 * 60_000);
  });
});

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

  it("uses Central daylight time for the opening hour in summer", () => {
    expect(getCenterOperatingStatus(new Date("2026-06-01T12:30:00.000Z")).isOpen).toBe(true);
  });

  it("shows the next working day's opening after closing and throughout Sunday", () => {
    expect(getCenterOperatingStatus(new Date("2026-11-06T23:00:00.000Z")).nextOpeningDay).toBe(
      "Saturday",
    );
    expect(getCenterOperatingStatus(new Date("2026-11-07T23:00:00.000Z")).nextOpeningDay).toBe(
      "Monday",
    );
    expect(getCenterOperatingStatus(new Date("2026-11-08T13:00:00.000Z")).nextOpeningDay).toBe(
      "Monday",
    );
  });
});

describe("convenience center locations", () => {
  it("lists all nine centers in the requested order", () => {
    expect(CONVENIENCE_CENTERS.map((center) => center.name)).toEqual([
      "Fountain Heights",
      "Bear Creek",
      "MCSW - Carters Creek",
      "MCSW - Glendale",
      "New Hwy 7",
      "Mt Pleasant",
      "Shouse",
      "Theta",
      "Tindale",
    ]);
  });
});

describe("demonstration snapshot freshness", () => {
  it("flags only example images more than 30 minutes old", () => {
    expect(getRelativeSampleAge(60_000, 30 * 60_000 + 60_000).isStale).toBe(false);
    expect(getRelativeSampleAge(0, 31 * 60_000).isStale).toBe(true);
  });
});
