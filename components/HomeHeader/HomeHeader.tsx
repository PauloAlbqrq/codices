import { Button } from "../ui/button";
import IconWrapper from "../IconWrapper/IconWrapper";
import useUserStore from "@/storage/userStore";
import { useRouter } from "next/navigation";
import AttributionDrawer from "../AttributionDrawer/AttributionDrawer";

export default function HomeHeader() {
    const token = useUserStore((state) => state.accessToken);
    const router = useRouter();

    const handleClick = () => {
        // lógica opcional
        // await salvarAlgo();

        router.push('/login');
    };

    return (<div className="p-2 flex w-full h-12 absolute top-0 bg-cyan-500 items-center justify-end">
        <Button size="icon-lg" >aa</Button>
        <AttributionDrawer />
        {!token && <Button onClick={handleClick} size="lg" ><IconWrapper icon="login" />Entrar</Button>}
    </div >)
}