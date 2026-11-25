"use client"

import { useState } from "react";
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
import { FieldError } from "@/components/ui/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useUserStore, { type UserProfile } from "@/storage/userStore";

type AuthMeResponse = {
  user: { id: string };
  profile: UserProfile;
};

export default function LoginForm() {
  const router = useRouter();
  const setAccessToken = useUserStore((state) => state.setAccessToken);
  const setUserId = useUserStore((state) => state.setUserId);
  const setProfile = useUserStore((state) => state.setProfile);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setError(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);

    try {
      const tokenRequest = await api.post<{ accessToken: string }>("/auth/login", {
        email: formData.get("email"),
        password: formData.get("password"),
      });

      setAccessToken(tokenRequest.data.accessToken);

      // Melhor esforço: preenche o perfil no store (ClientInit só roda no
      // primeiro mount do layout, então não rodaria após o login).
      try {
        const { data } = await api.get<AuthMeResponse>("/auth/me");
        setUserId(data.user.id);
        setProfile(data.profile);
      } catch {
        // O token já foi salvo; a sessão segue válida.
      }

      router.push("/");
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="my-auto mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle>Entrar</CardTitle>
        <CardDescription>
          Insira seus dados abaixo para entrar na sua conta
        </CardDescription>
        <CardAction>
          <Link href="/register" className={buttonVariants({ variant: "link" })}>
            Registrar
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        <form id="loginForm" onSubmit={handleLogin}>
          <div className="flex flex-col gap-6">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="email@example.com"
                autoComplete="email"
                aria-invalid={Boolean(error)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(error)}
                required
              />
            </div>
            {error && (
              <FieldError className="text-center">{error}</FieldError>
            )}
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex-col gap-2">
        <Button
          form="loginForm"
          type="submit"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Entrando..." : "Login"}
        </Button>
      </CardFooter>
    </Card>
  );
}
