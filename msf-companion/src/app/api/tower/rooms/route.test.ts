import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { fetchTowerRooms, type TowerRoom } from "@/lib/tower-fetcher";
vi.mock("@/lib/tower-fetcher", () => ({ fetchTowerRooms: vi.fn() }));
const fetchRooms = vi.mocked(fetchTowerRooms);
const request = (query = "") => new NextRequest(`http://localhost/api/tower/rooms${query}`);
beforeEach(() => vi.resetAllMocks());

describe("public tower room metadata route", () => {
  it("rejects missing tower ID before fetching", async () => {
    expect((await GET(request())).status).toBe(400);
    expect(fetchRooms).not.toHaveBeenCalled();
  });
  it("returns the normalized rooms from the shared game-data fetcher", async () => {
    const rooms: TowerRoom[] = [{ id: "A1", name: "A1", rayId: "A", requirements: { traits: [], minGearTier: 0, minStars: 0, minLevel: 0, minCharacters: 5, maxCharacters: 5, specificCharacters: [], filters: [] }, week: 1 }];
    fetchRooms.mockResolvedValue(rooms);
    const response = await GET(request("?towerId=tower1"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(rooms);
    expect(fetchRooms).toHaveBeenCalledWith("tower1");
  });
  it("reports unknown towers as not found", async () => {
    fetchRooms.mockRejectedValue(new Error("MSF API error 404"));
    const response = await GET(request("?towerId=missing"));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Tower not found" });
  });
  it("does not turn an upstream failure into an empty successful room list", async () => {
    fetchRooms.mockRejectedValue(new Error("MSF API error 503"));
    expect((await GET(request("?towerId=tower1"))).status).toBe(500);
  });
});
