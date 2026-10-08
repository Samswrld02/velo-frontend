"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { toast } from "sonner";
import type { Organization } from "@/api/types";
import { getOrganizations } from "@/api/organizations";
import { useAuth } from "@/contexts/AuthContext";

// Helper function to convert hex to HSL
export const hexToHSL = (hex: string): string => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return "0 0% 0%";

  const r = parseInt(result[1], 16) / 255;
  const g = parseInt(result[2], 16) / 255;
  const b = parseInt(result[3], 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0,
    s = 0,
    l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  h = Math.round(h * 360);
  s = Math.round(s * 100);
  l = Math.round(l * 100);

  return `${h} ${s}% ${l}%`;
};

interface OrganizationContextValue {
  currentOrganization: Organization | null;
  organizations: Organization[];
  setCurrentOrganization: (org: Organization) => void;
  loading: boolean;
}

const OrganizationContext = createContext<OrganizationContextValue | undefined>(
  undefined,
);

export function OrganizationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const [currentOrganization, setCurrentOrganizationState] =
    useState<Organization | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  // Voor welke gebruiker de organisaties zijn opgehaald. `loading` wordt hiervan afgeleid,
  // zodat er na het inloggen geen render is met een gebruiker maar zonder (opgehaalde) organisatie.
  const [loadedForUserId, setLoadedForUserId] = useState<string | null>(null);
  const loading = user !== null && loadedForUserId !== user.id;

  const applyBrandColors = useCallback((org: Organization) => {
    if (org.brand_colors?.primary) {
      document.documentElement.style.setProperty(
        "--color-primary",
        org.brand_colors.primary,
      );
    }
  }, []);

  useEffect(() => {
    if (!user) {
      // Logging out must clear the organisation state that this effect loaded earlier.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOrganizations([]);
      setCurrentOrganizationState(null);
      localStorage.removeItem("currentOrganizationId");
      document.documentElement.style.removeProperty("--color-primary");
      setLoadedForUserId(null);
      return;
    }

    let cancelled = false;
    const userId = user.id;
    getOrganizations()
      .then((orgs) => {
        if (cancelled) return;
        setOrganizations(orgs);

        const storedId = localStorage.getItem("currentOrganizationId");
        const orgToSet =
          (storedId && orgs.find((o) => o.id === storedId)) ||
          orgs[0] ||
          null;

        if (orgToSet) {
          setCurrentOrganizationState(orgToSet);
          localStorage.setItem("currentOrganizationId", orgToSet.id);
          applyBrandColors(orgToSet);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Error fetching organizations:", err);
        toast.error("Fout bij ophalen van organisaties.");
      })
      .finally(() => {
        if (!cancelled) setLoadedForUserId(userId);
      });

    return () => {
      cancelled = true;
    };
  }, [user, applyBrandColors]);

  const setCurrentOrganization = useCallback(
    (org: Organization) => {
      setCurrentOrganizationState(org);
      localStorage.setItem("currentOrganizationId", org.id);
      applyBrandColors(org);
    },
    [applyBrandColors],
  );

  return (
    <OrganizationContext.Provider
      value={{
        currentOrganization,
        organizations,
        setCurrentOrganization,
        loading,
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
