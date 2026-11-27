"use client"

import { useEffect, useState } from "react";
import Link from "next/link";

import { api } from "@/lib/apiFetch";
import { getApiErrorMessage } from "@/lib/apiErrors";
import {
  paintToPickerValue,
  pickerValueToPaint,
} from "@/lib/paintPicker";
import { cn } from "@/lib/utils";
import type { Background, Paint } from "@/types/Paint";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldDescription, FieldError } from "@/components/ui/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { GradientPicker } from "@/components/ui/gradient-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import useUserStore from "@/storage/userStore";

type MeStyles = {
  background: Background;
  cardBackground: Background;
  textColor: Paint;
  postTextColor: Paint;
  headerColor: Paint;
  accentColor: Paint;
  buttonColor: Paint;
  buttonTextColor: Paint;
  borderColor: Paint;
  borderRadius: string;
  fontChoice: string;
  iconStyle: string;
};

type MeProfileResponse = {
  user: { id: string; email: string; createdAt: string };
  profile: {
    handle: string;
    displayName: string;
    bio: string | null;
    avatarUrl: string | null;
    bannerUrl: string | null;
  };
  styles: MeStyles;
};

type ProfilePatchResponse = {
  handle: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  updatedAt: string;
};

const PAINT_FIELDS = [
  { key: "background", label: "Fundo da página" },
  { key: "cardBackground", label: "Fundo do card" },
  { key: "headerColor", label: "Cor do header" },
  { key: "textColor", label: "Cor do texto" },
  { key: "postTextColor", label: "Cor do texto do post" },
  { key: "accentColor", label: "Cor de destaque" },
  { key: "buttonColor", label: "Cor do botão" },
  { key: "buttonTextColor", label: "Cor do texto do botão" },
  { key: "borderColor", label: "Cor da borda" },
] as const;

type PaintKey = (typeof PAINT_FIELDS)[number]["key"];
type PaintValues = Record<PaintKey, string>;

const BORDER_RADIUS_OPTIONS = [
  { value: "square", label: "Quadrado" },
  { value: "soft", label: "Suave" },
  { value: "rounded", label: "Arredondado" },
  { value: "pill", label: "Pílula" },
] as const;

const FONT_OPTIONS = [
  { value: "default", label: "Padrão" },
  { value: "serif", label: "Serifada" },
  { value: "monospace", label: "Monoespaçada" },
  { value: "rounded", label: "Arredondada" },
  { value: "elegant", label: "Elegante" },
] as const;

const ICON_STYLE_OPTIONS = [
  { value: "haiku", label: "Haiku" },
  { value: "pixelitos", label: "Pixelitos" },
  { value: "tabler", label: "Tabler" },
] as const;

const selectClassName =
  "h-8 w-full min-w-0 rounded-none border border-input bg-transparent px-2.5 py-1 text-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 md:text-xs dark:bg-input/30";

const borderRadiusClass: Record<string, string> = {
  square: "rounded-none",
  soft: "rounded-md",
  rounded: "rounded-xl",
  pill: "rounded-full",
};

const IMAGE_ACCEPT = "image/jpeg,image/png,image/gif,image/webp,image/avif";

