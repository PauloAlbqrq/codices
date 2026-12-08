"use client"

import { useState } from "react";
import { useRouter } from "next/navigation";

import { api } from "@/lib/apiFetch";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldDescription, FieldError } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import usePostDisplayStore, { type Post } from "@/storage/postDisplayStore";

const MAX_CONTENT_LENGTH = 2000;

export default function CreatePostForm() {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const remaining = MAX_CONTENT_LENGTH - content.length;
  const isTooLong = remaining < 0;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedContent = content.trim();

    if (!trimmedContent) {
      setError("Escreva algo antes de publicar");
      return;
    }

    if (content.length > MAX_CONTENT_LENGTH) {
      setError(`O conteúdo deve ter no máximo ${MAX_CONTENT_LENGTH} caracteres`);
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const { data } = await api.post<Post>("/posts", { content: trimmedContent });

      // Já insere o post no topo do feed para a home exibi-lo.
      const { posts, setPosts, setCurrentPostCount } = usePostDisplayStore.getState();
      setPosts([data, ...posts]);
      setCurrentPostCount(0);

      router.push("/");
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="mx-auto my-auto w-full max-w-lg">
      <CardHeader>
        <CardTitle>Criar post</CardTitle>
        <CardDescription>
          Escreva o que quiser compartilhar com seus seguidores
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form id="createPostForm" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="content">Conteúdo</Label>
            <Textarea
              id="content"
              name="content"
              placeholder="Escreva seu post..."
              className="min-h-40 resize-y"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              aria-invalid={Boolean(error) || isTooLong}
              autoFocus
            />
            <div className="flex items-center justify-between gap-2">
              <FieldDescription>Máximo de {MAX_CONTENT_LENGTH} caracteres</FieldDescription>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  isTooLong ? "font-medium text-destructive" : "text-muted-foreground",
                )}
              >
                {content.length}/{MAX_CONTENT_LENGTH}
              </span>
            </div>
            {error && <FieldError>{error}</FieldError>}
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex-col gap-2">
        <Button
          form="createPostForm"
          type="submit"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Publicando..." : "Publicar"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={isSubmitting}
          onClick={() => router.back()}
        >
          Cancelar
        </Button>
      </CardFooter>
    </Card>
  );
}
