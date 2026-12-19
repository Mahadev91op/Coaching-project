import { describe, expect, it } from "vitest";
import { PLATFORM_NAME } from "@devsamp/config";

describe("student-web workspace wiring", () => {
  it("resolves shared platform constants", () => {
    expect(PLATFORM_NAME).toBe("DevSamp Coaching Platform");
  });
});
