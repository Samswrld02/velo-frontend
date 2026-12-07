// @vitest-environment node
import { describe, it, expect } from "vitest";
import { decls } from "./cssContract";

const CAP = "min(32rem, var(--available-height))";
const VIEWPORT = ".notification-popover__scroll .scroll-area__viewport";

describe("meldingen-popover", () => {
  it("is nooit hoger dan de vrije ruimte op het scherm", () => {
    const p = decls(".notification-popover");
    expect(p["max-height"]).toBe(CAP);
    expect(p.display).toBe("flex");
    expect(p["flex-direction"]).toBe("column");
  });

  it("past op een smal scherm", () => {
    expect(decls(".notification-popover").width).toBe(
      "min(380px, 100vw - 2 * var(--space-4))",
    );
  });

  it("heeft een vaste hoogte zolang er meer te laden is", () => {
    expect(decls(".notification-popover--paged").height).toBe(CAP);
  });

  it("lijst neemt de resterende ruimte en scrolt zelf", () => {
    const scroll = decls(".notification-popover__scroll");
    expect(scroll["min-height"]).toBe("0");
    expect(scroll.flex).toBe("1 1 auto");
    expect(decls(VIEWPORT)["overflow-y"]).toBe("auto");
    expect(decls(VIEWPORT)["max-height"]).toBe("100%");
  });

  it("header en footer krimpen niet", () => {
    expect(decls(".notification-popover__header")["flex-shrink"]).toBe("0");
    expect(decls(".notification-popover__footer")["flex-shrink"]).toBe("0");
  });
});
