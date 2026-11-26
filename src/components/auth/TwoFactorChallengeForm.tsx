"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { KeyRound, ArrowRight, ArrowLeft, Loader2 } from "lucide-react";
import { AxiosError } from "axios";

interface TwoFactorChallengeFormProps {
  onCancel: () => void;
}

export function TwoFactorChallengeForm({ onCancel }: TwoFactorChallengeFormProps) {
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { completeTwoFactorLogin } = useAuth();

  function toggleRecoveryCode() {
    setUseRecoveryCode(!useRecoveryCode);
    setCode("");
    setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFormError(null);

    try {
      await completeTwoFactorLogin(
        useRecoveryCode ? { recovery_code: code.trim() } : { code: code.trim() },
      );
    } catch (err) {
      if (err instanceof AxiosError && err.response?.status === 422) {
        setFormError(
          useRecoveryCode
            ? "Deze herstelcode is ongeldig of al gebruikt."
            : "De code is ongeldig. Controleer uw authenticator-app en probeer het opnieuw.",
        );
      } else if (err instanceof AxiosError && err.response?.status === 429) {
        setFormError("Te veel pogingen. Probeer het over een minuut opnieuw.");
      } else {
        toast.error(
          "Er is een systeemfout opgetreden. Probeer het later opnieuw.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="login-form">
      <p className="login-form__intro">
        {useRecoveryCode
          ? "Voer een van uw herstelcodes in om toegang te krijgen tot uw account."
          : "Open uw authenticator-app en voer de 6-cijferige code in."}
      </p>

      {/* Code */}
      <div className="login-form__field">
        <div className="login-form__label-row">
          <label htmlFor="two-factor-code" className="login-form__label">
            {useRecoveryCode ? "Herstelcode" : "Verificatiecode"}
          </label>
          <button
            type="button"
            className="login-form__switch"
            onClick={toggleRecoveryCode}
          >
            {useRecoveryCode ? "Authenticator-code gebruiken" : "Herstelcode gebruiken"}
          </button>
        </div>
        <div className="login-form__input-wrapper">
          <KeyRound className="login-form__input-icon" />
          <input
            key={useRecoveryCode ? "recovery" : "code"}
            id="two-factor-code"
            className="login-form__input"
            placeholder={useRecoveryCode ? "xxxxxxxxxx-xxxxxxxxxx" : "123456"}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            autoFocus
            {...(useRecoveryCode
              ? { autoComplete: "off" }
              : {
                  autoComplete: "one-time-code",
                  inputMode: "numeric" as const,
                  pattern: "[0-9]{6}",
                  maxLength: 6,
                })}
          />
        </div>
      </div>

      {/* Error banner */}
      {formError && (
        <p role="alert" className="login-form__error">
          {formError}
        </p>
      )}

      {/* Submit */}
      <button
        type="submit"
        className="login-form__submit"
        disabled={loading}
      >
        {loading ? (
          <Loader2 className="login-form__spinner" />
        ) : (
          <>
            <span>Verifiëren</span>
            <ArrowRight className="login-form__submit-arrow" />
          </>
        )}
      </button>

      <button type="button" className="login-form__back" onClick={onCancel}>
        <ArrowLeft aria-hidden={true} />
        Terug naar inloggen
      </button>
    </form>
  );
}
