-- Cor do texto do card do post, separada da cor de texto geral do perfil.
ALTER TABLE "profile_styles" ADD COLUMN "post_text_color" jsonb DEFAULT '{"type":"color","value":"#111111"}'::jsonb NOT NULL;
