import { handle, json } from "../../../http";
import { getShare, removeShare } from "../../../service";

interface Context {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: Context) {
  return handle(async () => json(await getShare(request, (await context.params).id)));
}

export async function DELETE(request: Request, context: Context) {
  return handle(async () => json(await removeShare(request, (await context.params).id)));
}
