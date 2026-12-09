import { fileResponse } from "@/lib/file-response";
import { mediaRoot, pictureFile } from "@/lib/media";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    return await fileResponse(pictureFile(mediaRoot(), id), "image/jpeg", null, "public, max-age=86400, immutable");
  } catch (error) {
    const message = error instanceof Error ? error.message : "media unavailable";
    const status = message.includes("YYYY-MM-DD-HH-MM-SS") ? 400 : 404;
    return Response.json({ error: message }, { status });
  }
}
