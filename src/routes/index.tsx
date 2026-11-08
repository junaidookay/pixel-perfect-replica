import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, ArrowDown, Camera, Clock3, Landmark, MapPin } from "lucide-react";

import { CameraCard, type CameraLocation } from "@/components/camera-card";
import { Badge } from "@/components/ui/badge";
import {
  BUSINESS_TIME_ZONE,
  CONVENIENCE_CENTERS,
  getCenterOperatingStatus,
  PAGE_REFRESH_INTERVAL_MS,
} from "@/lib/convenience-centers";

const cameras: readonly CameraLocation[] = CONVENIENCE_CENTERS;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Maury County Convenience Center Snapshots" },
      {
        name: "description",
        content:
          "Check demonstration snapshots and today's hours for the nine Maury County convenience centers before you go.",
      },
      { property: "og:title", content: "Maury County Convenience Center Snapshots" },
      {
        property: "og:description",
        content:
          "View demonstration snapshots and today's operating hours for Maury County convenience centers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [mountedAt] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setCurrentTime(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => window.location.reload(), PAGE_REFRESH_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, []);

  const now = new Date(currentTime);
  const status = getCenterOperatingStatus(now);
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: BUSINESS_TIME_ZONE,
  }).format(now);
  const openCount = status.isOpen ? cameras.length : 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="relative isolate overflow-hidden bg-primary text-primary-foreground">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gold"
        />
        <div className="mx-auto max-w-[1216px] px-5 pb-7 pt-7 sm:px-8 sm:pb-8 sm:pt-8 lg:px-10 lg:pb-9">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="grid size-12 shrink-0 place-items-center rounded-full border border-gold/70 text-gold sm:size-14">
              <Landmark className="size-6 sm:size-7" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary-foreground/75 sm:text-[11px]">
                <span>Maury County</span>
                <span aria-hidden="true" className="text-gold">
                  ·
                </span>
                <span>Tennessee</span>
              </div>
              <p className="mt-1.5 font-display text-lg font-bold leading-tight sm:text-[22px]">
                Convenience Center Snapshots
              </p>
            </div>
          </div>
          <div className="mt-5 h-px bg-primary-foreground/15" />
          <p className="mt-4 flex flex-wrap items-center gap-2 text-xs leading-5 text-primary-foreground/75 sm:text-[13px]">
            <MapPin className="size-3.5 shrink-0 text-gold" aria-hidden="true" />
            <span>Nine county locations</span>
            <span aria-hidden="true" className="mx-1 text-primary-foreground/40">
              ·
            </span>
            <span>Central Time</span>
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-[1216px] px-5 sm:px-8 lg:px-10">
        <section
          aria-labelledby="page-heading"
          className="grid gap-6 border-b border-border py-8 sm:py-9 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-center lg:gap-10 lg:py-10"
        >
          <div className="max-w-2xl">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-gold" aria-hidden="true" />
              Your trip, at a glance
            </div>
            <h1
              id="page-heading"
              className="font-display text-[29px] font-extrabold leading-[1.16] text-foreground sm:text-[36px]"
            >
              Check the center
              <br className="hidden sm:block" /> before you go.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              View a recent image from each convenience center to get a quick look at current
              traffic and activity.
            </p>
          </div>

          <div
            aria-live="polite"
            className="flex items-center justify-between gap-4 border-t-2 border-gold bg-card px-4 py-4 shadow-sm ring-1 ring-border/70 sm:px-5 lg:min-h-[106px]"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                <Clock3 className="size-3.5" aria-hidden="true" />
                Today · {status.localTime} CT
              </div>
              <p className="mt-1.5 font-display text-[17px] font-bold text-foreground">
                {status.isOpen ? "All centers are open" : "All centers are closed"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {status.isOpen
                  ? `Open until ${status.closingTime}`
                  : `Opens ${status.nextOpeningDay === status.weekday ? "today" : status.nextOpeningDay} at 7:30 AM`}
              </p>
            </div>
            <Badge
              className={
                status.isOpen
                  ? "shrink-0 gap-1.5 border-transparent bg-status-open px-2.5 py-1.5 text-xs text-status-open-foreground"
                  : "shrink-0 gap-1.5 border-transparent bg-status-closed px-2.5 py-1.5 text-xs text-status-closed-foreground"
              }
            >
              <span
                className={`size-2 rounded-full ${status.isOpen ? "bg-status-open-foreground" : "bg-status-closed-foreground"}`}
                aria-hidden="true"
              />
              {status.isOpen ? "Open now" : "Closed"}
            </Badge>
          </div>
        </section>

        <section aria-label="Camera demonstration notice" className="py-5 sm:py-6">
          <div className="flex items-start gap-3 border-l-[3px] border-gold bg-accent/50 px-4 py-3.5 sm:items-center">
            <AlertCircle
              className="mt-0.5 size-[17px] shrink-0 text-accent-foreground sm:mt-0"
              aria-hidden="true"
            />
            <p className="text-xs leading-5 text-accent-foreground sm:text-[13px]">
              <strong className="font-bold">Demonstration images, not actual camera feeds.</strong>{" "}
              Real camera connections are not yet configured. Camera snapshots are planned to
              refresh approximately every 15 minutes.
            </p>
          </div>
        </section>

        <section aria-labelledby="locations-heading" className="pb-10 pt-1 sm:pb-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 sm:mb-6">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Maury County, Tennessee
              </p>
              <h2
                id="locations-heading"
                className="font-display text-xl font-bold text-foreground sm:text-[23px]"
              >
                The nine convenience centers
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="grid size-7 place-items-center rounded-full bg-secondary text-secondary-foreground">
                <Camera className="size-3.5" aria-hidden="true" />
              </span>
              9 locations
              <ArrowDown className="ml-1 hidden size-3.5 sm:block" aria-hidden="true" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {cameras.map((camera) => (
              <CameraCard
                key={camera.name}
                camera={camera}
                status={status}
                mountedAt={mountedAt}
                currentTime={currentTime}
              />
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-secondary/60">
        <div className="mx-auto flex max-w-[1216px] flex-col gap-3 px-5 py-6 text-xs leading-5 text-muted-foreground sm:px-8 sm:py-7 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-10">
          <div>
            <p className="font-semibold text-foreground">
              Convenience centers are open Monday – Saturday, 7:30 AM – 5:00 PM.
            </p>
            <p>Closed Sunday.</p>
          </div>
          <p className="max-w-xl lg:text-right">
            Snapshots are provided for general reference. Conditions may change between image
            updates.
          </p>
        </div>
      </footer>
    </div>
  );
}
