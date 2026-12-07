"use client";

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useState } from "react"
import {
  LayoutDashboard,
  Ticket,
  Users,
  ChevronsUpDown,
  Shield,
  Link2,
  TrendingUp,
  Network,
} from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { useOrganization } from "@/contexts/OrganizationContext"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
    icon: Ticket,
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
    href: "/integrations",
    label: "Integraties",
    icon: Link2,
    match: (p: string) => p === "/integrations",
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
  const [imgError, setImgError] = useState(false);
  const handleImgError = useCallback(() => setImgError(true), []);

  return (
    <DropdownMenuItem onClick={handleClick}>
      <div className="sidebar__org-item-logo">
        {org.logo_url && !imgError ? (
          // eslint-disable-next-line @next/next/no-img-element -- user-uploaded URL from any host
          <img src={org.logo_url} alt={org.name} onError={handleImgError} />
        ) : (
          <Network />
        )}
      </div>
      <span className={cn(isActive && "sidebar__org-item-name--active")}>
        {org.name}
      </span>
      {isActive && <span className="sidebar__org-item-check">✓</span>}
    </DropdownMenuItem>
  );
}


export function Sidebar() {
  const pathname = usePathname()
  const { user, isAdmin } = useAuth()
  const { currentOrganization, organizations, setCurrentOrganization } =
    useOrganization()

  const handleSwitchOrg = useCallback(
    (org: Organization) => {
      setCurrentOrganization(org)
    },
    [setCurrentOrganization],
  )

  const [logoError, setLogoError] = useState(false);
  const handleLogoError = useCallback(() => setLogoError(true), []);

  return (
    <aside className="sidebar">
      {/* Organization Switcher */}
      <div className="sidebar__org-switcher">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<button className="sidebar__org-button" />}
          >
            <div className="sidebar__org-icon">
              {currentOrganization?.logo_url && !logoError ? (
                // eslint-disable-next-line @next/next/no-img-element -- user-uploaded URL from any host
                <img
                  src={currentOrganization.logo_url}
                  alt={currentOrganization.name}
                  className="sidebar__org-logo"
                  onError={handleLogoError}
                />
              ) : (
                <Network />
              )}
            </div>
            <div className="sidebar__org-info">
              <span className="sidebar__org-name">velo</span>
              <span className="sidebar__org-plan">
                {currentOrganization?.name ?? "Geen organisatie"}
              </span>
            </div>
            <div className="sidebar__org-chevron">
              <ChevronsUpDown />
            </div>
          </DropdownMenuTrigger>
          {organizations.length > 1 && (
            <DropdownMenuContent align="start" side="bottom" sideOffset={8}>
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
            <div className="sidebar__section-label">Organisatie</div>
            <Link
              href="/admin"
              className={cn(
                "sidebar__item",
                pathname.startsWith("/admin") && "sidebar__item--active",
              )}
            >
              <Shield />
              <span>Beheer</span>
            </Link>
          </>
        )}
      </nav>

      <div className="sidebar__spacer" />

      {/* Alleen ter info: wie er is ingelogd. Het profielmenu staat rechtsboven in de header. */}
      <div className="sidebar__user">
        <span className="sidebar__user-name">{user?.name}</span>
        <span className="sidebar__user-email">{user?.email}</span>
      </div>
    </aside>
  )
}
