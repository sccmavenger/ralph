import { msfApiFetch } from "@/lib/msf-api";

/** Read the entire event catalog; permanent events often occupy its first page. */
export async function fetchAllEvents<T extends { id: string }>(
  accessToken: string,
  scope: "game" | "player" = "game",
): Promise<T[]> {
  const events: T[] = [];
  const seen = new Set<string>();
  // Player events contain objectives/progress and can exceed upstream size
  // limits on pages that are safe for public event metadata.
  const perPage = scope === "player" ? 10 : 50;
  let total: number | undefined;
  for (let page = 1; page <= 200; page++) {
    const response = await msfApiFetch<{
      data?: T[];
      meta?: { page?: number; perPage?: number; perTotal?: number };
    }>({
      path: `/${scope}/v1/events`, accessToken,
      params: { eventInfo: "full", page: String(page), perPage: String(perPage) },
    });
    if (!Array.isArray(response.data)) throw new Error("Event catalog unavailable");
    const meta = response.meta;
    if ((meta?.page != null && meta.page !== page) ||
        (meta?.perPage != null && meta.perPage !== perPage)) {
      throw new Error("Unexpected event catalog page");
    }
    if (meta?.perTotal != null) {
      if (!Number.isSafeInteger(meta.perTotal) || meta.perTotal < 0 ||
          (total != null && total !== meta.perTotal)) throw new Error("Event catalog changed while loading");
      total = meta.perTotal;
    }
    for (const event of response.data) {
      if (!event?.id || seen.has(event.id)) throw new Error("Invalid or repeated event catalog entry");
      seen.add(event.id);
      events.push(event);
    }
    if (total != null) {
      if (events.length > total) throw new Error("Invalid event catalog total");
      if (events.length === total) return events;
      if (response.data.length < perPage) throw new Error("Incomplete event catalog");
    } else if (response.data.length < perPage) return events;
  }
  throw new Error("Event catalog pagination limit reached");
}

export function eventTimeMs(value: string | number): number {
  return typeof value === "number" || /^\d+(\.\d+)?$/.test(value)
    ? Number(value) * 1000 : Date.parse(value);
}
