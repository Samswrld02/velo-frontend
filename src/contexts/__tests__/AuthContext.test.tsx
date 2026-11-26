import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "../AuthContext";
import type { User } from "@/api/types";

const { push, authApi, twoFactorApi } = vi.hoisted(() => ({
  push: vi.fn(),
  authApi: { login: vi.fn(), logout: vi.fn(), getMe: vi.fn() },
  twoFactorApi: { submitTwoFactorChallenge: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/api/auth", () => authApi);
vi.mock("@/api/twoFactor", () => twoFactorApi);

const user = { id: "user-1", name: "Sam", email: "sam@velo.nl" } as User;

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

async function renderAuth() {
  const hook = renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook;
}

describe("AuthContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authApi.getMe.mockRejectedValue(new Error("niet ingelogd"));
  });

  it("logt direct in en gaat naar het dashboard zonder 2FA", async () => {
    authApi.login.mockResolvedValue({ twoFactor: false, user });
    const { result } = await renderAuth();

    let outcome: { twoFactor: boolean } | undefined;
    await act(async () => {
      outcome = await result.current.login("sam@velo.nl", "geheim");
    });

    expect(outcome).toEqual({ twoFactor: false });
    expect(result.current.user).toEqual(user);
    expect(push).toHaveBeenCalledWith("/dashboard");
  });

  it("wacht op een 2FA-code als de backend daarom vraagt", async () => {
    authApi.login.mockResolvedValue({ twoFactor: true });
    const { result } = await renderAuth();

    let outcome: { twoFactor: boolean } | undefined;
    await act(async () => {
      outcome = await result.current.login("sam@velo.nl", "geheim");
    });

    expect(outcome).toEqual({ twoFactor: true });
    expect(result.current.user).toBeNull();
    expect(push).not.toHaveBeenCalled();
  });

  it("rondt de login af met een geldige 2FA-code", async () => {
    twoFactorApi.submitTwoFactorChallenge.mockResolvedValue(undefined);
    const { result } = await renderAuth();
    authApi.getMe.mockResolvedValue(user);

    await act(async () => {
      await result.current.completeTwoFactorLogin({ code: "123456" });
    });

    expect(twoFactorApi.submitTwoFactorChallenge).toHaveBeenCalledWith({ code: "123456" });
    expect(result.current.user).toEqual(user);
    expect(push).toHaveBeenCalledWith("/dashboard");
  });

  it("blijft uitgelogd als de 2FA-code wordt afgewezen", async () => {
    twoFactorApi.submitTwoFactorChallenge.mockRejectedValue(new Error("422"));
    const { result } = await renderAuth();

    await expect(
      act(() => result.current.completeTwoFactorLogin({ code: "000000" })),
    ).rejects.toThrow("422");

    expect(result.current.user).toBeNull();
    expect(push).not.toHaveBeenCalled();
  });
});
