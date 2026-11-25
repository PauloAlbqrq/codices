"use client"

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { api } from "@/lib/apiFetch";
import { getApiErrorMessage } from "@/lib/apiErrors";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldDescription, FieldError } from "@/components/ui/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useUserStore, { type UserProfile } from "@/storage/userStore";

type AuthMeResponse = {
  user: { id: string };
  profile: UserProfile;
};

type FormValues = {
  displayName: string;
  handle: string;
  email: string;
  password: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HANDLE_PATTERN = /^[a-z0-9_]{3,30}$/;

type HandleStatus = "checking" | "available" | "unavailable" | null;

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  const displayName = values.displayName.trim();
  if (!displayName) {
    errors.displayName = "Nome de exibição é obrigatório";
  } else if (displayName.length > 50) {
    errors.displayName = "Máximo de 50 caracteres";
  }

  if (!HANDLE_PATTERN.test(values.handle)) {
    errors.handle = "De 3 a 30 caracteres: apenas letras minúsculas, números e _";
  }

  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Email inválido";
  }

  if (values.password.length < 8) {
    errors.password = "A senha deve ter pelo menos 8 caracteres";
  } else if (values.password.length > 72) {
    errors.password = "A senha deve ter no máximo 72 caracteres";
  }

  return errors;
}

export default function RegisterForm() {
  const router = useRouter();
  const setAccessToken = useUserStore((state) => state.setAccessToken);
  const setUserId = useUserStore((state) => state.setUserId);
  const setProfile = useUserStore((state) => state.setProfile);

  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [handleStatus, setHandleStatus] = useState<HandleStatus>(null);

  // Checa a disponibilidade do handle enquanto o usuário digita.
  useEffect(() => {
    const normalizedHandle = handle.trim().toLowerCase();

    if (!HANDLE_PATTERN.test(normalizedHandle)) {
      setHandleStatus(null);
      return;
    }

    let active = true;
    const controller = new AbortController();
    setHandleStatus("checking");

    const timeout = setTimeout(() => {
      api
        .get<{ available: boolean }>("/handles/availability", {
          params: { handle: normalizedHandle },
          signal: controller.signal,
        })
        .then(({ data }) => {
          if (active) {
            setHandleStatus(data.available ? "available" : "unavailable");
          }
        })
        .catch(() => {
          if (active) {
            setHandleStatus(null);
          }
        });
    }, 400);

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [handle]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const values: FormValues = { displayName, handle, email, password };
    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    if (handleStatus === "unavailable") {
      setFormError("Este handle já está em uso");
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    try {
      const tokenRequest = await api.post<{ accessToken: string }>("/auth/register", {
        email: values.email.trim(),
        password: values.password,
        handle: values.handle,
        displayName: values.displayName.trim(),
      });

      setAccessToken(tokenRequest.data.accessToken);

      try {
        const { data } = await api.get<AuthMeResponse>("/auth/me");
        setUserId(data.user.id);
        setProfile(data.profile);
      } catch {
        // O token já foi salvo; a sessão segue válida.
      }

      router.push("/");
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="my-auto mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle>Criar conta</CardTitle>
        <CardDescription>
          Preencha os campos abaixo para se cadastrar no Codices
        </CardDescription>
        <CardAction>
          <Link href="/login" className={buttonVariants({ variant: "link" })}>
            Já tenho conta
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        <form id="registerForm" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-4">
            <div className="grid gap-2">
              <Label htmlFor="displayName">Nome de exibição</Label>
              <Input
                id="displayName"
                name="displayName"
                type="text"
                placeholder="Como você quer ser chamado"
                autoComplete="name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                aria-invalid={Boolean(errors.displayName)}
              />
              {errors.displayName && <FieldError>{errors.displayName}</FieldError>}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="handle">Handle</Label>
              <Input
                id="handle"
                name="handle"
                type="text"
                placeholder="seu_handle"
                autoComplete="username"
                value={handle}
                onChange={(event) => setHandle(event.target.value.toLowerCase())}
                aria-invalid={Boolean(errors.handle) || handleStatus === "unavailable"}
              />
              <FieldDescription>
                De 3 a 30 caracteres: apenas letras minúsculas, números e _. O handle
                não pode ser alterado depois.
              </FieldDescription>
              {errors.handle && <FieldError>{errors.handle}</FieldError>}
              {!errors.handle && handleStatus === "checking" && (
                <FieldDescription>Verificando disponibilidade...</FieldDescription>
              )}
              {!errors.handle && handleStatus === "available" && (
                <FieldDescription className="text-green-600 dark:text-green-400">
                  Handle disponível
                </FieldDescription>
              )}
              {!errors.handle && handleStatus === "unavailable" && (
                <FieldError>Este handle já está em uso</FieldError>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="email@example.com"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <FieldError>{errors.email}</FieldError>}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={Boolean(errors.password)}
              />
              {errors.password && <FieldError>{errors.password}</FieldError>}
            </div>
            {formError && <FieldError className="text-center">{formError}</FieldError>}
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex-col gap-2">
        <Button
          form="registerForm"
          type="submit"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Criando conta..." : "Criar conta"}
        </Button>
      </CardFooter>
    </Card>
  );
}
