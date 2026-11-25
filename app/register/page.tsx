"use client";

import RegisterForm from "@/components/RegisterForm/RegisterForm";
import useUiStore from "@/storage/uiStore";
import { useEffect } from "react";

export default function RegisterPage() {
    // Página sem estilo de perfil: volta ao visual padrão.
    useEffect(() => {
        useUiStore.getState().setProfileStyles(null);
        useUiStore.getState().setIconTheme("haiku");
    }, []);

    return <RegisterForm />
}
