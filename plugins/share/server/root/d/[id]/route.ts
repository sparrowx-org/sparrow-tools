import { handle } from "../../../http";
import { serveShare } from "../../../service";

interface Context {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: Context) {
  return handle(async () => serveShare(request, (await context.params).id, "download"));
}

export async function HEAD(request: Request, context: Context) {
  return handle(async () => serveShare(request, (await context.params).id, "download"));
}
