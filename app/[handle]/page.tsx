"use client"

import HomeHeader from "@/components/HomeHeader/HomeHeader";
import UserPage from "@/components/UserPage/UserPage";
import { api } from "@/lib/apiFetch";
import useUiStore from "@/storage/uiStore";
import useUserStore from "@/storage/userStore";
import { UserProfileData } from "@/types/Profile";
import { useEffect, useState, use } from "react";
import type IconType from "@/types/IconType";

export default function Page({
    params,
}: Readonly<{
    params: Promise<{ handle: string }>
}>) {
    const { handle } = use(params)
    const { accessToken } = useUserStore();
    const [profileData, setProfileData] = useState<UserProfileData | null>(null);
    useEffect(() => {
        const controller = new AbortController();
        async function fetchProfile() {
            try {
                const profileRequest = await api.get(`/profiles/${handle}`, { signal: controller.signal, });
                setProfileData(profileRequest.data);
                // A interface segue o estilo do perfil exibido.
                useUiStore.getState().setProfileStyles(profileRequest.data.styles);
                useUiStore.getState().setIconTheme(profileRequest.data.styles.iconStyle as IconType);
            } catch {
                // abort (desmontagem) ou falha de rede: sem ação
            }
        }
        void fetchProfile();

        return () => { controller.abort() }
    }, [accessToken, handle])

    return <div className="flex flex-col grow">
        <HomeHeader />
        <UserPage profileData={profileData} />
    </div>;
}
