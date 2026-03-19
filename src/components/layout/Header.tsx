"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback } from "react";
import { toast } from "sonner";
import {
  LayoutDashboard,
  List,
  Users,
  TrendingUp,
  Link2,
  Shield,
  LogOut,
  ChevronDown,
  Building2,
  Ticket,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { buttonVariants } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { cn } from "@/lib/utils";
import type { Organization } from "@/api/types";

const NAV_LINKS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    match: (p: string) => p === "/dashboard",
  },
  {
    href: "/tickets",
    label: "Tickets",
    icon: List,
    match: (p: string) => p.startsWith("/tickets"),
  },
  {
    href: "/contacts",
    label: "Contacten",
    icon: Users,
    match: (p: string) => p === "/contacts",
  },
  {
    href: "/crm",
    label: "CRM",
    icon: TrendingUp,
    match: (p: string) => p === "/crm",
  },
  {
    href: "/koppelingen",
    label: "Koppelingen",
    icon: Link2,
    match: (p: string) => p === "/koppelingen",
  },
] as const;

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?"
  );
}

export function Header() {
  const pathname = usePathname();
  const { user, isAdmin, logout } = useAuth();
  const { currentOrganization, organizations, setCurrentOrganization } =
    useOrganization();

  const handleLogout = useCallback(async () => {
    await logout();
    toast.success("Je bent succesvol uitgelogd.");
  }, [logout]);

  const handleSwitchOrg = useCallback(
    (org: Organization) => {
      setCurrentOrganization(org);
    },
    [setCurrentOrganization],
  );

  const initials = user?.name ? getInitials(user.name) : "?";

  return (
    <header className="border-b bg-background shrink-0">
      <div className="container mx-auto px-4 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Logo + Nav */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Logo */}
          <div className="flex items-center gap-2">
            {currentOrganization?.logo_url ? (
              <img
                src={currentOrganization.logo_url}
                alt={currentOrganization.name}
                className="h-8 w-auto object-contain"
              />
            ) : (
              <>
                <Ticket className="h-6 w-6 text-primary" />
                <span className="text-xl font-bold">Tickets</span>
              </>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex flex-wrap items-center gap-1">
            {NAV_LINKS.map(({ href, label, icon: Icon, match }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  buttonVariants({
                    variant: match(pathname) ? "default" : "ghost",
                    size: "sm",
                  }),
                )}
              >
                <Icon className="h-4 w-4 mr-1.5" />
                {label}
              </Link>
            ))}
            {isAdmin && (
              <Link
                href="/admin"
                className={cn(
                  buttonVariants({
                    variant: pathname.startsWith("/admin")
                      ? "default"
                      : "ghost",
                    size: "sm",
                  }),
                )}
              >
                <Shield className="h-4 w-4 mr-1.5" />
                Admin
              </Link>
            )}
          </nav>
        </div>

        {/* Right: Org switcher + Notifications + User */}
        <div className="flex items-center gap-2">
          {/* Organization Switcher */}
          {organizations.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm hover:bg-accent transition-colors"
                  />
                }
              >
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <span className="max-w-[140px] truncate">
                  {currentOrganization?.name ?? "Organisatie"}
                </span>
                {organizations.length > 1 && (
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                )}
              </DropdownMenuTrigger>
              {organizations.length > 1 && (
                <DropdownMenuContent align="end">
                  {organizations.map((org) => (
                    <DropdownMenuItem
                      key={org.id}
                      onClick={() => handleSwitchOrg(org)}
                      className={
                        org.id === currentOrganization?.id ? "font-medium" : ""
                      }
                    >
                      {org.id === currentOrganization?.id && (
                        <span className="mr-1.5 text-primary">✓</span>
                      )}
                      {org.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              )}
            </DropdownMenu>
          )}

          {/* Notifications */}
          <NotificationBell />

          {/* User avatar + logout */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Gebruikersmenu"
                />
              }
            >
              <Avatar size="sm">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <div className="px-2 py-1.5 text-sm">
                <p className="font-medium">{user?.name}</p>
                <p className="text-muted-foreground text-xs">{user?.email}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} variant="destructive">
                <LogOut className="h-4 w-4 mr-2" />
                Uitloggen
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
