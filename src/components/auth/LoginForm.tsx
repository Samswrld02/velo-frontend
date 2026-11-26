"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";
import { AxiosError } from "axios";
import { TwoFactorChallengeForm } from "./TwoFactorChallengeForm";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false);
  const { login } = useAuth();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFormError(null);

    try {
      const { twoFactor } = await login(email, password);
      if (twoFactor) {
        setNeedsTwoFactor(true);
      }
    } catch (err) {
      if (
        err instanceof AxiosError &&
        (err.response?.status === 401 || err.response?.status === 403)
      ) {
        setFormError(
          err.response?.data?.message ?? "Inloggen mislukt. Controleer uw gegevens en probeer het opnieuw.",
        );
      } else {
        toast.error(
          "Er is een systeemfout opgetreden. Probeer het later opnieuw.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  if (needsTwoFactor) {
    return (
      <TwoFactorChallengeForm
        onCancel={() => {
          setNeedsTwoFactor(false);
          setPassword("");
        }}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="login-form">
      {/* Email */}
      <div className="login-form__field">
        <label htmlFor="email" className="login-form__label">
          E-mailadres
        </label>
        <div className="login-form__input-wrapper">
          <Mail className="login-form__input-icon" />
          <input
            id="email"
            type="email"
            className="login-form__input"
            placeholder="agent@velo.nl"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>
      </div>

      {/* Password */}
      <div className="login-form__field">
        <div className="login-form__label-row">
          <label htmlFor="password" className="login-form__label">
            Wachtwoord
          </label>
          <Link href="/forgot-password" className="login-form__forgot">
            Wachtwoord vergeten?
          </Link>
        </div>
        <div className="login-form__input-wrapper">
          <Lock className="login-form__input-icon" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            className="login-form__input login-form__input--password"
            placeholder="••••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
          <button
            type="button"
            className="login-form__toggle-password"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Wachtwoord verbergen" : "Wachtwoord tonen"}
          >
            {showPassword ? <Eye aria-hidden={true} /> : <EyeOff aria-hidden={true} />}
          </button>
        </div>
      </div>

      {/* Remember me */}
      <div className="login-form__remember">
        <input
          id="remember"
          type="checkbox"
          className="login-form__checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
        <label htmlFor="remember" className="login-form__remember-label">
          30 dagen ingelogd blijven
        </label>
      </div>

      {/* Error banner */}
      {formError && (
        <p id="login-form-error" role="alert" className="login-form__error">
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
            <span>Inloggen</span>
            <ArrowRight className="login-form__submit-arrow" />
          </>
        )}
      </button>
    </form>
  );
}
