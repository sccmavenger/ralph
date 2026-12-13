import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { msfApiFetch } from "@/lib/msf-api";
vi.mock("@/lib/auth", () => ({ getValidAccessTokenWithRefresh: vi.fn(async () => "token") }));
vi.mock("@/lib/msf-api", () => ({ msfApiFetch: vi.fn() }));
vi.mock("@/lib/tower-fetcher", () => ({ fetchTowerRooms: vi.fn(async () => [{
  id: "A1", requirements: { traits: ["Mutant"], minGearTier: 1, minStars: 1, minLevel: 1, minCharacters: 1, maxCharacters: 5, filters: [], specificCharacters: [] },
}]) }));
beforeEach(() => vi.clearAllMocks());

it("includes an eligible character beyond page one in tower readiness", async () => {
  vi.mocked(msfApiFetch).mockImplementation(async ({ path }) => {
    if (!path.includes("perPage=25")) throw new Error("MSF API error 472");
    return { data: path.includes("page=1&")
      ? Array.from({ length: 25 }, (_, i) => ({ id: `locked-${i}`, power: 0 }))
      : [{ id: "eligible", power: 100000, gearTier: 19, activeYellow: 7, level: 100, info: { traits: ["Mutant"] } }], meta: { perTotal: 26 } };
  });
  const response = await GET(new NextRequest("http://localhost/api/tower/readiness?towerId=t1"));
  expect(response.status).toBe(200);
  expect(JSON.stringify(await response.json())).toContain("eligible");
  expect(msfApiFetch).toHaveBeenCalledTimes(2);
});
