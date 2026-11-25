"use client";

import HomeHeader from "@/components/HomeHeader/HomeHeader";
import ProfileEditor from "@/components/ProfileEditor/ProfileEditor";

export default function ProfileSettingsPage() {
    return (
        <div className="flex flex-col grow">
            <HomeHeader />
            <ProfileEditor />
        </div>
    );
}
