"use client"

import HomeHeader from "@/components/HomeHeader/HomeHeader";
import PostsFeed from "@/components/PostsFeed/PostsFeed";
import UserPage from "@/components/UserPage/UserPage";
import { api } from "@/lib/apiFetch";
import usePostDisplayStore from "@/storage/postDisplayStore";
import useUserStore from "@/storage/userStore";
import { UserProfileData } from "@/types/Profile";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function Page({
    params,
}: Readonly<{
    params: Promise<{ handle: string }>
}>) {
    const { handle } = useParams()
    const { setPosts, setCurrentPostCount } = usePostDisplayStore();
    const { accessToken } = useUserStore();
    const [profileData, setProfileData] = useState<UserProfileData | null>(null);
    useEffect(() => {
        const controller = new AbortController();
        async function fetchProfile() {
            try {
                const profileRequest = await api.get(`/profiles/${handle}`, { signal: controller.signal, });
                setProfileData(profileRequest.data);
            } catch {
                // abort (desmontagem) ou falha de rede: sem ação
            }
        }
        void fetchProfile();

        return () => { controller.abort() }
    }, [accessToken])

    return <div className="flex flex-col grow">
        <HomeHeader />
        <UserPage profileData={profileData} />
    </div>;
}