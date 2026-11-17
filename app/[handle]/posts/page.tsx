"use client"

import HomeHeader from "@/components/HomeHeader/HomeHeader";
import PostsFeed from "@/components/PostsFeed/PostsFeed";
import { api } from "@/lib/apiFetch";
import usePostDisplayStore from "@/storage/postDisplayStore";
import useUserStore from "@/storage/userStore";
import { useParams } from "next/navigation";
import { useEffect } from "react";

export default function Page({
    params,
}: Readonly<{
    params: Promise<{ handle: string }>
}>) {
    const { handle } = useParams()
    const { setPosts, setCurrentPostCount } = usePostDisplayStore();
    const { accessToken } = useUserStore();
    useEffect(() => {
        const controller = new AbortController();
        async function fetchPost() {
            const postRequest = await api.get(`/profiles/${handle}/posts`, { signal: controller.signal, });
            setPosts(postRequest.data.posts)
        }
        void fetchPost()
        setCurrentPostCount(0)

        return () => { controller.abort() }
    }, [accessToken])

    return <div className="flex flex-col justify-center items-center flex-grow">
        <HomeHeader />
        <PostsFeed />
    </div>;
}