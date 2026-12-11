import { beforeEach, describe, expect, it, vi } from "vitest";
import { msfApiFetch } from "@/lib/msf-api";
import { fetchFullRoster } from "./msf-roster";
vi.mock("@/lib/msf-api", () => ({ msfApiFetch: vi.fn() }));
const fetchMock = vi.mocked(msfApiFetch);
const rows = Array.from({ length: 51 }, (_, i) => ({ id: `hero-${i}` }));
beforeEach(() => vi.resetAllMocks());

describe("complete detailed roster", () => {
  it("loads sequential pages of 25 including the last character", async () => {
    let active = false;
    fetchMock.mockImplementation(async ({ path }) => {
      expect(active).toBe(false);
      active = true;
      await Promise.resolve();
      const url = new URL(path, "https://example.test");
      expect(url.searchParams.get("perPage")).toBe("25");
      const page = Number(url.searchParams.get("page"));
      active = false;
      return { data: rows.slice((page - 1) * 25, page * 25), meta: { perTotal: 51 } };
    });
    expect(await fetchFullRoster("token")).toEqual(rows);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
  it.each([undefined, [], rows.slice(0, 2)])("rejects missing/truncated pages: %j", async (data) => {
    fetchMock.mockResolvedValue({ data, meta: { perTotal: 51 } });
    await expect(fetchFullRoster("token")).rejects.toThrow("Incomplete roster");
  });
  it("rejects duplicate pages", async () => {
    fetchMock.mockResolvedValue({ data: rows.slice(0, 25), meta: { perTotal: 50 } });
    await expect(fetchFullRoster("token")).rejects.toThrow("Duplicate roster");
  });
  it("accepts an explicitly empty roster", async () => {
    fetchMock.mockResolvedValue({ data: [], meta: { perTotal: 0 } });
    expect(await fetchFullRoster("token")).toEqual([]);
  });
  it("does not treat a full page without metadata as a complete roster", async () => {
    fetchMock.mockResolvedValue({ data: rows.slice(0, 25) });
    await expect(fetchFullRoster("token")).rejects.toThrow("metadata");
  });
});
