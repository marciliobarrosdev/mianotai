import { describe, it, expect } from "vitest";
import { friendlyEvolutionError, EVOLUTION_OFFLINE_MESSAGE } from "@/lib/whatsapp/evolution-error-rules";

describe("friendlyEvolutionError", () => {
  it("treats 522 and timeouts as server offline", () => {
    expect(friendlyEvolutionError({ status: 522 })).toBe(EVOLUTION_OFFLINE_MESSAGE);
    expect(friendlyEvolutionError({ networkError: new Error("aborted") })).toBe(EVOLUTION_OFFLINE_MESSAGE);
  });
  it("keeps other statuses for the normal message", () => {
    expect(friendlyEvolutionError({ status: 401 })).toBeNull();
    expect(friendlyEvolutionError({ status: 404 })).toBeNull();
  });
});
