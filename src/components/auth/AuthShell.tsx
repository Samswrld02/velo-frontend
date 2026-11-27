import type { ReactNode } from "react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const PREVIEW_ROWS = [
  { subject: "Factuur maart dubbel afgeschreven", status: "Nieuw", modifier: "new" },
  { subject: "Koppeling met Exact Online geeft 403", status: "Wacht op klant", modifier: "waiting_for_customer" },
  { subject: "Collega toevoegen aan organisatie", status: "Opgelost", modifier: "resolved" },
] as const;

/**
 * Fjord auth layout: the form on the left, a calm ink panel with a glimpse
 * of the ticket list on the right. Shared by login, forgot and reset password.
 */
export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="login-page">
      <div className="login-page__column">
        <div className="login-page__logo">
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="9" fill="currentColor" />
            <path d="M10 11l6 11 6-11" fill="none" stroke="var(--color-inverse-primary)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>velo</span>
        </div>

        <main className="login-page__main">
          <div className="login-page__container">
            <div className="login-page__brand">
              <h1 className="login-page__title">{title}</h1>
              <p className="login-page__subtitle">{subtitle}</p>
            </div>
            <div className="login-page__card">{children}</div>
          </div>
        </main>

        <footer className="login-page__footer">
          <p className="login-page__copyright">&copy; 2026 Velo</p>
          <div className="login-page__footer-links">
            <a href="#">Privacybeleid</a>
            <a href="#">Servicevoorwaarden</a>
          </div>
        </footer>
      </div>

      <aside className="login-page__aside" aria-label="Over Velo">
        <div className="login-page__aside-text">
          <h2>Elke klantvraag op één plek, met het hele team erbij.</h2>
          <p>
            E-mail, notities en afspraken komen samen in één rustige lijst. Je ziet direct wat nieuw
            is en wat op jou wacht.
          </p>
        </div>
        <ul className="login-page__preview" aria-hidden="true">
          {PREVIEW_ROWS.map((row) => (
            <li key={row.subject} className="login-page__preview-row">
              <span className="login-page__preview-subject">{row.subject}</span>
              <span className={`badge badge--status badge--status-${row.modifier}`}>
                <span className="badge__dot" />
                {row.status}
              </span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
