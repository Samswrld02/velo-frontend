import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Kies een nieuw wachtwoord"
      subtitle="Daarna log je direct in met je nieuwe wachtwoord."
    >
      <Suspense fallback={<div>Laden...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
