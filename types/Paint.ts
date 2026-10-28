// Representa qualquer "tinta" do tema do perfil: uma cor sólida ou um degradê linear.
// Todas as cores definíveis pelo usuário usam este formato.

export type ColorStop = {
  color: string; // #RRGGBB
  position: number; // 0 a 100
};

export type Paint =
  | { type: "color"; value: string } // '#RRGGBB'
  | { type: "gradient"; angle: number; stops: ColorStop[] }; // ângulo em graus (0-360)

// Fundo (página inteira ou card do post): além de cor/degradê, pode ser uma imagem.
export type Background = Paint | { type: "image"; url: string };
