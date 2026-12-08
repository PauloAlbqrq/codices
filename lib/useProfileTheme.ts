"use client";

import type React from "react";

import useUiStore from "@/storage/uiStore";
import { backgroundToCss } from "@/lib/paint";
import type { Background } from "@/types/Paint";
import {
  borderRadiusClass,
  cardRadiusClass,
  fontFamilyFor,
  paintToSolidColor,
} from "@/lib/profileTheme";

// Estilo atual da interface, derivado do estilo do perfil guardado na uiStore.
// Todas as propriedades são opcionais: sem estilo de perfil, a interface usa o
// visual padrão do app.

// Fundos (página e card de post): imagem cobre o elemento (sem repetição),
// cor/degradê viram `background` direto.
function backgroundToStyle(background: Background): React.CSSProperties {
  if (background.type === "image") {
    return {
      backgroundImage: `url("${background.url}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    };
  }

  return { background: backgroundToCss(background) };
}

export type ProfileTheme = {
  backgroundStyle?: React.CSSProperties;
  cardBackgroundStyle?: React.CSSProperties;
  textColor?: string;
  postTextColor?: string;
  headerBackgroundCss?: string;
  accentColor?: string;
  buttonBackgroundCss?: string;
  buttonTextColor?: string;
  borderColor?: string;
  radiusClass?: string;
  cardRadiusClass?: string;
  fontFamily?: string;
};

export function useProfileTheme(): ProfileTheme {
  const styles = useUiStore((state) => state.profileStyles);

  if (!styles) {
    return {};
  }

  return {
    backgroundStyle: backgroundToStyle(styles.background),
    cardBackgroundStyle: backgroundToStyle(styles.cardBackground),
    textColor: paintToSolidColor(styles.textColor),
    postTextColor: paintToSolidColor(styles.postTextColor),
    headerBackgroundCss: backgroundToCss(styles.headerColor),
    accentColor: paintToSolidColor(styles.accentColor),
    buttonBackgroundCss: backgroundToCss(styles.buttonColor),
    buttonTextColor: paintToSolidColor(styles.buttonTextColor),
    borderColor: paintToSolidColor(styles.borderColor),
    radiusClass: borderRadiusClass(styles.borderRadius),
    cardRadiusClass: cardRadiusClass(styles.borderRadius),
    fontFamily: fontFamilyFor(styles.fontChoice),
  };
}
