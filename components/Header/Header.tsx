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

export default function Header() {
    return (<div className="p-2 flex w-full h-12 absolute top-0 bg-cyan-500 items-center justify-end">
        <Button size="icon-lg" >aa</Button>

        <Drawer
            swipeDirection={"right"}
        >
            <DrawerTrigger render={<Button size="icon-lg" />}>bb</DrawerTrigger>
            <DrawerContent>
                <DrawerHeader className="pb-8" >
                    <DrawerTitle>Créditos de terceiros</DrawerTitle>
                    <DrawerDescription>Créditos a projetos de terceiros utilizados neste projeto</DrawerDescription>
                </DrawerHeader>

                <Card>
                    <CardHeader>
                        <CardTitle>Shadcn Gradient Picker</CardTitle>
                        <CardDescription>
                            por: enes sönmez
                        </CardDescription>
                        <CardAction>
                            <a
                                href="https://github.com/eness/shadcn-gradient-picker"
                                className={cn(buttonVariants({ variant: 'link' }))}
                            >
                                Visitar
                            </a>
                        </CardAction>
                    </CardHeader>
                </Card>

            </DrawerContent>
        </Drawer>
    </div >)
}