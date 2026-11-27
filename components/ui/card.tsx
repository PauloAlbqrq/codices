"use client"

import * as React from "react"
import { cn } from "cn"
import { useProfileTheme } from "@/lib/useProfileTheme"

function Card({
  className,
  size = "default",
  post = false,
  style,
  ...props
}: React.ComponentProps<"div"> & { size?: "default" | "sm"; post?: boolean }) {
  const theme = useProfileTheme()

  // Estilo do perfil atual: o fundo do card (cardBackground) vale APENAS para
  // cards de post. Demais cards usam o fundo padrão do app e a cor de texto
  // geral; cards de post usam a cor de texto do post.
  const themedStyle: React.CSSProperties = { ...(style as React.CSSProperties | undefined) }
  if (post && theme.cardBackgroundStyle) {
    Object.assign(themedStyle, theme.cardBackgroundStyle)
  }
  const textColor = post ? theme.postTextColor : theme.textColor
  if (textColor) {
    themedStyle.color = textColor
  }

  return (
    <div
      data-slot="card"
      data-size={size}
      data-post={post || undefined}
      className={cn(
        "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-none bg-card py-(--card-spacing) text-xs/relaxed text-card-foreground ring-1 ring-foreground/10 [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-none *:[img:last-child]:rounded-none",
        className,
        theme.cardRadiusClass,
      )}
      style={themedStyle}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-none px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn(
        "font-heading text-sm font-medium group-data-[size=sm]/card:text-sm",
        className
      )}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-xs/relaxed text-muted-foreground", className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-(--card-spacing)", className)}
      {...props}
    />
  )
}

function CardFooter({ className, style, ...props }: React.ComponentProps<"div">) {
  const theme = useProfileTheme()
  const themedStyle: React.CSSProperties = { ...(style as React.CSSProperties | undefined) }
  if (theme.borderColor) {
    themedStyle.borderColor = theme.borderColor
  }

  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center rounded-none border-t p-(--card-spacing)",
        className
      )}
      style={themedStyle}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
