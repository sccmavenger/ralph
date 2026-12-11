import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearCache } from "@/lib/planner-cache";
import { msfApiFetch } from "@/lib/msf-api";
import {
  DDServiceError,
  fetchAllDDs,
  fetchDD,
  fetchNode,
} from "@/lib/dd-service";

vi.mock("@/lib/msf-api", () => ({
  msfApiFetch: vi.fn(),
}));

const mockMsfApiFetch = vi.mocked(msfApiFetch);

describe("Dark Dimension service", () => {
  beforeEach(() => {
    clearCache();
    mockMsfApiFetch.mockReset();
  });

  it("loads DD VII Mission 2 combat separately without the prohibited room option", async () => {
    const room = { name: "Mission 2", combatId: "insanity_070_02_12a92fea", requirements: { minCharacters: 5 } };
    const combat = { right: { waves: [{ units: [{ id: "SpiderWeaver", level: 100 }] }] } };
    mockMsfApiFetch.mockImplementation(async ({ path }) => {
      if (path.includes("nodeCombat=full")) throw new Error("MSF API error 422: PROHIBITED_VALUE nodeCombat");
      return path.startsWith("/game/v1/nodeCombats/") ? { data: combat } : { data: room };
    });

    const result = await fetchNode("dd7", "A3", "token");
    expect(result).toMatchObject({ roomId: "A3", requirements: room.requirements, combat });
    expect(mockMsfApiFetch).toHaveBeenNthCalledWith(2, {
      path: "/game/v1/nodeCombats/insanity_070_02_12a92fea?lang=en&charInfo=full&difficulty=0",
      accessToken: "token",
    });
    await fetchNode("dd7", "A3", "token");
    expect(mockMsfApiFetch).toHaveBeenCalledTimes(2);
    await fetchNode("dd7", "A3", "token", true);
    expect(mockMsfApiFetch).toHaveBeenCalledTimes(4);
  });

  it.each([undefined, {}, { error: "unavailable" }])("rejects missing combat without caching the room: %j", async (data) => {
    mockMsfApiFetch
      .mockResolvedValueOnce({ data: { combatId: "combat1" } })
      .mockResolvedValueOnce({ data });
    await expect(fetchNode("dd7", "A3", "token")).rejects.toMatchObject({ status: 502 });
    mockMsfApiFetch
      .mockResolvedValueOnce({ data: { combatId: "combat1" } })
      .mockResolvedValueOnce({ data: { right: { waves: [] } } });
    await expect(fetchNode("dd7", "A3", "token")).resolves.toMatchObject({ combat: { right: { waves: [] } } });
    expect(mockMsfApiFetch).toHaveBeenCalledTimes(4);
  });

  it("propagates combat authentication failures so route token refresh can retry", async () => {
    mockMsfApiFetch
      .mockResolvedValueOnce({ data: { combatId: "combat1" } })
      .mockRejectedValueOnce(new Error("MSF API error 401"));
    await expect(fetchNode("dd7", "A3", "token")).rejects.toThrow("MSF API error 401");
  });

  it("counts combat rooms in a sparse live rays grid without the entrance", async () => {
    mockMsfApiFetch.mockResolvedValue({
      data: [
        {
          id: "dd9",
          name: "DARK DIMENSION IX",
          combatNodesPerTeam: 3,
          rayCount: 3,
          rayDepth: 3,
          startingRoomId: "A1",
          rays: [
            ["A1", "A2", "A3"],
            ["", "", "B3"],
            ["", "", "B3"],
          ],
        },
      ],
    });

    const result = await fetchAllDDs("token");

    expect(result[0].nodeCount).toBe(3);
  });

  it("omits the entrance when the live detail has no legacy rooms object", async () => {
    mockMsfApiFetch.mockResolvedValue({
      data: {
        id: "dd9",
        name: "DARK DIMENSION IX",
        startingRoomId: "A1",
        rays: [
          ["A1", "A2", "A3"],
          ["", "", "B3"],
        ],
      },
    });

    const result = await fetchDD("dd9", "token");

    expect(result.nodes.map((node) => node.roomId)).toEqual(["A2", "A3", "B3"]);
  });

  it("preserves room metadata while ordering and de-duplicating from rays", async () => {
    mockMsfApiFetch.mockResolvedValue({
      data: {
        id: "dd7",
        startingRoomId: "A1",
        rays: [
          ["A1", "A2"],
          ["", "A2"],
        ],
        rooms: {
          A1: { name: "Entrance" },
          A2: { name: "Boss", isBoss: true },
        },
      },
    });

    const result = await fetchDD("dd7", "token");

    expect(result.nodes).toMatchObject([
      { roomId: "A2", name: "Boss", isBoss: true },
    ]);
  });

  it("normalizes an array of difficulty requirements to normal difficulty", async () => {
    mockMsfApiFetch.mockResolvedValue({
      data: {
        name: "Node A1",
        requirements: [
          { maxCharacters: 5, anyCharacterFilters: [{ gearTier: 18 }] },
          { maxCharacters: 5, anyCharacterFilters: [{ gearTier: 19 }] },
        ],
      },
    });

    const result = await fetchNode("dd9", "A1", "token");

    expect(result.requirements?.anyCharacterFilters?.[0].gearTier).toBe(18);
  });

  it("rejects an empty successful node payload instead of caching false intelligence", async () => {
    mockMsfApiFetch.mockResolvedValue({ data: {} });

    await expect(fetchNode("dd9", "A1", "token")).rejects.toEqual(
      expect.objectContaining<Partial<DDServiceError>>({
        name: "DDServiceError",
        status: 502,
      }),
    );
  });
});
