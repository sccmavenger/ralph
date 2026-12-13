import { beforeEach, describe, expect, it, vi } from "vitest";
import { msfApiFetch } from "@/lib/msf-api";
import { refreshAccessToken } from "@/lib/auth";
import { fetchNormalizedEvents } from "@/lib/planner-events";
import { GET as priorities } from "@/app/api/msf/planner/priorities/route";
import { GET as gaps } from "@/app/api/msf/planner/gaps/route";
vi.mock("@/lib/msf-api", () => ({ msfApiFetch: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getValidAccessTokenWithRefresh: vi.fn(async () => "old"), refreshAccessToken: vi.fn() }));
vi.mock("@/lib/planner-events", () => ({ fetchNormalizedEvents: vi.fn() }));
const fetchMock = vi.mocked(msfApiFetch);
const event = {
  id: "event", name: "Event", type: "episodic", startTime: "2099-01-01", endTime: "2099-02-01",
  requirements: { traits: [], specificCharacters: ["target"], minGearTier: 19, minStars: null, minLevel: null },
  encounters: [], prerequisites: [],
};
beforeEach(() => {
  vi.clearAllMocks();
  fetchMock.mockReset();
  vi.mocked(fetchNormalizedEvents).mockResolvedValue([event]);
  vi.mocked(refreshAccessToken).mockResolvedValue("fresh");
});
describe.each([["priorities", priorities], ["gaps", gaps]] as const)("planner %s", (_name, get) => {
  it("uses the full paged roster, including a required character beyond page one", async () => {
    fetchMock.mockImplementation(async ({ path }) => {
      if (!path.includes("perPage=25")) throw new Error("MSF API error 472: RESPONSE_TOO_LARGE");
      return { data: path.includes("page=1&") ? Array.from({ length: 25 }, (_, i) => ({ id: `other-${i}` })) : [{ id: "target", gearTier: 18, info: { name: "Target" } }], meta: { perTotal: 26 } };
    });
    const res = await get(new Request("http://localhost/api/test"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(JSON.stringify(body)).toContain('"currentGear":18');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it.each([401, 403])("replays after upstream %s using the fresh token", async (status) => {
    fetchMock.mockRejectedValueOnce(new Error(`MSF API error ${status}`)).mockResolvedValueOnce({ data: [], meta: { perTotal: 0 } });
    expect((await get(new Request("http://localhost/api/test"))).status).toBe(200);
    expect(fetchMock.mock.calls[1][0].accessToken).toBe("fresh");
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
  });
  it("stops after a second authorization failure", async () => {
    fetchMock.mockRejectedValue(new Error("MSF API error 403"));
    expect((await get(new Request("http://localhost/api/test"))).status).toBe(401);
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
  });
  it("returns an error instead of false readiness for a truncated roster", async () => {
    fetchMock.mockResolvedValue({ data: [], meta: { perTotal: 26 } });
    expect((await get(new Request("http://localhost/api/test"))).status).toBe(502);
  });
});
