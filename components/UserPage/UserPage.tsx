import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { api } from "@/lib/apiFetch";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { formatJoinedDate } from "@/lib/date";
import { backgroundToCss, paintToCss } from "@/lib/paint";
import { Button } from "../ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "../ui/drawer";
import { FieldError } from "../ui/field";
import useUserStore from "@/storage/userStore";
import { UserProfileData } from "@/types/Profile";

const PLACEHOLDER_AVATAR = "https://picsum.photos/id/237/200/300";

type ProfileRow = {
    handle: string;
    displayName: string;
    avatarUrl: string | null;
};

type UserPageType = {
    profileData: UserProfileData | null;
};

type LatestPost = {
    content: string;
};

export default function UserPage({ profileData }: UserPageType) {
    const router = useRouter();
    const userId = useUserStore((state) => state.userId);
    const [latestPost, setLatestPost] = useState<LatestPost | null>(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [isTogglingFollow, setIsTogglingFollow] = useState(false);
    const [followError, setFollowError] = useState<string | null>(null);
    const [followers, setFollowers] = useState<ProfileRow[] | null>(null);
    const [following, setFollowing] = useState<ProfileRow[] | null>(null);
    const [isLoadingList, setIsLoadingList] = useState(false);
    const [listError, setListError] = useState<string | null>(null);

    const isOwnProfile = Boolean(profileData && userId && profileData.userId === userId);

    // Mantém o estado de seguir em sincronia com o perfil exibido.
    useEffect(() => {
        setIsFollowing(profileData?.isFollowing ?? false);
    }, [profileData]);

    useEffect(() => {
        if (!profileData) return;
        const handle = profileData.handle;
        const controller = new AbortController();
        async function fetchPost() {
            try {
                const postRequest = await api.get<{ posts: LatestPost[] }>(
                    `/profiles/${handle}/posts?limit=1`,
                    { signal: controller.signal },
                );
                setLatestPost(postRequest.data.posts[0] ?? null);
            } catch {
                // falha silenciosa: o card de último post fica vazio
            }
        }
        void fetchPost();

        return () => { controller.abort() };
    }, [profileData]);

    async function toggleFollow() {
        if (!profileData || isTogglingFollow) {
            return;
        }

        setIsTogglingFollow(true);
        setFollowError(null);

        const nextValue = !isFollowing;
        setIsFollowing(nextValue); // otimista

        try {
            if (nextValue) {
                await api.post(`/profiles/${profileData.handle}/follow`);
            } else {
                await api.delete(`/profiles/${profileData.handle}/follow`);
            }
        } catch (error) {
            setIsFollowing(!nextValue); // reverte
            setFollowError(getApiErrorMessage(error));
        } finally {
            setIsTogglingFollow(false);
        }
    }

    async function loadList(kind: "followers" | "following") {
        if (!profileData || isLoadingList) {
            return;
        }

        setIsLoadingList(true);
        setListError(null);

        try {
            const { data } = await api.get<{ profiles: ProfileRow[] }>(
                `/profiles/${profileData.handle}/${kind}?limit=50`,
            );
            if (kind === "followers") {
                setFollowers(data.profiles);
            } else {
                setFollowing(data.profiles);
            }
        } catch (error) {
            setListError(getApiErrorMessage(error));
        } finally {
            setIsLoadingList(false);
        }
    }

    return (
        <div style={{ background: backgroundToCss(profileData?.styles.background || { type: "color", value: "#FFFFFF" }) }} className={"flex flex-col min-h-dvh"}>
            <img className="bg-green-500 object-cover w-full h-100" src={profileData?.bannerUrl || PLACEHOLDER_AVATAR} alt="" />
            <div className="items-end flex flex-row ml-4 -mt-25">
                <img className="bg-green-500 rounded-full object-cover w-50 h-50" src={profileData?.avatarUrl || PLACEHOLDER_AVATAR} alt="" />
                <div className="ml-2 text-3xl">
                    <div><b>{profileData?.displayName}</b></div>
                    <div className="flex items-center gap-3">
                        <span>@{profileData?.handle}</span>
                        {!isOwnProfile && (
                            <Button onClick={() => void toggleFollow()} className="text-xl" disabled={isTogglingFollow}>
                                {isTogglingFollow ? "..." : isFollowing ? "Seguindo" : "Seguir"}
                            </Button>
                        )}
                    </div>
                    {followError && <FieldError className="text-base">{followError}</FieldError>}
                </div>
            </div>
            <div className="ml-56 mt-4">
                <div>
                    {profileData?.bio}
                </div>
                <p className="text-sm text-muted-foreground">Entrou em {formatJoinedDate(profileData?.createdAt)}</p>
                <div className="flex gap-2 mt-2">
                    <Drawer swipeDirection="down">
                        <DrawerTrigger onClick={() => void loadList("followers")} render={<Button size="lg" />}>
                            Seguidores
                        </DrawerTrigger>
                        <DrawerContent className="w-100 m-auto max-h-6/10">
                            <DrawerHeader className="mb-3">
                                <DrawerTitle>Seguidores</DrawerTitle>
                            </DrawerHeader>
                            <div className="flex flex-col overflow-y-scroll">
                                {isLoadingList && <p className="p-2 text-xs text-muted-foreground">Carregando...</p>}
                                {listError && <FieldError className="p-2">{listError}</FieldError>}
                                {!isLoadingList && !listError && followers?.length === 0 && (
                                    <p className="p-2 text-xs text-muted-foreground">Ninguém segue este perfil ainda</p>
                                )}
                                {followers?.map((row) => (
                                    <Link key={row.handle} href={`/${row.handle}`} className="flex items-center gap-2 p-2 hover:bg-muted">
                                        <img className="h-8 w-8 rounded-full object-cover bg-green-500" alt="" src={row.avatarUrl || PLACEHOLDER_AVATAR} />
                                        <span className="text-sm"><b>{row.displayName}</b> <span className="text-muted-foreground">@{row.handle}</span></span>
                                    </Link>
                                ))}
                            </div>
                        </DrawerContent>
                    </Drawer>
                    <Drawer swipeDirection="down">
                        <DrawerTrigger onClick={() => void loadList("following")} render={<Button size="lg" />}>
                            Seguindo
                        </DrawerTrigger>
                        <DrawerContent className="w-100 m-auto max-h-6/10">
                            <DrawerHeader className="mb-3">
                                <DrawerTitle>Seguindo</DrawerTitle>
                            </DrawerHeader>
                            <div className="flex flex-col overflow-y-scroll">
                                {isLoadingList && <p className="p-2 text-xs text-muted-foreground">Carregando...</p>}
                                {listError && <FieldError className="p-2">{listError}</FieldError>}
                                {!isLoadingList && !listError && following?.length === 0 && (
                                    <p className="p-2 text-xs text-muted-foreground">Este perfil não segue ninguém ainda</p>
                                )}
                                {following?.map((row) => (
                                    <Link key={row.handle} href={`/${row.handle}`} className="flex items-center gap-2 p-2 hover:bg-muted">
                                        <img className="h-8 w-8 rounded-full object-cover bg-green-500" alt="" src={row.avatarUrl || PLACEHOLDER_AVATAR} />
                                        <span className="text-sm"><b>{row.displayName}</b> <span className="text-muted-foreground">@{row.handle}</span></span>
                                    </Link>
                                ))}
                            </div>
                        </DrawerContent>
                    </Drawer>
                </div>
                <p>Ultimo post de {profileData?.handle}:</p>
                <div style={{ background: backgroundToCss(profileData?.styles.cardBackground || { type: "color", value: "#FFFFFF" }) }} className="h-70 max-w-150 p-4 overflow-y-scroll">
                    <p style={{ background: backgroundToCss(profileData?.styles.cardBackground || { type: "color", value: "#FFFFFF" }), color: paintToCss(profileData?.styles.textColor || { type: "color", value: "#000000" }) }} className="wrap-anywhere text-justify">
                        {latestPost?.content || "Este perfil ainda não tem posts"}
                    </p>
                </div>
                <Button onClick={() => router.push(`/${profileData?.handle}/posts`)} className="text-xl">Posts</Button>
            </div>
        </div>)
}
