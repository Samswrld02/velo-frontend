"use client";

import { CronMonitor } from "@/components/admin/CronMonitor";

export default function AdminPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-6">Beheer</h1>
      <CronMonitor />
    </div>
  );
}
