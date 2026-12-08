"use client"

import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { useProfileTheme } from "@/lib/useProfileTheme"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-none border border-transparent bg-clip-padding text-xs font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80 cursor-pointer",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-none px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-none px-2.5 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-8",
        "icon-xs": "size-6 rounded-none [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 rounded-none",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

// Aplica o estilo do perfil atual (uiStore) à variante do botão:
// - default (primário): buttonColor/buttonTextColor
// - secondary: accentColor/buttonTextColor
// - outline: borda borderColor e texto textColor
// - ghost: texto textColor
// - link: texto accentColor
function themeStyleFor(
  variant: NonNullable<VariantProps<typeof buttonVariants>["variant"]>,
  theme: ReturnType<typeof useProfileTheme>,
  currentStyle?: React.CSSProperties,
): React.CSSProperties {
  const style: React.CSSProperties = { ...currentStyle }

  if (!theme.buttonBackgroundCss && !theme.buttonTextColor && !theme.textColor && !theme.accentColor && !theme.borderColor) {
    return style
  }

  switch (variant) {
    case "default":
      if (theme.buttonBackgroundCss) style.background = theme.buttonBackgroundCss
      if (theme.buttonTextColor) style.color = theme.buttonTextColor
      break
    case "secondary":
      if (theme.accentColor) style.background = theme.accentColor
      if (theme.buttonTextColor) style.color = theme.buttonTextColor
      break
    case "outline":
      if (theme.textColor) style.color = theme.textColor
      if (theme.borderColor) style.borderColor = theme.borderColor
      break
    case "ghost":
      if (theme.textColor) style.color = theme.textColor
      break
    case "link":
      if (theme.accentColor) style.color = theme.accentColor
      break
    default:
      break
  }

  return style
}

function Button({
  className,
  variant = "default",
  size = "default",
  style,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  const theme = useProfileTheme()

  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }), theme.radiusClass)}
      style={themeStyleFor(variant ?? "default", theme, style as React.CSSProperties | undefined)}
      {...props}
    />
  )
}

export { Button, buttonVariants }
