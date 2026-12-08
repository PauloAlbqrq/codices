"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ChevronDownIcon, Trash2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

// Seletor de cor híbrido:
// - Com UMA cor só, mostra a visão simplificada (área saturação/brilho + matiz +
//   hex) e um botão "Adicionar cor".
// - Com DUAS ou mais cores (degradê), mostra a visão completa: ângulo, trilho de
//   paradas, posições, opacidade etc.

type GradientStop = {
  id: string
  color: string
  opacity: number
  position: number
}

type ParsedGradient = {
  angle: number
  stops: GradientStop[]
}

type DragMode =
  | { type: "angle" }
  | { type: "stop"; id: string }
  | { type: "color-space" }
  | { type: "hue" }
  | { type: "opacity" }
  | null

const defaultStops: GradientStop[] = [
  { id: "stop-0", color: "#000000", opacity: 100, position: 0 },
  { id: "stop-1", color: "#000000", opacity: 0, position: 100 },
]

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const clampPercent = (value: number) => Math.round(clamp(value, 0, 100))
const clampAngle = (value: number) => Math.round(clamp(value, 0, 360))

const rgbToHex = (red: number, green: number, blue: number) =>
  `#${[red, green, blue]
    .map((channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`

const hexToRgb = (hex: string): [number, number, number] | null => {
  const normalizedHex = hex.replace("#", "")

  if (!/^[0-9A-Fa-f]{6}$/.test(normalizedHex)) {
    return null
  }

  return [
    parseInt(normalizedHex.slice(0, 2), 16),
    parseInt(normalizedHex.slice(2, 4), 16),
    parseInt(normalizedHex.slice(4, 6), 16),
  ]
}

const hexToHsv = (hex: string): [number, number, number] => {
  const rgb = hexToRgb(hex)

  if (!rgb) {
    return [0, 0, 0]
  }

  const [red, green, blue] = rgb.map((channel) => channel / 255)
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  let hue = 0

  if (delta !== 0) {
    if (max === red) {
      hue = ((green - blue) / delta + (green < blue ? 6 : 0)) / 6
    } else if (max === green) {
      hue = ((blue - red) / delta + 2) / 6
    } else {
      hue = ((red - green) / delta + 4) / 6
    }
  }

  return [Math.round(hue * 360), Math.round((max === 0 ? 0 : delta / max) * 100), Math.round(max * 100)]
}

const hsvToHex = (hue: number, saturation: number, value: number) => {
  const normalizedHue = ((hue % 360) + 360) % 360
  const normalizedSaturation = clamp(saturation, 0, 100) / 100
  const normalizedValue = clamp(value, 0, 100) / 100
  const chroma = normalizedValue * normalizedSaturation
  const x = chroma * (1 - Math.abs(((normalizedHue / 60) % 2) - 1))
  const m = normalizedValue - chroma
  let red = 0
  let green = 0
  let blue = 0

  if (normalizedHue < 60) {
    red = chroma
    green = x
  } else if (normalizedHue < 120) {
    red = x
    green = chroma
  } else if (normalizedHue < 180) {
    green = chroma
    blue = x
  } else if (normalizedHue < 240) {
    green = x
    blue = chroma
  } else if (normalizedHue < 300) {
    red = x
    blue = chroma
  } else {
    red = chroma
    blue = x
  }

  return rgbToHex((red + m) * 255, (green + m) * 255, (blue + m) * 255)
}

const parseColor = (value: string): Pick<GradientStop, "color" | "opacity"> => {
  const color = value.trim()

  if (/^#[0-9A-Fa-f]{8}$/.test(color)) {
    return {
      color: color.slice(0, 7).toUpperCase(),
      opacity: clampPercent((parseInt(color.slice(7, 9), 16) / 255) * 100),
    }
  }

  if (/^#[0-9A-Fa-f]{6}$/.test(color)) {
    return { color: color.toUpperCase(), opacity: 100 }
  }

  const rgbMatch = color.match(/^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+))?\s*\)$/i)

  if (rgbMatch) {
    return {
      color: rgbToHex(Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])),
      opacity: rgbMatch[4] === undefined ? 100 : clampPercent(Number(rgbMatch[4]) * 100),
    }
  }

  return { color: "#000000", opacity: 100 }
}

