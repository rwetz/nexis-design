// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * Liquid glass around media: a now-playing player, an on-screen level HUD
 * (volume, brightness), a picture card with a glass caption, and a badge.
 */
import * as React from "react";
import { Icon, type IconName } from "../../icon/icon";
import { cn } from "../../lib/utils";
import { GlassToolbarButton, GlassSlider } from "./glass-controls";
import { GlassPanel } from "./glass-menus";
import { glassClasses, LiquidGlass, useLiquidGlass } from "./liquid-glass";

const clock = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// ── Now playing ────────────────────────────────────────────────────────────

export type GlassNowPlayingProps = {
  /** The cover: an <img>, CoverArt, anything square. */
  cover?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Where it is and how long it runs, in seconds. */
  position: number;
  duration: number;
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  onSeek?: (seconds: number) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  className?: string;
};

/** A compact player on glass: cover, title, a scrubber and the transport. */
export function GlassNowPlaying({
  cover,
  title,
  subtitle,
  position,
  duration,
  playing,
  onPlayingChange,
  onSeek,
  onPrevious,
  onNext,
  className,
}: GlassNowPlayingProps) {
  return (
    <LiquidGlass variant="regular" data-slot="glass-now-playing" className={cn("flex w-80 flex-col gap-3 rounded-4xl p-4", className)}>
      <div className="flex items-center gap-3">
        <div className="size-14 shrink-0 overflow-hidden rounded-2xl bg-(--glass-selection) shadow-[0_4px_12px_rgb(0_0_0/0.2)]">{cover}</div>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">{title}</span>
          {subtitle && <span className="truncate text-ui text-foreground/70">{subtitle}</span>}
        </div>
      </div>
      <div className="flex flex-col">
        <GlassSlider
          label="Position"
          min={0}
          max={duration}
          step={1}
          value={[position]}
          onValueChange={([seconds]) => onSeek?.(seconds!)}
          disabled={!onSeek}
        />
        <div className="-mt-1 flex justify-between text-caption text-foreground/60 tabular-nums">
          <span>{clock(position)}</span>
          <span>-{clock(duration - position)}</span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-4">
        <GlassToolbarButton icon="chevron-left" aria-label="Previous" onClick={onPrevious} disabled={!onPrevious} className="size-10 [&_svg]:size-5" />
        <GlassToolbarButton
          icon={playing ? "pause" : "play"}
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => onPlayingChange(!playing)}
          className="size-12 bg-(--glass-selection) [&_svg]:size-6"
        />
        <GlassToolbarButton icon="chevron-right" aria-label="Next" onClick={onNext} disabled={!onNext} className="size-10 [&_svg]:size-5" />
      </div>
    </LiquidGlass>
  );
}

// ── HUD ────────────────────────────────────────────────────────────────────

/**
 * The square that shows a level as it changes (volume, brightness) and then
 * goes. Show it while `visible`; the timing is yours.
 */
export function GlassHud({
  visible,
  icon,
  value,
  label,
  steps = 16,
  className,
}: {
  visible: boolean;
  icon: IconName;
  /** 0 to 100. */
  value: number;
  /**
   * How many dots. Match the control's own steps (a size from 14 to 28 px is
   * 14), so each step lights exactly one dot: 14 steps over the default 16
   * made one step jump two.
   */
  steps?: number;
  /** Accessible name, such as "Volume". */
  label: string;
  className?: string;
}) {
  const lit = Math.round((Math.min(100, Math.max(0, value)) / 100) * steps);
  if (!visible) return null;
  return (
    <GlassPanel
      role="status"
      aria-label={`${label} ${Math.round(value)}%`}
      data-slot="glass-hud"
      className={cn("flex size-40 flex-col items-center justify-center gap-5 rounded-4xl zoom-in-90", className)}
    >
      <Icon name={icon} size={48} className="text-foreground/85" />
      <div aria-hidden className="flex gap-0.5">
        {Array.from({ length: steps }, (_, index) => (
          <span key={index} className={cn("h-1.5 w-1.5 rounded-full transition-colors duration-100", index < lit ? "bg-foreground/85" : "bg-(--glass-selection)")} />
        ))}
      </div>
    </GlassPanel>
  );
}

// ── Card ───────────────────────────────────────────────────────────────────

export type GlassCardProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** The picture filling the card. */
  media: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** At the caption's end: a button. */
  action?: React.ReactNode;
};

/** A picture card whose caption is a strip of glass over the picture's foot. */
export function GlassCard({ media, title, subtitle, action, className, children, ...props }: GlassCardProps) {
  return (
    <div data-slot="glass-card" className={cn("relative isolate overflow-hidden rounded-3xl shadow-[0_8px_24px_rgb(0_0_0/0.18)]", className)} {...props}>
      <div className="absolute inset-0 -z-10 [&>*]:size-full [&>img]:object-cover">{media}</div>
      {/* Text sits on the caption, so it frosts but does not bend: a grid of
          bending captions over pictures costs a frame on every scroll. */}
      <LiquidGlass bend={false} className="absolute inset-x-2 bottom-2 flex items-center gap-3 rounded-2xl p-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">{title}</span>
          {subtitle && <span className="truncate text-ui text-foreground/70">{subtitle}</span>}
        </div>
        {action}
      </LiquidGlass>
      {/* Anything else over the picture, such as a badge. */}
      {children}
    </div>
  );
}

// ── Badge ──────────────────────────────────────────────────────────────────

export type GlassBadgeProps = React.ComponentProps<"span"> & {
  variant?: "glass" | "primary" | "destructive";
  icon?: IconName;
};

/** A small label on glass, for over a picture: "New", "4K", "Live". */
export function GlassBadge({ variant = "glass", icon, className, children, ...props }: GlassBadgeProps) {
  const own = React.useRef<HTMLSpanElement>(null);
  useLiquidGlass(own, { variant: variant === "glass" ? "default" : "regular", bend: true });
  return (
    <span
      ref={own}
      data-slot="glass-badge"
      className={cn(
        glassClasses("default"),
        "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-caption font-semibold whitespace-nowrap",
        variant === "primary" && "bg-[color-mix(in_oklab,var(--primary)_86%,transparent)] text-primary-foreground",
        variant === "destructive" && "bg-[color-mix(in_oklab,var(--destructive)_86%,transparent)] text-(--glass-light)",
        className,
      )}
      {...props}
    >
      {icon && <Icon name={icon} size="xs" />}
      {children}
    </span>
  );
}
