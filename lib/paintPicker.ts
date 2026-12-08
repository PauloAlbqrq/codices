import type { Paint } from "@/types/Paint";

// Conversão entre o formato de cor do backend (Paint: cor sólida ou degradê)
// e o valor usado no frontend (agora sempre "#RRGGBB" — o seletor só permite
// uma cor).
//
// O Paint não suporta transparência (só #RRGGBB por parada), então:
// - paradas totalmente transparentes são descartadas;
// - paradas semitransparentes são compostas sobre a vizinha opaca;
// - degradê com uma única cor restante vira cor sólida.

type ParsedStop = {
  color: string; // #RRGGBB
  opacity: number; // 0-100
  position: number; // 0-100
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const rgbToHex = (red: number, green: number, blue: number) =>
  `#${[red, green, blue]
    .map((channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;

const hexToRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

function parseColorToken(token: string): Pick<ParsedStop, "color" | "opacity"> {
  const value = token.trim();

  const hex8 = value.match(/^#([0-9A-Fa-f]{6})([0-9A-Fa-f]{2})$/);
  if (hex8) {
    return {
      color: `#${hex8[1].toUpperCase()}`,
      opacity: clamp(Math.round((parseInt(hex8[2], 16) / 255) * 100), 0, 100),
    };
  }

  if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
    return { color: value.toUpperCase(), opacity: 100 };
  }

  const rgba = value.match(
    /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+))?\s*\)$/i,
  );
  if (rgba) {
    const alpha = rgba[4] === undefined ? 1 : Number(rgba[4]);
    return {
      color: rgbToHex(Number(rgba[1]), Number(rgba[2]), Number(rgba[3])),
      opacity: clamp(Math.round(alpha * 100), 0, 100),
    };
  }

  return { color: "#000000", opacity: 100 };
}

function splitTopLevel(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];

    if (char === "(") {
      depth += 1;
    }

    if (char === ")") {
      depth = Math.max(depth - 1, 0);
    }

    if (char === "," && depth === 0) {
      parts.push(value.slice(start, index).trim());
      start = index + 1;
    }
  }

  parts.push(value.slice(start).trim());

  return parts.filter(Boolean);
}

function parseGradientValue(value: string): { angle: number; stops: ParsedStop[] } {
  const match = value.trim().match(/^linear-gradient\((.*)\)$/i);

  if (!match) {
    const parsed = parseColorToken(value);
    return { angle: 180, stops: [{ ...parsed, position: 0 }] };
  }

  const args = splitTopLevel(match[1]);
  const angleMatch = args[0]?.match(/^(-?\d+(?:\.\d+)?)deg$/i);
  const rawAngle = angleMatch ? Number(angleMatch[1]) : 180;
  const angle = ((Math.round(rawAngle) % 360) + 360) % 360;
  const stopArgs = angleMatch ? args.slice(1) : args;
  const fallbackStep = stopArgs.length > 1 ? 100 / (stopArgs.length - 1) : 100;

  const stops = stopArgs.map((stop, index) => {
    const stopMatch = stop.match(/^(.*?)(?:\s+(-?\d+(?:\.\d+)?)%)?$/);
    const parsed = parseColorToken(stopMatch?.[1] ?? stop);
    const position =
      stopMatch?.[2] === undefined
        ? index * fallbackStep
        : clamp(Number(stopMatch[2]), 0, 100);

    return { ...parsed, position: Math.round(position) };
  });

  return { angle, stops };
}

function compositeOver(topColor: string, baseColor: string, opacity: number): string {
  const alpha = clamp(opacity, 0, 100) / 100;
  const [topRed, topGreen, topBlue] = hexToRgb(topColor);
  const [baseRed, baseGreen, baseBlue] = hexToRgb(baseColor);

  return rgbToHex(
    baseRed * (1 - alpha) + topRed * alpha,
    baseGreen * (1 - alpha) + topGreen * alpha,
    baseBlue * (1 - alpha) + topBlue * alpha,
  );
}

// Converte um Paint para o valor CSS consumido pelo seletor de cor
// ("#RRGGBB" para cor sólida ou "linear-gradient(...)" para degradê).
export function paintToPickerValue(paint: Paint): string {
  if (paint.type === "color") {
    return paint.value;
  }

  // Formato legado: degradê sem `stops` já é uma string CSS pronta.
  if (!Array.isArray((paint as { stops?: unknown }).stops)) {
    const legacyValue = (paint as { value?: unknown }).value;
    return typeof legacyValue === "string" ? legacyValue : "#000000";
  }

  const stops = [...paint.stops]
    .sort((first, second) => first.position - second.position)
    .map((stop) => `${stop.color} ${stop.position}%`)
    .join(", ");

  return `linear-gradient(${paint.angle}deg, ${stops})`;
}

// Converte o valor do seletor (hex) em Paint para enviar ao backend.
export function pickerValueToPaint(value: string): Paint {
  const { angle, stops } = parseGradientValue(value);

  const opaqueStops = stops.filter((stop) => stop.opacity === 100);

  const resolved = stops
    .filter((stop) => stop.opacity > 0)
    .map((stop) => {
      if (stop.opacity === 100) {
        return stop;
      }

      const base =
        opaqueStops.find((candidate) => candidate.position > stop.position) ??
        [...opaqueStops]
          .reverse()
          .find((candidate) => candidate.position < stop.position) ?? {
          color: "#FFFFFF",
        };

      return {
        color: compositeOver(stop.color, base.color, stop.opacity),
        opacity: 100,
        position: stop.position,
      };
    });

  if (resolved.length === 0) {
    const fallback = stops[0] ?? { color: "#000000" };
    return { type: "color", value: fallback.color };
  }

  // Uma única cor no "degradê" = cor sólida.
  if (new Set(resolved.map((stop) => stop.color)).size === 1) {
    return { type: "color", value: resolved[0].color };
  }

  const sorted = [...resolved].sort((first, second) => first.position - second.position);

  return {
    type: "gradient",
    angle,
    stops: sorted
      .slice(0, 12)
      .map((stop) => ({ color: stop.color, position: stop.position })),
  };
}
