import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { DealCard } from "../DealCard";
import type { CrmDeal } from "@/api/types";

// Mock @dnd-kit/core
vi.mock("@dnd-kit/core", () => ({
  useDraggable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: vi.fn(),
    transform: null,
    isDragging: false,
  }),
}));

// Mock @dnd-kit/utilities
vi.mock("@dnd-kit/utilities", () => ({
  CSS: { Translate: { toString: () => undefined } },
}));

const baseDeal: CrmDeal = {
  id: "deal-1",
  title: "Acme Corp Upgrade",
  value: 15000,
  currency: "EUR",
  probability: 50,
  expected_close_date: "2026-04-15",
  notes: null,
  stage_id: "stage-1",
  pipeline_id: "pipe-1",
  contact_id: "contact-1",
  owner_id: "user-1",
  organization_id: "org-1",
  stage_changed_at: "2026-03-01T00:00:00.000Z",
  rotting_days: 14,
  is_rotting: false,
  days_since_activity: 5,
  contact: { id: "contact-1", name: "Jan de Vries", email: "jan@acme.nl", company_name: "Acme Corp" },
  owner: { id: "user-1", name: "Piet Janssen" },
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-03-01T00:00:00.000Z",
};

describe("DealCard", () => {
  it("renders deal title and contact", () => {
    render(<DealCard deal={baseDeal} onDealClick={vi.fn()} />);

    expect(screen.getByText("Acme Corp Upgrade")).toBeInTheDocument();
    expect(screen.getByText("Jan de Vries")).toBeInTheDocument();
  });

  it("shows cooling badge when deal is rotting", () => {
    const rottingDeal: CrmDeal = {
      ...baseDeal,
      is_rotting: true,
      days_since_activity: 14,
    };

    render(<DealCard deal={rottingDeal} onDealClick={vi.fn()} />);

    expect(
      screen.getByText("Deal koelt af — laatste activiteit 14 dagen geleden"),
    ).toBeInTheDocument();
  });

  it("does not show cooling badge when deal is not rotting", () => {
    render(<DealCard deal={baseDeal} onDealClick={vi.fn()} />);

    expect(
      screen.queryByText(/Deal koelt af/),
    ).not.toBeInTheDocument();
  });

  it("shows fallback cooling badge when days_since_activity is null", () => {
    const rottingNoDays: CrmDeal = {
      ...baseDeal,
      is_rotting: true,
      days_since_activity: null,
    };

    render(<DealCard deal={rottingNoDays} onDealClick={vi.fn()} />);

    expect(
      screen.getByText("Deal koelt af — geen recente activiteit"),
    ).toBeInTheDocument();
  });

  it("applies rotting modifier class when deal is rotting", () => {
    const rottingDeal: CrmDeal = {
      ...baseDeal,
      is_rotting: true,
      days_since_activity: 20,
    };

    const { container } = render(
      <DealCard deal={rottingDeal} onDealClick={vi.fn()} />,
    );

    const card = container.querySelector(".deal-card");
    expect(card?.className).toContain("deal-card--rotting");
  });

  it("does not apply rotting modifier class when deal is healthy", () => {
    const { container } = render(
      <DealCard deal={baseDeal} onDealClick={vi.fn()} />,
    );

    const card = container.querySelector(".deal-card");
    expect(card?.className).not.toContain("deal-card--rotting");
  });
});
