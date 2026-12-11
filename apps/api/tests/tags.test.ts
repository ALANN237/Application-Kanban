import { describe, expect, it } from "vitest";
import { normalizeTags } from "../src/utils/tags";

describe("normalizeTags", () => {
  it("keeps undefined untouched", () => {
    expect(normalizeTags(undefined)).toBeUndefined();
  });

  it("trims, removes blanks and deduplicates case-insensitively", () => {
    expect(normalizeTags([" MVP ", "mvp", "", "design", "Design", "backend"])).toEqual([
      "MVP",
      "design",
      "backend",
    ]);
  });

  it("returns an empty array when no valid tag remains", () => {
    expect(normalizeTags([" ", ""])).toEqual([]);
  });
});
