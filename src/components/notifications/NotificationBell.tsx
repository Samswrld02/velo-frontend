"use client";

import { useEffect, useCallback } from "react";
import { Bell } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { nl } from "date-fns/locale";
import echo from "@/lib/echo";
import { useOrganization } from "@/contexts/OrganizationContext";
import { getNotifications } from "@/api/notifications";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  new_ticket: "Nieuw ticket",
  ticket_closed: "Ticket gesloten",
  new_reply: "Nieuw antwoord",
};

export function NotificationBell() {
  const { currentOrganization } = useOrganization();
  const queryClient = useQueryClient();
  const orgId = currentOrganization?.id;

  const { data, error } = useQuery({
    queryKey: ["notifications", orgId],
    queryFn: getNotifications,
    enabled: !!orgId,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (error) toast.error("Fout bij laden van meldingen.");
  }, [error]);

  // Echo subscription — fires when server creates a Notification record
  useEffect(() => {
    if (!echo || !orgId) return;

    const channel = echo.private(`org.${orgId}`);

    function handleNotificationCreated() {
      queryClient.invalidateQueries({ queryKey: ["notifications", orgId] });
    }

    channel.listen("NotificationCreated", handleNotificationCreated);

    return () => {
      channel.stopListening("NotificationCreated", handleNotificationCreated);
    };
  }, [orgId, queryClient]);

  const unreadCount = data?.unread_count ?? 0;
  const notifications = data?.data ?? [];

  const handleTriggerClick = useCallback(() => {
    // Refetch on open to get latest notifications
    queryClient.invalidateQueries({ queryKey: ["notifications", orgId] });
  }, [queryClient, orgId]);

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label="Meldingen"
            className="relative rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            onClick={handleTriggerClick}
          />
        }
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-medium text-destructive-foreground">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b px-3 py-2">
          <h3 className="text-sm font-medium">Meldingen</h3>
        </div>
        <ScrollArea className="max-h-80">
          {notifications.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-muted-foreground">
              Geen meldingen
            </div>
          ) : (
            <div className="divide-y">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`px-3 py-2.5 text-sm ${
                    !notification.is_read ? "bg-primary/5" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {NOTIFICATION_TYPE_LABELS[notification.type] ??
                        notification.type}
                    </span>
                    {!notification.is_read && (
                      <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    )}
                  </div>
                  {notification.subject && (
                    <p className="mt-0.5 text-sm font-medium truncate">
                      {notification.ticket_number
                        ? `#${notification.ticket_number} — `
                        : ""}
                      {notification.subject}
                    </p>
                  )}
                  {notification.customer_name && (
                    <p className="text-xs text-muted-foreground truncate">
                      {notification.customer_name}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(notification.created_at), {
                      addSuffix: true,
                      locale: nl,
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
