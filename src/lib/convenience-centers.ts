export const BUSINESS_TIME_ZONE = "America/Chicago";
export const OPEN_MINUTE = 7 * 60 + 30;
export const CLOSE_MINUTE = 17 * 60;
export const STALE_AFTER_MINUTES = 30;
export const PAGE_REFRESH_INTERVAL_MS = 15 * 60_000;
/** Set to false once real camera snapshots are connected to hide every demo notice. */
export const SHOW_DEMO_NOTICE = true;

export function formatSnapshotTime(sampleTime: number): string {
  return `${new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: BUSINESS_TIME_ZONE,
  }).format(new Date(sampleTime))} CT`;
}

/** Stale warnings only matter while a center is open; overnight and Sundays cameras may be idle. */
export function shouldShowStaleWarning(isStale: boolean, isOpen: boolean): boolean {
  return isStale && isOpen;
}

export const CONVENIENCE_CENTERS = [
  { name: "Fountain Heights", column: 0, row: 0, sampleAgeMinutes: 7 },
  { name: "Bear Creek", column: 1, row: 0, sampleAgeMinutes: 12 },
  { name: "MCSW - Carters Creek", column: 2, row: 0, sampleAgeMinutes: 9 },
  { name: "MCSW - Glendale", column: 0, row: 1, sampleAgeMinutes: 38 },
  { name: "New Hwy 7", column: 1, row: 1, sampleAgeMinutes: 14 },
  { name: "Mt Pleasant", column: 2, row: 1, sampleAgeMinutes: 8 },
  { name: "Shouse", column: 0, row: 2, sampleAgeMinutes: 16 },
  { name: "Theta", column: 1, row: 2, sampleAgeMinutes: 11 },
  { name: "Tindale", column: 2, row: 2, sampleAgeMinutes: 43 },
] as const;

export interface CenterOperatingStatus {
  isOpen: boolean;
  localTime: string;
  weekday: string;
  closingTime: string;
  nextOpeningDay: string;
}

export function getCenterOperatingStatus(date: Date): CenterOperatingStatus {
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: BUSINESS_TIME_ZONE,
  }).format(date);

  const timeParts = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: BUSINESS_TIME_ZONE,
  }).formatToParts(date);

  const hour = Number(timeParts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(timeParts.find((part) => part.type === "minute")?.value ?? "0");
  const minuteOfDay = hour * 60 + minute;
  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const weekdayIndex = weekdays.indexOf(weekday);
  const isOpen = weekday !== "Sunday" && minuteOfDay >= OPEN_MINUTE && minuteOfDay < CLOSE_MINUTE;
  const daysUntilOpen =
    weekday === "Sunday"
      ? 1
      : weekday === "Saturday" && minuteOfDay >= CLOSE_MINUTE
        ? 2
        : minuteOfDay < OPEN_MINUTE
          ? 0
          : 1;

  const shortTimeFormatter = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: BUSINESS_TIME_ZONE,
  });

  return {
    isOpen,
    localTime: shortTimeFormatter.format(date),
    weekday,
    closingTime: shortTimeFormatter.format(
      new Date(date.getTime() + 1000 * 60 * (CLOSE_MINUTE - minuteOfDay)),
    ),
    nextOpeningDay: weekdays[(weekdayIndex + daysUntilOpen) % weekdays.length] ?? "Monday",
  };
}

export function getRelativeSampleAge(
  sampleTime: number,
  now: number,
): {
  minutes: number;
  label: string;
  isStale: boolean;
} {
  const minutes = Math.max(0, Math.floor((now - sampleTime) / 60_000));

  return {
    minutes,
    label: minutes < 1 ? "Just now" : `${minutes} min ago`,
    isStale: minutes > STALE_AFTER_MINUTES,
  };
}
