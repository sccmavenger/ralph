import { refreshAccessToken } from "@/lib/auth";
import { fetchFullRoster } from "@/lib/msf-roster";
import { fetchNormalizedEvents } from "@/lib/planner-events";

export async function fetchPlannerInputs<T extends { id: string }>(token: string, forceRefresh: boolean) {
  const load = async (accessToken: string, refresh: boolean) => {
    const roster = await fetchFullRoster<T>(accessToken);
    const events = await fetchNormalizedEvents(accessToken, refresh, roster);
    return [roster, events] as const;
  };
  try {
    return await load(token, forceRefresh);
  } catch (error) {
    if (!/MSF API error (401|403)\b/.test(error instanceof Error ? error.message : "")) throw error;
    const freshToken = await refreshAccessToken();
    if (!freshToken) throw error;
    return load(freshToken, true);
  }
}
