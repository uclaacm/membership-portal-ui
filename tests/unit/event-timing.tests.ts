import moment from "moment";
import { hasStarted, parseStart } from "@/lib/eventTiming";

const START = Date.parse("2026-11-12T18:00:00Z");

describe("parseStart", () => {
  test("reads ISO strings and moments as epoch ms", () => {
    expect(parseStart("2026-11-12T18:00:00Z")).toBe(START);
    expect(parseStart(moment("2026-11-12T18:00:00Z"))).toBe(START);
  });

  test("returns null for a missing or unparseable date", () => {
    expect(parseStart(undefined)).toBeNull();
    expect(parseStart("not a date")).toBeNull();
  });
});

describe("hasStarted", () => {
  test("is false before the start and true after it", () => {
    expect(hasStarted(START, START - 1)).toBe(false);
    expect(hasStarted(START, START + 1)).toBe(true);
  });

  // The API guard is `now > startDate`, so it still accepts an RSVP at the exact start instant.
  test("is false at the exact start instant", () => {
    expect(hasStarted(START, START)).toBe(false);
  });

  test("is false when there is no start time", () => {
    expect(hasStarted(null, START)).toBe(false);
  });
});
