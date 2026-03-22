"use client";

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useCallback } from "react"
import { toast } from "sonner"
import {
  LayoutDashboard,
  BarChart3,
  Ticket,
  Users,
  Settings,
  Bell,
  HelpCircle,
  ChevronsUpDown,
  Shield,
  LogOut,
  ChevronDown,
  Building2,
  Link2,
  TrendingUp,
  Network,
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
import { cn, getInitials } from "@/lib/utils"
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
    icon: Ticket,
    match: (p: string) => p.startsWith("/tickets"),
  },
  {
    href: "/contacts",
    label: "Contacts",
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
    href: "/integrations",
    label: "Integrations",
    icon: Link2,
    match: (p: string) => p === "/integrations",
  },
] as const

const FOOTER_LINKS = [
  {
    href: "#",
    label: "Notificaties",
    icon: Bell,
  },
  {
    href: "#",
    label: "Ondersteuning",
    icon: HelpCircle,
  },
] as const

function OrgSwitchItem({
  org,
  isActive,
  onSwitch,
}: {
  org: Organization;
  isActive: boolean;
  onSwitch: (org: Organization) => void;
}) {
  const handleClick = useCallback(() => onSwitch(org), [onSwitch, org]);

  return (
    <DropdownMenuItem onClick={handleClick}>
      {isActive && "✓ "}
      {org.name}
    </DropdownMenuItem>
  );
}


export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isAdmin, logout } = useAuth()
  const { currentOrganization, organizations, setCurrentOrganization } =
    useOrganization()

  const handleOpenSettings = useCallback(() => {
    router.push("/settings")
  }, [router])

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
      {/* Organization Switcher */}
      <div className="sidebar__org-switcher">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<button className="sidebar__org-button" />}
          >
            <div className="sidebar__org-icon">
              <Network />
            </div>
            <div className="sidebar__org-info">
              <span className="sidebar__org-name">
                {currentOrganization?.name ?? "Velo"}
              </span>
              <span className="sidebar__org-plan">Enterprise Plan</span>
            </div>
            <div className="sidebar__org-chevron">
              <ChevronsUpDown />
            </div>
          </DropdownMenuTrigger>
          {organizations.length > 1 && (
            <DropdownMenuContent align="start" side="right" sideOffset={8}>
              {organizations.map((org) => (
                <OrgSwitchItem
                  key={org.id}
                  org={org}
                  isActive={org.id === currentOrganization?.id}
                  onSwitch={handleSwitchOrg}
                />
              ))}
            </DropdownMenuContent>
          )}
        </DropdownMenu>
      </div>

      {/* Navigation */}
      <nav className="sidebar__nav">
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

      {/* Footer Links */}
      <div className="sidebar__footer">
        {FOOTER_LINKS.map(({ href, label, icon: Icon }) => (
          <Link key={label} href={href} className="sidebar__item">
            <Icon />
            <span>{label}</span>
          </Link>
        ))}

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
            <DropdownMenuItem onClick={handleOpenSettings}>
              <Settings />
              Instellingen
            </DropdownMenuItem>
            <DropdownMenuSeparator />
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
