import type { Paint } from "@/types/Paint";

// Helpers para aplicar o estilo de perfil (ProfileStyles) à interface.

// Propriedades CSS de "color" não aceitam degradê: usa a primeira cor.
export function paintToSolidColor(paint: Paint): string {
  if (paint.type === "color") {
    return paint.value;
  }

  const first = (paint as { stops?: Array<{ color?: string }> }).stops?.[0];
  if (first?.color) {
    return first.color;
  }

  // Formato legado (degradê em `value` sem `stops`): extrai a primeira cor.
  const legacyValue = (paint as { value?: unknown }).value;
  if (typeof legacyValue === "string") {
    const match = legacyValue.match(/#[0-9A-Fa-f]{6}/);
    if (match) {
      return match[0].toUpperCase();
    }
  }

  return "#000000";
}

const BORDER_RADIUS_CLASS: Record<string, string> = {
  square: "rounded-none",
  soft: "rounded-md",
  rounded: "rounded-xl",
  pill: "rounded-full",
};

// Arredondamento de BOTÕES: "pill" vira pílula.
export function borderRadiusClass(choice: string): string {
  return BORDER_RADIUS_CLASS[choice] ?? "rounded-none";
}

// Arredondamento dos DEMAIS elementos (cards etc.): no modo "pill", só os
// botões ficam em pílula — os demais elementos usam "rounded".
export function cardRadiusClass(choice: string): string {
  const effective = choice === "pill" ? "rounded" : choice;
  return BORDER_RADIUS_CLASS[effective] ?? "rounded-none";
}

const FONT_FAMILIES: Record<string, string> = {
  serif: "Georgia, 'Times New Roman', serif",
  monospace: "ui-monospace, 'JetBrains Mono', 'Cascadia Code', monospace",
  rounded:
    "ui-rounded, Quicksand, Comfortaa, 'Arial Rounded MT', 'Comic Sans MS', sans-serif",
  elegant: "Palatino, 'Palatino Linotype', 'Book Antiqua', Georgia, serif",
};

export function fontFamilyFor(choice: string): string | undefined {
  return FONT_FAMILIES[choice];
}
