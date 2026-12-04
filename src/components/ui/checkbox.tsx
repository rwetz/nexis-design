import { Icon } from "../../icon/icon";
// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import * as React from "react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"

import { cn } from "../../lib/utils"
import { useGlassFollow } from "./glass-follow"
import { glassClasses, useLiquidGlass } from "./liquid-glass"

function Checkbox({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  // With window glass on (RULES R6.17), a clear glass box that bends at its rim.
  const glass = useGlassFollow()
  const own = React.useRef<HTMLButtonElement>(null)
  React.useImperativeHandle(ref, () => own.current as HTMLButtonElement, [])
  useLiquidGlass(own, { variant: "clear", bend: true, disabled: !glass })
  return (
    <CheckboxPrimitive.Root
      ref={own}
      data-slot="checkbox"
      data-glass={glass ? "" : undefined}
      className={cn(
        "group peer relative flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-transparent bg-input/90 transition-shadow outline-none group-has-disabled/field:opacity-50 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground dark:data-[state=indeterminate]:bg-primary",
        glass && [glassClasses("clear"), "size-[1.125rem] rounded-[0.4rem] data-[state=unchecked]:bg-(--glass-clear) active:scale-90 transition-[scale,background-color] duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)]"],
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none [&>svg]:size-3.5"
      >
        <Icon
          name="check"
          size="sm"
          className="hidden group-data-[state=checked]:block"
        />
        <Icon
          name="minus"
          size="sm"
          className="hidden group-data-[state=indeterminate]:block"
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
