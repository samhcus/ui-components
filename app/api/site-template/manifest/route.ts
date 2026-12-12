import { getSiteManifest } from "@/lib/site-template";
export const runtime = "nodejs";
export async function GET() {
  try {
    const manifest = await getSiteManifest();
    return Response.json(manifest, { headers: { "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" } });
  } catch (error) {
    console.error("Site template manifest unavailable", error);
    return Response.json({ error: "Site template manifest unavailable" }, { status: 500 });
  }
}
