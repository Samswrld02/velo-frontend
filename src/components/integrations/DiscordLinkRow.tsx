import { MessageSquare } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useDiscordLinkStatus } from "@/hooks/useDiscordLinkStatus";

export function DiscordLinkRow() {
  useDiscordLinkStatus();

  return (
    <Card>
      <CardHeader className="integration-card__header">
        <div className="integration-card__info">
          <CardTitle className="integration-card__title">
            <MessageSquare />
            Discord
          </CardTitle>
          <CardDescription className="integration-card__description">
            Koppel je Discord-account zodat de Velo-bot weet wie je bent.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="integration-card__actions">
        {/* Full-page navigation: the backend redirects on to Discord, so this can't be an axios call */}
        <a
          href="/auth/discord/redirect"
          className={buttonVariants({ size: "sm" })}
        >
          Discord-account koppelen
        </a>
      </CardContent>
    </Card>
  );
}
