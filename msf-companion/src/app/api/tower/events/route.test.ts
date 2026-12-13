import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "./route";
import { msfApiFetch } from "@/lib/msf-api";
import { clearCache } from "@/lib/planner-cache";
vi.mock("@/lib/auth", () => ({ getValidAccessTokenWithRefresh: vi.fn(async () => null) }));

vi.mock("@/lib/msf-api", () => ({
  msfApiFetch: vi.fn(),
}));

vi.mock("next/server", () => ({
  NextResponse: {
    json: vi.fn((data, init) => ({
      json: async () => data,
      status: init?.status || 200,
    })),
  },
}));

// Mock global fetch for getMsfBearerToken
global.fetch = vi.fn();

describe("Tower API Route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearCache();
    process.env.SCOPELY_CLIENT_ID = "test-id";
    process.env.SCOPELY_CLIENT_SECRET = "test-secret";
    process.env.MSF_API_KEY = "test-api-key";
    
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: "mock-token" }),
    });
  });

  it("returns active: false when no tower event is found", async () => {
    (msfApiFetch as any).mockResolvedValueOnce({ data: [] }); // events list

    const response = await GET(new Request("http://localhost/api/tower/events"));
    const data = await response.json();

    expect(data).toEqual({ active: false, tower: null, towers: [] });
  });

  it("detects active tower event and returns layout", async () => {
    const now = new Date();
    const startTime = Math.floor((now.getTime() - 2 * 24 * 60 * 60 * 1000) / 1000); // 2 days ago
    const endTime = Math.floor((now.getTime() + 5 * 24 * 60 * 60 * 1000) / 1000); // 5 days from now

    (msfApiFetch as any)
      .mockResolvedValueOnce({
        data: [
          {
            id: "event_tower_1",
            name: "The High Tower",
            type: "pickYourPoison",
            startTime,
            endTime,
          },
        ],
      }) // events list
      .mockResolvedValueOnce({
        data: [{ id: "survivaltower_1", name: "Alpha Tower" }],
      }) // towers list
      .mockResolvedValueOnce({ data: { id: "survivaltower_1", name: "The High Tower", rays: [["A1"]] } }); // live layout shape

    const response = await GET(new Request("http://localhost/api/tower/events"));
    const data = await response.json();

    expect(data.active).toBe(true);
    expect(data.tower.id).toBe("survivaltower_1");
    expect(data.tower.currentWeek).toBe(1);
    expect(data.tower.rays).toHaveLength(1);
    expect(data.tower.rays[0].rooms[0].name).toBe("A1");
  });

  it("calculates week 2 correctly after 7 days", async () => {
    const now = new Date();
    const startTime = Math.floor((now.getTime() - 8 * 24 * 60 * 60 * 1000) / 1000); // 8 days ago
    const endTime = Math.floor((now.getTime() + 2 * 24 * 60 * 60 * 1000) / 1000);

    (msfApiFetch as any)
      .mockResolvedValueOnce({
        data: [
          {
            id: "event_tower_1",
            name: "The High Tower",
            type: "pickYourPoison",
            startTime,
            endTime,
          },
        ],
      })
      .mockResolvedValueOnce({ data: [{ id: "survivaltower_1", name: "T1" }] })
      .mockResolvedValueOnce({ data: { id: "survivaltower_1", name: "The High Tower", rays: [["A1"]] } });

    const response = await GET(new Request("http://localhost/api/tower/events"));
    const data = await response.json();

    expect(data.tower.currentWeek).toBe(2);
  });
  it("resolves a new character tower by live name, not the older mighty family", async () => {
    const now = Date.now();
    (msfApiFetch as any)
      .mockResolvedValueOnce({ data: [{ id: "cyclops-event", name: "MIGHTY TOWER: CYCLOPS", type: "pickYourPoison", startTime: new Date(now - 1000).toISOString(), endTime: new Date(now + 86400000).toISOString() }] })
      .mockResolvedValueOnce({ data: [{ id: "survivaltower_mighty_01" }, { id: "survivaltower_cyclops" }] })
      .mockResolvedValueOnce({ data: { name: "MIGHTY TOWER", rays: [["OLD"]] } })
      .mockResolvedValueOnce({ data: { name: "MIGHTY TOWER: CYCLOPS", rays: [["A1", "A2"]] } });
    const response = await GET(new Request("http://localhost/api/tower/events"));
    expect(response.status).toBe(200);
    expect((await response.json()).tower).toMatchObject({ id: "survivaltower_cyclops", totalRooms: 2 });
  });

  it("reports unavailable rather than substituting a wrong tower when matching fails", async () => {
    const now = Math.floor(Date.now() / 1000);
    (msfApiFetch as any)
      .mockResolvedValueOnce({ data: [{ id: "new", name: "NEW TOWER", type: "pickYourPoison", startTime: now - 100, endTime: now + 100 }] })
      .mockResolvedValueOnce({ data: [{ id: "survivaltower_01" }] })
      .mockResolvedValueOnce({ data: { name: "OLD TOWER", rays: [["A1"]] } });
    const response = await GET(new Request("http://localhost/api/tower/events"));
    expect(response.status).toBe(500);
    expect((await response.json()).active).toBeUndefined();
  });

});
