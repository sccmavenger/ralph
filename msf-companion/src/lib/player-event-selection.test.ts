import { describe, expect, it } from "vitest";
import { selectPlayerEvents, type NormalizedEvent } from "./planner-events";
const event = (id: string, unlockCharacterId?: string): NormalizedEvent => ({
  id, name: id, type: "episodic", startTime: "2026-01-01", endTime: "2099-01-01",
  requirements: { traits: [], specificCharacters: [], minGearTier: null, minLevel: null, minStars: null },
  encounters: [], prerequisites: [], unlockCharacterId,
});
describe("player investment events", () => {
  it("removes maxed legendary unlocks even when the player feed still lists them", () => {
    const events = [event("iron", "IronMan"), event("fury", "NickFury"), event("campaign")];
    expect(selectPlayerEvents(events, new Set(["iron", "fury", "campaign"]), [{ id: "IronMan", activeYellow: 7 }, { id: "NickFury", activeYellow: 6 }]).map(e => e.id)).toEqual(["fury", "campaign"]);
  });
  it("does not leak one player's completion into another player's cached definitions", () => {
    const events = [event("iron", "IronMan")];
    expect(selectPlayerEvents(events, new Set(["iron"]), [{ id: "IronMan", activeYellow: 7 }])).toEqual([]);
    expect(selectPlayerEvents(events, new Set(["iron"]), [{ id: "IronMan", activeYellow: 3 }])).toHaveLength(1);
    expect(events).toHaveLength(1);
  });
  it("excludes player-ineligible and newly expired cached events", () => {
    expect(selectPlayerEvents([event("other"), { ...event("expired"), endTime: "2020-01-01" }], new Set(["expired"]), [])).toEqual([]);
  });
});
