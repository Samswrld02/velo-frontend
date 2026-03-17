"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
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
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentOrganization, setCurrentOrgState] =
    useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setOrganizations([]);
      setCurrentOrgState(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    getOrganizations()
      .then((orgs) => {
        if (cancelled) return;
        setOrganizations(orgs);

        // Restore previously selected org from localStorage
        const storedId =
          typeof window !== "undefined"
            ? localStorage.getItem(STORAGE_KEY)
            : null;
        const restored = storedId ? orgs.find((o) => o.id === storedId) : null;
        setCurrentOrgState(restored ?? orgs[0] ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setOrganizations([]);
          setCurrentOrgState(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const setCurrentOrganization = useCallback((org: Organization) => {
    setCurrentOrgState(org);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, org.id);
    }
  }, []);

  return (
    <OrganizationContext.Provider
      value={{
        currentOrganization,
        organizations,
        loading,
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
