import { getFeaturedByDate, getFeaturedProject } from "../featured";

const NOW = Date.parse("2026-08-01T12:00:00Z");
const featuredId = (dates) =>
  getFeaturedByDate(
    dates.map((eventDate, id) => ({ id, eventDate })),
    "eventDate",
    NOW
  )?.id;

describe("getFeaturedByDate", () => {
  test("picks the soonest upcoming item regardless of API order", () => {
    expect(featuredId(["2026-07-01T09:00:00", "2026-12-01T09:00:00", "2026-08-05T17:00:00"])).toBe(2);
  });

  test("reads the requested date field", () => {
    const hackathons = [
      { id: 1, startDate: "2026-11-12T09:30:00" },
      { id: 2, startDate: "2026-08-15T09:00:00" }
    ];
    expect(getFeaturedByDate(hackathons, "startDate", NOW).id).toBe(2);
  });

  test("treats timestamps without a zone as UTC", () => {
    expect(featuredId(["2026-08-01T11:59:59", "2026-08-01T12:00:00"])).toBe(1);
  });

  test("keeps a date-only item upcoming until its day is over", () => {
    expect(featuredId(["2026-08-02", "2026-08-01", "2026-07-31"])).toBe(1);
  });

  test("falls back to the most recent past item", () => {
    expect(featuredId(["2026-07-10T09:00:00", "2026-07-20T13:00:00", "2026-07-15T10:00:00"])).toBe(1);
  });

  test("ignores missing and invalid dates when a dated item exists", () => {
    expect(featuredId([null, undefined, "not-a-date", "2026-09-01T09:00:00"])).toBe(3);
  });

  test("falls back to the first item when nothing has a valid date", () => {
    expect(featuredId([null, "not-a-date"])).toBe(0);
  });

  test("returns undefined for an empty list", () => {
    expect(featuredId([])).toBeUndefined();
  });
});

describe("getFeaturedProject", () => {
  test("picks the most upvoted project without mutating the list", () => {
    const projects = [{ id: 1 }, { id: 2, upvotes: 3 }, { id: 3, upvotes: 9 }];
    expect(getFeaturedProject(projects).id).toBe(3);
    expect(projects.map((p) => p.id)).toEqual([1, 2, 3]);
  });

  test("keeps the original order on ties and handles an empty list", () => {
    expect(getFeaturedProject([{ id: 1, upvotes: 0 }, { id: 2 }]).id).toBe(1);
    expect(getFeaturedProject([])).toBeUndefined();
  });
});
