"use client";

import { useCallback, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useOrganization } from "@/contexts/OrganizationContext";
import * as crmApi from "@/api/crm";
import type { CrmPipeline, CrmDeal, CrmPipelineStage, PaginatedResponse } from "@/api/types";
import { toast } from "sonner";

export function useCrmPipeline() {
  const { currentOrganization } = useOrganization();
  const queryClient = useQueryClient();
  const orgId = currentOrganization?.id;

  const [selectedPipelineId, setSelectedPipelineId] = useState<string | null>(
    null,
  );

  const pipelinesQuery = useQuery({
    queryKey: ["crm-pipelines", orgId],
    queryFn: () => crmApi.getPipelines(),
    enabled: !!orgId,
    staleTime: 30_000,
  });

  const pipelines = pipelinesQuery.data ?? [];

  const currentPipeline =
    pipelines.find((p) => p.id === selectedPipelineId) ??
    pipelines.find((p) => p.is_default) ??
    pipelines[0] ??
    null;

  const stages: CrmPipelineStage[] = currentPipeline?.stages
    ? [...currentPipeline.stages].sort(
        (a, b) => a.order_index - b.order_index,
      )
    : [];

  const dealsQuery = useQuery({
    queryKey: ["crm-deals", orgId, currentPipeline?.id],
    queryFn: () =>
      crmApi.getDeals({ pipeline_id: currentPipeline!.id, per_page: 100 }),
    enabled: !!orgId && !!currentPipeline?.id,
    staleTime: 15_000,
  });

  const deals: CrmDeal[] = dealsQuery.data?.data ?? [];

  const moveDealMutation = useMutation({
    mutationFn: ({
      dealId,
      stageId,
    }: {
      dealId: string;
      stageId: string;
    }) => crmApi.moveDeal(dealId, { stage_id: stageId }),
    onMutate: async ({ dealId, stageId }) => {
      await queryClient.cancelQueries({
        queryKey: ["crm-deals", orgId, currentPipeline?.id],
      });
      const previous = queryClient.getQueryData<PaginatedResponse<CrmDeal>>([
        "crm-deals",
        orgId,
        currentPipeline?.id,
      ]);
      queryClient.setQueryData<PaginatedResponse<CrmDeal>>(
        ["crm-deals", orgId, currentPipeline?.id],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((d) =>
              d.id === dealId ? { ...d, stage_id: stageId } : d,
            ),
          };
        },
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ["crm-deals", orgId, currentPipeline?.id],
          context.previous,
        );
      }
      toast.error("Deal verplaatsen mislukt");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-deals", orgId] });
    },
  });

  const createDealMutation = useMutation({
    mutationFn: (data: crmApi.CreateDealInput) => crmApi.createDeal(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-deals", orgId] });
      toast.success("Deal aangemaakt");
    },
    onError: () => toast.error("Deal aanmaken mislukt"),
  });

  const updateDealMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<crmApi.CreateDealInput>;
    }) => crmApi.updateDeal(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-deals", orgId] });
      toast.success("Deal bijgewerkt");
    },
    onError: () => toast.error("Deal bijwerken mislukt"),
  });

  const deleteDealMutation = useMutation({
    mutationFn: (id: string) => crmApi.deleteDeal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-deals", orgId] });
      toast.success("Deal verwijderd");
    },
    onError: () => toast.error("Deal verwijderen mislukt"),
  });

  const createPipelineMutation = useMutation({
    mutationFn: (data: { name: string; description?: string | null; is_default?: boolean }) =>
      crmApi.createPipeline(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-pipelines", orgId] });
      toast.success("Pipeline aangemaakt");
    },
    onError: () => toast.error("Pipeline aanmaken mislukt"),
  });

  const moveDeal = useCallback(
    (dealId: string, stageId: string) =>
      moveDealMutation.mutateAsync({ dealId, stageId }),
    [moveDealMutation],
  );

  const createDeal = useCallback(
    (data: crmApi.CreateDealInput) => createDealMutation.mutateAsync(data),
    [createDealMutation],
  );

  const updateDeal = useCallback(
    (id: string, data: Partial<crmApi.CreateDealInput>) =>
      updateDealMutation.mutateAsync({ id, data }),
    [updateDealMutation],
  );

  const deleteDeal = useCallback(
    (id: string) => deleteDealMutation.mutateAsync(id),
    [deleteDealMutation],
  );

  const createNewPipeline = useCallback(
    (data: { name: string; description?: string | null; is_default?: boolean }) =>
      createPipelineMutation.mutateAsync(data),
    [createPipelineMutation],
  );

  const selectPipeline = useCallback((id: string) => {
    setSelectedPipelineId(id);
  }, []);

  return {
    pipelines,
    currentPipeline,
    stages,
    deals,
    loading: pipelinesQuery.isLoading || dealsQuery.isLoading,
    moveDeal,
    createDeal,
    updateDeal,
    deleteDeal,
    createNewPipeline,
    selectPipeline,
  };
}
