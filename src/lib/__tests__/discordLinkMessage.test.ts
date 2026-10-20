import { describe, it, expect } from "vitest";
import { discordLinkMessage } from "../discordLinkMessage";

describe("discordLinkMessage", () => {
  it("geeft een succesmelding bij connected", () => {
    expect(discordLinkMessage("connected")).toEqual({
      type: "success",
      text: "Discord-account gekoppeld.",
    });
  });

  it("geeft een foutmelding als het account al gekoppeld is aan iemand anders", () => {
    expect(discordLinkMessage("taken")).toEqual({
      type: "error",
      text: "Dit Discord-account is al aan een andere gebruiker gekoppeld.",
    });
  });

  it("geeft een foutmelding als het koppelen mislukt", () => {
    expect(discordLinkMessage("error")).toEqual({
      type: "error",
      text: "Koppelen met Discord mislukt. Probeer het opnieuw.",
    });
  });

  it("geeft null zonder of met een onbekende status", () => {
    expect(discordLinkMessage(null)).toBeNull();
    expect(discordLinkMessage("iets-anders")).toBeNull();
  });
});
