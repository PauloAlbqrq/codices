"use client"
import useUserStore from "@/storage/userStore";
import { api } from "./apiFetch";
import { useEffect } from "react";

export default function ClientInit() {
  async function fetchAccessToken() {
    const fetchedAcessToken = (await api.post("/auth/refresh")).data.accessToken;
    setAccessToken(fetchedAcessToken);
  }
  const { setAccessToken } = useUserStore();
  useEffect(() => {
    void fetchAccessToken()
  }, [])

  return <></>
}
