"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { NotificationNudge } from "@/components/notifications/NotificationNudge";
import { useOrganization } from "@/contexts/OrganizationContext";
import { NoOrganizationNotice } from "@/components/layout/NoOrganizationNotice";
import { resolveShellState } from "@/lib/appShell";

function AppShellSkeleton() {
  return (
    <div className="app-shell" style={{ pointerEvents: "none" }}>
      <div className="app-shell__skel-sidebar">
        <div className="skeleton app-shell__skel-logo" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton app-shell__skel-nav-item" />
        ))}
      </div>
      <div className="app-shell__main">
        <div className="app-shell__skel-header">
          <div className="skeleton app-shell__skel-search" />
          <div className="skeleton app-shell__skel-avatar" />
        </div>
        <main className="app-shell__content">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton app-shell__skel-content-row" />
          ))}
        </main>
      </div>
    </div>
  );
}

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, isAdmin, logout } = useAuth();
  const { currentOrganization, loading: organizationsLoading } = useOrganization();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router]);

  const shellState = resolveShellState({
    authLoading: loading,
    hasUser: user !== null,
    organizationsLoading,
    hasOrganization: currentOrganization !== null,
    isAdmin,
    pathname,
  });

  if (shellState === "loading") return <AppShellSkeleton />;

  if (shellState === "no-organization") {
    return <NoOrganizationNotice isAdmin={isAdmin} onLogout={logout} />;
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-shell__main">
        <Header />
        <div className="app-shell__banner">
          <NotificationNudge />
        </div>
        <main id="main-content" className="app-shell__content">
          {children}
        </main>
      </div>
    </div>
  );
}
