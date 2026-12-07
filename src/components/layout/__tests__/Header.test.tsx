import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Header } from "../Header";

const { auth, router, toast } = vi.hoisted(() => ({
  auth: {
    user: { name: "Sam Test", email: "sam@velo.nl" } as { name: string; email: string },
    logout: vi.fn(async () => {}),
  },
  router: { push: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast }));
// Zoeken en de bel hebben hun eigen tests; hier gaat het om de plek en het profielmenu.
vi.mock("@/components/layout/GlobalSearch", () => ({ GlobalSearch: () => null }));
vi.mock("@/components/notifications/NotificationBell", () => ({
  NotificationBell: () => <button type="button" aria-label="Meldingen" data-testid="bell" />,
}));

function openProfile() {
  fireEvent.click(screen.getByRole("button", { name: "Gebruikersprofiel" }));
}

describe("Header — rechtsboven", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.user = { name: "Sam Test", email: "sam@velo.nl" };
  });

  it("toont de meldingenbel en het profiel rechtsboven", () => {
    render(<Header />);

    expect(screen.getByRole("button", { name: "Meldingen" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Gebruikersprofiel" })).toBeInTheDocument();
  });

  it("profielmenu toont naam, e-mail en de acties", async () => {
    render(<Header />);
    openProfile();

    expect(await screen.findByText("Sam Test")).toBeInTheDocument();
    expect(screen.getByText("sam@velo.nl")).toBeInTheDocument();
    expect(screen.getByText("Instellingen")).toBeInTheDocument();
    expect(screen.getByText("Uitloggen")).toBeInTheDocument();
  });

  it("Instellingen opent de instellingen", async () => {
    render(<Header />);
    openProfile();

    fireEvent.click(await screen.findByText("Instellingen"));
    expect(router.push).toHaveBeenCalledWith("/settings");
  });

  it("Uitloggen logt uit en toont een melding", async () => {
    render(<Header />);
    openProfile();

    fireEvent.click(await screen.findByText("Uitloggen"));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Je bent succesvol uitgelogd."),
    );
    expect(auth.logout).toHaveBeenCalled();
  });

  it("toont ? en alleen e-mail zonder naam", async () => {
    auth.user = { name: "", email: "x@velo.nl" };
    render(<Header />);

    expect(screen.getByRole("button", { name: "Gebruikersprofiel" })).toHaveTextContent("?");
    openProfile();
    expect(await screen.findByText("x@velo.nl")).toBeInTheDocument();
  });

  it("heeft geen dode knoppen meer", () => {
    render(<Header />);

    expect(screen.queryByRole("button", { name: "App-menu" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Ticket aanmaken/ })).toBeNull();
  });
});
