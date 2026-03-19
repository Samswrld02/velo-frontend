"use client";

import { useState, useCallback } from "react";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Plus, LayoutDashboard, Kanban, CalendarDays } from "lucide-react";
import { useCrmPipeline } from "@/hooks/useCrmPipeline";
import { useCrmActivities } from "@/hooks/useCrmActivities";
import { useCrmHealthScores } from "@/hooks/useCrmHealthScores";
import { PipelineColumn } from "@/components/crm/PipelineColumn";
import { DealDialog } from "@/components/crm/DealDialog";
import { ActivityDialog } from "@/components/crm/ActivityDialog";
import { CrmAgenda } from "@/components/crm/CrmAgenda";
import { CrmDashboard } from "@/components/crm/CrmDashboard";
import type { CrmDeal, CrmActivity } from "@/api/types";

export default function CrmPage() {
  const [activeTab, setActiveTab] = useState("pipeline");
  const [dealDialogOpen, setDealDialogOpen] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState<CrmDeal | null>(null);
  const [activityDialogOpen, setActivityDialogOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<CrmActivity | null>(null);

  const {
    pipelines,
    currentPipeline,
    stages,
    deals,
    loading: pipelineLoading,
    moveDeal,
    createDeal,
    updateDeal,
    deleteDeal,
    selectPipeline,
  } = useCrmPipeline();

  const {
    activities,
    loading: activitiesLoading,
    createActivity,
    updateActivity,
    deleteActivity,
    toggleComplete,
  } = useCrmActivities();

  const { contacts: healthContacts, loading: healthLoading } = useCrmHealthScores();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over) return;
      const dealId = String(active.id);
      const stageId = String(over.id);
      const deal = deals.find((d) => d.id === dealId);
      if (deal && deal.stage_id !== stageId) {
        moveDeal(dealId, stageId);
      }
    },
    [deals, moveDeal],
  );

  const handleTabChange = useCallback((value: string | null) => {
    if (value) setActiveTab(value);
  }, []);

  const handlePipelineChange = useCallback(
    (value: string | null) => {
      if (value) selectPipeline(value);
    },
    [selectPipeline],
  );

  const handleDealClick = useCallback((deal: CrmDeal) => {
    setSelectedDeal(deal);
    setDealDialogOpen(true);
  }, []);

  const handleNewDeal = useCallback(() => {
    setSelectedDeal(null);
    setDealDialogOpen(true);
  }, []);

  const handleActivityClick = useCallback((activity: CrmActivity) => {
    setSelectedActivity(activity);
    setActivityDialogOpen(true);
  }, []);

  const handleNewActivity = useCallback(() => {
    setSelectedActivity(null);
    setActivityDialogOpen(true);
  }, []);

  return (
    <div className="flex flex-col gap-4 p-4 lg:p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">CRM</h1>
        <div className="flex items-center gap-2">
          {activeTab === "pipeline" && (
            <Button size="sm" onClick={handleNewDeal}>
              <Plus className="mr-1.5 h-4 w-4" />
              Deal
            </Button>
          )}
          {activeTab === "agenda" && (
            <Button size="sm" onClick={handleNewActivity}>
              <Plus className="mr-1.5 h-4 w-4" />
              Activiteit
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <div className="flex items-center justify-between gap-4">
          <TabsList variant="line">
            <TabsTrigger value="pipeline">
              <Kanban className="h-4 w-4" />
              Pipeline
            </TabsTrigger>
            <TabsTrigger value="dashboard">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="agenda">
              <CalendarDays className="h-4 w-4" />
              Agenda
            </TabsTrigger>
          </TabsList>

          {activeTab === "pipeline" && pipelines.length > 1 && (
            <Select
              value={currentPipeline?.id ?? ""}
              onValueChange={handlePipelineChange}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Pipeline" />
              </SelectTrigger>
              <SelectContent>
                {pipelines.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <TabsContent value="pipeline" className="mt-4">
          {pipelineLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              Pipeline laden...
            </div>
          ) : stages.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              Geen pipeline gevonden. Maak eerst een pipeline aan.
            </div>
          ) : (
            <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
              <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: 400 }}>
                {stages.map((stage) => (
                  <PipelineColumn
                    key={stage.id}
                    stage={stage}
                    deals={deals.filter((d) => d.stage_id === stage.id)}
                    onDealClick={handleDealClick}
                  />
                ))}
              </div>
            </DndContext>
          )}
        </TabsContent>

        <TabsContent value="dashboard" className="mt-4">
          <CrmDashboard
            deals={deals}
            stages={stages}
            activities={activities}
            healthContacts={healthContacts}
            loading={pipelineLoading || activitiesLoading || healthLoading}
          />
        </TabsContent>

        <TabsContent value="agenda" className="mt-4">
          <CrmAgenda
            activities={activities}
            loading={activitiesLoading}
            onToggleComplete={toggleComplete}
            onActivityClick={handleActivityClick}
            onNewActivity={handleNewActivity}
          />
        </TabsContent>
      </Tabs>

      {currentPipeline && (
        <DealDialog
          open={dealDialogOpen}
          onOpenChange={setDealDialogOpen}
          deal={selectedDeal}
          stages={stages}
          pipelineId={currentPipeline.id}
          onSave={createDeal}
          onUpdate={updateDeal}
          onDelete={deleteDeal}
        />
      )}

      <ActivityDialog
        open={activityDialogOpen}
        onOpenChange={setActivityDialogOpen}
        activity={selectedActivity}
        onSave={createActivity}
        onUpdate={updateActivity}
        onDelete={deleteActivity}
      />
    </div>
  );
}
