"use client"
import useUserStore, { type UserProfile } from "@/storage/userStore";
import { api } from "../../lib/apiFetch";
import { useEffect } from "react";

type AuthMeResponse = {
  user: { id: string };
  profile: UserProfile;
};

export default function ClientInit() {
  useEffect(() => {
    const controller = new AbortController();
    async function initializeUser() {
      const { accessToken, setAccessToken, setUserId, setProfile } =
        useUserStore.getState();

      try {
        if (!accessToken) {
          const { data } = await api.post<{ accessToken: string }>(
            "/auth/refresh",
            undefined,
            { signal: controller.signal },
          );
          setAccessToken(data.accessToken);
        }

        const { data } = await api.get<AuthMeResponse>("/auth/me", {
          signal: controller.signal,
        });
        setUserId(data.user.id);
        setProfile(data.profile);
      } catch {
        // usuário deslogado (sem cookie) ou abort na desmontagem: sem ação
      }
    }

    void initializeUser();

    return () => {
      controller.abort();
    };
  }, [])

  return <></>
}
