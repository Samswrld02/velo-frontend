"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback } from "react"
import { toast } from "sonner"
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
  Bell,
} from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { useOrganization } from "@/contexts/OrganizationContext"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { NotificationBell } from "@/components/notifications/NotificationBell"
import { cn } from "@/lib/utils"
import type { Organization } from "@/api/types"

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
] as const

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?"
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const { user, isAdmin, logout } = useAuth()
  const { currentOrganization, organizations, setCurrentOrganization } =
    useOrganization()

  const handleLogout = useCallback(async () => {
    await logout()
    toast.success("Je bent succesvol uitgelogd.")
  }, [logout])

  const handleSwitchOrg = useCallback(
    (org: Organization) => {
      setCurrentOrganization(org)
    },
    [setCurrentOrganization],
  )

  const initials = user?.name ? getInitials(user.name) : "?"

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar__logo">
        {currentOrganization?.logo_url ? (
          <img
            src={currentOrganization.logo_url}
            alt={currentOrganization.name}
            style={{ height: 28, width: "auto", objectFit: "contain" }}
          />
        ) : (
          <>
            <Ticket />
            <span>Velo</span>
          </>
        )}
      </div>

      {/* Navigation */}
      <nav className="sidebar__nav">
        <div className="sidebar__section-label">Menu</div>
        {NAV_LINKS.map(({ href, label, icon: Icon, match }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "sidebar__item",
              match(pathname) && "sidebar__item--active",
            )}
          >
            <Icon />
            <span>{label}</span>
          </Link>
        ))}
        {isAdmin && (
          <>
            <div className="sidebar__section-label">Beheer</div>
            <Link
              href="/admin"
              className={cn(
                "sidebar__item",
                pathname.startsWith("/admin") && "sidebar__item--active",
              )}
            >
              <Shield />
              <span>Admin</span>
            </Link>
          </>
        )}
      </nav>

      {/* Spacer */}
      <div className="sidebar__spacer" />

      {/* Footer */}
      <div className="sidebar__footer">
        {/* Organization Switcher */}
        {organizations.length > 1 && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<button className="sidebar__item" />}
            >
              <Building2 />
              <span>{currentOrganization?.name ?? "Organisatie"}</span>
              <ChevronDown style={{ marginLeft: "auto", width: 14, height: 14 }} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="right" sideOffset={8}>
              {organizations.map((org) => (
                <DropdownMenuItem
                  key={org.id}
                  onClick={() => handleSwitchOrg(org)}
                >
                  {org.id === currentOrganization?.id && "✓ "}
                  {org.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Notifications */}
        <NotificationBell />

        {/* User */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<button className="sidebar__user" />}
          >
            <Avatar size="sm">
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="sidebar__user-info">
              <span className="sidebar__user-name">{user?.name}</span>
              <span className="sidebar__user-email">{user?.email}</span>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="right" sideOffset={8}>
            <DropdownMenuItem onClick={handleLogout} variant="destructive">
              <LogOut />
              Uitloggen
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  )
}
