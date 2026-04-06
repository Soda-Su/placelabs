import { describe, expect, it } from "vitest";
import { buildFallbackPlan, buildFallbackSimplification } from "@/lib/fallback";
import { placePlanSchema } from "@/lib/schemas";

describe("fallback plan generation", () => {
  it("returns a valid structured plan with exactly one next action", () => {
    const plan = buildFallbackPlan(
      "I want to start AI research but I do not know how."
    );

    expect(() => placePlanSchema.parse(plan)).not.toThrow();
    expect(plan.path_plan).toHaveLength(3);
    expect(plan.path_plan.every((step) => step.examples.length >= 2)).toBe(true);
    expect(plan.learning.length).toBeGreaterThanOrEqual(2);
    expect(plan.resources.length).toBeGreaterThanOrEqual(2);
    expect(plan.next_action.action.length).toBeGreaterThan(0);
  });

  it("shrinks blocked work into a smaller restart step", () => {
    const simplified = buildFallbackSimplification("Email Professor Lin");

    expect(simplified.simplified_action).toContain("Email Professor Lin");
    expect(simplified.checklist.length).toBeGreaterThanOrEqual(2);
  });
});
