"use client";

import { useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useOrganization } from "@/contexts/OrganizationContext";
import * as crmApi from "@/api/crm";
import type { CrmActivity } from "@/api/types";
import { toast } from "sonner";

export function useCrmActivities(
  filters?: crmApi.GetActivitiesParams,
) {
  const { currentOrganization } = useOrganization();
  const queryClient = useQueryClient();
  const orgId = currentOrganization?.id;

  const activitiesQuery = useQuery({
    queryKey: ["crm-activities", orgId, filters],
    queryFn: () => crmApi.getActivities({ per_page: 100, ...filters }),
    enabled: !!orgId,
    staleTime: 15_000,
  });

  const activities: CrmActivity[] = activitiesQuery.data?.data ?? [];

  const createActivityMutation = useMutation({
    mutationFn: (data: crmApi.CreateActivityInput) =>
      crmApi.createActivity(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-activities", orgId] });
      toast.success("Activiteit aangemaakt");
    },
    onError: () => toast.error("Activiteit aanmaken mislukt"),
  });

  const updateActivityMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<crmApi.CreateActivityInput>;
    }) => crmApi.updateActivity(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-activities", orgId] });
    },
    onError: () => toast.error("Activiteit bijwerken mislukt"),
  });

  const deleteActivityMutation = useMutation({
    mutationFn: (id: string) => crmApi.deleteActivity(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-activities", orgId] });
      toast.success("Activiteit verwijderd");
    },
    onError: () => toast.error("Activiteit verwijderen mislukt"),
  });

  const createActivity = useCallback(
    (data: crmApi.CreateActivityInput) =>
      createActivityMutation.mutateAsync(data),
    [createActivityMutation],
  );

  const updateActivity = useCallback(
    (id: string, data: Partial<crmApi.CreateActivityInput>) =>
      updateActivityMutation.mutateAsync({ id, data }),
    [updateActivityMutation],
  );

  const deleteActivity = useCallback(
    (id: string) => deleteActivityMutation.mutateAsync(id),
    [deleteActivityMutation],
  );

  const toggleComplete = useCallback(
    (activity: CrmActivity) =>
      updateActivityMutation.mutateAsync({
        id: activity.id,
        data: { is_completed: !activity.is_completed },
      }),
    [updateActivityMutation],
  );

  return {
    activities,
    loading: activitiesQuery.isLoading,
    createActivity,
    updateActivity,
    deleteActivity,
    toggleComplete,
  };
}
