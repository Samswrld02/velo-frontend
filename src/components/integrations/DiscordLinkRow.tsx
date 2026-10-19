import { MessageSquare } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useDiscordLinkStatus } from "@/hooks/useDiscordLinkStatus";
import { useDiscordConnection } from "@/hooks/useDiscordConnection";

export function DiscordLinkRow() {
  useDiscordLinkStatus();
  const { data: discordStatus } = useDiscordConnection();
  const isConnected = discordStatus?.connected ?? false;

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
        {/* No badge while loading, so it doesn't flash "Niet verbonden" first */}
        {discordStatus && (
          <Badge variant={isConnected ? "default" : "secondary"}>
            {isConnected
              ? `Verbonden als ${discordStatus.nickname}`
              : "Niet verbonden"}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="integration-card__actions">
        {/* Full-page navigation: the backend redirects on to Discord, so this can't be an axios call */}
        <a
          href="/auth/discord/redirect"
          className={buttonVariants({ size: "sm" })}
        >
          {isConnected ? "Opnieuw koppelen" : "Discord-account koppelen"}
        </a>
      </CardContent>
    </Card>
  );
}
