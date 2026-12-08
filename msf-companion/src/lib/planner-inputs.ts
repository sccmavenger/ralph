import { refreshAccessToken } from "@/lib/auth";
import { fetchFullRoster } from "@/lib/msf-roster";
import { fetchNormalizedEvents } from "@/lib/planner-events";

export async function fetchPlannerInputs<T extends { id: string }>(token: string, forceRefresh: boolean) {
  const load = (accessToken: string, refresh: boolean) => Promise.all([
    fetchFullRoster<T>(accessToken),
    fetchNormalizedEvents(accessToken, refresh),
  ]);
  try {
    return await load(token, forceRefresh);
  } catch (error) {
    if (!/MSF API error (401|403)\b/.test(error instanceof Error ? error.message : "")) throw error;
    const freshToken = await refreshAccessToken();
    if (!freshToken) throw error;
    return load(freshToken, true);
  }
}
