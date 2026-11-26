import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { LoginForm } from "../LoginForm";

const { auth } = vi.hoisted(() => ({
  auth: { login: vi.fn(), completeTwoFactorLogin: vi.fn() },
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => auth,
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn() },
}));

function axiosError(status: number): AxiosError {
  return new AxiosError("fout", undefined, undefined, undefined, {
    status,
    data: {},
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
  });
}

function type(element: HTMLElement, value: string) {
  fireEvent.change(element, { target: { value } });
}

async function submitCredentials() {
  render(<LoginForm />);
  type(screen.getByLabelText("E-mailadres"), "sam@velo.nl");
  type(screen.getByLabelText("Wachtwoord"), "geheim");
  fireEvent.click(screen.getByRole("button", { name: "Inloggen" }));
  await waitFor(() => expect(auth.login).toHaveBeenCalled());
}

describe("LoginForm met tweestapsverificatie", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blijft op het inlogformulier als er geen 2FA nodig is", async () => {
    auth.login.mockResolvedValue({ twoFactor: false });

    await submitCredentials();

    expect(auth.login).toHaveBeenCalledWith("sam@velo.nl", "geheim");
    expect(screen.queryByLabelText("Verificatiecode")).not.toBeInTheDocument();
  });

  it("vraagt om de code uit de authenticator-app en stuurt die op", async () => {
    auth.login.mockResolvedValue({ twoFactor: true });
    auth.completeTwoFactorLogin.mockResolvedValue(undefined);

    await submitCredentials();
    type(await screen.findByLabelText("Verificatiecode"), "123456");
    fireEvent.click(screen.getByRole("button", { name: "Verifiëren" }));

    await waitFor(() =>
      expect(auth.completeTwoFactorLogin).toHaveBeenCalledWith({ code: "123456" }),
    );
  });

  it("kan inloggen met een herstelcode", async () => {
    auth.login.mockResolvedValue({ twoFactor: true });
    auth.completeTwoFactorLogin.mockResolvedValue(undefined);

    await submitCredentials();
    fireEvent.click(await screen.findByRole("button", { name: "Herstelcode gebruiken" }));
    type(screen.getByLabelText("Herstelcode"), "abcde-fghij");
    fireEvent.click(screen.getByRole("button", { name: "Verifiëren" }));

    await waitFor(() =>
      expect(auth.completeTwoFactorLogin).toHaveBeenCalledWith({ recovery_code: "abcde-fghij" }),
    );
  });

  it("toont een foutmelding bij een ongeldige code", async () => {
    auth.login.mockResolvedValue({ twoFactor: true });
    auth.completeTwoFactorLogin.mockRejectedValue(axiosError(422));

    await submitCredentials();
    type(await screen.findByLabelText("Verificatiecode"), "000000");
    fireEvent.click(screen.getByRole("button", { name: "Verifiëren" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("De code is ongeldig.");
  });

  it("gaat terug naar het inlogformulier", async () => {
    auth.login.mockResolvedValue({ twoFactor: true });

    await submitCredentials();
    fireEvent.click(await screen.findByRole("button", { name: "Terug naar inloggen" }));

    await waitFor(() => expect(screen.getByLabelText("Wachtwoord")).toHaveValue(""));
    expect(screen.getByLabelText("E-mailadres")).toHaveValue("sam@velo.nl");
  });
});
