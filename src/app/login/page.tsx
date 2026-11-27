import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <AuthShell
      title="Inloggen bij Velo"
      subtitle="Welkom terug. Log in om verder te gaan met je tickets."
    >
      <LoginForm />
    </AuthShell>
  );
}
