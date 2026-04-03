import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <div className="login-page">
      {/* Atmospheric background */}
      <div className="login-page__glow login-page__glow--center" />
      <div className="login-page__glow login-page__glow--top-left" />
      <div className="login-page__glow login-page__glow--bottom-right" />

      {/* Main content */}
      <main className="login-page__main">
        <div className="login-page__container">
          {/* Brand identity */}
          <div className="login-page__brand">
            <div className="login-page__brand-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="1" />
                <circle cx="12" cy="5" r="1" />
                <circle cx="12" cy="19" r="1" />
                <circle cx="5" cy="12" r="1" />
                <circle cx="19" cy="12" r="1" />
                <line x1="12" y1="6" x2="12" y2="11" />
                <line x1="12" y1="13" x2="12" y2="18" />
                <line x1="6" y1="12" x2="11" y2="12" />
                <line x1="13" y1="12" x2="18" y2="12" />
              </svg>
            </div>
            <h1 className="login-page__title">Wachtwoord vergeten</h1>
            <p className="login-page__subtitle">
              Voer uw e-mailadres in om een herstelmail te ontvangen
            </p>
          </div>

          {/* Form card */}
          <div className="login-page__card">
            <ForgotPasswordForm />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="login-page__footer">
        <p className="login-page__copyright">
          &copy; 2026 Velo Helpdesk. Alle rechten voorbehouden.
        </p>
        <div className="login-page__footer-links">
          <a href="#">Privacybeleid</a>
          <a href="#">Servicevoorwaarden</a>
        </div>
      </footer>
    </div>
  );
}
