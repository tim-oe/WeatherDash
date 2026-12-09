import { constants, createReadStream } from "node:fs";
import { access, stat } from "node:fs/promises";
import { Readable } from "node:stream";

import { parseByteRange } from "./media";

export async function fileResponse(file: string, contentType: string, range: string | null, cacheControl = "no-store"): Promise<Response> {
  let size: number;
  try {
    size = (await stat(file)).size;
    await access(file, constants.R_OK);
  } catch {
    return Response.json({ error: "not found" }, { status: 404 });
  }
  if (!range) {
    return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(size),
        "Accept-Ranges": "bytes",
        "Cache-Control": cacheControl,
      },
    });
  }
  const parsed = parseByteRange(range, size);
  if (parsed === "invalid") {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  const node = createReadStream(file, { start: parsed.start, end: parsed.end });
  return new Response(Readable.toWeb(node) as ReadableStream, {
    status: 206,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(parsed.end - parsed.start + 1),
      "Content-Range": `bytes ${parsed.start}-${parsed.end}/${size}`,
      "Accept-Ranges": "bytes",
      "Cache-Control": cacheControl,
    },
  });
}
