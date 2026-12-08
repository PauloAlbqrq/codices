"use client";

import LoginForm from "@/components/LoginForm/LoginForm";
import useUiStore from "@/storage/uiStore";
import { useEffect } from "react";

export default function LoginPage() {
    // Página sem estilo de perfil: volta ao visual padrão.
    useEffect(() => {
        useUiStore.getState().setProfileStyles(null);
        useUiStore.getState().setIconTheme("haiku");
    }, []);

    return <LoginForm />
}
