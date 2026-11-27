"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AxiosError } from "axios";
import { Copy, ShieldCheck, ShieldOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  confirmPassword,
  confirmTwoFactor,
  disableTwoFactor,
  enableTwoFactor,
  getRecoveryCodes,
  getTwoFactorQrCode,
  getTwoFactorSecretKey,
  isPasswordConfirmed,
  regenerateRecoveryCodes,
  type TwoFactorQrCode,
} from "@/api/twoFactor";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

type Step = "overview" | "password" | "setup" | "recovery-codes";

/** Actions that Fortify only allows after a recent password confirmation. */
type ProtectedAction = "enable" | "disable" | "show-codes" | "regenerate-codes";

function hasStatus(err: unknown, status: number): boolean {
  return err instanceof AxiosError && err.response?.status === status;
}

export function TwoFactorSettings() {
  const { user, setUser } = useAuth();
  const [step, setStep] = useState<Step>("overview");
  const [pendingAction, setPendingAction] = useState<ProtectedAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [qrCode, setQrCode] = useState<TwoFactorQrCode | null>(null);
  const [secretKey, setSecretKey] = useState("");
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);

  if (!user) return null;
  const enabled = user.two_factor_enabled;

  function resetToOverview() {
    setStep("overview");
    setPendingAction(null);
    setError(null);
    setPassword("");
    setCode("");
    setQrCode(null);
    setSecretKey("");
    setRecoveryCodes([]);
  }

  async function showRecoveryCodes() {
    setRecoveryCodes(await getRecoveryCodes());
    setStep("recovery-codes");
  }

  async function perform(action: ProtectedAction) {
    switch (action) {
      case "enable": {
        await enableTwoFactor();
        const [qr, key] = await Promise.all([
          getTwoFactorQrCode(),
          getTwoFactorSecretKey(),
        ]);
        setQrCode(qr);
        setSecretKey(key);
        setStep("setup");
        break;
      }
      case "disable":
        await disableTwoFactor();
        setUser({ ...user!, two_factor_enabled: false });
        resetToOverview();
        toast.success("Tweestapsverificatie is uitgeschakeld.");
        break;
      case "show-codes":
        await showRecoveryCodes();
        break;
      case "regenerate-codes":
        await regenerateRecoveryCodes();
        await showRecoveryCodes();
        toast.success("Nieuwe herstelcodes aangemaakt. De oude werken niet meer.");
        break;
    }
    setPendingAction(null);
  }

  /** Asks for the password first when Fortify's confirmation has expired. */
  async function runProtected(action: ProtectedAction) {
    setBusy(true);
    setError(null);
    try {
      if (await isPasswordConfirmed()) {
        await perform(action);
      } else {
        setPendingAction(action);
        setStep("password");
      }
    } catch (err) {
      handleUnexpected(err, action);
    } finally {
      setBusy(false);
    }
  }

  function handleUnexpected(err: unknown, action: ProtectedAction | null) {
    if (hasStatus(err, 423) && action) {
      setPendingAction(action);
      setStep("password");
      return;
    }
    toast.error("Er ging iets mis. Probeer het opnieuw.");
  }

  async function handleConfirmPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingAction) return;
    setBusy(true);
    setError(null);
    try {
      await confirmPassword(password);
      setPassword("");
      await perform(pendingAction);
    } catch (err) {
      if (hasStatus(err, 422)) {
        setError("Het wachtwoord is onjuist.");
      } else {
        handleUnexpected(err, pendingAction);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmSetup(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await confirmTwoFactor(code.trim());
      setUser({ ...user!, two_factor_enabled: true });
      setCode("");
      await showRecoveryCodes();
      toast.success("Tweestapsverificatie is ingeschakeld.");
    } catch (err) {
      if (hasStatus(err, 422)) {
        setError("De code is ongeldig. Probeer de nieuwste code uit je app.");
      } else {
        handleUnexpected(err, "enable");
      }
    } finally {
      setBusy(false);
    }
  }

  /** Removes the unconfirmed secret so a half-finished setup leaves nothing behind. */
  async function handleCancelSetup() {
    setBusy(true);
    try {
      await disableTwoFactor();
    } catch {
      // Not confirmed yet, so the user can still log in without a code.
    } finally {
      setBusy(false);
      resetToOverview();
    }
  }

  async function handleCopyCodes() {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join("\n"));
      toast.success("Herstelcodes gekopieerd.");
    } catch {
      toast.error("Kopiëren mislukt. Selecteer de codes handmatig.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tweestapsverificatie</CardTitle>
        <CardDescription>
          Beveilig je account met een code uit een authenticator-app, naast je
          wachtwoord.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="stack stack--gap-6">
          <div className="settings__pref-row">
            <div className="settings__pref-info">
              <span className="settings__pref-label">Status</span>
              <span className="settings__pref-description">
                {enabled
                  ? "Bij het inloggen vragen we om een code uit je authenticator-app."
                  : "Je logt nu alleen in met je wachtwoord."}
              </span>
            </div>
            <span
              className={`settings__status-badge ${enabled ? "settings__status-badge--on" : "settings__status-badge--off"}`}
            >
              {enabled ? <ShieldCheck /> : <ShieldOff />}
              {enabled ? "Ingeschakeld" : "Uitgeschakeld"}
            </span>
          </div>

          {step === "password" && (
            <form onSubmit={handleConfirmPassword} className="stack stack--gap-6">
              <div className="form-field">
                <Label htmlFor="two-factor-password">Bevestig je wachtwoord</Label>
                <Input
                  id="two-factor-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  autoFocus
                  required
                />
                <span className="settings__pref-description">
                  Voor deze wijziging vragen we eerst je wachtwoord.
                </span>
              </div>
              {error && (
                <p role="alert" className="settings__form-error">
                  {error}
                </p>
              )}
              <div className="settings__section-footer">
                <Button type="button" variant="outline" onClick={resetToOverview} disabled={busy}>
                  Annuleren
                </Button>
                <Button type="submit" disabled={busy || !password}>
                  {busy ? "Bevestigen..." : "Bevestigen"}
                </Button>
              </div>
            </form>
          )}

          {step === "setup" && qrCode && (
            <form onSubmit={handleConfirmSetup} className="stack stack--gap-6">
              {/* Fjord: numbered steps, because this really is a sequence */}
              <ol className="two-factor-steps">
                <li className="two-factor-steps__step">
                  <span className="two-factor-steps__marker" aria-hidden="true">1</span>
                  <div className="settings__two-factor-setup">
                    <div className="stack stack--gap-2">
                      <span className="settings__pref-label">
                        Scan de QR-code met je authenticator-app
                      </span>
                      <span className="settings__pref-description">
                        Bijvoorbeeld Google Authenticator, Microsoft Authenticator
                        of 1Password. Lukt scannen niet? Voer deze sleutel dan
                        met de hand in:
                      </span>
                      <code className="settings__secret-key">{secretKey}</code>
                    </div>
                    <div
                      className="settings__qr-code"
                      role="img"
                      aria-label="QR-code voor je authenticator-app"
                      dangerouslySetInnerHTML={{ __html: qrCode.svg }}
                    />
                  </div>
                </li>
                <li className="two-factor-steps__step">
                  <span className="two-factor-steps__marker" aria-hidden="true">2</span>
                  <div className="form-field">
                    <Label htmlFor="two-factor-setup-code">
                      Voer de 6-cijferige code uit de app in
                    </Label>
                    <Input
                      id="two-factor-setup-code"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      placeholder="123456"
                      required
                      className="two-factor-steps__code"
                    />
                    <span className="settings__pref-description">
                      Daarna krijg je herstelcodes. Daarmee kom je binnen als je je telefoon kwijt bent.
                    </span>
                  </div>
                </li>
              </ol>
              {error && (
                <p role="alert" className="settings__form-error">
                  {error}
                </p>
              )}
              <div className="settings__section-footer">
                <Button type="button" variant="outline" onClick={handleCancelSetup} disabled={busy}>
                  Annuleren
                </Button>
                <Button type="submit" disabled={busy || code.trim().length !== 6}>
                  {busy ? "Activeren..." : "Activeren"}
                </Button>
              </div>
            </form>
          )}

          {step === "recovery-codes" && (
            <div className="stack stack--gap-6">
              <div className="stack stack--gap-2">
                <span className="settings__pref-label">Herstelcodes</span>
                <span className="settings__pref-description">
                  Bewaar deze codes op een veilige plek. Ben je je telefoon
                  kwijt, dan kun je met elke code één keer inloggen.
                </span>
              </div>
              <ul className="settings__recovery-codes" aria-label="Herstelcodes">
                {recoveryCodes.map((recoveryCode) => (
                  <li key={recoveryCode}>{recoveryCode}</li>
                ))}
              </ul>
              <div className="settings__section-footer">
                <Button type="button" variant="outline" onClick={handleCopyCodes}>
                  <Copy />
                  Kopiëren
                </Button>
                <Button type="button" onClick={resetToOverview}>
                  Klaar
                </Button>
              </div>
            </div>
          )}

          {step === "overview" && (
            <div className="settings__section-footer">
              {enabled ? (
                <>
                  <Button variant="outline" onClick={() => runProtected("show-codes")} disabled={busy}>
                    Herstelcodes tonen
                  </Button>
                  <Button variant="outline" onClick={() => runProtected("regenerate-codes")} disabled={busy}>
                    Nieuwe herstelcodes
                  </Button>
                  <Button variant="destructive" onClick={() => runProtected("disable")} disabled={busy}>
                    Uitschakelen
                  </Button>
                </>
              ) : (
                <Button onClick={() => runProtected("enable")} disabled={busy}>
                  Inschakelen
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
