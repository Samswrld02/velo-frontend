"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
} from "react";
import { useQuery } from "@tanstack/react-query";
import type { Organization } from "@/api/types";
import { getOrganizations } from "@/api/organizations";
import { useAuth } from "./AuthContext";

interface OrganizationContextValue {
  currentOrganization: Organization | null;
  organizations: Organization[];
  loading: boolean;
  setCurrentOrganization: (org: Organization) => void;
}

const OrganizationContext = createContext<OrganizationContextValue | undefined>(
  undefined,
);

const STORAGE_KEY = "currentOrganizationId";

export function OrganizationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(STORAGE_KEY);
  });

  const { data: organizations = [], isLoading } = useQuery({
    queryKey: ["organizations", user?.id],
    queryFn: getOrganizations,
    enabled: !!user,
    staleTime: 60_000,
  });

  const currentOrganization =
    organizations.find((o) => o.id === selectedOrgId) ??
    organizations[0] ??
    null;

  const setCurrentOrganization = useCallback((org: Organization) => {
    setSelectedOrgId(org.id);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, org.id);
    }
  }, []);

  return (
    <OrganizationContext.Provider
      value={{
        currentOrganization,
        organizations,
        loading: isLoading,
        setCurrentOrganization,
      }}
    >
      {children}
    </OrganizationContext.Provider>
  );
}

export function useOrganization(): OrganizationContextValue {
  const context = useContext(OrganizationContext);
  if (!context) {
    throw new Error(
      "useOrganization must be used within OrganizationProvider",
    );
  }
  return context;
}
