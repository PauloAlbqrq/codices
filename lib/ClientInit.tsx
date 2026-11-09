"use client"
import useUserStore from "@/storage/userStore";
import { api } from "./apiFetch";
import { useEffect } from "react";

export default function ClientInit() {
  const { setAccessToken } = useUserStore();
  useEffect(() => {
    const controller = new AbortController();
    async function fetchAccessToken() {
      const fetchedAcessToken = (await api.post("/auth/refresh", { signal: controller.signal, })).data.accessToken;
      setAccessToken(fetchedAcessToken);
    }
    void fetchAccessToken()

    return () => { controller.abort() }
  }, [])

  return <></>
}
