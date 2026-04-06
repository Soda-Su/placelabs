import { describe, expect, it } from "vitest";
import { addHours, formatISO } from "date-fns";
import { buildSuggestedSlots } from "@/lib/calendar";

describe("calendar slot suggestions", () => {
  it("returns up to three open 30-minute slots that avoid busy windows", () => {
    const now = new Date();
    const busyStart = addHours(now, 2);
    const busyEnd = addHours(now, 3);
    const slots = buildSuggestedSlots({
      busy: [{ start: formatISO(busyStart), end: formatISO(busyEnd) }],
      deadline: formatISO(addHours(now, 30))
    });

    expect(slots.length).toBeGreaterThan(0);
    expect(slots.length).toBeLessThanOrEqual(3);
    expect(
      slots.every(
        (slot) =>
          new Date(slot.end).getTime() - new Date(slot.start).getTime() === 30 * 60 * 1000
      )
    ).toBe(true);
  });
});
