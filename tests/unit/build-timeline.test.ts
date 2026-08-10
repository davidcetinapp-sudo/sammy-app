import { describe, expect, it } from "vitest";
import {
  buildTimeline,
  filterTimeline,
  groupTimelineByDay,
} from "@/domain/timeline/build-timeline";
import type { DiaperEventRecord, SleepSessionRecord } from "@/db/schema";

function envelope(id: string) {
  return {
    id,
    createdAt: "2026-08-10T00:00:00.000Z",
    updatedAt: "2026-08-10T00:00:00.000Z",
    createdBy: "user_1",
    deviceId: "device_1",
    syncStatus: "local" as const,
    version: 1,
    familyId: "fam_1",
    babyId: "baby_1",
  };
}

const sleep: SleepSessionRecord = {
  ...envelope("sleep_1"),
  kind: "nap",
  startedAt: "2026-08-10T14:00:00.000Z",
  endedAt: "2026-08-10T15:00:00.000Z",
};

const diaperLate = (id: string, occurredAt: string): DiaperEventRecord => ({
  ...envelope(id),
  type: "wet",
  occurredAt,
});

describe("buildTimeline", () => {
  it("merges heterogeneous sources sorted by most recent first", () => {
    const items = buildTimeline({
      sleepSessions: [sleep],
      feedingSessions: [],
      diaperEvents: [diaperLate("d1", "2026-08-10T16:00:00.000Z")],
      pumpingSessions: [],
      symptomEvents: [],
      notes: [],
    });

    expect(items.map((i) => i.kind)).toEqual(["diaper", "sleep"]);
  });

  it("returns an empty timeline when there is no data yet", () => {
    const items = buildTimeline({
      sleepSessions: [],
      feedingSessions: [],
      diaperEvents: [],
      pumpingSessions: [],
      symptomEvents: [],
      notes: [],
    });
    expect(items).toHaveLength(0);
  });
});

describe("filterTimeline", () => {
  it("keeps only the requested kind", () => {
    const items = buildTimeline({
      sleepSessions: [sleep],
      feedingSessions: [],
      diaperEvents: [diaperLate("d1", "2026-08-10T16:00:00.000Z")],
      pumpingSessions: [],
      symptomEvents: [],
      notes: [],
    });

    expect(filterTimeline(items, "sleep").map((i) => i.kind)).toEqual(["sleep"]);
  });

  it("returns everything for 'all'", () => {
    const items = buildTimeline({
      sleepSessions: [sleep],
      feedingSessions: [],
      diaperEvents: [diaperLate("d1", "2026-08-10T16:00:00.000Z")],
      pumpingSessions: [],
      symptomEvents: [],
      notes: [],
    });
    expect(filterTimeline(items, "all")).toHaveLength(2);
  });
});

describe("groupTimelineByDay", () => {
  it("groups items by local calendar day, most recent day first", () => {
    const items = buildTimeline({
      sleepSessions: [sleep], // 2026-08-10
      feedingSessions: [],
      diaperEvents: [diaperLate("d1", "2026-08-09T10:00:00.000Z")],
      pumpingSessions: [],
      symptomEvents: [],
      notes: [],
    });

    const groups = groupTimelineByDay(items);

    expect(groups.map((g) => g.dateKey)).toEqual(["2026-08-10", "2026-08-09"]);
    expect(groups[0]?.items).toHaveLength(1);
    expect(groups[1]?.items).toHaveLength(1);
  });
});
