"use client"
import useUserStore from "@/storage/userStore";
import { api } from "../../lib/apiFetch";
import { useEffect } from "react";

export default function ClientInit() {
  const { setAccessToken, accessToken } = useUserStore();
  useEffect(() => {
    const controller = new AbortController();
    async function fetchAccessToken() {
      if (accessToken) return;
      const fetchedAcessToken = (await api.post("/auth/refresh", { signal: controller.signal, })).data.accessToken;
      setAccessToken(fetchedAcessToken);
    }
    void fetchAccessToken()

    return () => { controller.abort() }
  }, [])

  return <></>
}
