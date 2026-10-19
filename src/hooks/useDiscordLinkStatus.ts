"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { discordLinkMessage } from "@/lib/discordLinkMessage";

// After the Discord OAuth flow the backend sends us back with ?discord=<status>
export function useDiscordLinkStatus() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const discordStatus = searchParams.get("discord");

  useEffect(() => {
    const message = discordLinkMessage(discordStatus);
    if (!message) return;

    // A fixed id stops React Strict Mode (which runs effects twice in dev) from showing the toast twice
    toast[message.type](message.text, { id: "discord-link" });
    // Remove ?discord from the URL so a refresh doesn't show the toast again
    router.replace(pathname);
  }, [discordStatus, router, pathname]);
}
