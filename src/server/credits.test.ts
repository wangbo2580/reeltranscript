import { describe, expect, it } from "vitest";
import { billableCreditMinutes, planCreditAllocations } from "./credits";

describe("billableCreditMinutes", () => {
  it("bills per started minute", () => {
    expect(billableCreditMinutes(1)).toBe(1);
    expect(billableCreditMinutes(60)).toBe(1);
    expect(billableCreditMinutes(61)).toBe(2);
    expect(billableCreditMinutes(3_600)).toBe(60);
  });

  it("does not create a charge for invalid durations", () => {
    expect(billableCreditMinutes(0)).toBe(0);
    expect(billableCreditMinutes(-1)).toBe(0);
    expect(billableCreditMinutes(Number.NaN)).toBe(0);
  });
});

describe("planCreditAllocations", () => {
  it("uses the ordered grants and can span multiple lots", () => {
    expect(
      planCreditAllocations(
        [
          { id: "old", remainingMinutes: 3 },
          { id: "new", remainingMinutes: 200 },
        ],
        5,
      ),
    ).toEqual([
      { grantId: "old", minutes: 3, expectedRemaining: 3 },
      { grantId: "new", minutes: 2, expectedRemaining: 200 },
    ]);
  });

  it("fails closed when the available balance is insufficient", () => {
    expect(planCreditAllocations([{ id: "only", remainingMinutes: 4 }], 5)).toBeNull();
    expect(planCreditAllocations([{ id: "only", remainingMinutes: 4 }], 0)).toBeNull();
  });
});
