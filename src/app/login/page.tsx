import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <div className="center" style={{ minHeight: "100vh", padding: "1rem" }}>
      <Card style={{ width: "100%", maxWidth: "28rem" }}>
        <CardHeader className="stack stack--gap-2">
          <CardTitle className="heading-3">Inloggen</CardTitle>
          <CardDescription>
            Voer uw gegevens in om toegang te krijgen
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </div>
  );
}
