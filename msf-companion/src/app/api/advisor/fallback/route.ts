import { getDefaultFallback } from "@/lib/advisor-fallback";
import { NextResponse } from "next/server";
import { CosmosClient } from "@azure/cosmos";

const COSMOS_ENDPOINT = process.env.AZURE_COSMOS_ENDPOINT || "";
const COSMOS_KEY = process.env.AZURE_COSMOS_KEY || "";
const COSMOS_DB = process.env.AZURE_COSMOS_DATABASE || "msf-companion";

export async function GET() {
  if (!COSMOS_ENDPOINT || !COSMOS_KEY) {
    return NextResponse.json(getDefaultFallback());
  }

  try {
    const client = new CosmosClient({ endpoint: COSMOS_ENDPOINT, key: COSMOS_KEY });
    const container = client.database(COSMOS_DB).container("static-fallback");

    const { resource } = await container.item("static_fallback_latest", "static_fallback").read();
    if (resource) {
      return NextResponse.json(resource);
    }
  } catch {
    // Fall through to default
  }

  return NextResponse.json(getDefaultFallback());
}
