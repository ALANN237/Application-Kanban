import { describe, expect, it } from "vitest";
import { ApiError } from "../src/lib/errors";
import {
  assertWipAvailable,
  clampPosition,
  computeCompletionRate,
} from "../src/utils/boardRules";

describe("board rules", () => {
  it("allows a move when the WIP limit is not reached", () => {
    expect(() => assertWipAvailable(3, 2, "En cours")).not.toThrow();
  });

  it("rejects a move when the WIP limit is reached", () => {
    expect(() => assertWipAvailable(3, 3, "En cours")).toThrowError(ApiError);
    try {
      assertWipAvailable(3, 3, "En cours");
    } catch (error) {
      expect((error as ApiError).status).toBe(409);
      expect((error as ApiError).message).toContain("En cours");
    }
  });

  it("ignores the WIP rule when no limit is set", () => {
    expect(() => assertWipAvailable(null, 999, "Backlog")).not.toThrow();
  });

  it("clamps positions inside valid bounds", () => {
    expect(clampPosition(-4, 3)).toBe(0);
    expect(clampPosition(10, 3)).toBe(3);
    expect(clampPosition(2.9, 3)).toBe(2);
    expect(clampPosition(Number.NaN, 3)).toBe(0);
  });

  it("computes a rounded completion rate", () => {
    expect(computeCompletionRate(0, 0)).toBe(0);
    expect(computeCompletionRate(3, 1)).toBe(33);
    expect(computeCompletionRate(4, 3)).toBe(75);
  });
});
