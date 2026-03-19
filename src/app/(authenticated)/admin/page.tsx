"use client";

import { CronMonitor } from "@/components/admin/CronMonitor";
import { SlaPolicyManager } from "@/components/admin/SlaPolicyManager";

export default function AdminPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-6">Beheer</h1>
      <div className="space-y-8">
        <SlaPolicyManager />
        <CronMonitor />
      </div>
    </div>
  );
}
