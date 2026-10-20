import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { toast } from "sonner";
import { useDiscordLinkStatus } from "../useDiscordLinkStatus";

const replace = vi.fn();
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/integrations",
  useSearchParams: () => searchParams,
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

describe("useDiscordLinkStatus", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("toont een succes-toast en haalt ?discord uit de URL na koppelen", () => {
    searchParams = new URLSearchParams("discord=connected");

    renderHook(() => useDiscordLinkStatus());

    expect(toast.success).toHaveBeenCalledWith("Discord-account gekoppeld.", { id: "discord-link" });
    expect(replace).toHaveBeenCalledWith("/integrations");
  });

  it("toont een fout-toast als het Discord-account al gekoppeld is", () => {
    searchParams = new URLSearchParams("discord=taken");

    renderHook(() => useDiscordLinkStatus());

    expect(toast.error).toHaveBeenCalledWith(
      "Dit Discord-account is al aan een andere gebruiker gekoppeld.",
      { id: "discord-link" },
    );
    expect(replace).toHaveBeenCalledWith("/integrations");
  });

  it("doet niets zonder (geldige) ?discord-status", () => {
    searchParams = new URLSearchParams("discord=iets-anders");

    renderHook(() => useDiscordLinkStatus());

    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });
});
