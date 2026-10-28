import { Input } from "../ui/input";

import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
    FieldContent,
} from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Label } from "../ui/label";

export default function LoginForm() {
    return (<Card className="my-auto mx-auto w-full max-w-sm">
        <CardHeader>
            <CardTitle>Entrar</CardTitle>
            <CardDescription>
                Insira seus dados abaixo para entrar na sua conta
            </CardDescription>
            <CardAction>
                <Button variant="link">Registrar</Button>
            </CardAction>
        </CardHeader>
        <CardContent>
            <form>
                <div className="flex flex-col gap-6">
                    <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="email@example.com"
                            required
                        />
                    </div>
                    <div className="grid gap-2">
                        <div className="flex items-center">
                            <Label htmlFor="password">Password</Label>
                        </div>
                        <Input id="password" type="password" required />
                    </div>
                </div>
            </form>
        </CardContent>
        <CardFooter className="flex-col gap-2">
            <Button type="submit" className="w-full">
                Login
            </Button>
        </CardFooter>
    </Card>
    );
}