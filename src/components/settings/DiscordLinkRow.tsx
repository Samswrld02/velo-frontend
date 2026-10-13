import { buttonVariants } from "@/components/ui/button"

export function DiscordLinkRow() {
  return (
    <div className="settings__pref-row">
      <div className="settings__pref-info">
        <span className="settings__pref-label">Discord</span>
        <span className="settings__pref-description">
          Koppel je Discord-account zodat de Velo-bot weet wie je bent.
        </span>
      </div>
      {/* Full-page navigation: the backend redirects on to Discord, so this can't be an axios call */}
      <a href="/auth/discord/redirect" className={buttonVariants({ variant: "outline" })}>
        Discord-account koppelen
      </a>
    </div>
  )
}
