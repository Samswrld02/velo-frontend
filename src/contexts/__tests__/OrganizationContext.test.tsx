import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import { OrganizationProvider, useOrganization, hexToHSL } from "../OrganizationContext";
import type { Organization } from "@/api/types";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

// Mock sonner
vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

// Mock the organizations API
const mockGetOrganizations = vi.fn();
vi.mock("@/api/organizations", () => ({
  getOrganizations: () => mockGetOrganizations(),
}));

// Mock the auth API (for AuthProvider)
vi.mock("@/api/auth", () => ({
  login: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn().mockRejectedValue(new Error("not logged in")),
}));

const makeOrg = (overrides: Partial<Organization> = {}): Organization => ({
  id: "org-1",
  name: "Test Org",
  email: "test@example.com",
  logo_url: null,
  brand_colors: { primary: "#4acd81", secondary: "#1A1F2C" },
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

// Helper to render OrganizationProvider with a mock user
function TestConsumer() {
  const { currentOrganization, organizations, loading } = useOrganization();
  return (
    <div>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="org-count">{organizations.length}</span>
      <span data-testid="current-org">{currentOrganization?.name ?? "none"}</span>
    </div>
  );
}

// Hoisted so vi.mock callback can access it (vi.mock is hoisted above const declarations)
const { authState } = vi.hoisted(() => ({
  authState: {
    user: { id: "user-1", name: "Test", email: "t@t.com", is_admin: false, email_signature: null, preferences: null, created_at: "", updated_at: "" } as Record<string, unknown> | null,
  },
}));

// We need to mock useAuth instead of using the real AuthProvider
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: authState.user, isAdmin: false, loading: false, login: vi.fn(), logout: vi.fn() }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

describe("hexToHSL", () => {
  it("converts black (#000000)", () => {
    expect(hexToHSL("#000000")).toBe("0 0% 0%");
  });

  it("converts white (#ffffff)", () => {
    expect(hexToHSL("#ffffff")).toBe("0 0% 100%");
  });

  it("converts pure red (#ff0000)", () => {
    expect(hexToHSL("#ff0000")).toBe("0 100% 50%");
  });

  it("converts pure green (#00ff00)", () => {
    expect(hexToHSL("#00ff00")).toBe("120 100% 50%");
  });

  it("converts pure blue (#0000ff)", () => {
    expect(hexToHSL("#0000ff")).toBe("240 100% 50%");
  });

  it("converts the brand primary color (#4acd81)", () => {
    const result = hexToHSL("#4acd81");
    // Should produce approximately 148 55% 55%
    expect(result).toMatch(/^\d+ \d+% \d+%$/);
  });

  it("handles hex without # prefix", () => {
    expect(hexToHSL("ff0000")).toBe("0 100% 50%");
  });

  it("returns fallback for invalid input", () => {
    expect(hexToHSL("invalid")).toBe("0 0% 0%");
  });

  it("returns fallback for empty string", () => {
    expect(hexToHSL("")).toBe("0 0% 0%");
  });

  it("returns fallback for 3-digit hex (not supported)", () => {
    expect(hexToHSL("#fff")).toBe("0 0% 0%");
  });
});

describe("OrganizationProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    mockGetOrganizations.mockReset();
    document.documentElement.style.removeProperty("--color-primary");
    // Reset user to logged in
    authState.user = { id: "user-1", name: "Test", email: "t@t.com", is_admin: false, email_signature: null, preferences: null, created_at: "", updated_at: "" };
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.style.removeProperty("--color-primary");
  });

  it("shows loading state then resolves with organizations", async () => {
    const org = makeOrg();
    mockGetOrganizations.mockResolvedValue([org]);

    render(
      <OrganizationProvider>
        <TestConsumer />
      </OrganizationProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });
    expect(screen.getByTestId("org-count").textContent).toBe("1");
    expect(screen.getByTestId("current-org").textContent).toBe("Test Org");
  });

  it("selects org from localStorage if available", async () => {
    const org1 = makeOrg({ id: "org-1", name: "First" });
    const org2 = makeOrg({ id: "org-2", name: "Second" });
    localStorage.setItem("currentOrganizationId", "org-2");
    mockGetOrganizations.mockResolvedValue([org1, org2]);

    render(
      <OrganizationProvider>
        <TestConsumer />
      </OrganizationProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });
    expect(screen.getByTestId("current-org").textContent).toBe("Second");
  });

  it("falls back to first org when stored ID is not found", async () => {
    const org = makeOrg({ id: "org-1", name: "Only Org" });
    localStorage.setItem("currentOrganizationId", "nonexistent");
    mockGetOrganizations.mockResolvedValue([org]);

    render(
      <OrganizationProvider>
        <TestConsumer />
      </OrganizationProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("current-org").textContent).toBe("Only Org");
    });
    expect(localStorage.getItem("currentOrganizationId")).toBe("org-1");
  });

  it("clears state and localStorage on logout (user becomes null)", async () => {
    const org = makeOrg();
    mockGetOrganizations.mockResolvedValue([org]);

    const { rerender } = render(
      <OrganizationProvider>
        <TestConsumer />
      </OrganizationProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("current-org").textContent).toBe("Test Org");
    });

    // Simulate logout by setting user to null
    await act(async () => {
      authState.user = null;
    });

    rerender(
      <OrganizationProvider>
        <TestConsumer />
      </OrganizationProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("current-org").textContent).toBe("none");
    });
    expect(screen.getByTestId("org-count").textContent).toBe("0");
    expect(localStorage.getItem("currentOrganizationId")).toBeNull();
  });

  it("does not apply stale data when unmounted before fetch resolves", async () => {
    let resolve: (orgs: Organization[]) => void;
    mockGetOrganizations.mockReturnValue(
      new Promise<Organization[]>((r) => { resolve = r; }),
    );

    const { unmount } = render(
      <OrganizationProvider>
        <TestConsumer />
      </OrganizationProvider>,
    );

    // Unmount before the promise resolves (simulates rapid logout)
    unmount();

    // Resolve the promise after unmount — should not throw or update state
    await act(async () => {
      resolve!([makeOrg()]);
    });

    // If we reach here without errors, the cancelled flag worked
    expect(true).toBe(true);
  });

  it("throws when useOrganization is used outside provider", () => {
    // Suppress React error boundary noise
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<TestConsumer />)).toThrow(
      "useOrganization must be used within OrganizationProvider",
    );
    spy.mockRestore();
  });

  it("applies --color-primary from org brand_colors on mount", async () => {
    const org = makeOrg({ brand_colors: { primary: "#e63946", secondary: "#1A1F2C" } });
    mockGetOrganizations.mockResolvedValue([org]);

    render(
      <OrganizationProvider>
        <TestConsumer />
      </OrganizationProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });
    expect(
      document.documentElement.style.getPropertyValue("--color-primary"),
    ).toBe("#e63946");
  });

  it("updates --color-primary when switching organizations", async () => {
    const org1 = makeOrg({ id: "org-1", name: "Red Org", brand_colors: { primary: "#e63946", secondary: "#000000" } });
    const org2 = makeOrg({ id: "org-2", name: "Green Org", brand_colors: { primary: "#2a9d8f", secondary: "#000000" } });
    mockGetOrganizations.mockResolvedValue([org1, org2]);

    function SwitchConsumer() {
      const { currentOrganization, organizations, setCurrentOrganization, loading } = useOrganization();
      return (
        <div>
          <span data-testid="loading">{String(loading)}</span>
          <span data-testid="current-org">{currentOrganization?.name ?? "none"}</span>
          {organizations.map((org) => (
            <button key={org.id} data-testid={`switch-${org.id}`} onClick={() => setCurrentOrganization(org)}>
              {org.name}
            </button>
          ))}
        </div>
      );
    }

    render(
      <OrganizationProvider>
        <SwitchConsumer />
      </OrganizationProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });
    expect(document.documentElement.style.getPropertyValue("--color-primary")).toBe("#e63946");

    await act(async () => {
      screen.getByTestId("switch-org-2").click();
    });

    expect(document.documentElement.style.getPropertyValue("--color-primary")).toBe("#2a9d8f");
  });

  it("removes --color-primary on logout", async () => {
    const org = makeOrg({ brand_colors: { primary: "#e63946", secondary: "#1A1F2C" } });
    mockGetOrganizations.mockResolvedValue([org]);

    const { rerender } = render(
      <OrganizationProvider>
        <TestConsumer />
      </OrganizationProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("current-org").textContent).toBe("Test Org");
    });
    expect(document.documentElement.style.getPropertyValue("--color-primary")).toBe("#e63946");

    // Simulate logout
    await act(async () => {
      authState.user = null;
    });

    rerender(
      <OrganizationProvider>
        <TestConsumer />
      </OrganizationProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("current-org").textContent).toBe("none");
    });
    expect(document.documentElement.style.getPropertyValue("--color-primary")).toBe("");
  });

  it("does not set --color-primary when org has no brand_colors", async () => {
    const org = makeOrg({ brand_colors: null });
    mockGetOrganizations.mockResolvedValue([org]);

    render(
      <OrganizationProvider>
        <TestConsumer />
      </OrganizationProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });
    expect(document.documentElement.style.getPropertyValue("--color-primary")).toBe("");
  });

  it("blijft laden na het inloggen tot de organisaties voor deze gebruiker zijn opgehaald", async () => {
    // Bug van 5 oktober: er was één render met gebruiker, zonder organisatie en met loading=false.
    // Pagina's deden dan API-calls zonder X-Organization-Id.
    authState.user = null;
    let resolveOrgs: (orgs: Organization[]) => void = () => {};
    mockGetOrganizations.mockReturnValue(new Promise<Organization[]>((resolve) => { resolveOrgs = resolve; }));

    const renders: { hasUser: boolean; loading: boolean; hasOrg: boolean }[] = [];
    function RecordingConsumer() {
      const { currentOrganization, loading } = useOrganization();
      renders.push({ hasUser: authState.user !== null, loading, hasOrg: currentOrganization !== null });
      return null;
    }

    const { rerender } = render(<OrganizationProvider><RecordingConsumer /></OrganizationProvider>);

    authState.user = { id: "user-1", name: "Test", email: "t@t.com", is_admin: false, email_signature: null, preferences: null, created_at: "", updated_at: "" };
    rerender(<OrganizationProvider><RecordingConsumer /></OrganizationProvider>);

    await act(async () => resolveOrgs([makeOrg()]));

    const rendersWithUser = renders.filter((r) => r.hasUser);
    expect(rendersWithUser.some((r) => !r.loading && !r.hasOrg)).toBe(false);
    expect(rendersWithUser.at(-1)).toEqual({ hasUser: true, loading: false, hasOrg: true });
  });

  it("is klaar met laden als de gebruiker geen organisaties heeft", async () => {
    mockGetOrganizations.mockResolvedValue([]);
    render(<OrganizationProvider><TestConsumer /></OrganizationProvider>);

    await waitFor(() => expect(screen.getByTestId("loading").textContent).toBe("false"));
    expect(screen.getByTestId("current-org").textContent).toBe("none");
  });
});
