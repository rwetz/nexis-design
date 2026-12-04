// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import * as React from "react"
import { Switch as SwitchPrimitive } from "radix-ui"

import { cn } from "../../lib/utils"
import { useGlassFollow } from "./glass-follow"
import { useLiquidGlass } from "./liquid-glass"

const SPRING = "duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none"

// With window glass on (RULES R6.17): a glass track, and a thumb that turns to
// a clear lens over it while pressed.
function GlassSwitchBody({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  const thumb = React.useRef<HTMLSpanElement>(null)
  const [pressed, setPressed] = React.useState(false)
  useLiquidGlass(thumb, { variant: "clear" })
  const release = () => setPressed(false)
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-glass=""
      onPointerDown={() => setPressed(true)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      className={cn(
        "peer group/switch relative inline-flex h-7 w-[3.25rem] shrink-0 items-center rounded-full outline-none select-none",
        "shadow-[inset_0_0_0_0.5px_var(--glass-edge)] transition-colors duration-200",
        "focus-visible:ring-2 focus-visible:ring-ring/60 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "data-checked:bg-primary data-unchecked:bg-(--glass-selection)",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        ref={thumb}
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none absolute top-0.5 left-0.5 h-6 w-8 rounded-full shadow-[0_2px_6px_rgb(0_0_0/0.2)]",
          `transition-[translate,scale,background-color] ${SPRING}`,
          "data-checked:translate-x-4 data-unchecked:translate-x-0",
          pressed ? "scale-[1.3] bg-(--glass-clear)" : "data-checked:bg-primary-foreground data-unchecked:bg-(--glass-light)"
        )}
      />
    </SwitchPrimitive.Root>
  )
}

function Switch({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: "sm" | "default"
}) {
  if (useGlassFollow()) return <GlassSwitchBody className={className} {...props} />
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative inline-flex shrink-0 items-center rounded-full border-2 transition-all outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=default]:h-5 data-[size=default]:w-11 data-[size=sm]:h-4 data-[size=sm]:w-7 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-unchecked:border-transparent data-unchecked:bg-input/90 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block rounded-full bg-background shadow-sm ring-0 transition-transform not-dark:bg-clip-padding group-data-[size=default]/switch:h-4 group-data-[size=default]/switch:w-6 group-data-[size=sm]/switch:h-3 group-data-[size=sm]/switch:w-4 data-checked:translate-x-[calc(100%-8px)] dark:data-checked:bg-primary-foreground data-unchecked:translate-x-0 dark:data-unchecked:bg-foreground"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
