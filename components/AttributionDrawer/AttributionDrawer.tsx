import { cn } from "cn";
import IconWrapper from "../IconWrapper/IconWrapper";
import { Button, buttonVariants } from "../ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "../ui/drawer";

function AttributionCard({ name, author, link, modified }: Readonly<{ name: string, author: string, link: string, modified?: boolean }>) {
    return <Card>
        <CardHeader>
            <CardTitle>{name}</CardTitle>
            <CardDescription>
                <p>{modified && "(modificado)"}</p>
                <p>Autor original: {author}</p>
            </CardDescription>
            <CardAction>
                <a
                    href={link}
                    className={cn(buttonVariants({ variant: 'link' }))}
                >
                    Visitar
                </a>
            </CardAction>
        </CardHeader>
    </Card>
}

export default function AttributionDrawer() {
    return <Drawer
        swipeDirection={"right"}
    >
        <DrawerTrigger render={<Button size="icon-lg" />}><IconWrapper icon="info" /></DrawerTrigger>
        <DrawerContent>
            <DrawerHeader className="pb-8" >
                <DrawerTitle>Créditos de terceiros</DrawerTitle>
                <DrawerDescription>Créditos a projetos de terceiros utilizados neste projeto</DrawerDescription>
            </DrawerHeader>

            <AttributionCard name="Shadcn Gradient Picker" author="enes sönmez" link="https://github.com/eness/shadcn-gradient-picker" modified />
            <AttributionCard name="Haiku OS Icon Theme" author="lxmx" link="https://github.com/lxmx/haiku-icons" modified />
            <AttributionCard name="Tabler Icons" author="Tabler" link="https://github.com/tabler/tabler-icons" modified />
            <AttributionCard name="pixelitos-icon-theme" author="Zariep" link="https://github.com/ItsZariep/pixelitos-icon-theme" modified />

        </DrawerContent>
    </Drawer>
}