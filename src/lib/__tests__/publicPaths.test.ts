import { describe, it, expect } from "vitest";
import { isPublicPath } from "@/lib/publicPaths";

describe("isPublicPath", () => {
  it("geeft true voor pagina's die je zonder inloggen opent", () => {
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/forgot-password")).toBe(true);
    expect(isPublicPath("/reset-password")).toBe(true);
  });

  it("geeft false voor pagina's waarvoor je ingelogd moet zijn", () => {
    expect(isPublicPath("/dashboard")).toBe(false);
    expect(isPublicPath("/tickets/123")).toBe(false);
  });
});
