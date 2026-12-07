import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../dropdown-menu";

// Een menu zweeft boven de pagina. Met --z-dropdown (100) viel het achter de
// sticky header (--z-sticky, 200); het hoort in dezelfde laag als popovers.
describe("DropdownMenu", () => {
  it("menu ligt boven de sticky header", async () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Instellingen</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    const item = await screen.findByText("Instellingen");
    const positioner = item.closest("[data-slot='dropdown-menu-content']")!.parentElement!;

    expect(positioner.style.zIndex).toBe("var(--z-popover)");
  });
});
