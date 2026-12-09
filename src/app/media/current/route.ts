import { currentImageFile, mediaRoot } from "@/lib/media";
import { fileResponse } from "@/lib/file-response";

export async function GET() {
  try {
    return await fileResponse(currentImageFile(mediaRoot()), "image/jpeg", null);
  } catch (error) {
    const message = error instanceof Error ? error.message : "media unavailable";
    return Response.json({ error: message }, { status: 404 });
  }
}
