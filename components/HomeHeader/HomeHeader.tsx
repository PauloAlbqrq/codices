import { Button } from "../ui/button";
import IconWrapper from "../IconWrapper/IconWrapper";
import useUserStore from "@/storage/userStore";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AttributionDrawer from "../AttributionDrawer/AttributionDrawer";
import { useProfileTheme } from "@/lib/useProfileTheme";

export default function HomeHeader() {
    const token = useUserStore((state) => state.accessToken);
    const router = useRouter();
    const theme = useProfileTheme();

    const handleLoginClick = () => {
        router.push('/login');
    };

    const handleNewPostClick = () => {
        router.push('/posts/new');
    };

    const handleEditProfileClick = () => {
        router.push('/settings/profile');
    };

    return (<div
        className="p-2 flex gap-2 w-full h-12 absolute top-0 bg-cyan-500 items-center justify-end"
        style={{ background: theme.headerBackgroundCss }}
    >
        <Link href="/" className="mr-auto text-xl font-bold text-white hover:opacity-80" style={{ color: theme.buttonTextColor }}>
            Codices
        </Link>
        <Button size="icon-lg" >aa</Button>
        <AttributionDrawer />
        {token && <Button onClick={handleNewPostClick} size="lg" ><IconWrapper icon="new_post" />Novo post</Button>}
        {token && <Button onClick={handleEditProfileClick} size="lg" ><IconWrapper icon="edit_profile" />Perfil</Button>}
        {!token && <Button onClick={handleLoginClick} size="lg" ><IconWrapper icon="login" />Entrar</Button>}
    </div >)
}
