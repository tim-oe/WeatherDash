import { fileResponse } from "@/lib/file-response";
import { mediaRoot, videoFile } from "@/lib/media";

export async function GET(request: Request, context: { params: Promise<{ date: string }> }) {
  const { date } = await context.params;
  try {
    return await fileResponse(videoFile(mediaRoot(), date), "video/mp4", request.headers.get("range"));
  } catch (error) {
    const message = error instanceof Error ? error.message : "media unavailable";
    const status = message.includes("YYYY-MM-DD") ? 400 : 404;
    return Response.json({ error: message }, { status });
  }
}