export default function ProfileEditor() {
  const setProfile = useUserStore((state) => state.setProfile);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profileData, setProfileData] = useState<MeProfileResponse | null>(null);

  // Dados do perfil
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  // Estilos
  const [paints, setPaints] = useState<PaintValues>({
    background: "#FFFFFF",
    cardBackground: "#FFFFFF",
    headerColor: "#06B6D4",
    textColor: "#111111",
    postTextColor: "#111111",
    accentColor: "#4F46E5",
    buttonColor: "#4F46E5",
    buttonTextColor: "#FFFFFF",
    borderColor: "#E5E7EB",
  });
  const [borderRadius, setBorderRadius] = useState("soft");
  const [fontChoice, setFontChoice] = useState("default");
  const [iconStyle, setIconStyle] = useState("haiku");
  const [backgroundKind, setBackgroundKind] = useState<"color" | "image">("color");
  const [backgroundImageUrl, setBackgroundImageUrl] = useState("");
  const [cardBackgroundKind, setCardBackgroundKind] = useState<"color" | "image">("color");
  const [cardBackgroundImageUrl, setCardBackgroundImageUrl] = useState("");
  const [isUploadingBackground, setIsUploadingBackground] = useState(false);
  const [isUploadingCardBackground, setIsUploadingCardBackground] = useState(false);
  const [backgroundUploadError, setBackgroundUploadError] = useState<string | null>(null);
  const [isSavingStyles, setIsSavingStyles] = useState(false);
  const [stylesError, setStylesError] = useState<string | null>(null);
  const [stylesSaved, setStylesSaved] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const { data } = await api.get<MeProfileResponse>("/auth/me", {
          signal: controller.signal,
        });

        setProfileData(data);
        setDisplayName(data.profile.displayName);
        setBio(data.profile.bio ?? "");
        setAvatarUrl(data.profile.avatarUrl ?? "");
        setBannerUrl(data.profile.bannerUrl ?? "");
        setBackgroundKind(data.styles.background.type === "image" ? "image" : "color");
        setBackgroundImageUrl(
          data.styles.background.type === "image" ? data.styles.background.url : "",
        );
        setCardBackgroundKind(data.styles.cardBackground.type === "image" ? "image" : "color");
        setCardBackgroundImageUrl(
          data.styles.cardBackground.type === "image" ? data.styles.cardBackground.url : "",
        );
        setPaints({
          background:
            data.styles.background.type === "image"
              ? "#FFFFFF"
              : paintToPickerValue(data.styles.background),
          cardBackground:
            data.styles.cardBackground.type === "image"
              ? "#FFFFFF"
              : paintToPickerValue(data.styles.cardBackground),
          textColor: paintToPickerValue(data.styles.textColor),
          postTextColor: paintToPickerValue(data.styles.postTextColor),
          headerColor: paintToPickerValue(data.styles.headerColor),
          accentColor: paintToPickerValue(data.styles.accentColor),
          buttonColor: paintToPickerValue(data.styles.buttonColor),
          buttonTextColor: paintToPickerValue(data.styles.buttonTextColor),
          borderColor: paintToPickerValue(data.styles.borderColor),
        });
        setBorderRadius(data.styles.borderRadius);
        setFontChoice(data.styles.fontChoice);
        setIconStyle(data.styles.iconStyle);
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setLoadError(getApiErrorMessage(requestError));
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      controller.abort();
    };
  }, []);

  function setPaint(key: PaintKey, value: string) {
    setPaints((current) => ({ ...current, [key]: value }));
  }

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSavingProfile) {
      return;
    }

    const trimmedDisplayName = displayName.trim();
    if (!trimmedDisplayName) {
      setProfileError("Nome de exibição é obrigatório");
      return;
    }

    setProfileError(null);
    setProfileSaved(false);
    setIsSavingProfile(true);

    try {
      const { data } = await api.patch<ProfilePatchResponse>("/me/profile", {
        displayName: trimmedDisplayName,
        bio: bio.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
        bannerUrl: bannerUrl.trim() || null,
      });

      setProfile({
        handle: data.handle,
        displayName: data.displayName,
        bio: data.bio,
        avatarUrl: data.avatarUrl,
        bannerUrl: data.bannerUrl,
      });
      setProfileSaved(true);
    } catch (requestError) {
      setProfileError(getApiErrorMessage(requestError));
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleSaveStyles() {
    if (isSavingStyles) {
      return;
    }

    setStylesError(null);
    setStylesSaved(false);
    setIsSavingStyles(true);

    try {
      const { data } = await api.patch<MeStyles>("/me/styles", {
        background:
          backgroundKind === "image"
            ? { type: "image", url: backgroundImageUrl }
            : pickerValueToPaint(paints.background),
        cardBackground:
          cardBackgroundKind === "image"
            ? { type: "image", url: cardBackgroundImageUrl }
            : pickerValueToPaint(paints.cardBackground),
        textColor: pickerValueToPaint(paints.textColor),
        postTextColor: pickerValueToPaint(paints.postTextColor),
        headerColor: pickerValueToPaint(paints.headerColor),
        accentColor: pickerValueToPaint(paints.accentColor),
        buttonColor: pickerValueToPaint(paints.buttonColor),
        buttonTextColor: pickerValueToPaint(paints.buttonTextColor),
        borderColor: pickerValueToPaint(paints.borderColor),
        borderRadius,
        fontChoice,
        iconStyle,
      });

      // Reflete a verdade do servidor nos campos.
      setBackgroundKind(data.background.type === "image" ? "image" : "color");
      setBackgroundImageUrl(
        data.background.type === "image" ? data.background.url : "",
      );
      setCardBackgroundKind(data.cardBackground.type === "image" ? "image" : "color");
      setCardBackgroundImageUrl(
        data.cardBackground.type === "image" ? data.cardBackground.url : "",
      );
      setPaints({
        background:
          data.background.type === "image" ? "#FFFFFF" : paintToPickerValue(data.background),
        cardBackground:
          data.cardBackground.type === "image" ? "#FFFFFF" : paintToPickerValue(data.cardBackground),
        textColor: paintToPickerValue(data.textColor),
        postTextColor: paintToPickerValue(data.postTextColor),
        headerColor: paintToPickerValue(data.headerColor),
        accentColor: paintToPickerValue(data.accentColor),
        buttonColor: paintToPickerValue(data.buttonColor),
        buttonTextColor: paintToPickerValue(data.buttonTextColor),
        borderColor: paintToPickerValue(data.borderColor),
      });
      setBorderRadius(data.borderRadius);
      setFontChoice(data.fontChoice);
      setIconStyle(data.iconStyle);
      setStylesSaved(true);
    } catch (requestError) {
      setStylesError(getApiErrorMessage(requestError));
    } finally {
      setIsSavingStyles(false);
    }
  }

  async function handleImageUpload(file: File | null, kind: "avatar" | "banner") {
    if (!file) {
      return;
    }

    if (kind === "avatar") {
      setIsUploadingAvatar(true);
    } else {
      setIsUploadingBanner(true);
    }
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await api.post<{ url: string }>("/uploads", formData);

      if (kind === "avatar") {
        setAvatarUrl(data.url);
      } else {
        setBannerUrl(data.url);
      }
    } catch (requestError) {
      setUploadError(getApiErrorMessage(requestError));
    } finally {
      if (kind === "avatar") {
        setIsUploadingAvatar(false);
      } else {
        setIsUploadingBanner(false);
      }
    }
  }

  async function handleBackgroundUpload(
    file: File | null,
    target: "background" | "cardBackground",
  ) {
    if (!file) {
      return;
    }

    const isBackground = target === "background";
    if (isBackground) {
      setIsUploadingBackground(true);
    } else {
      setIsUploadingCardBackground(true);
    }
    setBackgroundUploadError(null);

    try {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await api.post<{ url: string }>("/uploads", formData);

      if (isBackground) {
        setBackgroundImageUrl(data.url);
        setBackgroundKind("image");
      } else {
        setCardBackgroundImageUrl(data.url);
        setCardBackgroundKind("image");
      }
    } catch (requestError) {
      setBackgroundUploadError(getApiErrorMessage(requestError));
    } finally {
      if (isBackground) {
        setIsUploadingBackground(false);
      } else {
        setIsUploadingCardBackground(false);
      }
    }
  }

  if (isLoading) {
    return (
      <Card className="mx-auto my-auto w-full max-w-md">
        <CardHeader>
          <CardTitle>Personalizar perfil</CardTitle>
          <CardDescription>Carregando suas informações...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (loadError || !profileData) {
    return (
      <Card className="mx-auto my-auto w-full max-w-md">
        <CardHeader>
          <CardTitle>Personalizar perfil</CardTitle>
          <CardDescription>Não foi possível carregar seu perfil</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <FieldError>
            {loadError ??
              "Verifique se você está logado e tente novamente."}
          </FieldError>
          <Link href="/login" className={cn(buttonVariants(), "w-full")}>
            Ir para o login
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 pt-16">
      <Card>
        <CardHeader>
          <CardTitle>Personalizar perfil</CardTitle>
          <CardDescription>
            @{profileData.profile.handle} — o handle não pode ser alterado
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dados do perfil</CardTitle>
          <CardDescription>Nome, bio e imagens exibidas no seu perfil</CardDescription>
        </CardHeader>
        <CardContent>
          <form id="profileForm" onSubmit={handleSaveProfile} noValidate>
            <div className="flex flex-col gap-4">
              <div className="grid gap-2">
                <Label htmlFor="displayName">Nome de exibição</Label>
                <Input
                  id="displayName"
                  name="displayName"
                  type="text"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  aria-invalid={Boolean(profileError)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  name="bio"
                  placeholder="Conte um pouco sobre você"
                  className="min-h-24 resize-y"
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                />
                <FieldDescription>Até 500 caracteres</FieldDescription>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="avatarFile">Avatar</Label>
                <div className="flex items-center gap-3">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Avatar atual"
                      className="h-14 w-14 shrink-0 rounded-full border border-border object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="h-14 w-14 shrink-0 rounded-full border border-dashed border-border bg-muted"
                    />
                  )}
                  <input
                    id="avatarFile"
                    name="avatarFile"
                    type="file"
                    accept={IMAGE_ACCEPT}
                    disabled={isUploadingAvatar}
                    className="block w-full min-w-0 text-xs file:mr-2 file:h-6 file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-foreground"
                    onChange={(event) => {
                      void handleImageUpload(event.target.files?.[0] ?? null, "avatar");
                      event.target.value = "";
                    }}
                  />
                  {avatarUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setAvatarUrl("")}
                      disabled={isUploadingAvatar}
                    >
                      Remover
                    </Button>
                  )}
                </div>
                {isUploadingAvatar && <FieldDescription>Enviando imagem...</FieldDescription>}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="bannerFile">Banner</Label>
                <div className="flex items-center gap-3">
                  {bannerUrl ? (
                    <img
                      src={bannerUrl}
                      alt="Banner atual"
                      className="h-14 w-24 shrink-0 rounded-md border border-border object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="h-14 w-24 shrink-0 rounded-md border border-dashed border-border bg-muted"
                    />
                  )}
                  <input
                    id="bannerFile"
                    name="bannerFile"
                    type="file"
                    accept={IMAGE_ACCEPT}
                    disabled={isUploadingBanner}
                    className="block w-full min-w-0 text-xs file:mr-2 file:h-6 file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-foreground"
                    onChange={(event) => {
                      void handleImageUpload(event.target.files?.[0] ?? null, "banner");
                      event.target.value = "";
                    }}
                  />
                  {bannerUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setBannerUrl("")}
                      disabled={isUploadingBanner}
                    >
                      Remover
                    </Button>
                  )}
                </div>
                {isUploadingBanner && <FieldDescription>Enviando imagem...</FieldDescription>}
              </div>
              <FieldDescription>
                As imagens são enviadas para o servidor do Codices (JPEG, PNG, GIF, WebP
                ou AVIF, até 5 MB) e valem ao salvar os dados.
              </FieldDescription>
              {uploadError && <FieldError>{uploadError}</FieldError>}
              {profileError && <FieldError>{profileError}</FieldError>}
              {profileSaved && (
                <p className="text-xs font-medium text-green-600 dark:text-green-400">
                  Perfil salvo com sucesso
                </p>
              )}
            </div>
          </form>
        </CardContent>
        <CardFooter>
          <Button
            form="profileForm"
            type="submit"
            className="w-full"
            disabled={isSavingProfile}
          >
            {isSavingProfile ? "Salvando..." : "Salvar dados"}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Aparência</CardTitle>
          <CardDescription>
            Cada cor aceita cor sólida ou degradê — use "Adicionar cor" no seletor
            para criar um degradê. Os fundos da página e do card também aceitam
            uma imagem
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {PAINT_FIELDS.map(({ key, label }) => {
              if (key === "background") {
                return (
                  <BackgroundField
                    key={key}
                    id={`paint-${key}`}
                    label={label}
                    kind={backgroundKind}
                    imageUrl={backgroundImageUrl}
                    colorValue={paints[key]}
                    isUploading={isUploadingBackground}
                    onColorChange={(value) => setPaint(key, value)}
                    onUpload={(file) => void handleBackgroundUpload(file, "background")}
                    onUseColor={() => setBackgroundKind("color")}
                  />
                );
              }

              if (key === "cardBackground") {
                return (
                  <BackgroundField
                    key={key}
                    id={`paint-${key}`}
                    label={label}
                    kind={cardBackgroundKind}
                    imageUrl={cardBackgroundImageUrl}
                    colorValue={paints[key]}
                    isUploading={isUploadingCardBackground}
                    onColorChange={(value) => setPaint(key, value)}
                    onUpload={(file) => void handleBackgroundUpload(file, "cardBackground")}
                    onUseColor={() => setCardBackgroundKind("color")}
                  />
                );
              }

              return (
                <div key={key} className="grid gap-2">
                  <Label htmlFor={`paint-${key}`}>{label}</Label>
                  <GradientPicker
                    value={paints[key]}
                    onChange={(value) => setPaint(key, value)}
                  />
                </div>
              );
            })}
          </div>

          {backgroundUploadError && <FieldError>{backgroundUploadError}</FieldError>}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="borderRadius">Arredondamento</Label>
              <select
                id="borderRadius"
                className={selectClassName}
                value={borderRadius}
                onChange={(event) => setBorderRadius(event.target.value)}
              >
                {BORDER_RADIUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="fontChoice">Fonte</Label>
              <select
                id="fontChoice"
                className={selectClassName}
                value={fontChoice}
                onChange={(event) => setFontChoice(event.target.value)}
              >
                {FONT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="iconStyle">Estilo de ícone</Label>
              <select
                id="iconStyle"
                className={selectClassName}
                value={iconStyle}
                onChange={(event) => setIconStyle(event.target.value)}
              >
                {ICON_STYLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Preview
            paints={paints}
            borderRadius={borderRadius}
            backgroundKind={backgroundKind}
            backgroundImageUrl={backgroundImageUrl}
            cardBackgroundKind={cardBackgroundKind}
            cardBackgroundImageUrl={cardBackgroundImageUrl}
          />

          {stylesError && <FieldError>{stylesError}</FieldError>}
          {stylesSaved && (
            <p className="text-xs font-medium text-green-600 dark:text-green-400">
              Aparência salva com sucesso
            </p>
          )}
        </CardContent>
        <CardFooter>
          <Button
            type="button"
            className="w-full"
            disabled={isSavingStyles}
            onClick={() => void handleSaveStyles()}
          >
            {isSavingStyles ? "Salvando..." : "Salvar aparência"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

// Propriedades de "color" não aceitam degradê em CSS: usa a primeira cor do
// valor (hex) para prévia de texto/borda/destaque.
function cssToSolidColor(value: string): string {
  const match = value.match(/#[0-9A-Fa-f]{6}/);
  return match ? match[0].toUpperCase() : "#000000";
}

function BackgroundField({
  id,
  label,
  kind,
  imageUrl,
  colorValue,
  isUploading,
  onColorChange,
  onUpload,
  onUseColor,
}: {
  id: string;
  label: string;
  kind: "color" | "image";
  imageUrl: string;
  colorValue: string;
  isUploading: boolean;
  onColorChange: (value: string) => void;
  onUpload: (file: File | null) => void;
  onUseColor: () => void;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {kind === "color" ? (
        <>
          <GradientPicker value={colorValue} onChange={onColorChange} />
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground">ou</span>
            <label className="cursor-pointer text-xs font-medium text-primary hover:underline">
              usar imagem
              <input
                id={id}
                type="file"
                accept={IMAGE_ACCEPT}
                disabled={isUploading}
                className="sr-only"
                onChange={(event) => {
                  onUpload(event.target.files?.[0] ?? null);
                  event.target.value = "";
                }}
              />
            </label>
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-2">
          <img
            src={imageUrl}
            alt={`${label} atual`}
            className="h-20 w-full rounded-md border border-border object-cover"
          />
          <div className="flex items-center gap-2">
            <label className="cursor-pointer text-xs font-medium text-primary hover:underline">
              trocar imagem
              <input
                id={id}
                type="file"
                accept={IMAGE_ACCEPT}
                disabled={isUploading}
                className="sr-only"
                onChange={(event) => {
                  onUpload(event.target.files?.[0] ?? null);
                  event.target.value = "";
                }}
              />
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onUseColor}
              disabled={isUploading}
            >
              Usar cor
            </Button>
          </div>
        </div>
      )}
      {isUploading && <FieldDescription>Enviando imagem...</FieldDescription>}
    </div>
  );
}

function Preview({
  paints,
  borderRadius,
  backgroundKind,
  backgroundImageUrl,
  cardBackgroundKind,
  cardBackgroundImageUrl,
}: {
  paints: PaintValues;
  borderRadius: string;
  backgroundKind: "color" | "image";
  backgroundImageUrl: string;
  cardBackgroundKind: "color" | "image";
  cardBackgroundImageUrl: string;
}) {
  const radiusClass = borderRadiusClass[borderRadius] ?? borderRadiusClass.soft;

  const backgroundStyle: React.CSSProperties =
    backgroundKind === "image"
      ? {
          backgroundImage: `url("${backgroundImageUrl}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : { background: paints.background };

  const cardStyle: React.CSSProperties =
    cardBackgroundKind === "image"
      ? {
          backgroundImage: `url("${cardBackgroundImageUrl}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : { background: paints.cardBackground };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium">Prévia</span>
      <div
        className="flex flex-col items-center gap-2 rounded-md border border-border p-4"
        style={backgroundStyle}
      >
        <div
          className={cn("w-full max-w-xs p-4", radiusClass)}
          style={{ ...cardStyle, border: "1px solid", borderColor: cssToSolidColor(paints.borderColor) }}
        >
          <p
            className="mb-3 text-sm"
            style={{ color: cssToSolidColor(paints.textColor) }}
          >
            Exemplo de texto de um post no seu perfil.
          </p>
          <span
            className="inline-block px-3 py-1 text-xs font-medium"
            style={{
              background: paints.buttonColor,
              color: cssToSolidColor(paints.buttonTextColor),
              borderRadius: radiusClass === "rounded-full" ? "9999px" : undefined,
            }}
          >
            Exemplo de botão
          </span>
          <p
            className="mt-3 text-xs font-medium"
            style={{
              color: cssToSolidColor(paints.accentColor),
            }}
          >
            Link de destaque
          </p>
        </div>
      </div>
    </div>
  );
}
