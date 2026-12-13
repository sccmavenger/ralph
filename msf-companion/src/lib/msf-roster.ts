import { msfApiFetch } from "@/lib/msf-api";

/** Detailed rosters exceed the upstream size limit unless paged sequentially. */
export async function fetchFullRoster<T extends { id: string }>(accessToken: string): Promise<T[]> {
  const perPage = 25;
  const characters: T[] = [];
  let total: number | undefined;
  for (let page = 1; ; page++) {
    const response = await msfApiFetch<{ data?: T[]; meta?: { perTotal?: number } }>({
      path: `/player/v1/roster?charInfo=full&traitFormat=id&page=${page}&perPage=${perPage}`,
      accessToken,
    });
    if (!Array.isArray(response.data)) throw new Error("Incomplete roster response");
    const reportedTotal = response.meta?.perTotal;
    if (reportedTotal !== undefined) {
      if (!Number.isSafeInteger(reportedTotal) || reportedTotal < 0 || (total !== undefined && reportedTotal !== total)) {
        throw new Error("Roster changed during loading; please retry");
      }
      total = reportedTotal;
    }
    const expected = total === undefined ? undefined : Math.min(perPage, total - characters.length);
    if (response.data.length > perPage || (expected !== undefined && response.data.length !== expected)) {
      throw new Error("Incomplete roster response");
    }
    characters.push(...response.data);
    if (new Set(characters.map((character) => character.id)).size !== characters.length) {
      throw new Error("Duplicate roster page; please retry");
    }
    if (total !== undefined && characters.length === total) return characters;
    if (total === undefined) {
      if (response.data.length < perPage) return characters;
      throw new Error("Roster pagination metadata is missing");
    }
  }
}
