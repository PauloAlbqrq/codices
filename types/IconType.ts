// Estilos de ícone disponíveis. Fonte de verdade dos valores aceitos
// pelo campo `iconStyle` do perfil (db/schema.ts importa daqui).
export const iconStyles = ["haiku", "pixelitos", "tabler"] as const;

type IconType = (typeof iconStyles)[number];

export default IconType;
