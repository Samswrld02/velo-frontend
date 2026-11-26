import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { TwoFactorSettings } from "../TwoFactorSettings";
import type { User } from "@/api/types";

const { auth, twoFactorApi } = vi.hoisted(() => ({
  auth: { user: null as User | null, setUser: vi.fn() },
  twoFactorApi: {
    isPasswordConfirmed: vi.fn(),
    confirmPassword: vi.fn(),
    enableTwoFactor: vi.fn(),
    disableTwoFactor: vi.fn(),
    getTwoFactorQrCode: vi.fn(),
    getTwoFactorSecretKey: vi.fn(),
    confirmTwoFactor: vi.fn(),
    getRecoveryCodes: vi.fn(),
    regenerateRecoveryCodes: vi.fn(),
  },
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => auth,
}));

vi.mock("@/api/twoFactor", () => twoFactorApi);

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

function makeUser(twoFactorEnabled: boolean): User {
  return { id: "user-1", name: "Sam", email: "sam@velo.nl", two_factor_enabled: twoFactorEnabled } as User;
}

function axiosError(status: number): AxiosError {
  return new AxiosError("fout", undefined, undefined, undefined, {
    status,
    data: {},
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
  });
}

describe("TwoFactorSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    twoFactorApi.isPasswordConfirmed.mockResolvedValue(true);
    twoFactorApi.getTwoFactorQrCode.mockResolvedValue({ svg: "<svg data-testid=\"qr\"></svg>", url: "otpauth://" });
    twoFactorApi.getTwoFactorSecretKey.mockResolvedValue("JBSWY3DPEHPK3PXP");
    twoFactorApi.getRecoveryCodes.mockResolvedValue(["code-een", "code-twee"]);
  });

  it("toont dat 2FA uit staat met een knop om het in te schakelen", () => {
    auth.user = makeUser(false);
    render(<TwoFactorSettings />);

    expect(screen.getByText("Uitgeschakeld")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Inschakelen" })).toBeInTheDocument();
  });

  it("doorloopt het inschakelen: QR-code, code bevestigen en herstelcodes", async () => {
    auth.user = makeUser(false);
    render(<TwoFactorSettings />);

    fireEvent.click(screen.getByRole("button", { name: "Inschakelen" }));

    expect(await screen.findByTestId("qr")).toBeInTheDocument();
    expect(screen.getByText("JBSWY3DPEHPK3PXP")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/6-cijferige code/), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Activeren" }));

    expect(await screen.findByText("code-een")).toBeInTheDocument();
    expect(twoFactorApi.confirmTwoFactor).toHaveBeenCalledWith("123456");
    expect(auth.setUser).toHaveBeenCalledWith(expect.objectContaining({ two_factor_enabled: true }));
  });

  it("vraagt eerst het wachtwoord als dat niet recent bevestigd is", async () => {
    auth.user = makeUser(false);
    twoFactorApi.isPasswordConfirmed.mockResolvedValue(false);
    render(<TwoFactorSettings />);

    fireEvent.click(screen.getByRole("button", { name: "Inschakelen" }));
    fireEvent.change(await screen.findByLabelText("Bevestig je wachtwoord"), { target: { value: "geheim" } });
    fireEvent.click(screen.getByRole("button", { name: "Bevestigen" }));

    expect(await screen.findByTestId("qr")).toBeInTheDocument();
    expect(twoFactorApi.confirmPassword).toHaveBeenCalledWith("geheim");
    expect(twoFactorApi.enableTwoFactor).toHaveBeenCalled();
  });

  it("meldt een onjuist wachtwoord", async () => {
    auth.user = makeUser(false);
    twoFactorApi.isPasswordConfirmed.mockResolvedValue(false);
    twoFactorApi.confirmPassword.mockRejectedValue(axiosError(422));
    render(<TwoFactorSettings />);

    fireEvent.click(screen.getByRole("button", { name: "Inschakelen" }));
    fireEvent.change(await screen.findByLabelText("Bevestig je wachtwoord"), { target: { value: "fout" } });
    fireEvent.click(screen.getByRole("button", { name: "Bevestigen" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Het wachtwoord is onjuist.");
    expect(twoFactorApi.enableTwoFactor).not.toHaveBeenCalled();
  });

  it("meldt een ongeldige code tijdens het instellen", async () => {
    auth.user = makeUser(false);
    twoFactorApi.confirmTwoFactor.mockRejectedValue(axiosError(422));
    render(<TwoFactorSettings />);

    fireEvent.click(screen.getByRole("button", { name: "Inschakelen" }));
    fireEvent.change(await screen.findByLabelText(/6-cijferige code/), { target: { value: "000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Activeren" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("De code is ongeldig.");
    expect(auth.setUser).not.toHaveBeenCalled();
  });

  it("ruimt een half ingestelde 2FA op bij annuleren", async () => {
    auth.user = makeUser(false);
    render(<TwoFactorSettings />);

    fireEvent.click(screen.getByRole("button", { name: "Inschakelen" }));
    fireEvent.click(await screen.findByRole("button", { name: "Annuleren" }));

    await waitFor(() => expect(twoFactorApi.disableTwoFactor).toHaveBeenCalled());
    expect(await screen.findByRole("button", { name: "Inschakelen" })).toBeInTheDocument();
  });

  it("kan 2FA uitschakelen als het aan staat", async () => {
    auth.user = makeUser(true);
    render(<TwoFactorSettings />);

    expect(screen.getByText("Ingeschakeld")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Uitschakelen" }));

    await waitFor(() =>
      expect(auth.setUser).toHaveBeenCalledWith(expect.objectContaining({ two_factor_enabled: false })),
    );
    expect(twoFactorApi.disableTwoFactor).toHaveBeenCalled();
  });

  it("maakt nieuwe herstelcodes aan en toont ze", async () => {
    auth.user = makeUser(true);
    render(<TwoFactorSettings />);

    fireEvent.click(screen.getByRole("button", { name: "Nieuwe herstelcodes" }));

    expect(await screen.findByText("code-twee")).toBeInTheDocument();
    expect(twoFactorApi.regenerateRecoveryCodes).toHaveBeenCalled();
  });
});
