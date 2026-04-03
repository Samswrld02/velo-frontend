"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Mail, ArrowRight, Loader2, ArrowLeft } from "lucide-react";
import { AxiosError } from "axios";
import { forgotPassword } from "@/api/auth";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFieldError(null);

    try {
      await forgotPassword(email);
      setSubmitted(true);
    } catch (err) {
      if (err instanceof AxiosError && err.response?.status === 422) {
        const emailErrors = err.response.data?.errors?.email;
        if (emailErrors?.[0]) {
          setFieldError(emailErrors[0]);
        } else {
          toast.error("Er is een systeemfout opgetreden. Probeer het later opnieuw.");
        }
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

  if (submitted) {
    return (
      <div className="forgot-password-form">
        <p className="forgot-password-form__success">
          Als dit e-mailadres bij ons bekend is, ontvangt u een herstelmail.
        </p>
        <Link href="/login" className="forgot-password-form__back-link">
          <ArrowLeft className="forgot-password-form__back-icon" />
          <span>Terug naar inloggen</span>
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="forgot-password-form">
      <div className="forgot-password-form__field">
        <label htmlFor="email" className="forgot-password-form__label">
          E-mailadres
        </label>
        <div className="forgot-password-form__input-wrapper">
          <Mail className="forgot-password-form__input-icon" />
          <input
            id="email"
            type="email"
            className="forgot-password-form__input"
            placeholder="agent@velo.nl"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldError(null);
            }}
            autoComplete="email"
            aria-invalid={fieldError ? "true" : undefined}
            aria-describedby={fieldError ? "email-error" : undefined}
          />
        </div>
        {fieldError && (
          <p id="email-error" role="alert" className="forgot-password-form__error">
            {fieldError}
          </p>
        )}
      </div>

      <button
        type="submit"
        className="forgot-password-form__submit"
        disabled={loading}
      >
        {loading ? (
          <Loader2 className="forgot-password-form__spinner" />
        ) : (
          <>
            <span>Herstelmail versturen</span>
            <ArrowRight className="forgot-password-form__submit-arrow" />
          </>
        )}
      </button>

      <Link href="/login" className="forgot-password-form__back-link">
        <ArrowLeft className="forgot-password-form__back-icon" />
        <span>Terug naar inloggen</span>
      </Link>
    </form>
  );
}
