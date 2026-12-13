import { beforeEach, describe, expect, it, vi } from "vitest";
import { msfApiFetch } from "./msf-api";
import { clearCache } from "./planner-cache";
import { fetchCrossModeEvidence } from "./dd-mode-evidence";
vi.mock("./msf-api", () => ({ msfApiFetch: vi.fn() }));
const fetchMsf = vi.mocked(msfApiFetch);
const squad = ["one", "two", "three", "four", "five"];
beforeEach(() => { vi.resetAllMocks(); clearCache(); });
describe("cross-mode feed recovery", () => {
  it("recovers empty combined and failed mode feeds with real battle usage counts", async () => {
    fetchMsf.mockImplementation(async ({ path }) => {
      if (path === "/game/v1/analysis/teamOrder") return { data: {} };
      if (path.includes("war/offense")) return { data: [{ squad, total: 90, wins: 1 }], meta: { perTotal: 1 } };
      if (path.includes("crucible/defense")) return { data: [{ squad, defends: 30, defeats: 29 }], meta: { perTotal: 1 } };
      throw new Error("MSF API error 500");
    });
    const evidence = await fetchCrossModeEvidence("token");
    expect(evidence.sourceModes).toEqual(["war", "crucible"]);
    expect(evidence.byCharacter.one.totalAppearances).toBe(120);
  });
  it("retains healthy modes when another feed fails", async () => {
    fetchMsf.mockImplementation(async ({ path }) => {
      if (path === "/game/v1/analysis/teamOrder") return { data: { raids: [{ squad, total: 4 }] } };
      throw new Error("unavailable");
    });
    expect((await fetchCrossModeEvidence("token")).sourceModes).toEqual(["raids"]);
  });
  it("does not cache a total outage as a successful empty dataset", async () => {
    fetchMsf.mockRejectedValue(new Error("unavailable"));
    await expect(fetchCrossModeEvidence("token")).rejects.toThrow("unavailable");
    fetchMsf.mockResolvedValue({ data: { arena: [{ squad, total: 3 }] } });
    expect((await fetchCrossModeEvidence("token")).sourceModes).toContain("arena");
  });
});
