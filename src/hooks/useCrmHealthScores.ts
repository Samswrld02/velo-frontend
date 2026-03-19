"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useOrganization } from "@/contexts/OrganizationContext";
import { getContacts } from "@/api/contacts";
import * as crmApi from "@/api/crm";
import type { Contact, CrmDeal } from "@/api/types";

export type HealthStatus = "healthy" | "warning" | "critical";

export interface HealthContact extends Contact {
  dealValue: number;
  dealCount: number;
  rottingCount: number;
  status: HealthStatus;
}

export function useCrmHealthScores() {
  const { currentOrganization } = useOrganization();
  const orgId = currentOrganization?.id;

  const contactsQuery = useQuery({
    queryKey: ["contacts", orgId, { per_page: 100 }],
    queryFn: () => getContacts({ per_page: 100 }),
    enabled: !!orgId,
    staleTime: 60_000,
  });

  const dealsQuery = useQuery({
    queryKey: ["crm-deals-health", orgId],
    queryFn: () => crmApi.getDeals({ per_page: 100 }),
    enabled: !!orgId,
    staleTime: 60_000,
  });

  const contacts: HealthContact[] = useMemo(() => {
    const allDeals: CrmDeal[] = dealsQuery.data?.data ?? [];
    const allContacts: Contact[] = contactsQuery.data?.data ?? [];

    return allContacts.map((contact) => {
      const contactDeals = allDeals.filter(
        (d) => d.contact_id === contact.id,
      );
      const dealValue = contactDeals.reduce(
        (sum, d) => sum + (d.value ?? 0),
        0,
      );
      const rottingCount = contactDeals.filter((d) => d.is_rotting).length;

      let status: HealthStatus = "healthy";
      if (contact.is_flagged || rottingCount >= 2) {
        status = "critical";
      } else if (rottingCount === 1) {
        status = "warning";
      }

      return {
        ...contact,
        dealValue,
        dealCount: contactDeals.length,
        rottingCount,
        status,
      };
    });
  }, [contactsQuery.data, dealsQuery.data]);

  return {
    contacts,
    loading: contactsQuery.isLoading || dealsQuery.isLoading,
  };
}
