import { Input } from "../ui/input";
import { api } from "../../lib/apiFetch";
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
import useUserStore from "@/storage/userStore";
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const setAccessToken = useUserStore((state) => state.setAccessToken);
  const accessToken = useUserStore((state) => state.accessToken);
  async function handleLogin(e: React.SubmitEvent) {
    e.preventDefault();
    const formData = new FormData(e.target);
    console.log(formData);
    const tokenRequest = await api.post("/auth/login", {
      email: formData.get("email"),
      password: formData.get("password"),
    });
    console.log(tokenRequest.data);
    setAccessToken(tokenRequest.data.accessToken)
    if (tokenRequest.status === 200) router.push('/');
  }
  return (
    <Card className="my-auto mx-auto w-full max-w-sm">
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
        <form id="loginForm" onSubmit={handleLogin}>
          <div className="flex flex-col gap-6">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="email@example.com"
                required
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center">
                <Label htmlFor="password">Senha</Label>
              </div>
              <Input id="password" name="password" type="password" required />
            </div>
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex-col gap-2">
        <Button form="loginForm" type="submit" className="w-full">
          Login
        </Button>
      </CardFooter>
    </Card>
  );
}
