"use client";
import HomeHeader from "@/components/HomeHeader/HomeHeader";
import PostsFeed from "@/components/PostsFeed/PostsFeed";
import { api } from "@/lib/apiFetch";
import usePostDisplayStore from "@/storage/postDisplayStore";
import useUserStore from "@/storage/userStore";
import { useEffect } from "react";

export default function Home() {
  const { setPosts, setCurrentPostCount } = usePostDisplayStore();
  const { accessToken } = useUserStore();
  useEffect(() => {
    const controller = new AbortController();
    async function fetchPost() {
      try {
        const postRequest = await api.get("/posts", { signal: controller.signal, });
        setPosts(postRequest.data.posts)
      } catch {
        // abort (desmontagem) ou falha de rede: sem ação
      }
    }
    void fetchPost()
    setCurrentPostCount(0)

    return () => { controller.abort() }
  }, [accessToken])
  return <div className="flex flex-col justify-center items-center flex-grow">
    <HomeHeader /><PostsFeed /></div>;
}
