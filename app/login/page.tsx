"use client";

import LoginForm from "@/components/LoginForm/LoginForm";
import useUserStore from "@/storage/userStore";
import { useRouter } from "next/navigation";

export default function LoginPage() {
    const router = useRouter();
    const token = useUserStore((state) => state.token);
    if (token) {
        router.push('/');
    }
    return <LoginForm />
}