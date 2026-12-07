import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Sidebar } from "../Sidebar";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { name: "Sam Test", email: "sam@velo.nl" },
    isAdmin: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/contexts/OrganizationContext", () => {
  const org = { id: "org-1", name: "Velo" };
  return {
    useOrganization: () => ({
      currentOrganization: org,
      organizations: [org],
      setCurrentOrganization: vi.fn(),
    }),
  };
});
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
// Stub: blijft er nog een bel in de sidebar, dan vinden we hem via de testid.
vi.mock("@/components/notifications/NotificationBell", () => ({
  NotificationBell: () => <button type="button" aria-label="Meldingen" data-testid="bell" />,
}));

describe("Sidebar — bel en profiel staan in de header", () => {
  it("sidebar heeft geen meldingenbel meer", () => {
    render(<Sidebar />);
    expect(screen.queryByTestId("bell")).toBeNull();
  });

  it("sidebar heeft geen profielmenu meer", () => {
    render(<Sidebar />);
    expect(document.querySelector(".sidebar__user")).toBeNull();
  });

  it("navigatie blijft staan", () => {
    render(<Sidebar />);
    expect(screen.getByRole("link", { name: /Dashboard/ })).toBeInTheDocument();
  });
});