const formatAlpha = (opacity: number) => Number((clampPercent(opacity) / 100).toFixed(2)).toString()

const formatStopColor = (stop: Pick<GradientStop, "color" | "opacity">) => {
  if (stop.opacity >= 100) {
    return stop.color.toUpperCase()
  }

  const rgb = hexToRgb(stop.color) ?? [0, 0, 0]

  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${formatAlpha(stop.opacity)})`
}

const splitGradientArgs = (value: string) => {
  const parts: string[] = []
  let depth = 0
  let start = 0

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index]

    if (char === "(") {
      depth += 1
    }

    if (char === ")") {
      depth = Math.max(depth - 1, 0)
    }

    if (char === "," && depth === 0) {
      parts.push(value.slice(start, index).trim())
      start = index + 1
    }
  }

  parts.push(value.slice(start).trim())

  return parts.filter(Boolean)
}

const parseStop = (value: string, index: number, fallbackPosition: number): GradientStop => {
  const match = value.match(/^(.*?)(?:\s+(-?\d+(?:\.\d+)?)%)?$/)
  const parsedColor = parseColor(match?.[1] ?? value)

  return {
    id: `stop-${index}`,
    color: parsedColor.color,
    opacity: parsedColor.opacity,
    position: clampPercent(match?.[2] === undefined ? fallbackPosition : Number(match[2])),
  }
}

// Permite de 1 a N paradas (1 parada = cor sólida, visão simplificada).
const normalizeStops = (stops: GradientStop[]) => {
  if (stops.length === 0) {
    return defaultStops
  }

  return stops.map((stop) => ({
    ...stop,
    color: parseColor(stop.color).color,
    opacity: clampPercent(stop.opacity),
    position: clampPercent(stop.position),
  }))
}

const parseGradient = (value: string): ParsedGradient => {
  const trimmedValue = value.trim()
  const linearGradientMatch = trimmedValue.match(/^linear-gradient\((.*)\)$/i)

  if (!linearGradientMatch) {
    const parsedColor = parseColor(trimmedValue)

    return {
      angle: 180,
      stops: [
        { id: "stop-0", color: parsedColor.color, opacity: parsedColor.opacity, position: 0 },
      ],
    }
  }

  const args = splitGradientArgs(linearGradientMatch[1])
  const angleMatch = args[0]?.match(/^(-?\d+(?:\.\d+)?)deg$/i)
  const angle = angleMatch ? clampAngle(Number(angleMatch[1])) : 180
  const stopArgs = angleMatch ? args.slice(1) : args
  const fallbackStep = stopArgs.length > 1 ? 100 / (stopArgs.length - 1) : 100
  const stops = stopArgs.map((stop, index) => parseStop(stop, index, index * fallbackStep))

  return { angle, stops: normalizeStops(stops) }
}

const sortStops = (stops: GradientStop[]) => [...stops].sort((first, second) => first.position - second.position)

const formatGradient = (angle: number, stops: GradientStop[]) =>
  `linear-gradient(${clampAngle(angle)}deg, ${sortStops(stops)
    .map((stop) => `${formatStopColor(stop)} ${clampPercent(stop.position)}%`)
    .join(", ")})`

const createStopId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID()
  }

  return `stop-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function GradientPicker({
  value,
  onChange,
  disabled = false,
  commitOnDrag = true,
}: {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  commitOnDrag?: boolean
}) {
  const parsedValue = useMemo(() => parseGradient(value), [value])

  const [isOpen, setIsOpen] = useState(false)
  const [angle, setAngle] = useState(parsedValue.angle)
  const [stops, setStops] = useState(parsedValue.stops)
  const [activeStopId, setActiveStopId] = useState(parsedValue.stops[0]?.id ?? defaultStops[0].id)
  const [hexInput, setHexInput] = useState(() => formatStopColor(parsedValue.stops[0] ?? defaultStops[0]))
  const [positionInputs, setPositionInputs] = useState<Record<string, string>>(
    Object.fromEntries(parsedValue.stops.map((stop) => [stop.id, String(clampPercent(stop.position))]))
  )
  const [focusedPositionStopId, setFocusedPositionStopId] = useState<string | null>(null)
  const [dragMode, setDragMode] = useState<DragMode>(null)
  const angleDialRef = useRef<HTMLDivElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const colorSpaceRef = useRef<HTMLDivElement | null>(null)
  const hueTrackRef = useRef<HTMLDivElement | null>(null)
  const opacityTrackRef = useRef<HTMLDivElement | null>(null)
  const dragStateRef = useRef({ angle: parsedValue.angle, stops: parsedValue.stops })

  const isSingleColor = stops.length <= 1
  const activeStop = stops.find((stop) => stop.id === activeStopId) ?? stops[0] ?? defaultStops[0]
  const activeHsv = hexToHsv(activeStop.color)
  const colorSpaceThumb = { left: activeHsv[1], top: 100 - activeHsv[2] }

  // Na visão de cor única, o campo hex acompanha a cor atual, mas aceita
  // digitação livre (o valor controlado reverteria digitais parciais).
  useEffect(() => {
    if (isSingleColor) {
      setHexInput(formatStopColor(activeStop))
    }
  }, [activeStop.color, activeStop.opacity, isSingleColor])

  const trackBackground = useMemo(
    () => `linear-gradient(to right, ${sortStops(stops)
      .map((stop) => `${formatStopColor(stop)} ${clampPercent(stop.position)}%`)
      .join(", ")})`,
    [stops]
  )

  const gradientValue = useMemo(() => formatGradient(angle, stops), [angle, stops])
  const opacityGradient = useMemo(() => {
    const rgb = hexToRgb(activeStop.color) ?? [0, 0, 0]
    return `linear-gradient(to right, rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0), rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 1))`
  }, [activeStop.color])
  const activeStopColorValue = useMemo(() => formatStopColor(activeStop), [activeStop])

  const commitGradient = useCallback((nextAngle: number, nextStops: GradientStop[]) => {
    onChange(formatGradient(nextAngle, nextStops))
  }, [onChange])

  const setGradientState = useCallback((
    nextAngle: number,
    nextStops: GradientStop[],
    options: { shouldCommit?: boolean } = {},
  ) => {
    const normalizedStops = normalizeStops(nextStops)
    const focusedStopId = focusedPositionStopId

    dragStateRef.current = { angle: nextAngle, stops: normalizedStops }
    setAngle(nextAngle)
    setStops(normalizedStops)
    setPositionInputs((currentInputs) =>
      Object.fromEntries(
        normalizedStops.map((stop) => [
          stop.id,
          focusedStopId === stop.id ? (currentInputs[stop.id] ?? String(clampPercent(stop.position))) : String(clampPercent(stop.position)),
        ])
      )
    )

    if (options.shouldCommit ?? true) {
      // Uma parada só = cor sólida (emite o hex puro); mais de uma = degradê.
      if (normalizedStops.length <= 1) {
        onChange(formatStopColor(normalizedStops[0] ?? defaultStops[0]))
      } else {
        commitGradient(nextAngle, normalizedStops)
      }
    }
  }, [commitGradient, focusedPositionStopId, onChange])

  const updateActiveStop = useCallback((nextStop: Partial<GradientStop>, options: { shouldCommit?: boolean } = {}) => {
    const nextStops = dragStateRef.current.stops.map((stop) =>
      stop.id === activeStopId
        ? {
          ...stop,
          ...nextStop,
          opacity: nextStop.opacity === undefined ? stop.opacity : clampPercent(nextStop.opacity),
          position: nextStop.position === undefined ? stop.position : clampPercent(nextStop.position),
        }
        : stop
    )

    setGradientState(dragStateRef.current.angle, nextStops, options)
  }, [activeStopId, setGradientState])

  const updateStopPosition = useCallback((stopId: string, clientX: number, shouldCommit: boolean) => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect) {
      return
    }

    const position = clampPercent(((clientX - rect.left) / rect.width) * 100)
    const nextStops = dragStateRef.current.stops.map((stop) => (stop.id === stopId ? { ...stop, position } : stop))

    setGradientState(dragStateRef.current.angle, nextStops, { shouldCommit })
  }, [setGradientState])

  const updateAngleFromPoint = useCallback((clientX: number, clientY: number, shouldCommit: boolean) => {
    const rect = angleDialRef.current?.getBoundingClientRect()
    if (!rect) {
      return
    }

    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    const nextAngle = clampAngle((Math.atan2(clientY - centerY, clientX - centerX) * 180) / Math.PI + 90)
    setGradientState(nextAngle, dragStateRef.current.stops, { shouldCommit })
  }, [setGradientState])

  const updateColorSpace = useCallback((clientX: number, clientY: number, shouldCommit: boolean) => {
    const rect = colorSpaceRef.current?.getBoundingClientRect()
    if (!rect) {
      return
    }

    const saturation = clampPercent(((clientX - rect.left) / rect.width) * 100)
    const brightness = clampPercent(100 - ((clientY - rect.top) / rect.height) * 100)
    updateActiveStop({ color: hsvToHex(hexToHsv(activeStop.color)[0], saturation, brightness) }, { shouldCommit })
  }, [activeStop.color, updateActiveStop])

  const updateHue = useCallback((clientX: number, shouldCommit: boolean) => {
    const rect = hueTrackRef.current?.getBoundingClientRect()
    if (!rect) {
      return
    }

    const hue = clampAngle(((clientX - rect.left) / rect.width) * 360)
    const [, saturation, brightness] = hexToHsv(activeStop.color)
    updateActiveStop({ color: hsvToHex(hue, saturation, brightness) }, { shouldCommit })
  }, [activeStop.color, updateActiveStop])

  const updateOpacity = useCallback((clientX: number, shouldCommit: boolean) => {
    const rect = opacityTrackRef.current?.getBoundingClientRect()
    if (!rect) {
      return
    }

    updateActiveStop({ opacity: clampPercent(((clientX - rect.left) / rect.width) * 100) }, { shouldCommit })
  }, [updateActiveStop])

  useEffect(() => {
    // Sincroniza com o valor externo apenas com o popover fechado. Durante a
    // edição (popover aberto), o estado interno é a fonte da verdade — assim
    // os commits não re-parseiam o valor e não "pulam" a seleção.
    if (dragMode || isOpen) {
      return
    }

    const frameId = window.requestAnimationFrame(() => {
      setAngle(parsedValue.angle)
      setStops(parsedValue.stops)
      dragStateRef.current = parsedValue

      if (!parsedValue.stops.some((stop) => stop.id === activeStopId)) {
        setActiveStopId(parsedValue.stops[0]?.id ?? defaultStops[0].id)
      }
    })

    return () => {
      window.cancelAnimationFrame(frameId)
    }
  }, [dragMode, isOpen, parsedValue])

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      if (!dragMode) {
        return
      }

      if (dragMode.type === "stop") {
        updateStopPosition(dragMode.id, event.clientX, commitOnDrag)
        return
      }

      if (dragMode.type === "angle") {
        updateAngleFromPoint(event.clientX, event.clientY, commitOnDrag)
        return
      }

      if (dragMode.type === "color-space") {
        updateColorSpace(event.clientX, event.clientY, commitOnDrag)
        return
      }

      if (dragMode.type === "hue") {
        updateHue(event.clientX, commitOnDrag)
        return
      }

      updateOpacity(event.clientX, commitOnDrag)
    }

    function handlePointerUp(event: PointerEvent) {
      if (!dragMode) {
        return
      }

      if (dragMode.type === "stop") {
        updateStopPosition(dragMode.id, event.clientX, true)
      } else if (dragMode.type === "angle") {
        updateAngleFromPoint(event.clientX, event.clientY, true)
      } else if (dragMode.type === "color-space") {
        updateColorSpace(event.clientX, event.clientY, true)
      } else if (dragMode.type === "hue") {
        updateHue(event.clientX, true)
      } else {
        updateOpacity(event.clientX, true)
      }

      setDragMode(null)
    }

    if (dragMode) {
      window.addEventListener("pointermove", handlePointerMove)
      window.addEventListener("pointerup", handlePointerUp)
    }

    return () => {
      window.removeEventListener("pointermove", handlePointerMove)
      window.removeEventListener("pointerup", handlePointerUp)
    }
  }, [commitOnDrag, dragMode, updateAngleFromPoint, updateColorSpace, updateHue, updateOpacity, updateStopPosition])

  const handleAngleChange = (nextValue: number) => {
    setGradientState(clampAngle(nextValue), stops)
  }

  const addStopAtPosition = (position: number) => {
    const nextStop: GradientStop = {
      id: createStopId(),
      color: activeStop.color,
      opacity: activeStop.opacity,
      position: clampPercent(position),
    }

    const nextStops = [...stops, nextStop]
    setActiveStopId(nextStop.id)
    setGradientState(angle, nextStops)

    return nextStop
  }

  const addColor = () => {
    if (stops.length > 1) {
      return
    }

    const base = stops[0] ?? defaultStops[0]
    const nextStop: GradientStop = {
      id: createStopId(),
      color: base.color,
      opacity: 100,
      position: 100,
    }

    setActiveStopId(nextStop.id)
    // Sem commit: a troca para a visão de degradê é apenas interna. O valor
    // (cor sólida) só muda quando o usuário de fato editar a segunda cor —
    // assim o re-parse do pai não desfaz a transição de visão.
    setGradientState(angle, [...stops, nextStop], { shouldCommit: false })
  }

  const removeActiveStop = () => {
    if (stops.length <= 1) {
      return
    }

    const nextStops = stops.filter((stop) => stop.id !== activeStop.id)
    setActiveStopId(nextStops[0]?.id ?? defaultStops[0].id)
    setGradientState(angle, nextStops)
  }

  const handleStopPositionInputChange = (stopId: string, nextValue: string) => {
    if (!/^\d{0,3}$/.test(nextValue)) {
      return
    }

    setPositionInputs((currentInputs) => ({ ...currentInputs, [stopId]: nextValue }))

    if (nextValue === "") {
      return
    }

    const nextPosition = clampPercent(Number(nextValue))
    const nextStops = dragStateRef.current.stops.map((stop) => (stop.id === stopId ? { ...stop, position: nextPosition } : stop))
    setGradientState(dragStateRef.current.angle, nextStops)
  }

  const commitStopPositionInput = (stopId: string) => {
    const rawValue = positionInputs[stopId]
    const currentStop = dragStateRef.current.stops.find((stop) => stop.id === stopId)

    if (!currentStop) {
      return
    }

    const nextPosition = rawValue === "" || rawValue === undefined ? clampPercent(currentStop.position) : clampPercent(Number(rawValue))
    const nextStops = dragStateRef.current.stops.map((stop) => (stop.id === stopId ? { ...stop, position: nextPosition } : stop))

    setPositionInputs((currentInputs) => ({ ...currentInputs, [stopId]: String(nextPosition) }))
    setGradientState(dragStateRef.current.angle, nextStops)
  }

  return (
    <Popover
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!disabled || !nextOpen) {
          setIsOpen(nextOpen)
        }
      }}
    >
      <PopoverTrigger
        render={<Button variant="outline" className="h-auto min-h-9 w-full justify-between py-2 text-left font-normal" disabled={disabled} />}
      >
        <div
          className="h-5 w-[130px] border border-border shadow-sm"
          style={{ background: isSingleColor ? formatStopColor(activeStop) : gradientValue }}
        />
        <ChevronDownIcon className="opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-[320px] bg-white p-4 text-neutral-950">
        {isSingleColor ? (
          <div className="flex flex-col gap-3">
            <div
              ref={colorSpaceRef}
              className={cn(
                "relative h-40 w-full",
                disabled ? "cursor-not-allowed opacity-60" : "cursor-crosshair",
              )}
              style={{
                background: `
                  linear-gradient(to top, rgba(0, 0, 0, 1), transparent),
                  linear-gradient(to right, rgba(255, 255, 255, 1), rgba(255, 0, 0, 0)),
                  hsl(${activeHsv[0]}, 100%, 50%)
                `,
              }}
              onPointerDown={(event) => {
                if (disabled) {
                  return
                }

                event.preventDefault()
                updateColorSpace(event.clientX, event.clientY, commitOnDrag)
                setDragMode({ type: "color-space" })
              }}
            >
              <div
                className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background shadow-md"
                style={{ left: `${colorSpaceThumb.left}%`, top: `${colorSpaceThumb.top}%`, backgroundColor: activeStop.color }}
              />
            </div>

            <div
              ref={hueTrackRef}
              className={cn(
                "relative h-3 w-full",
                disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
              )}
              style={{
                background:
                  "linear-gradient(to right, hsl(0, 100%, 50%), hsl(60, 100%, 50%), hsl(120, 100%, 50%), hsl(180, 100%, 50%), hsl(240, 100%, 50%), hsl(300, 100%, 50%), hsl(360, 100%, 50%))",
              }}
              onPointerDown={(event) => {
                if (disabled) {
                  return
                }

                event.preventDefault()
                updateHue(event.clientX, commitOnDrag)
                setDragMode({ type: "hue" })
              }}
            >
              <div className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/50 bg-background shadow" style={{ left: `${(activeHsv[0] / 360) * 100}%` }} />
            </div>

            <div className="flex items-center gap-2">
              <div aria-hidden="true" className="h-8 w-5 shrink-0 shadow-sm" style={{ backgroundColor: activeStopColorValue }} />
              <Input
                type="text"
                value={hexInput}
                onChange={(event) => {
                  const nextColor = event.target.value
                  setHexInput(nextColor)

                  const trimmed = nextColor.trim()
                  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
                    updateActiveStop({ color: trimmed.toUpperCase(), opacity: 100 })
                  }
                }}
                disabled={disabled}
                aria-label="Valor da cor em hexadecimal"
                className="h-8 flex-grow px-2 text-sm"
              />
            </div>

            <Button type="button" variant="outline" size="sm" className="w-full" disabled={disabled} onClick={addColor}>
              Adicionar cor
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Label htmlFor="gradient-angle-number" className="shrink-0">
                Angle
              </Label>
              <div
                ref={angleDialRef}
                role="slider"
                aria-label="Gradient angle"
                aria-valuemin={0}
                aria-valuemax={360}
                aria-valuenow={angle}
                tabIndex={disabled ? -1 : 0}
                className={cn(
                  "relative size-14 shrink-0 rounded-full border border-border bg-muted shadow-[inset_0_1px_4px_rgba(0,0,0,0.22)] outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  disabled ? "cursor-not-allowed opacity-60" : "cursor-grab active:cursor-grabbing"
                )}
                onPointerDown={(event) => {
                  if (disabled) {
                    return
                  }

                  event.preventDefault()
                  updateAngleFromPoint(event.clientX, event.clientY, commitOnDrag)
                  setDragMode({ type: "angle" })
                }}
                onKeyDown={(event) => {
                  if (disabled) {
                    return
                  }

                  if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
                    event.preventDefault()
                    handleAngleChange(angle - 1)
                  }

                  if (event.key === "ArrowRight" || event.key === "ArrowUp") {
                    event.preventDefault()
                    handleAngleChange(angle + 1)
                  }
                }}
              >
                <div className="absolute left-1/2 top-1/2 size-0" style={{ transform: `rotate(${angle}deg)` }}>
                  <div className="absolute bottom-0 left-1/2 h-[23px] w-[3px] -translate-x-1/2 rounded-full bg-foreground" />
                </div>
                <div className="absolute left-1/2 top-1/2 size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground" />
              </div>
              <div className="flex flex-1 items-center">
                <Input
                  id="gradient-angle-number"
                  type="number"
                  min="0"
                  max="360"
                  step="1"
                  value={angle}
                  onChange={(event) => handleAngleChange(Number(event.target.value))}
                  className="h-8 w-20 text-right"
                  disabled={disabled}
                />
              </div>
              <Button type="button" variant="destructive" size="icon-sm" onClick={removeActiveStop} disabled={disabled || stops.length <= 1} aria-label="Remove stop">
                <Trash2Icon />
              </Button>
            </div>

            <div
              ref={trackRef}
              className={cn("relative h-12 w-full border border-border shadow-inner", disabled ? "cursor-not-allowed opacity-60" : "cursor-copy")}
              style={{ background: trackBackground }}
              onPointerDown={(event) => {
                if (disabled || (event.target instanceof HTMLElement && event.target.dataset.gradientStop === "true")) {
                  return
                }

                event.preventDefault()

                const rect = trackRef.current?.getBoundingClientRect()
                if (!rect) {
                  return
                }

                const nextStop = addStopAtPosition(((event.clientX - rect.left) / rect.width) * 100)
                setDragMode({ type: "stop", id: nextStop.id })
              }}
            >
              {stops.map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  data-gradient-stop="true"
                  className={cn(
                    "absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background shadow-md outline-none ring-offset-background transition-transform focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    activeStopId === stop.id ? "scale-110 ring-2 ring-ring" : "hover:scale-105"
                  )}
                  style={{ left: `${clampPercent(stop.position)}%`, backgroundColor: formatStopColor(stop) }}
                  disabled={disabled}
                  aria-label={`Gradient stop ${clampPercent(stop.position)} percent`}
                  onPointerDown={(event) => {
                    event.stopPropagation()
                    setActiveStopId(stop.id)
                    setDragMode({ type: "stop", id: stop.id })
                  }}
                  onClick={() => setActiveStopId(stop.id)}
                />
              ))}
            </div>

            <div className="relative h-12 w-full">
              {stops.map((stop) => (
                <div
                  key={`${stop.id}-position-input`}
                  className={cn(
                    "absolute top-0 flex -translate-x-1/2 flex-col items-center gap-1",
                    activeStopId === stop.id ? "z-20" : "z-10"
                  )}
                  style={{ left: `${clampPercent(stop.position)}%` }}
                >
                  <div aria-hidden="true" className="h-2 w-px bg-border" />
                  <div className="flex items-center gap-0.5 rounded border border-border bg-background px-1 py-0.5 shadow-sm">
                    <Input
                      type="text"
                      inputMode="numeric"
                      value={positionInputs[stop.id] ?? String(clampPercent(stop.position))}
                      onFocus={() => setFocusedPositionStopId(stop.id)}
                      onBlur={() => {
                        commitStopPositionInput(stop.id)
                        setFocusedPositionStopId((currentId) => (currentId === stop.id ? null : currentId))
                      }}
                      onChange={(event) => handleStopPositionInputChange(stop.id, event.target.value)}
                      onClick={() => setActiveStopId(stop.id)}
                      disabled={disabled}
                      aria-label={`Stop position for ${clampPercent(stop.position)} percent`}
                      className="h-4 w-7 border-0 px-0 text-center !text-[10px] leading-none shadow-none focus-visible:ring-0 md:!text-[10px]"
                    />
                    <span className="text-[10px] leading-none text-muted-foreground">%</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              <div
                ref={colorSpaceRef}
                className="relative h-40 w-full cursor-crosshair overflow-hidden"
                style={{
                  background: `
                    linear-gradient(to top, rgba(0, 0, 0, 1), transparent),
                    linear-gradient(to right, rgba(255, 255, 255, 1), rgba(255, 0, 0, 0)),
                    hsl(${activeHsv[0]}, 100%, 50%)
                  `,
                }}
                onPointerDown={(event) => {
                  if (disabled) {
                    return
                  }

                  event.preventDefault()
                  updateColorSpace(event.clientX, event.clientY, commitOnDrag)
                  setDragMode({ type: "color-space" })
                }}
              >
                <div
                  className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background shadow-md"
                  style={{ left: `${colorSpaceThumb.left}%`, top: `${colorSpaceThumb.top}%`, backgroundColor: activeStop.color }}
                />
              </div>

              <div
                ref={hueTrackRef}
                className="relative h-3 w-full cursor-pointer "
                style={{
                  background:
                    "linear-gradient(to right, hsl(0, 100%, 50%), hsl(60, 100%, 50%), hsl(120, 100%, 50%), hsl(180, 100%, 50%), hsl(240, 100%, 50%), hsl(300, 100%, 50%), hsl(360, 100%, 50%))",
                }}
                onPointerDown={(event) => {
                  if (disabled) {
                    return
                  }

                  event.preventDefault()
                  updateHue(event.clientX, commitOnDrag)
                  setDragMode({ type: "hue" })
                }}
              >
                <div className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/50 bg-background shadow" style={{ left: `${(activeHsv[0] / 360) * 100}%` }} />
              </div>

              <div className="flex items-center gap-2">
                <div aria-hidden="true" className="h-8 w-5 shrink-0 shadow-sm" style={{ backgroundColor: activeStopColorValue }} />
                <Input
                  type="text"
                  value={activeStopColorValue}
                  onChange={(event) => {
                    const nextColor = event.target.value.trim()

                    if (/^#[0-9A-Fa-f]{6}$/.test(nextColor) || /^rgba?\(/i.test(nextColor)) {
                      const parsedColor = parseColor(nextColor)
                      updateActiveStop({ color: parsedColor.color, opacity: parsedColor.opacity })
                    }
                  }}
                  disabled={disabled}
                  aria-label="Stop color value"
                  className="h-8 flex-grow px-2 text-sm"
                />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="gradient-stop-opacity">Opacity</Label>
                  <Input
                    id="gradient-stop-opacity"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={activeStop.opacity}
                    onChange={(event) => updateActiveStop({ opacity: Number(event.target.value) })}
                    className="h-8 w-20 text-right"
                    disabled={disabled}
                  />
                </div>
                <div
                  ref={opacityTrackRef}
                  role="slider"
                  aria-label="Stop opacity"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={activeStop.opacity}
                  tabIndex={disabled ? -1 : 0}
                  className="relative h-3 w-full cursor-pointer border border-border focus:outline-none focus:ring-2 focus:ring-ring/50"
                  style={{
                    backgroundColor: "#fff",
                    backgroundImage: `
                      ${opacityGradient},
                      linear-gradient(45deg, #d4d4d8 25%, transparent 25%),
                      linear-gradient(-45deg, #d4d4d8 25%, transparent 25%),
                      linear-gradient(45deg, transparent 75%, #d4d4d8 75%),
                      linear-gradient(-45deg, transparent 75%, #d4d4d8 75%)
                    `,
                    backgroundSize: "100% 100%, 8px 8px, 8px 8px, 8px 8px, 8px 8px",
                    backgroundPosition: "0 0, 0 0, 0 4px, 4px -4px, -4px 0",
                  }}
                  onPointerDown={(event) => {
                    if (disabled) {
                      return
                    }

                    event.preventDefault()
                    updateOpacity(event.clientX, commitOnDrag)
                    setDragMode({ type: "opacity" })
                  }}
                >
                  <div className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/50 bg-background shadow" style={{ left: `${activeStop.opacity}%` }} />
                </div>
              </div>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

export default GradientPicker
