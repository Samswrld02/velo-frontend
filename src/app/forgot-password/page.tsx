import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Wachtwoord vergeten"
      subtitle="Vul je e-mailadres in. We sturen je een link waarmee je een nieuw wachtwoord kiest."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
