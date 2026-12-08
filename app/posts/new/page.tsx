"use client";

import { useEffect } from "react";

import CreatePostForm from "@/components/CreatePostForm/CreatePostForm";
import HomeHeader from "@/components/HomeHeader/HomeHeader";
import { api } from "@/lib/apiFetch";
import { useProfileTheme } from "@/lib/useProfileTheme";
import useUiStore from "@/storage/uiStore";
import useUserStore from "@/storage/userStore";
import type { ProfileStyles } from "@/types/Profile";
import type IconType from "@/types/IconType";

export default function NewPostPage() {
    const theme = useProfileTheme();
    const accessToken = useUserStore((state) => state.accessToken);

    // A página de criar post segue o estilo do usuário logado.
    useEffect(() => {
        if (!accessToken) {
            return;
        }

        const controller = new AbortController();
        api
            .get<{ styles: ProfileStyles }>("/auth/me", { signal: controller.signal })
            .then(({ data }) => {
                useUiStore.getState().setProfileStyles(data.styles);
                useUiStore.getState().setIconTheme(data.styles.iconStyle as IconType);
            })
            .catch(() => {
                // não logado ou falha de rede: mantém o estilo padrão
            });

        return () => controller.abort();
    }, [accessToken]);

    return (
        <div className="flex flex-col grow">
            <HomeHeader />
            <div
                className="flex grow flex-col justify-center p-4 pt-16"
                style={{ ...theme.backgroundStyle, color: theme.textColor, fontFamily: theme.fontFamily }}
            >
                <CreatePostForm />
            </div>
        </div>
    );
}
