import { useState } from "react";
import { Button, buttonVariants } from "../ui/button";
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from "../ui/drawer";
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { cn } from "cn";
import IconWrapper from "../IconWrapper/IconWrapper";

function AttributionCard({ name, author, link, modified }: { name: string, author: string, link: string, modified?: boolean }) {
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

export default function Header() {
    return (<div className="p-2 flex w-full h-12 absolute top-0 bg-cyan-500 items-center justify-end">
        <Button size="icon-lg" >aa</Button>

        <Drawer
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
                <AttributionCard name="Simple Icons" author="Simple Icon" link="https://github.com/simple-icons/simple-icons" modified />
                <AttributionCard name="pixora-icons" author="tsora" link="https://github.com/tsora1603/pixora-icons" modified />
                <AttributionCard name="pixelitos-icon-theme" author="Zariep" link="https://github.com/ItsZariep/pixelitos-icon-theme" modified />


            </DrawerContent>
        </Drawer>
    </div >)
}