-- Cor de fundo do header (topo das páginas), definível pelo perfil.
-- O padrão #06B6D4 corresponde ao cyan-500 atual do header.
ALTER TABLE "profile_styles" ADD COLUMN "header_color" jsonb DEFAULT '{"type":"color","value":"#06B6D4"}'::jsonb NOT NULL;
