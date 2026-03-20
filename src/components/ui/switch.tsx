"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface SwitchProps
  extends Omit<React.ComponentProps<"button">, "onChange"> {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
}

function Switch({
  className,
  checked = false,
  onCheckedChange,
  ...props
}: SwitchProps) {
  const handleClick = React.useCallback(() => {
    onCheckedChange?.(!checked)
  }, [checked, onCheckedChange])

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-state={checked ? "checked" : "unchecked"}
      className={cn("switch", className)}
      onClick={handleClick}
      {...props}
    >
      <span
        data-state={checked ? "checked" : "unchecked"}
        className="switch__thumb"
      />
    </button>
  )
}

export { Switch }
