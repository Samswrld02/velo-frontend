import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useDiscordConnection } from "../useDiscordConnection";

vi.mock("@/api/discord", () => ({
  getDiscordStatus: vi.fn().mockResolvedValue({ connected: true, nickname: "sam" }),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe("useDiscordConnection", () => {
  it("geeft de Discord-koppelstatus van de backend terug", async () => {
    const { result } = renderHook(() => useDiscordConnection(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ connected: true, nickname: "sam" });
  });
});
