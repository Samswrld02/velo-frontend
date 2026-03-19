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
    <header className="header">
      <div className="header__container">
        {/* Left: Logo + Nav */}
        <div className="header__left">
          {/* Logo */}
          <div className="header__logo">
            {currentOrganization?.logo_url ? (
              <img
                src={currentOrganization.logo_url}
                alt={currentOrganization.name}
                className="header__logo-img"
              />
            ) : (
              <>
                <Ticket className="header__logo-icon" />
                <span className="header__logo-text">Tickets</span>
              </>
            )}
          </div>

          {/* Navigation */}
          <nav className="header__nav">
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
                <Icon className="header__nav-icon" />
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
                <Shield className="header__nav-icon" />
                Admin
              </Link>
            )}
          </nav>
        </div>

        {/* Right: Org switcher + Notifications + User */}
        <div className="header__right">
          {/* Organization Switcher */}
          {organizations.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button className="header__org-switcher" />
                }
              >
                <Building2 className="header__org-icon" />
                <span className="header__org-name">
                  {currentOrganization?.name ?? "Organisatie"}
                </span>
                {organizations.length > 1 && (
                  <ChevronDown className="header__org-chevron" />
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
                        <span className="header__check">✓</span>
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
                  className="header__user-trigger"
                  aria-label="Gebruikersmenu"
                />
              }
            >
              <Avatar size="sm">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <div className="header__user-info">
                <p className="header__user-name">{user?.name}</p>
                <p className="header__user-email">{user?.email}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} variant="destructive">
                <LogOut className="header__logout-icon" />
                Uitloggen
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
