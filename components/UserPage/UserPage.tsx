import Image from "next/image"
import { UserProfileData } from "@/types/Profile"
import { profile } from "node:console";
import { Button } from "../ui/button";
import { useRouter } from "next/navigation";
import { backgroundToCss, paintToCss } from "@/lib/paint";
import { useEffect, useState } from "react";
import { api } from "@/lib/apiFetch";

type UserPageType = {
    profileData: UserProfileData | null;
};

export default function UserPage({ profileData }: UserPageType) {
    const router = useRouter();
    const [latestPost, setLatestPost] = useState(null)
    const follow = () => {
        if (profileData?.isFollowing) { api.delete(`/profiles/${profileData?.handle}/follow`) }
        else { api.post(`/profiles/${profileData?.handle}/follow`) }
    }
    useEffect(() => {
        if (!profileData) return;
        const controller = new AbortController();
        async function fetchPost() {
            const postRequest = await api.get(`/profiles/${profileData?.handle}/posts?limit=1`, { signal: controller.signal, });
            setLatestPost(postRequest.data.posts[0])
        }
        void fetchPost()

        return () => { controller.abort() }
    }, [profileData])
    return (
        <div style={{ background: backgroundToCss(profileData?.styles.background || { type: "color", value: "#FFFFFF" }) }} className={"flex flex-col min-h-dvh"}>
            <Image className="bg-green-500 object-cover w-full h-100" width={200} height={200} src={profileData?.bannerUrl || "https://picsum.photos/id/237/200/300"} alt="" />
            <div className="items-end flex flex-row ml-4 -mt-25">
                <Image className="bg-green-500 rounded-full object-cover w-50 h-50" width={200} height={200} src={profileData?.avatarUrl || "https://picsum.photos/id/237/200/300"} alt="" />
                <div className="ml-2 text-3xl">
                    <div><b>{profileData?.displayName}</b></div>
                    <div>@{profileData?.handle} <Button onClick={follow} className="text-xl">{profileData?.isFollowing ? "Seguindo" : "Seguir"}</Button></div>
                </div>
            </div>
            <div className="ml-56 mt-4"><div >
                {profileData?.bio}
            </div>
                <p>Ultimo post de {profileData?.handle}:</p>
                <div style={{ background: backgroundToCss(profileData?.styles.cardBackground || { type: "color", value: "#FFFFFF" }) }} className="h-70 max-w-150 p-4 overflow-y-scroll">
                    <p style={{ background: backgroundToCss(profileData?.styles.cardBackground || { type: "color", value: "#FFFFFF" }), color: paintToCss(profileData?.styles.textColor || { type: "color", value: "#000000" }) }} className="wrap-anywhere text-justify">
                        {latestPost?.content || "aaa"}
                    </p>
                </div>
                <Button onClick={() => router.push(`/${profileData?.handle}/posts`)} className="text-xl">Posts</Button></div>
        </div>)
}