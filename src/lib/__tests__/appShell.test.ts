import { describe, it, expect } from "vitest";
import { resolveShellState } from "../appShell";

const base = {
  authLoading: false,
  hasUser: true,
  organizationsLoading: false,
  hasOrganization: true,
  isAdmin: false,
  pathname: "/dashboard",
};

describe("resolveShellState", () => {
  it("laadt zolang de gebruiker of de organisaties nog laden", () => {
    expect(resolveShellState({ ...base, authLoading: true })).toBe("loading");
    expect(resolveShellState({ ...base, organizationsLoading: true, hasOrganization: false })).toBe("loading");
  });

  it("laadt ook als er geen gebruiker is (de redirect naar /login loopt dan)", () => {
    expect(resolveShellState({ ...base, hasUser: false })).toBe("loading");
  });

  it("toont de app met een organisatie", () => {
    expect(resolveShellState(base)).toBe("app");
  });

  it("toont een melding zonder organisatie in plaats van eeuwig te laden", () => {
    expect(resolveShellState({ ...base, hasOrganization: false })).toBe("no-organization");
  });

  it("laat een admin zonder organisatie wel in het beheer, om er een aan te maken", () => {
    expect(resolveShellState({ ...base, hasOrganization: false, isAdmin: true, pathname: "/admin" })).toBe("app");
    expect(resolveShellState({ ...base, hasOrganization: false, isAdmin: true, pathname: "/dashboard" })).toBe("no-organization");
  });
});
