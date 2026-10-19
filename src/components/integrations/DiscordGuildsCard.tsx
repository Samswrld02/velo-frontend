import { Server } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useDiscordGuilds } from "@/hooks/useDiscordGuilds";

export function DiscordGuildsCard() {
  const { data: guilds = [], isLoading } = useDiscordGuilds();

  return (
    <Card>
      <CardHeader className="integration-card__header">
        <div className="integration-card__info">
          <CardTitle className="integration-card__title">
            <Server />
            Discord-servers
          </CardTitle>
          <CardDescription className="integration-card__description">
            Kanalen waar Velo meldingen in post.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="integration-card__description">Servers laden…</p>
        ) : guilds.length === 0 ? (
          <p className="integration-card__description">
            Typ /kanaal in het Discord-kanaal waar Velo moet posten.
          </p>
        ) : (
          <ul className="discord-guilds">
            {guilds.map((guild) => (
              <li key={guild.id} className="discord-guilds__item">
                <span className="discord-guilds__name">{guild.name}</span>
                <span className="discord-guilds__channel">
                  #{guild.channel_name}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
