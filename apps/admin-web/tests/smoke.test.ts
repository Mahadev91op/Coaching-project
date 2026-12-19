import { describe, expect, it } from "vitest";
import { USER_ROLES } from "@devsamp/config";

describe("admin-web workspace wiring", () => {
  it("resolves shared role constants", () => {
    expect(USER_ROLES).toContain("institute_owner");
    expect(USER_ROLES).toContain("teacher");
  });
});
