"use client"

import * as React from "react"
import { cn } from "cn"
import { useProfileTheme } from "@/lib/useProfileTheme"

function Textarea({ className, style, ...props }: React.ComponentProps<"textarea">) {
  const theme = useProfileTheme()

  const themedStyle: React.CSSProperties = { ...(style as React.CSSProperties | undefined) }
  if (theme.borderColor) {
    themedStyle.borderColor = theme.borderColor
  }
  if (theme.textColor) {
    themedStyle.color = theme.textColor
  }

  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex w-full min-w-0 rounded-none border border-input bg-transparent px-2.5 py-1.5 text-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/20 md:text-xs dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      style={themedStyle}
      {...props}
    />
  )
}

export { Textarea }
