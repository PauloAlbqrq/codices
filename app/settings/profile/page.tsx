"use client";

import HomeHeader from "@/components/HomeHeader/HomeHeader";
import ProfileEditor from "@/components/ProfileEditor/ProfileEditor";
import useUiStore from "@/storage/uiStore";
import { useEffect } from "react";

export default function ProfileSettingsPage() {
    // Página sem estilo de perfil: volta ao visual padrão.
    useEffect(() => {
        useUiStore.getState().setProfileStyles(null);
        useUiStore.getState().setIconTheme("haiku");
    }, []);

    return (
        <div className="flex flex-col grow">
            <HomeHeader />
            <ProfileEditor />
        </div>
    );
}
