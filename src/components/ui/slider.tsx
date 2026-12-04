// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import * as React from "react"
import { Slider as SliderPrimitive } from "radix-ui"

import { cn } from "../../lib/utils"
import { useGlassFollow } from "./glass-follow"
import { useLiquidGlass } from "./liquid-glass"

// With window glass on (RULES R6.17): a thin glass track, and a thumb that
// swells into a clear lens while held.
function GlassThumb({ held, ...props }: React.ComponentProps<typeof SliderPrimitive.Thumb> & { held: boolean }) {
  const own = React.useRef<HTMLSpanElement>(null)
  useLiquidGlass(own, { variant: "clear" })
  return (
    <SliderPrimitive.Thumb
      ref={own}
      data-slot="slider-thumb"
      className={cn(
        "block h-5 w-8 shrink-0 rounded-full shadow-[0_2px_6px_rgb(0_0_0/0.2)] outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
        "transition-[scale,background-color] duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none",
        held ? "scale-[1.4] bg-(--glass-clear)" : "bg-(--glass-light)"
      )}
      {...props}
    />
  )
}

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  thumbLabel,
  valueText,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> & {
  /** The accessible name of the thumb (the element with role="slider"). */
  thumbLabel?: string
  /** What a screen reader says for a value ("113%"), when the number alone isn't it. */
  valueText?: (value: number) => string
}) {
  const _values = React.useMemo(
    () =>
      Array.isArray(value)
        ? value
        : Array.isArray(defaultValue)
          ? defaultValue
          : [min, max],
    [value, defaultValue, min, max]
  )
  const glass = useGlassFollow()
  const [held, setHeld] = React.useState(false)

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      data-glass={glass ? "" : undefined}
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      onPointerDown={glass ? () => setHeld(true) : undefined}
      onPointerUp={glass ? () => setHeld(false) : undefined}
      onLostPointerCapture={glass ? () => setHeld(false) : undefined}
      className={cn(
        glass && "h-7",
        "relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col",
        className
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className={cn("relative grow overflow-hidden rounded-full data-horizontal:h-2 data-horizontal:w-full data-vertical:h-full data-vertical:w-2", glass ? "bg-(--glass-selection) shadow-[inset_0_0_0_0.5px_var(--glass-edge)]" : "bg-input/90")}
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="absolute bg-primary select-none data-horizontal:h-full data-vertical:w-full"
        />
      </SliderPrimitive.Track>
      {Array.from({ length: _values.length }, (_, index) => {
        const a11y = {
          "aria-label": thumbLabel ?? props["aria-label"],
          "aria-valuetext": valueText && _values[index] !== undefined ? valueText(_values[index]) : undefined,
        }
        return glass ? (
          <GlassThumb key={index} held={held} {...a11y} />
        ) : (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            {...a11y}
            className="block h-4 w-6 shrink-0 rounded-full bg-white shadow-md ring-1 ring-black/10 transition-[color,box-shadow,background-color] select-none not-dark:bg-clip-padding hover:ring-4 hover:ring-ring/30 focus-visible:ring-4 focus-visible:ring-ring/30 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50 data-vertical:h-6 data-vertical:w-4"
          />
        )
      })}
    </SliderPrimitive.Root>
  )
}

export { Slider }
