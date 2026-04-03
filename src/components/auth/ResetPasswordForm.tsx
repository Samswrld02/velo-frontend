"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Lock, Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";
import { AxiosError } from "axios";
import { resetPassword } from "@/api/auth";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const email = searchParams.get("email") ?? "";

  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFormError(null);
    setFieldErrors({});

    try {
      await resetPassword(token, email, password, passwordConfirmation);
      toast.success("Uw wachtwoord is opnieuw ingesteld. U kunt nu inloggen.");
      router.push("/login");
    } catch (err) {
      if (err instanceof AxiosError && err.response?.status === 422) {
        const errors = err.response.data?.errors;
        if (errors) {
          const mapped: Record<string, string> = {};
          for (const [key, msgs] of Object.entries(errors)) {
            if (Array.isArray(msgs) && msgs[0]) {
              mapped[key] = msgs[0] as string;
            }
          }
          if (Object.keys(mapped).length > 0) {
            setFieldErrors(mapped);
            return;
          }
        }
        setFormError(
          err.response.data?.message ?? "Het wachtwoordhersteltoken is ongeldig of verlopen.",
        );
      } else if (err instanceof AxiosError && err.response?.status === 429) {
        toast.error(
          err.response.data?.message ?? "Te veel verzoeken. Probeer het later opnieuw.",
        );
      } else {
        toast.error("Er is een systeemfout opgetreden. Probeer het later opnieuw.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="reset-password-form">
      {formError && (
        <p role="alert" className="reset-password-form__error-banner">
          {formError}
        </p>
      )}

      <div className="reset-password-form__field">
        <label htmlFor="password" className="reset-password-form__label">
          Nieuw wachtwoord
        </label>
        <div className="reset-password-form__input-wrapper">
          <Lock className="reset-password-form__input-icon" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            className="reset-password-form__input reset-password-form__input--password"
            placeholder="Minimaal 8 tekens"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setFieldErrors((prev) => ({ ...prev, password: "" }));
            }}
            autoComplete="new-password"
            aria-invalid={fieldErrors.password ? "true" : undefined}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
          />
          <button
            type="button"
            className="reset-password-form__toggle-password"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Wachtwoord verbergen" : "Wachtwoord tonen"}
          >
            {showPassword ? <Eye aria-hidden={true} /> : <EyeOff aria-hidden={true} />}
          </button>
        </div>
        {fieldErrors.password && (
          <p id="password-error" role="alert" className="reset-password-form__field-error">
            {fieldErrors.password}
          </p>
        )}
      </div>

      <div className="reset-password-form__field">
        <label htmlFor="password_confirmation" className="reset-password-form__label">
          Wachtwoord bevestigen
        </label>
        <div className="reset-password-form__input-wrapper">
          <Lock className="reset-password-form__input-icon" />
          <input
            id="password_confirmation"
            type={showPassword ? "text" : "password"}
            className="reset-password-form__input"
            placeholder="Herhaal uw wachtwoord"
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
            autoComplete="new-password"
          />
        </div>
      </div>

      <button
        type="submit"
        className="reset-password-form__submit"
        disabled={loading}
      >
        {loading ? (
          <Loader2 className="reset-password-form__spinner" />
        ) : (
          <>
            <span>Wachtwoord opnieuw instellen</span>
            <ArrowRight className="reset-password-form__submit-arrow" />
          </>
        )}
      </button>
    </form>
  );
}
