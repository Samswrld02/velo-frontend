import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NoOrganizationNotice } from "../NoOrganizationNotice";

describe("NoOrganizationNotice", () => {
  it("vraagt een gewone gebruiker om een beheerder", () => {
    render(<NoOrganizationNotice isAdmin={false} onLogout={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Je bent nog geen lid van een organisatie" })).toBeInTheDocument();
    expect(screen.getByText(/Vraag een beheerder/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Naar beheer/ })).toBeNull();
  });

  it("stuurt een admin naar het beheer om een organisatie aan te maken", () => {
    render(<NoOrganizationNotice isAdmin onLogout={vi.fn()} />);

    expect(screen.getByRole("link", { name: /Naar beheer/ })).toHaveAttribute("href", "/admin");
  });

  it("laat je uitloggen", () => {
    const onLogout = vi.fn();
    render(<NoOrganizationNotice isAdmin={false} onLogout={onLogout} />);

    fireEvent.click(screen.getByRole("button", { name: "Uitloggen" }));
    expect(onLogout).toHaveBeenCalled();
  });
});
