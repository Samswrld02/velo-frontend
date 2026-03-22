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
import { Plus, LayoutDashboard, Kanban, CalendarDays, Workflow } from "lucide-react";
import { useCrmPipeline } from "@/hooks/useCrmPipeline";
import { useCrmActivities } from "@/hooks/useCrmActivities";
import { useCrmHealthScores } from "@/hooks/useCrmHealthScores";
import { PipelineColumn } from "@/components/crm/PipelineColumn";
import { DealDialog } from "@/components/crm/DealDialog";
import { ActivityDialog } from "@/components/crm/ActivityDialog";
import { CrmAgenda } from "@/components/crm/CrmAgenda";
import { CrmDashboard } from "@/components/crm/CrmDashboard";
import type { CrmDeal, CrmActivity } from "@/api/types";

function PipelineSkeleton() {
  return (
    <div className="crm-pipeline-skel">
      {[1, 2, 3].map((col) => (
        <div key={col} className="crm-pipeline-skel__col">
          <div className="crm-pipeline-skel__col-header">
            <div className="crm-pipeline-skel__dot" />
            <div className="crm-pipeline-skel__title" />
            <div className="crm-pipeline-skel__count" />
          </div>
          <div className="crm-pipeline-skel__cards">
            {[1, 2, 3].map((card) => (
              <div key={card} className="crm-pipeline-skel__card" />
            ))}
          </div>
          <div className="crm-pipeline-skel__footer" />
        </div>
      ))}
    </div>
  );
}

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
    createNewPipeline,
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

  const handleCreatePipeline = useCallback(() => {
    createNewPipeline({ name: "Mijn pipeline", is_default: true });
  }, [createNewPipeline]);

  return (
    <div className="crm-page">
      <div className="crm-page__header">
        <h1 className="page__title">CRM</h1>
        <div className="crm-page__actions">
          {activeTab === "pipeline" && (
            <Button size="sm" onClick={handleNewDeal}>
              <Plus />
              Deal
            </Button>
          )}
          {activeTab === "agenda" && (
            <Button size="sm" onClick={handleNewActivity}>
              <Plus />
              Activiteit
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <div className="crm-page__tab-bar">
          <TabsList variant="line">
            <TabsTrigger value="pipeline">
              <Kanban />
              Pipeline
            </TabsTrigger>
            <TabsTrigger value="dashboard">
              <LayoutDashboard />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="agenda">
              <CalendarDays />
              Agenda
            </TabsTrigger>
          </TabsList>

          {activeTab === "pipeline" && pipelines.length > 1 && (
            <Select
              value={currentPipeline?.id ?? ""}
              onValueChange={handlePipelineChange}
            >
              <SelectTrigger className="crm-page__pipeline-select">
                <SelectValue placeholder="Pipeline">{currentPipeline?.name ?? null}</SelectValue>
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

        <TabsContent value="pipeline" className="crm-page__tab-content">
          {pipelineLoading ? (
            <PipelineSkeleton />
          ) : stages.length === 0 ? (
            <div className="crm-page__empty">
              <Workflow className="crm-page__empty-icon" />
              <h3 className="crm-page__empty-title">Geen pipeline gevonden</h3>
              <p className="crm-page__empty-text">
                Maak een pipeline aan om je deals te beheren.
              </p>
              <Button size="sm" className="crm-page__empty-cta" onClick={handleCreatePipeline}>
                <Plus />
                Pipeline aanmaken
              </Button>
            </div>
          ) : (
            <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
              <div className="crm-page__pipeline-columns">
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

        <TabsContent value="dashboard" className="crm-page__tab-content">
          <CrmDashboard
            deals={deals}
            stages={stages}
            activities={activities}
            healthContacts={healthContacts}
            loading={pipelineLoading || activitiesLoading || healthLoading}
          />
        </TabsContent>

        <TabsContent value="agenda" className="crm-page__tab-content">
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
