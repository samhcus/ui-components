import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { getSiteArchivePath, getSiteDownload, getSiteManifest } from "@/lib/site-template";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const component = new URL(request.url).searchParams.get("component");
  try {
    if (component === null) {
      const manifest = await getSiteManifest(), path = await getSiteArchivePath();
      if ((await stat(path)).size !== manifest.archive.bytes) throw new Error("Archive size mismatch");
      const stream = createReadStream(path);
      const abort = () => stream.destroy();
      request.signal.addEventListener("abort", abort, { once: true });
      stream.once("close", () => request.signal.removeEventListener("abort", abort));
      return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>, { headers: {
        "Content-Type": "application/zip", "Content-Disposition": 'attachment; filename="personal-site.zip"',
        "Content-Length": String(manifest.archive.bytes), "ETag": `"${manifest.archive.sha256}"`,
        "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff",
      } });
    }
    const result = await getSiteDownload(component);
    if (!result) return Response.json({ error: "Component not found" }, { status: 404 });
    return new Response(new Uint8Array(result.bytes), { headers: {
      "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${result.filename}"`,
      "Content-Length": String(result.bytes.length), "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    console.error("Site template download unavailable", error);
    return Response.json({ error: "Site template download unavailable" }, { status: 500 });
  }
}
