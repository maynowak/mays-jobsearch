// JM-ACCOUNT-MANAGEMENT-01 / JM-17 — Tests für die Passwort-Policy.
import { describe, expect, it } from "vitest";
import { meetsPasswordPolicy } from "./passwordPolicy";

describe("meetsPasswordPolicy", () => {
  it("akzeptiert gültige Passwörter nach der Cognito-Policy", () => {
    expect(meetsPasswordPolicy("Abcdef12")).toBe(true);
    expect(meetsPasswordPolicy("Sicheres-Passwort-9")).toBe(true);
  });

  it("lehnt zu kurze, einseitige oder zahlenlose Passwörter ab", () => {
    expect(meetsPasswordPolicy("Ab1")).toBe(false); // zu kurz
    expect(meetsPasswordPolicy("abcdefgh1")).toBe(false); // kein Großbuchstabe
    expect(meetsPasswordPolicy("ABCDEFGH1")).toBe(false); // kein Kleinbuchstabe
    expect(meetsPasswordPolicy("Abcdefgh")).toBe(false); // keine Ziffer
    expect(meetsPasswordPolicy("")).toBe(false);
  });
});
