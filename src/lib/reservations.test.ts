import { describe, expect, it } from "vitest";
import { receiptSchema, reservationDetailsSchema } from "./reservations";

describe("reservation confirmation", () => {
  it("requires a private token before offering reservation lookup", () => {
    expect(receiptSchema.safeParse({ code: "ABC12345" }).success).toBe(false);
    expect(receiptSchema.safeParse({ code: "ABC12345", token: "12345678-1234-4234-8234-123456789abc" }).success).toBe(true);
  });
  it("preserves pending status instead of claiming final confirmation", () => {
    const result = reservationDetailsSchema.parse({ code: "ABC12345", starts_at: "2026-12-08T22:00:00Z", party_size: 2, name: "Ana", status: "pendente", notes: "", area: "Salão" });
    expect(result.status).toBe("pendente");
    expect(result.party_size).toBe(2);
  });
});