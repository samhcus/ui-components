import { basename } from "node:path";
import { getSiteFile, getSiteFileBytes, siteFileMime } from "@/lib/site-template";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const path = params.get("path");
  if (!path) return Response.json({ error: "A file path is required" }, { status: 400 });
  try {
    if (params.get("raw") === "1") {
      const result = await getSiteFileBytes(path);
      if (!result) return Response.json({ error: "File not found" }, { status: 404 });
      const { file, content } = result;
      return new Response(new Uint8Array(content), { headers: {
        "Content-Type": siteFileMime(file), "Content-Length": String(file.bytes),
        "Content-Disposition": `${params.get("download") === "1" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(basename(file.path))}`,
        "Cache-Control": "public, max-age=300", "ETag": `"${file.sha256}"`,
        "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'",
      } });
    }
    const file = await getSiteFile(path);
    return file ? Response.json(file, { headers: { "Cache-Control": "public, max-age=300" } }) : Response.json({ error: "File not found" }, { status: 404 });
  } catch (error) {
    console.error("Site template file unavailable", error);
    return Response.json({ error: "Site template file unavailable" }, { status: 500 });
  }
}
