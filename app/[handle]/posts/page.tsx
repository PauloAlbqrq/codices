"use client"

import HomeHeader from "@/components/HomeHeader/HomeHeader";
import PostsFeed from "@/components/PostsFeed/PostsFeed";
import { api } from "@/lib/apiFetch";
import { useProfileTheme } from "@/lib/useProfileTheme";
import usePostDisplayStore from "@/storage/postDisplayStore";
import useUserStore from "@/storage/userStore";
import { Suspense, useEffect, use } from "react";

type ProfileParams = Promise<{ handle: string }>;

export default function Page({
    params,
}: Readonly<{
    params: ProfileParams
}>) {
    return (
        <Suspense fallback={<PostsFallback />}>
            <PostsContent params={params} />
        </Suspense>
    );
}

// Lê `params` dentro de <Suspense> para que o shell estático da rota
// possa ser pré-renderizado no build (validação de Cache Components).
function PostsContent({ params }: { params: ProfileParams }) {
    const { handle } = use(params)
    const { setPosts, setCurrentPostCount } = usePostDisplayStore();
    const { accessToken } = useUserStore();
    const theme = useProfileTheme();

    useEffect(() => {
        const controller = new AbortController();
        async function fetchPost() {
            try {
                const postRequest = await api.get(`/profiles/${handle}/posts`, { signal: controller.signal, });
                setPosts(postRequest.data.posts)
            } catch {
                // abort (desmontagem) ou falha de rede: sem ação
            }
        }
        void fetchPost()
        setCurrentPostCount(0)

        return () => { controller.abort() }
    }, [accessToken, handle])

    return <div
        className="flex flex-col justify-center items-center flex-grow"
        style={{ ...theme.backgroundStyle, color: theme.textColor, fontFamily: theme.fontFamily }}
    >
        <HomeHeader />
        <PostsFeed />
    </div>;
}

function PostsFallback() {
    const theme = useProfileTheme();

    return <div
        className="flex flex-col justify-center items-center flex-grow"
        style={{ ...theme.backgroundStyle, color: theme.textColor, fontFamily: theme.fontFamily }}
    >
        <HomeHeader />
        <PostsFeed />
    </div>;
}
