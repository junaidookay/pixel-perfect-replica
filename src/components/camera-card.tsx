import { useState } from "react";
import { AlertTriangle, Camera, Expand, MapPin } from "lucide-react";

import cameraSheet from "@/assets/maury-demo-contact-sheet.jpg";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  formatSnapshotTime,
  getRelativeSampleAge,
  SHOW_DEMO_NOTICE,
  shouldShowStaleWarning,
  STALE_AFTER_MINUTES,
  type CenterOperatingStatus,
} from "@/lib/convenience-centers";

export interface CameraLocation {
  name: string;
  column: number;
  row: number;
  sampleAgeMinutes: number;
}

interface CameraCardProps {
  camera: CameraLocation;
  status: CenterOperatingStatus;
  mountedAt: number;
  currentTime: number;
}

function CameraImage({ camera, compact = false }: { camera: CameraLocation; compact?: boolean }) {
  const [imageUnavailable, setImageUnavailable] = useState(false);

  return (
    <div
      className={`relative isolate overflow-hidden bg-muted ${compact ? "aspect-video" : "aspect-[4/3]"}`}
    >
      {imageUnavailable ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
          <Camera className="size-8" aria-hidden="true" />
          <span className="text-sm font-medium">Snapshot unavailable</span>
          <span className="text-xs">Please check back soon.</span>
        </div>
      ) : (
        <img
          src={cameraSheet}
          alt={`${camera.name} convenience center demonstration camera snapshot`}
          width={1920}
          height={1440}
          loading="lazy"
          className="absolute inset-0 h-[300%] w-[300%] max-w-none object-cover"
          style={{
            transform: `translate(${(camera.column * -100) / 3}%, ${(camera.row * -100) / 3}%)`,
          }}
          onError={() => setImageUnavailable(true)}
        />
      )}
      {SHOW_DEMO_NOTICE && (
        <Badge className="absolute left-3 top-3 gap-1.5 border border-background/80 bg-background/95 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-status-demo-foreground shadow-sm">
          <Camera className="size-3" aria-hidden="true" />
          Demo image
        </Badge>
      )}
      {!compact && (
        <div className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-md border border-background/50 bg-background/90 text-foreground opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
          <Expand className="size-4" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

export function CameraCard({ camera, status, mountedAt, currentTime }: CameraCardProps) {
  const sampleTime = mountedAt - camera.sampleAgeMinutes * 60_000;
  const age = getRelativeSampleAge(sampleTime, currentTime);
  const exactTime = formatSnapshotTime(sampleTime);
  const showStale = shouldShowStaleWarning(age.isStale, status.isOpen);

  return (
    <article className="group overflow-hidden rounded-lg border border-border/80 bg-card shadow-sm transition-[box-shadow,border-color] duration-200 hover:border-border hover:shadow-md">
      <Dialog>
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            aria-label={`Enlarge the ${camera.name} demonstration image`}
            className="group relative block h-auto w-full cursor-zoom-in overflow-hidden rounded-none p-0 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-0"
          >
            <CameraImage camera={camera} />
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-5xl gap-0 overflow-hidden p-0">
          <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 pr-12 text-left sm:px-6">
            <div className="space-y-1">
              <DialogTitle className="font-display text-xl font-bold text-foreground">
                {camera.name}
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                Maury County, Tennessee
                <span aria-hidden="true">·</span>
                Demonstration image, not a camera feed
              </DialogDescription>
            </div>
            <Badge
              className={
                status.isOpen
                  ? "shrink-0 border-transparent bg-status-open text-status-open-foreground"
                  : "shrink-0 border-transparent bg-status-closed text-status-closed-foreground"
              }
            >
              {status.isOpen ? "Open" : "Closed"}
            </Badge>
          </div>
          <CameraImage camera={camera} compact />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3 text-xs text-muted-foreground sm:px-6">
            <span>Example timestamp: {age.label}</span>
            <span>Not connected to a center camera</span>
          </div>
        </DialogContent>
      </Dialog>

      <div className="flex flex-col gap-1.5 p-4 sm:p-[18px]">
        <div className="flex items-start justify-between gap-2">
          <h2 className="min-w-0 pt-0.5 font-display text-[17px] font-bold leading-snug text-foreground">
            {camera.name}
          </h2>
          <Badge
            className={
              status.isOpen
                ? "shrink-0 gap-1.5 border-transparent bg-status-open px-2 py-1 text-status-open-foreground"
                : "shrink-0 gap-1.5 border-transparent bg-status-closed px-2 py-1 text-status-closed-foreground"
            }
          >
            <span
              className={`size-1.5 rounded-full ${status.isOpen ? "bg-status-open-foreground" : "bg-status-closed-foreground"}`}
              aria-hidden="true"
            />
            {status.isOpen ? "Open" : "Closed"}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Camera className="size-3.5 shrink-0" aria-hidden="true" />
            <span>
              Updated <span className="font-semibold text-foreground">{exactTime}</span>
              <span aria-hidden="true"> · </span>
              {age.label}
            </span>
          </span>
          {showStale && (
            <Badge className="gap-1 border-transparent bg-status-stale px-1.5 py-0.5 text-[10px] text-status-stale-foreground">
              <AlertTriangle className="size-3" aria-hidden="true" />
              30+ min old
            </Badge>
          )}
        </div>

        <p className="sr-only">
          {age.isStale
            ? `This demonstration image is an example that appears ${age.minutes} minutes old.`
            : "This is a demonstration image with an example, not actual camera data."}
          {age.minutes > STALE_AFTER_MINUTES
            ? " No live or actual camera connection is available."
            : " Actual camera data is not connected."}
        </p>
      </div>
    </article>
  );
}
