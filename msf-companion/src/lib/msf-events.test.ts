import { beforeEach, describe, expect, it, vi } from "vitest";
import { msfApiFetch } from "./msf-api";
import { fetchAllEvents, eventTimeMs } from "./msf-events";
vi.mock("./msf-api", () => ({ msfApiFetch: vi.fn() }));
const fetchMsf = vi.mocked(msfApiFetch);
const page = (start: number, count: number) => Array.from({ length: count }, (_, i) => ({ id: String(start + i) }));
beforeEach(() => vi.resetAllMocks());

describe("complete event catalogs", () => {
  it("includes current events beyond the first 100 permanent and historical entries", async () => {
    fetchMsf.mockResolvedValueOnce({ data: page(0, 50), meta: { perTotal: 129 } })
      .mockResolvedValueOnce({ data: page(50, 50), meta: { perTotal: 129 } })
      .mockResolvedValueOnce({ data: page(100, 29), meta: { perTotal: 129 } });
    const events = await fetchAllEvents("token");
    expect(events).toHaveLength(129);
    expect(events.at(-1)?.id).toBe("128");
    expect(fetchMsf.mock.calls.map(([request]) => request.params?.page)).toEqual(["1", "2", "3"]);
  });
  it("keeps player event requests separate from the public catalog", async () => {
    fetchMsf.mockResolvedValue({ data: [], meta: { perTotal: 0 } });
    await fetchAllEvents("player-token", "player");
    expect(fetchMsf).toHaveBeenCalledWith(expect.objectContaining({ path: "/player/v1/events", accessToken: "player-token" }));
  });
  it.each([
    { data: page(0, 2), meta: { perTotal: 3 } },
    { data: page(0, 2), meta: { perTotal: 1 } },
    { data: page(0, 2), meta: { page: 2 } },
    { data: page(0, 2), meta: { perTotal: -1 } },
    { data: [{ id: "same" }, { id: "same" }] },
    { data: {} },
  ])("rejects incomplete or malformed catalogs instead of reporting no events: %j", async response => {
    fetchMsf.mockResolvedValue(response);
    await expect(fetchAllEvents("token")).rejects.toThrow();
  });
  it("handles omitted pagination metadata without truncating a full page", async () => {
    fetchMsf.mockResolvedValueOnce({ data: page(0, 50) }).mockResolvedValueOnce({ data: page(50, 1) });
    expect(await fetchAllEvents("token")).toHaveLength(51);
  });
  it("accepts epoch numbers, epoch strings, and ISO timestamps", () => {
    expect(eventTimeMs(1794603600)).toBe(1794603600000);
    expect(eventTimeMs("1794603600")).toBe(1794603600000);
    expect(eventTimeMs("2026-12-10T00:00:00Z")).toBe(Date.parse("2026-12-10T00:00:00Z"));
  });
});
