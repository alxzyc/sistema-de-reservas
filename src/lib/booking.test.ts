import { describe, expect, it } from "vitest";
import { guestSchema, dateKey, zonedInstant, minutesOfDay } from "./booking";

describe("guestSchema", () => {
  it("rejects invalid email", () => {
    expect(guestSchema.safeParse({ name: "Ana", phone: "11999998888", email: "x", notes: "" }).success).toBe(false);
  });
  it("rejects short phone", () => {
    expect(guestSchema.safeParse({ name: "Ana", phone: "123", email: "a@b.co", notes: "" }).success).toBe(false);
  });
  it("accepts a valid guest", () => {
    expect(guestSchema.safeParse({ name: "Ana", phone: "(11) 99999-8888", email: "a@b.co", notes: "" }).success).toBe(true);
  });
});

describe("time zone helpers", () => {
  it("converts São Paulo 19:30 to 22:30 UTC", () => {
    expect(zonedInstant("2026-12-01", 19 * 60 + 30, "America/Sao_Paulo")).toBe("2026-12-01T22:30:00.000Z");
  });
  it("reads local date and minutes", () => {
    expect(dateKey(new Date("2026-12-02T01:00:00Z"), "America/Sao_Paulo")).toBe("2026-12-01");
    expect(minutesOfDay("2026-12-01T22:30:00Z", "America/Sao_Paulo")).toBe(1170);
  });
});
