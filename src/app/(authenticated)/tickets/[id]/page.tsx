"use client";

import { use } from "react";

export default function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <div className="container mx-auto px-4 py-8">
      <h2 className="text-2xl font-bold">Ticket {id}</h2>
      <p className="text-muted-foreground mt-2">
        Ticket detail wordt geïmplementeerd in FE-05.
      </p>
    </div>
  );
}
